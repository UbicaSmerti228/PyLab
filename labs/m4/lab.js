const systemsLab = (() => {
  let pending;
  function cancel(){
    if(!pending)return;
    pending.abort();pending=null;
    const message=document.querySelector('#abortLab')?.parentElement;
    if(message)message.remove();
  }
  function grade(task,commands,{signal,timeout=12000}={}) {
    const start=performance.now();
    return new Promise(resolve=>{
      let worker,timer,settled=false;
      function finish(result){
        if(settled)return;
        settled=true;
        clearTimeout(timer);
        worker?.terminate();
        signal?.removeEventListener('abort',abort);
        const report=platform.report({...result,durationMs:performance.now()-start});
        resolve({...report,output:result.output,snapshot:result.snapshot,exitCode:result.exitCode});
      }
      const abort=()=>finish({status:'not_run',diagnostic:'Запуск остановлен. Команды сохранены.'});
      const unavailable=()=>finish({status:'unavailable',diagnostic:'Тренажёр недоступен. Обнови страницу и повтори запуск. Попытка не засчитана.'});
      if(signal?.aborted)return abort();
      signal?.addEventListener('abort',abort);
      try {
        worker=new Worker('labs/m4/worker.js'+releaseQuery);
        worker.onerror=unavailable;
        worker.onmessage=({data})=>Array.isArray(data?.cases)?finish(data):unavailable();
        timer=setTimeout(()=>finish({status:'unavailable',diagnostic:'Превышено время запуска. Сократи сценарий и повтори попытку.'}),timeout);
        worker.postMessage({task,commands});
      } catch { unavailable() }
    })
  }
  const caseNames={logs:'Отчёт по журналу',cli:'Booking CLI',git:'Релиз из двух клонов',exam:'Исправление из чистого клона'};
  function validateLocal(v){
    return v?.schemaVersion===1&&v.moduleId==='m4'&&v.fixtureVersion===1&&v.environment==='local'&&
      Array.isArray(v.cases)&&v.cases.length===4&&Object.keys(caseNames).every(id=>v.cases.some(c=>c?.id===id&&
        typeof c.passed==='boolean'&&typeof c.diagnostic==='string'&&c.diagnostic.length<=1200));
  }
  function localReport(){
    const saved=state.local.m4;
    if(!saved)return '<p class="muted">Отчёт ещё не загружен.</p>';
    const r=platform.report({environment:'local',cases:saved.cases,status:saved.cases.every(c=>c.passed)?'local_verified':'failed'});
    return '<h3>Локальная самопроверка · '+r.passed+' из 4</h3>'+results(r);
  }
  function local(){
    return `<section class="systems"><h2>Задание на компьютере</h2><p class="prompt">${esc(l.local)}</p>
      <h3>Комплект Booking CLI</h3>
      <p>Один архив на весь модуль. Внутри есть журнал событий, проект Python, скрипт для создания учебных репозиториев и проверка работы.</p>
      <a class="primary" download href="labs/m4/booking.zip${releaseQuery}">${icon('layers')} Скачать комплект ZIP</a>
      <ol><li>Распакуй архив один раз и открой README.md в папке pylab-m4. Выбери инструкцию для Windows с WSL2, Linux или macOS.</li>
      <li>Выполняй задания A, B и C по мере прохождения модуля. В файле PILOT.md есть добровольная проверка навыков через неделю.</li>
      <li>В терминале из папки pylab-m4 выполни команду ниже. Проверка запускает твой код на компьютере. Используй только знакомые файлы.</li></ol>
      <pre class="console">python3 pylab-check &gt; report.json</pre>
      <h3>Результаты на этом устройстве</h3>
      <p>Выбери report.json для самопроверки. Сайт читает только выбранный файл в браузере. Отчёт не подтверждает авторство и не меняет зачёты тренажёра.</p>
      <button class="secondary" id="importLocal">Выбрать отчёт JSON</button>
      <input id="localFile" hidden type="file" accept=".json">
      <p role="status" id="localMessage"></p><div id="localResults">${localReport()}</div></section>`
  }
  async function importLocal(e){
    const file=e.target.files[0], msg=$('#localMessage');
    if(!file)return;
    e.target.value='';
    try{
      if(file.size>32768)throw Error();
      const data=JSON.parse(await file.text());
      if(!msg.isConnected)return;
      if(!validateLocal(data))throw Error();
      state.local.m4={environment:'local',schemaVersion:1,moduleId:'m4',fixtureVersion:1,
        cases:data.cases.map(({id,passed,diagnostic})=>({id,passed,diagnostic,name:caseNames[id]}))};
      save();$('#localResults').innerHTML=localReport();msg.textContent='Отчёт прочитан.';
    }catch{msg.textContent='Нужен отчёт pylab-check из комплекта модуля 4. Прежний результат сохранён.'}
  }
  const labels=[['book','Теория',0],['task','Прогноз',2],['terminal','Практика',3],['layers','Локально',1]];
  function theory(){
    const sources=l.sourceRefs.map(k=>systemsModule.sources[k]);
    return `<section class="objective">${icon('task',26)}<strong>Цель урока</strong><p>${esc(l.goal)}</p>${dependencies(l)}</section>
      <div class="systems"><h2>Как это работает</h2>${l.theory.map(t=>`<p>${esc(t)}</p>`).join('')}
      ${l.examples.map((e,j)=>`<h3>Пример ${j+1}</h3><pre class="console">${esc(e.code)}</pre><p>${esc(e.explain)}</p>`).join('')}
      <div data-scene-slot></div>
      <section class="result warn"><h3>${icon('bulb')} Где легко ошибиться</h3><p>${esc(l.trap)}</p></section>
      <h2>В проекте</h2><p>${esc(l.product)}</p>
      <details class="refs"><summary>Источники и дополнительная практика</summary>
      ${sources.map(s=>`<p><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)} ↗</a><br>${esc(s.practice)}</p>`).join('')}</details>
      <div class="actions">${action('task','Сделать прогноз')}</div></div>`
  }
  function predict(){
    return `<div class="systems"><h2>Предскажи результат</h2><p class="prompt">${esc(l.predict.question)}</p>
      <form id="answer"><label>Короткий ответ<input required autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="400" value="${esc(state.answers[index]?.[0]||'')}"></label>
      <div class="actions"><button type="submit" class="primary">Проверить</button></div></form>
      <div id="verdict" aria-live="polite">${state.answers[index]?success():''}</div></div>`
  }
  function challenge(a){
    const exam=route()==='exams', git=a.runtime==='git';
    return `<div class="systems"><h2>${esc(a.stageTitle||a.name)}</h2><p class="prompt">${esc(a.desc)}</p>
      <details><summary>Команды и ограничения</summary><p class="prompt">${esc(systemsModule.guides[a.runtime])}</p></details>
      <div class="lab-environment">${icon('terminal',19)}${git?'Git в памяти · учебная оболочка без сети':'Симулятор shell · учебная файловая система'}</div>
      <p class="muted">При каждом запуске тренажёр восстанавливает исходное состояние. Пиши по одной команде на строку. Не вводи пароли или ключи.</p>
      <details id="initial"><summary>Исходное состояние</summary><pre class="console"></pre></details>
      <label for="commands">Команды</label>
      <textarea id="commands" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" maxlength="${git?16000:12000}" rows="5"
        placeholder="${git?'git status':'pwd'}">${esc(state.solutions[a.id]??a.starter??'')}</textarea>
      <div class="actions"><button class="${exam?'primary':'secondary'}" data-run="try">${icon('play',17)} Запустить</button>
      ${exam?'':'<button class="primary" data-run="grade">Проверить</button>'}
      <button class="secondary" data-restore="1">Сбросить</button></div>
      <small>Ctrl + Enter · запуск без зачёта</small>
      <div id="tests" aria-live="polite"></div><div id="advance"></div>
      ${exam?'':`<div class="lab-hints">${a.hints.map((h,j)=>`<details><summary>${['Направление','Как проверить','Каркас'][j]}</summary><p class="prompt">${esc(h)}</p></details>`).join('')}</div>`}
      <div id="past">${historyView(a)}</div></div>`
  }
  function practice(){
    const arr=[...l.items,...l.debug];
    activeTask=arr[state.picks[index]||0];
    return `<div class="row"><strong>Практика</strong><small id="solved">Задач · ${countPassed(l.items)}/4</small></div>
      ${taskPicker(arr,activeTask.id)}<p class="label">${l.must.includes(activeTask.id)?'Обязательно для зачёта':'Дополнительная тренировка'}</p>${challenge(activeTask)}`
  }
  function evidence(i){
    const projectsDone=projects.filter(p=>p.module===3&&countPassed(stages(p))===3).length;
    return `<details><summary>Защита проекта · самооценка</summary><p>Браузерные проекты · ${projectsDone} из 3. Объясни свой diff и воспроизведи ошибку с точкой останова. Предложи граничный тест. Покажи результат напарнику или сравни его с критериями README.</p>
      ${localReport()}<button class="secondary" data-lesson="${i}" data-mode="1">Локальный практикум</button>
      <p class="muted">Баллы относятся только к задачам в браузере. Экзамен открыт для самостоятельной практики и не даёт сертификата.</p></details>`
  }
  const milestones={
    p08:['Рабочее дерево','Журналы и фильтры','Сводка и права'],
    p16:['CLI, окружение и инструкция','История изменений','Основная ветка'],
    p24:['Два клона и origin','Слияние и конфликт','Проверка и выпуск'],
    a08:['Пути','Потоки','Права','Процессы'],
    a16:['Индекс','Коммиты','Ветки','Слияние'],
    a24:['Чистый клон','Границы','Конфликт','Состав коммита','Выпуск']
  };
  function skillMap(items,project,reports){
    const labels=milestones[items[0].id.split('.')[1]];
    return `<section class="skill-map" aria-label="Карта навыков">
      <strong>${project?'Этапы проекта в браузере':reports?'Разбор по навыкам':'Что проверяется'}</strong>
      <ol>${items.map((task,j)=>{
        const done=project?state.passed[task.id]:reports?.[j].status==='passed';
        return `<li class="${done?'skill-done':''}">${labels[j]}${done?' · ✓ зачтено':reports?' · повторить':''}</li>`
      }).join('')}</ol></section>`
  }
  function workView(proj){
    const group=(proj?projects:assessments)[work.i], arr=proj?stages(group):group.items;
    const i=activeTask.lesson;
    return `<button class="secondary" data-back="1">К списку работ</button>
      <h2>${esc(group.title||group.name)}</h2><p>${esc(group.summary)}</p>
      ${proj?'':'<p id="score" class="muted">'+scoreText(work.i)+'</p>'}
      ${!proj&&group.end===order[3].at(-1)?evidence(i):''}
      ${skillMap(arr,proj)}${taskPicker(arr,activeTask.id)}${challenge(activeTask)}
      ${proj?`<h3>Защита проекта · самооценка</h3><p>Объясни решение и предложи граничный тест. Сравни результат с локальной версией.</p>
        <textarea id="projectNotes" aria-label="Разбор проекта" maxlength="3000">${esc(state.projectNotes[group.id]||'')}</textarea>
        <div class="actions"><button class="secondary" data-lesson="${i}" data-mode="1">К локальной части</button></div>`:
        `<div class="actions">${work.j+1<arr.length?`<button class="secondary" data-pick="${work.j+1}">Следующая задача</button>`:''}
        <button class="primary" data-submit-all="1">Сдать всю работу</button></div><div id="report" aria-live="polite"></div>`}`
  }
  function scoreText(i){
    const s=state.scores[i];
    return s?`Попыток · ${s.n}　 Лучший результат · ${s.best}/${assessments[i].items.length}`:'Пробный запуск показывает состояние. Для оценки сдай всю работу.'
  }
  function results(r){
    return r.cases.map(c=>`<div class="lab-check">${icon(c.passed?'check':'x',18)}<div><strong>${esc(c.name)}</strong> · ${c.passed?'зачтено':'доработать'}${c.passed?'':`<p>${esc(c.diagnostic)}</p>`}</div></div>`).join('')
  }
  function start(dest){
    cancel();
    pending=new AbortController();
    dest.innerHTML='<div class="actions">Выполнение… <button class="secondary" id="abortLab">Остановить</button></div>';
    dest.querySelector('#abortLab').onclick=()=>pending?.abort();
    return pending.signal;
  }
  function record(a,r){
    const ok=r.status==='passed';
    logAttempt(a,ok?'Зачтено':'Доработать',performance.now()-r.durationMs);
    track(a.lesson,ok);if(ok)schedule(a.lesson);
    return ok;
  }
  async function run(mode){
    const a=activeTask, initial=mode==='initial', dest=initial?$('#initial pre'):$('#tests');
    const text=initial?'':$('#commands').value;
    if(mode==='grade'&&!text.trim()){dest.textContent='Сначала введи команды.';return}
    if(mode==='grade')$('#advance').textContent='';
    const signal=start(dest), r=await platform.grade(a,text,{signal});
    if(!dest.isConnected||pending?.signal!==signal)return;
    pending=null;
    if(!r.total){
      dest.textContent=r.diagnostic;
      if(initial)dest.dataset.retry='true';
      return
    }
    if(initial){dest.textContent=r.snapshot;delete dest.dataset.retry;return}
    const submit=mode==='grade', ok=r.status==='passed';
    if(submit){
      record(a,r);
      if(ok){
        state.passed[a.id]=true;recount();updateSide();
        const learn=route()==='learn', arr=learn?[...l.items,...l.debug]:stages(projects[work.i]);
        $('.picker').outerHTML=taskPicker(arr,a.id);
        if(!learn) $('.skill-map').outerHTML=skillMap(arr,true);
        if(learn){
          $('#solved').textContent='Задач · '+countPassed(l.items)+'/4';
          $('.credit').outerHTML=credit(index);
        }
        $('#advance').innerHTML=advance(a);
      }
      save();$('#past').innerHTML=historyView(a);
    }
    dest.innerHTML=`<section class="result ${submit&&!ok?'warn':''}"><h3>${submit?'Пройдено проверок · '+r.passed+' из '+r.total:'Пробный запуск'}</h3>
      <small>Код выхода · ${r.exitCode}　 ${r.durationMs} мс</small>
      <pre class="console">${esc(r.output||'Нет вывода')}</pre>
      ${submit?results(r):''}
      <details ${submit?'':'open'}><summary>Состояние после запуска</summary><pre class="console">${esc(r.snapshot)}</pre></details></section>`;
    dest.scrollIntoView({block:'nearest'});
  }
  async function submitAll(){
    const {i}=work, items=assessments[i].items, dest=$('#report'), signal=start(dest);
    const reports=[];
    for(const a of items){
      const commands=state.solutions[a.id]??a.starter??'';
      const r=await platform.grade(a,commands,{signal});
      if(!dest.isConnected||pending?.signal!==signal)return;
      if(!r.total){dest.textContent=r.diagnostic;pending=null;return}
      reports.push(r);
    }
    pending=null;
    const score=reports.filter((r,j)=>record(items[j],r)).length;
    const last=state.scores[i];
    state.scores[i]={n:(last?.n||0)+1,best:Math.max(last?.best||0,score),score};save();
    $('#score').textContent=scoreText(i);
    $('#past').innerHTML=historyView(activeTask);
    dest.innerHTML=`<h2>Результат · ${score} из ${items.length}</h2>`+skillMap(items,false,reports)+reports.map((r,j)=>
      `<section class="result ${r.status==='passed'?'':'warn'}"><h3>${j+1}. ${esc(items[j].name)} · ${r.passed}/${r.total}</h3>
        ${results(r)}<button class="secondary" data-pick="${j}">К задаче</button></section>`).join('');
    dest.scrollIntoView({block:'start'});
  }
  document.addEventListener('click',async e=>{
    const button=e.target.closest('#replay');if(!button)return;
    const dest=$('#demoOutput'), demo=predictionDemo(l);
    const signal=start(dest);
    const r=await grade(demo.task,demo.commands,{signal});
    if(!dest.isConnected||pending?.signal!==signal)return;
    pending=null;
    if(!r.snapshot){dest.textContent=r.diagnostic;return}
    dest.innerHTML=`<pre class="console">${esc(r.output)}</pre>
      <details><summary>Состояние после запуска</summary><pre class="console">${esc(r.snapshot)}</pre></details>`;
  });
  function mount(){
    if($('#importLocal')){
      $('#importLocal').onclick=()=>$('#localFile').click();
      $('#localFile').onchange=importLocal;
    }
    const input=$('#commands');if(!input)return;
    input.oninput=()=>{
      cancel();state.solutions[activeTask.id]=input.value;save();
      for(const node of document.querySelectorAll('#tests,#advance,#report'))node.textContent='';
    };
    input.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();run('try')}};
    $('#initial').ontoggle=e=>{if(e.target.open&&(!$('#initial pre').textContent||$('#initial pre').dataset.retry))run('initial')};
    for(const b of document.querySelectorAll('[data-run]'))b.onclick=()=>run(b.dataset.run);
  }
  const adapter={grade,labels,views:[theory,local,predict,practice],workView,submitAll};
  platform.register('shell',adapter);
  platform.register('git',adapter);
  platform.register('m4',{validateLocal});
  return {mount,cancel};
})();
