"""Profile backup, validation and legacy migrations in the production UI."""
import json
from browser import ROOT, Handler, Server, partial, shutil, threading, sync_playwright


def exercise(p, base):
    errors=[]
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.set_default_timeout(6000)
    p.goto(base)
    assert p.evaluate("""() => {
        const t=lessons[34].items[0];
        return platform.grade(t,null,0).status==='unavailable' &&
           platform.report().status==='not_run' &&
           [...platform.tasks.values()].filter(x=>x.runtime==='python').length===456;
    }""")
    p.evaluate("""() => {
        state.answers[34]=predictionKeys[34];
        for(const k of lessons[34].must)state.passed[k]=true;
        state.notes[34]='</textarea><img src=x onerror=alert()>';
        state.saved=[34];state.review[34]={time:100,streak:1,round:2};
        state.solutions['34.0']='print(0)';
        state.scores[1]={n:2,best:3,score:2};
        localStorage.setItem('pylab-v4',JSON.stringify({...state,version:4}));
        localStorage.removeItem('pylab-v5');
    }""")
    p.reload()
    p.focus('#profile')
    p.keyboard.press('Enter')
    with p.expect_download() as info:
        p.click('#backup')
    path=info.value.path()
    data=json.loads(path.read_text())
    assert data['state']['done']==[34]
    p.evaluate("state.notes={};save()")
    for field,value in [('saved',[999]),('notes',{'__proto__':'x'}),('scores',{'1':{'best':'<img>'}}),
                        ('place',{'exams':{'i':8,'j':999}}),('review',{'-1':{}})]:
        bad=json.dumps(dict(data,state={**data['state'],field:value})).encode()
        p.set_input_files('#backupFile',dict(name='test.json',mimeType='application/json',buffer=bad))
        p.wait_for_function("document.querySelector('#backupStatus').textContent.includes('не подходит')")
        assert p.evaluate("!state.notes[34]&&!$('#confirmImport')")
    p.set_input_files('#backupFile',path)
    with p.expect_navigation():
        p.click('#confirmImport')
    p.click('[data-a=note]')
    assert p.locator('#note').input_value()==data['state']['notes']['34']
    assert p.evaluate("""state.version===5&&state.done.includes(34)&&state.saved[0]===34&&
      !!localStorage.getItem('pylab-v4')&&state.solutions['34.0']==='print(0)'&&
      state.scores[1].best===3&&state.review[34].round===2&&!$('dialog img')""")
    assert not errors,errors
    print('Migration, keyboard, export, restore, 5 invalid backups and literal markup passed.')


if __name__=='__main__':
    with Server(('127.0.0.1',0),partial(Handler,directory=str(ROOT))) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        b=pw.chromium.launch(executable_path=shutil.which('chromium'))
        try:
            exercise(b.new_page(),f'http://127.0.0.1:{server.server_port}/')
        finally:
            b.close()
            server.shutdown()
