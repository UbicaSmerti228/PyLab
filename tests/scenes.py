"""Real Chromium coverage of the scene lifecycle, responsive layout and progress isolation."""
import json,sys,os
from pathlib import Path
from browser import ROOT,Handler,Server,partial,threading,shutil,sync_playwright

def exercise(p,url,group):
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('response',lambda r: errors.append(r.url) if r.status>=400 else None)
    p.goto(url)
    p.set_default_timeout(12000)
    p.evaluate("document.fonts.ready")
    ids=p.evaluate("""group=>platform.catalog.filter(m=>!group||m.moduleId===group)
      .flatMap(m=>m.lessons.map(l=>l.lessonId)).filter(id=>group!=='demo'||experiments.byId.has(id))""",group if group!='demo' else '')
    if group=='demo':ids=['python.34','python.17','m4.l14']
    assert p.evaluate("platform.tasks.size===598&&sequence.length===96")
    assert len(ids)=={'demo':3,'m1':24,'m2':30,'m3':18,'m4':24,'':96}[group]
    results=[]
    for width in [320,390,1280]:
        p.set_viewport_size(dict(width=width,height=820))
        result=p.evaluate("""ids=>{
          const issues=[];
          const key=()=>localStorage.getItem('pylab-v5');
          for(const dark of [true,false]){
            state.dark=dark;theme();
            for(const id of ids){
              const def=experiments.byId.get(id);
              if(!def){issues.push([id,'absent']);continue}
              const i=sequence[platform.catalog.flatMap(m=>m.lessons).findIndex(u=>u.lessonId===id)];
              openLesson(i);
              const scene=document.querySelector('.scene'),saved=key();
              if(!scene||scene.dataset.scene!==id||document.querySelectorAll('.scene').length!==1)throw Error(id);
              const q=s=>scene.querySelector(s), slider=q('[type=range]');
              const seek=n=>{slider.value=n;slider.dispatchEvent(new Event('input',{bubbles:true}))};
              if(!id.startsWith('m4.'))seek(slider.max);
              if(!q('.sc-view').innerText.trim()||!q('.sc-code').innerText.trim()||
                document.documentElement.scrollWidth>innerWidth+1||scene.scrollWidth>scene.clientWidth+1)
                  issues.push([id,'layout',dark,innerWidth,scene.scrollWidth,scene.clientWidth]);
              for(const b of scene.querySelectorAll('button,input,select')){
                 if(b.offsetWidth<44||b.offsetHeight<44)issues.push([id,'size',b.outerHTML.slice(0,55)]);
              }
              if(!id.startsWith('m4.')){
                const final=q('.sc-view').textContent;
                q('[data-scene-back]').click();q('[data-scene-next]').click();
                if(final!==q('.sc-view').textContent)issues.push([id,'back']);
              }
              q('[data-scene-reset]').click();
              if(saved!==key()||slider.value!=='0')issues.push([id,'progress']);
            }
          }
          return issues
        }""",ids)
        assert not result,(width,len(result),result[:8])
        print(group,width,len(ids)*2,'layouts passed',flush=True)
    for id in ids:
        result=p.evaluate("""async id=>{
          const def=experiments.byId.get(id);
          openLesson(sequence[platform.catalog.flatMap(m=>m.lessons).findIndex(u=>u.lessonId===id)]);
          const scene=document.querySelector('.scene'),q=s=>scene.querySelector(s);
          const saved=localStorage.getItem('pylab-v5'),answers=[];
          for(let pass=0;pass<2;pass++){
            const data=def.defaults.slice();
            if(pass){
              const field=q('[data-scene-field="0"]'),c=def.inputs[0];
              if(c.choices){field.selectedIndex=1;data[0]=c.choices[1]}
              else {data[0]=c.type==='number'?(c.value===c.min?c.max:c.min):' ';field.value=data[0]}
              field.dispatchEvent(new Event('change'));def.sync?.(data,0);
            }
            const m=def.build(...data);
            if(m.load)Object.assign(m,await m.load(new AbortController().signal));
            const input=q('[data-scene-answer]'),slider=q('[type=range]');
            const submit=async value=>{
              input.value=value;q('form').requestSubmit();
              for(let j=0;j<400&&!q('.sc-feedback').textContent;j++)await new Promise(r=>setTimeout(r,25));
            };
            await submit(m.options.find(x=>x!==m.answer)??'wrong');
            if(!q('.sc-wrong')||slider.value!=='0')throw Error(id+' wrong');
            await submit(m.answer);
            if(!q('.sc-right')||slider.value!=='1')throw Error(id+' correct '+m.answer);
            slider.value=slider.max;slider.dispatchEvent(new Event('input'));
            if(!q('.sc-compare').textContent||document.documentElement.scrollWidth>innerWidth+1)throw Error(id+' final');
            answers.push(q('.sc-view').textContent);
            q('[data-scene-start]').click();
          }
          q('[data-scene-reset]').click();
          if(saved!==localStorage.getItem('pylab-v5'))throw Error(id+' storage');
          if(answers[0]===answers[1])throw Error(id+' identical fixtures');
          return [id,def.sceneId]
        }""",id)
        results.append(result)
    print(len(results),'double runs, feedback and progress passed',flush=True)
    p.set_viewport_size(dict(width=390,height=844))
    for sample in [ids[0],ids[len(ids)//2],ids[-1]]:
        p.evaluate("id=>openLesson(sequence[platform.catalog.flatMap(m=>m.lessons).findIndex(u=>u.lessonId===id)])",sample)
        p.focus('[data-scene-next]');p.keyboard.press('Enter')
        p.wait_for_function("document.querySelector('.sc-nav input').value==='1'")
        assert p.evaluate("document.activeElement.hasAttribute('data-scene-next')")
        p.click('[data-scene-play]')
        p.evaluate("openLesson(index,2)")
        assert not p.locator('.scene').count()
    if group in ('m3',''):
        for width in [320,1280]:
            p.set_viewport_size(dict(width=width,height=820))
            assert p.evaluate("""()=>{
              history.replaceState(null,'','#projects');
              let count=0;
              projects.forEach((v,i)=>{
                const id='project.'+v.id;
                if(!experiments.byId.has(id))return;
                work={i,j:0};render();
                const scene=document.querySelector('.scene'),saved=localStorage.getItem('pylab-v5');
                if(!scene||scene.dataset.scene!==id)throw Error(id);
                const range=scene.querySelector('[type=range]');
                range.value=range.max;range.dispatchEvent(new Event('input'));
                if(!scene.querySelector('.sc-compare').textContent||scene.scrollWidth>scene.clientWidth+1||
                  saved!==localStorage.getItem('pylab-v5'))throw Error(id);
                count++;
              });
              return count
            }""")==6
        print('6 project experiments at two widths')
    assert not errors,errors[:8]
    print('keyboard, lifecycle, no errors',flush=True)
    if os.getenv('RESULTS'):Path(os.environ['RESULTS']).write_text(json.dumps(results))

if __name__=='__main__':
    with Server(('127.0.0.1',0),partial(Handler,directory=str(ROOT))) as server,sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        b=pw.chromium.launch(executable_path=shutil.which('chromium'))
        try:exercise(b.new_page(reduced_motion='reduce'),f'http://127.0.0.1:{server.server_port}/',sys.argv[1] if len(sys.argv)>1 else '')
        finally:b.close();server.shutdown()
