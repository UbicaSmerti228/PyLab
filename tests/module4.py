"""M4 browser end-to-end checks, with disposable real workers and negative cases."""
import json
import sys
from browser import ROOT, Handler, Server, partial, shutil, threading, sync_playwright
sys.path.insert(0,str(ROOT/'curriculum'))
from module4 import compile_course


def verify_workers(p, refs):
    failed=p.evaluate("""async refs=>{
        const failures=[],tasks=systemsModule.lessons.concat(systemsModule.projects,systemsModule.assessments)
            .flatMap(u=>u.tasks);
        if(tasks.length!==142||tasks.some(t=>'solution' in t))throw Error('catalog');
        async function loop(){
          while(tasks.length){
            const t=tasks.shift();
            for(const [text,expected] of [[refs[t.id],'passed'],[t.starter||'','failed']]){
              const r=await platform.grade(t,text);
              if(r.status!==expected||!r.snapshot||r.total<1||r.passed>r.total||r.durationMs<0)
                failures.push([t.id,expected,r.status,r.diagnostic]);
            }
          }
        }
        await Promise.all([loop(),loop(),loop(),loop()]);
        return failures
    }""",refs)
    assert not failed,(len(failed),failed[:10])
    print('142 reference solutions and 142 negative cases passed in Chromium.',flush=True)


def verify_scenes(p,refs):
    result=p.evaluate("""async refs=>{
      const errors=[],sleep=()=>new Promise(r=>setTimeout(r,15));
      const ids=systemsModule.lessons.map(v=>v.tasks[0].lessonId);
      if(ids.length!==24||new Set(ids).size!==24)throw Error('catalog');
      for(const [j,id] of ids.entries()){
        const d=experiments.byId.get(id);
        if(!d||d.module!=='m4'||Object.values(refs).includes(d.build(...d.defaults).code))throw Error(id);
        openLesson(order[3][j]);
        const old=$('.scene');
        old.querySelector('[data-scene-next]').click();
        openLesson(order[3][j],2);
        if(old.isConnected)throw Error(id+' stale worker');
        openLesson(order[3][j]);
        const saved=JSON.stringify(state);
        const q=s=>$('.scene').querySelector(s);
        for(let pass=0;pass<2;pass++){
          const slider=q('input[type=range]');
          slider.value=slider.max;slider.dispatchEvent(new Event('input'));
          for(let t=0;t<500&&!q('.sc-compare').textContent;t++)await sleep();
          if(!q('.sc-compare').textContent)throw Error(id+' no end');
          const end=q('.sc-view').textContent;
          q('[data-scene-back]').click();q('[data-scene-next]').click();
          if(!end||end!==q('.sc-view').textContent)throw Error(id+' back');
          if(!pass){
            for(const dark of [true,false]){
              const before=state.dark;
              state.dark=dark;theme();
              for(let k=0;k<=Number(slider.max);k++){
                slider.value=k;slider.dispatchEvent(new Event('input'));
                if(!q('.sc-view').innerText.trim()||document.documentElement.scrollWidth>innerWidth+1||
                  q('.sc-stage').scrollWidth>q('.sc-stage').clientWidth+1)errors.push([id,k,dark]);
              }
              state.dark=before;theme();
            }
          }
          q('[data-scene-reset]').click();
          if(slider.value!=='0'||JSON.stringify(state)!==saved)throw Error(id+' progress');
        }
      }
      return errors
    }""",refs)
    assert not result,result[:10]


def exercise(p, base, refs):
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('response',lambda r: errors.append(r.url) if r.status>=400 else None)
    p.set_default_timeout(14000)
    p.goto(base+'#module4')
    assert p.evaluate("""() => index===72&&lessons.length===96&&platform.tasks.size===598&&
        platform.catalog[3].lessons.every(u=>u.taskIds.length===5&&u.projectRef&&u.sourceRefs.length&&u.review.length===6)&&
        !document.querySelector('#cm')"""),errors
    for width in [320,390,1280]:
        p.set_viewport_size(dict(width=width,height=820))
        verify_scenes(p,refs)
        issues=p.evaluate("""()=>{
          const issues=[];
          for(const dark of [true,false]){
            state.dark=dark;theme();
            for(const i of order[3])for(const t of [0,2,3,1]){
              openLesson(i,t);
              if(document.documentElement.scrollWidth>innerWidth||$('main').innerText.includes('undefined'))
                issues.push([dark,i,t]);
              if(t===0&&(!$('.refs a')||!$('.objective')))issues.push(['theory',i]);
              if(t===3&&(!$('#commands')||!$('.lab-hints')))issues.push(['practice',i])
            }
          }
          return issues
        }""")
        assert not issues,(width,issues)
    print('24 experiments, every frame, two resets, cancellation, progress and layout passed.',flush=True)
    print('24 lessons, four tabs, dark and light, 320/390/1280 px passed.',flush=True)
    p.evaluate('openLesson(72)')
    p.focus('[data-tab="2"]')
    p.keyboard.press('Enter')
    p.fill('#answer input','wrong')
    p.keyboard.press('Enter')
    p.wait_for_selector('#verdict .warn')
    p.fill('#answer input','Linux Python')
    p.keyboard.press('Enter')
    p.click('#replay')
    p.wait_for_selector('#demoOutput pre.console')
    assert 'Linux Python' in p.inner_text('#demoOutput')
    p.fill('#reason','Моя версия Python')
    p.click('[data-a=lab]')
    p.click('#initial summary')
    p.wait_for_function("document.querySelector('#initial pre').innerText.includes('/home/learner')")
    p.fill('#commands',"""echo '<img src=x onerror=alert()>'""")
    p.press('#commands','Control+Enter')
    p.wait_for_selector('#tests .result')
    assert '<img' in p.inner_text('#tests') and not p.locator('#tests img').count()
    p.click('[data-run=grade]')
    p.wait_for_selector('#tests .warn')
    assert not p.evaluate('met(index)')
    for j in [0,1,4]:
        p.click(f'[data-pick="{j}"]')
        p.fill('#commands',refs[p.evaluate('activeTask.id')])
        p.click('[data-run=grade]')
        p.wait_for_selector('#tests .result')
        assert p.evaluate('state.passed[activeTask.id]'),p.inner_text('#tests')
    p.reload()
    assert p.evaluate("index===72&&met(72)&&state.done.includes(72)&&state.reason[72]&&state.review[72]")
    p.evaluate('recall(72)')
    p.fill('#recall input','?')
    p.press('#recall input','Enter')
    p.click('#recallMsg [data-jump]')
    assert p.evaluate('activeTask.kind==="debug"')
    p.click('[data-tab="1"]')
    with p.expect_download() as downloaded:
        p.click('a[download]')
    assert downloaded.value.path().read_bytes()==(ROOT/'labs/m4/booking.zip').read_bytes()
    def upload(fixture):
        data=dict(schemaVersion=1,moduleId='m4',environment='local',fixtureVersion=fixture,
                  cases=[dict(id=k,passed=k!='cli',name=k,diagnostic='<img src=x>') for k in ['cli','git','exam','logs']])
        p.set_input_files('#localFile',dict(name='report.json',mimeType='application/json',buffer=json.dumps(data).encode()))
    upload(1)
    p.wait_for_selector('#localResults h3')
    assert '3 из 4' in p.inner_text('#localResults') and not p.locator('#localResults img').count()
    upload(2)
    p.wait_for_function("document.querySelector('#localMessage').textContent.includes('Нужен')")
    p.reload()
    assert '3 из 4' in p.inner_text('#localResults')
    assert p.evaluate("""()=>progressStore.parse(JSON.stringify({version:5,format:'pylab-progress',state})).local.m4.cases.length===4""")
    p.evaluate('openLesson(79)')
    p.click('.credit [data-activity="projects"]')
    assert p.evaluate('work.i===9')
    for j in range(3):
        p.click(f'[data-pick="{j}"]')
        p.fill('#commands',refs[p.evaluate('activeTask.id')])
        p.click('[data-run=grade]')
        p.wait_for_selector('#tests .result')
        assert p.evaluate('state.passed[activeTask.id]'),p.inner_text('#tests')
    assert p.locator('.skill-map .skill-done').count()==3
    p.evaluate('openLesson(95)')
    p.wait_for_selector('.credit [data-activity="exams"]')
    p.click('.credit [data-activity="exams"]')
    assert p.evaluate('work.i===11')
    p.click('[data-submit-all]')
    p.wait_for_selector('#report h2')
    assert p.evaluate('state.scores[11].score===0')
    p.evaluate("""refs=>{for(const t of assessments[11].items)state.solutions[t.id]=refs[t.id];render()}""",refs)
    p.click('[data-submit-all]')
    p.wait_for_selector('#report h2')
    assert p.locator('#report .skill-map .skill-done').count()==5
    assert p.evaluate('state.scores[11].score===5&&state.scores[11].n===2'),p.inner_text('#report')
    assert p.evaluate("""async ()=>{
        const t=activeTask, n=state.scores[11].n;
        const r=await platform.grade(t,'git status',{timeout:1});
        const controller=new AbortController();
        const job=platform.grade(t,'git status',{signal:controller.signal});
        controller.abort();
        return r.status==='unavailable'&&(await job).status==='not_run'&&state.scores[11].n===n
    }""")
    print('UI credit, keyboard, escaped output, ZIP, report, project, 0/5 then 5/5 exam, timeout and cancellation passed.',flush=True)
    assert p.evaluate("""async ()=>{
        for(const i of order[3]){
            const {commands,task}=predictionDemo(lessons[i]);
            const r=await platform.adapters.get(task.runtime).grade(task,commands);
            if(!r.snapshot||r.exitCode!==0)return false
        }
        return true
    }""")
    verify_workers(p,refs)
    assert not errors,errors[:5]


if __name__=='__main__':
    data,refs=compile_course()
    with Server(('127.0.0.1',0),partial(Handler,directory=str(ROOT))) as server,sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        b=pw.chromium.launch(executable_path=shutil.which('chromium'))
        try:
            exercise(b.new_page(),f'http://127.0.0.1:{server.server_port}/',refs)
        finally:
            b.close()
            server.shutdown()
