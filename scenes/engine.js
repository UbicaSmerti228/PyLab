const sceneEngine=(()=>{
  let cleanup;
  function dispose(){cleanup?.();cleanup=null}
  function mount(slot,id){
    dispose();
    const def=experiments.byId.get(id);
    if(!slot||!def)return;
    const root=document.createElement('section');
    root.className='scene';root.dataset.scene=id;root.setAttribute('aria-label',def.title);
    slot.replaceChildren(root);
    root.innerHTML=`<div class="sc-top"><span>${icon('layers',18)} Эксперимент</span><span class="sc-count"></span></div>
      <h3>${esc(def.title)}</h3><p class="sc-goal">${esc(def.objective)}</p>
      <div class="sc-fields"></div>
      <div class="sc-stage"><div class="sc-code" role="group" aria-label="Пример"></div><div class="sc-view"></div></div>
      <p class="sc-caption" aria-live="polite"></p>
      <div class="sc-nav"><button data-scene-back aria-label="Назад на шаг">←</button>
       <input type="range" min="0" step="1" aria-label="Шаг эксперимента">
       <button data-scene-next>Шаг →</button><button data-scene-play>Авто</button>
       <select aria-label="Скорость"><option value="1400">1×</option><option value="2600">½×</option><option value="700">2×</option></select>
       <button data-scene-start>Сначала</button></div>
      <form class="sc-predict"><label><span></span><input autocomplete="off" maxlength="160" placeholder="Твой прогноз"></label>
        <button type="submit" class="primary">Проверить</button></form>
      <p class="sc-feedback" role="status"></p><div class="sc-compare"></div>
      <div class="sc-footer"><small>Без оценки</small><button data-scene-reset>Сбросить всё</button></div>`;
    const get=s=>root.querySelector(s),field=get('.sc-fields'),form=get('form'),status=get('.sc-feedback'),
      slider=get('[type=range]'),play=get('[data-scene-play]'),speed=get('.sc-nav select'),
      code=get('.sc-code'),renderParts=sceneRenderer(get('.sc-view')),compare=get('.sc-compare');
    let values=[...def.defaults],pos=0,model,timer,controller,prior,ready=false;
    const controls=def.inputs.map((f,i)=>{
      const label=document.createElement('label');
      label.textContent=f.label;
      const input=document.createElement(f.choices?'select':'input');
      input.dataset.sceneField=i;
      if(f.choices)f.choices.forEach((v,k)=>input.add(new Option(String(v)===''?'Пусто':String(v),k)));
      else for(const key of ['type','min','max','step','maxLength'])if(f[key]!=null)input[key]=f[key];
      label.append(input);field.append(label);
      input.onchange=()=>{
        if(!input.checkValidity()||f.type==='number'&&!input.value){
          input.reportValidity();restoreInputs();return;
        }
        values[i]=f.choices?f.choices[input.selectedIndex]:f.type==='number'?+input.value:input.value;
        def.sync?.(values,i);restoreInputs();reset();
      };
      return input;
    });
    function restoreInputs(){
      controls.forEach((c,i)=>{
        const options=def.inputs[i].choices;
        if(options)c.selectedIndex=options.indexOf(values[i]);else c.value=values[i];
      });
    }
    function stop(){clearInterval(timer);timer=null;play.textContent='Авто'}
    function paint(n){
      pos=Math.min(model.frames.length-1,Math.max(0,n));
      const f=model.frames[pos],end=pos===model.frames.length-1;
      if(end)stop();
      slider.max=model.frames.length-1;slider.value=pos;
      get('.sc-count').textContent=`Шаг ${pos} / ${slider.max}`;
      for(const [i,row] of [...code.children].entries()){
        row.className=f.line===i+1?'sc-current':model.frames.slice(0,pos).some(x=>x.line===i+1)?'sc-done':'';
        const line=model.code.split('\n')[i],token=f.line===i+1?f.focus:null;
        const txt=row.lastChild;
        txt.textContent=line;
        if(token&&line.includes(token)){
          const mark=document.createElement('mark'),offset=line.indexOf(token);
          mark.textContent=token;
          txt.replaceChildren(line.slice(0,offset),mark,line.slice(offset+token.length));
        }
        row.firstChild.textContent=f.line===i+1?'▶':i+1;
      }
      get('.sc-caption').textContent=f.caption;
      renderParts(f.parts);
      compare.replaceChildren();
      if(end){
        const label=values.join(' · ');
        if(prior&&prior.label!==label){
          const p=document.createElement('p');
          p.textContent=`Раньше · ${prior.label} → ${prior.answer}`;
          compare.append(p);
        }
        const p=document.createElement('p');p.textContent='Результат · '+model.answer;compare.append(p);
        prior={label,answer:model.answer};
      }
    }
    function reset(){
      stop();controller?.abort();controller=null;
      ready=false;status.textContent='';status.className='sc-feedback';
      model=def.build(...values);
      code.replaceChildren();
      for(const line of model.code.split('\n')){
        const row=document.createElement('div'),num=document.createElement('span'),txt=document.createElement('code');
        txt.textContent=line;row.append(num,txt);code.append(row);
      }
      const input=document.createElement(model.options.length?'select':'input');
      if(model.options.length){
        input.add(new Option('Выбери ответ',''));
        for(const v of model.options)input.add(new Option(v,v));
      }else{input.placeholder='Твой прогноз';input.autocomplete='off';input.maxLength=160}
      input.required=true;input.dataset.sceneAnswer='';
      get('form label span').textContent=model.question;
      get('form label').lastElementChild.replaceWith(input);
      for(const field of root.querySelectorAll('.sc-nav button,.sc-nav input,.sc-predict button'))field.disabled=!!model.invalid;
      form.hidden=!!model.invalid;
      paint(0);
    }
    async function go(target,auto=false,verify=false){
      stop();
      if(model.load&&!ready){
        controller?.abort();
        const job=controller=new AbortController();
        get('.sc-caption').textContent='Готовим отдельную учебную среду…';
        try{
          const data=await model.load(job.signal);
          if(job.signal.aborted||!root.isConnected)return;
          Object.assign(model,data);ready=true;
        }catch{
          if(!job.signal.aborted)get('.sc-caption').textContent='Среда недоступна. Повтори запуск. Результаты курса не изменились.';
          return;
        }
      }
      if(verify){
        const answer=get('[data-scene-answer]').value;
        const ok=answer.trim()===model.answer.trim();
        status.className='sc-feedback '+(ok?'sc-right':'sc-wrong');
        status.textContent=(ok?'Верно. ':'Попробуй ещё раз. ')+model.why;
        if(!ok)return;
      }
      paint(target);
      if(auto&&pos<model.frames.length-1){
        play.textContent='Пауза';
        timer=setInterval(()=>paint(pos+1),+speed.value);
      }
    }
    get('[data-scene-back]').onclick=()=>go(pos-1);
    get('[data-scene-next]').onclick=()=>go(pos+1);
    get('[data-scene-start]').onclick=()=>{reset()};
    get('[data-scene-reset]').onclick=()=>{values=[...def.defaults];prior=null;restoreInputs();reset()};
    play.onclick=()=>timer?stop():go(pos===model.frames.length-1?0:pos,true);
    speed.onchange=()=>{if(timer)go(pos,true)};
    slider.oninput=()=>go(+slider.value);
    form.onsubmit=e=>{e.preventDefault();e.stopPropagation();go(1,false,true)};
    cleanup=()=>{stop();controller?.abort();root.remove()};
    restoreInputs();reset();
  }
  return {mount,dispose};
})();
