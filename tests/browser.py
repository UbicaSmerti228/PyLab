"""Integration checks with a real, local Pyodide worker. Requires Playwright and Chromium."""
import http.server
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import threading
from functools import partial

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


class Server(http.server.ThreadingHTTPServer):
    def handle_error(self, request, client_address):
        if not isinstance(sys.exception(), (ConnectionResetError, BrokenPipeError)):
            super().handle_error(request, client_address)


def exercise(page, base, payload):
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.on('response', lambda res: errors.append(res.url) if res.status >= 400 else None)
    page.set_default_timeout(45000)
    page.goto(base)
    page.evaluate("""() => {
        state.answers[34]=predictionKeys[34];
        for(const id of lessons[34].must)state.passed[id]=true;
        state.notes[34]='Старый текст';state.scores[1]={n:2,best:3,score:2};save();
    }""")
    page.goto(base+'#module3')
    page.wait_for_selector('.hero[data-index="54"]')
    page.reload()
    assert page.evaluate("""() => index===54 && state.done.includes(34) && state.notes[34]==='Старый текст'
        && state.scores[1].best===3 && order.map(a=>a.length).join(',')==='24,30,18'
        && new Set(sequence).size===lessons.length && projects.length===9 && assessments.length===9
        && order[2].every(i=>lessons[i].must.length===3&&decisions[i]&&courses[bridges[i][0]][bridges[i][1]])""")
    # Compare browser execution to the generated answers, including every extra case.
    mismatches = page.evaluate("""jobs=>new Promise((resolve,reject)=>{
        const w=new Worker('python-worker.js');
        let i=0, failed=[];
        const timer=setTimeout(()=>reject(Error('worker timeout')),120000);
        w.onerror=e=>reject(Error(e.message));
        w.onmessage=({data})=>{
            if(data.failure)return reject(Error(data.failure));
            if(data.results)for(const r of data.results){
                const [j,want]=jobs[i++];
                if(!verdict(r,{want})||(j.trace&&!r.steps.length))
                    failed.push({i,error:r.error,hint:r.hint,got:r.text,want});
            }
            if(i===jobs.length){
                clearTimeout(timer);w.terminate();resolve(failed)
            }else w.postMessage(jobs.slice(i,i+24).map(([job])=>job))
        }
    })""", payload['jobs'])
    assert not mismatches, mismatches[:3]
    assert page.evaluate('''() => {
        const a=lessons[68].items[0], b=lessons[70].items[0];
        return a.skill==='math' && b.skill==='assert' && a.definitions.lockers==='def'
    }''')
    print('Browser jobs passed:',len(payload['jobs']), flush=True)
    for width in (360, 1280):
        page.set_viewport_size(dict(width=width, height=860))
        issues = page.evaluate("""() => {
            const issues=[];
            for(const i of sequence){
                for(let t=0;t<4;t++){
                    openLesson(i,t);
                    if(document.documentElement.scrollWidth>innerWidth)issues.push([i,t,'overflow']);
                    if(t===0&&moduleOf(i)===2){
                        if(!$('.reading a')||!$('#decisionResult'))issues.push([i,'links']);
                        for(let f=0;f<l.frames.length;f++)moveFrame(f?1:0);
                        if($('#counter').textContent!==l.frames.length+' / '+l.frames.length)issues.push([i,'trace']);
                        for(const b of document.querySelectorAll('[data-decision]'))b.click();
                        if(!$('#decisionResult').textContent)issues.push([i,'case']);
                    }
                }
            }
            return issues
        }""")
        assert not issues,(width,issues)
    page.evaluate('openLesson(59)')
    page.click('.credit [data-activity="projects"]')
    assert page.evaluate("route()==='projects'&&work.i===6")
    page.evaluate('text=>cm.set(text)',payload['solutions']['oop-p59-1'])
    page.click('[data-pick="1"]')
    assert page.evaluate("cm.read().includes('class BookStock')")
    page.evaluate('openLesson(68)')
    page.wait_for_selector('#fileLab')
    page.click('[data-file="books.py"]')
    page.click('#runFiles')
    page.wait_for_selector('#fileOutput pre')
    text=page.inner_text('#fileOutput')
    assert text.count('Загружен модуль books')==1 and 'Остров сокровищ' in text and 'Запущена проверка' not in text, text
    page.evaluate('openLesson(57,1)')
    page.click('[data-a=step]')
    page.wait_for_selector('#memory .result')
    assert page.evaluate("""()=>historySteps.some(s=>s.objects&&Object.keys(s.objects).some(k=>
        Object.values(s.vars).filter(v=>v===k).length>1))""")
    page.evaluate('openLesson(54,2)')
    answers=page.evaluate('predictionKeys[index]')
    for j,value in enumerate(answers):
        page.fill(f'input[name=ans{j}]',value)
    page.click('#answer button[type=submit]')
    page.fill('#reason','Каждый вызов создаёт новый объект.')
    page.click('[data-a=lab]')
    # Confirm that an invalid submission does not earn credit.
    page.evaluate("cm.set('print(1)')")
    page.click('[data-a=test]')
    page.wait_for_selector('#tests .warn')
    assert not page.evaluate('met(index)')
    for j in (0,3,4):
        page.click(f'[data-pick="{j}"]')
        key=page.evaluate('activeTask.id')
        page.evaluate('source=>cm.set(source)',payload['solutions'][key])
        page.click('[data-a=test]')
        page.wait_for_selector('#tests .result')
        assert page.evaluate('!!state.passed[activeTask.id]'),page.inner_text('#tests')
    page.reload()
    assert page.evaluate('met(54)&&!!state.review[54]&&state.done.includes(34)')
    for mode in ('practice','program','projects','exams'):
        page.evaluate('m=>location.hash=m',mode)
        page.wait_for_selector('.page h1')
        page.wait_for_function('m=>route()===m&&document.title.startsWith(routes[m][1])',arg=mode)
        assert 'ООП и архитектура программ' in page.inner_text('main')
        if mode=='projects':
            page.click('[data-open="8"]')
            page.click('[data-pick="1"]')
            page.evaluate("cm.set('# сохранённый код второго этапа')")
            page.click('[data-pick="2"]')
            assert page.evaluate("cm.read().includes('второго этапа')")
    page.click('[data-open="8"]')
    page.evaluate("""refs=>{for(const t of assessments[8].items)state.solutions[t.id]=refs[t.id];render()}""",payload['solutions'])
    page.click('[data-submit-all]')
    page.wait_for_selector('#report h2')
    assert page.evaluate('state.scores[8].score===5'), page.inner_text('#report')
    assert not errors,errors[:8]
    print('Progress, layouts, debugger, two-file lab, lesson credit, projects and final exam passed.')


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as folder:
        path=Path(folder)/'jobs.json'
        subprocess.run([sys.executable,str(ROOT/'curriculum/build.py'),'--check','--jobs',str(path)],check=True)
        payload=json.loads(path.read_text(encoding='utf-8'))
    with Server(('127.0.0.1',0),partial(Handler,directory=str(ROOT))) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
        try:
            exercise(browser.new_page(),f'http://127.0.0.1:{server.server_port}/',payload)
        finally:
            browser.close()
            server.shutdown()
