// CPython via Pyodide. Each worker handles one run or one group of tests.
const releaseQuery=new URL(document.currentScript.src).search;
const workerUrl='python-worker.js'+releaseQuery;
const display=v=>typeof v==='boolean'?(v?'True':'False'):String(v);
let activeRun=null, cm=null;
let spare=null;
function preparePython(){
 if(spare||activeRun||document.hidden)return;
 try{
  const w=new Worker(workerUrl);
  const slot={w,ready:false};spare=slot;
  function release(){if(spare===slot){spare=null;w.terminate()}}
  slot.timer=setTimeout(release,90000);
  w.onmessage=e=>{if(e.data?.ready)slot.ready=true;else release()};
  w.onerror=release;
 }catch{}
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&spare){clearTimeout(spare.timer);spare.w.terminate();spare=null}
});
function cancelPython(silent=false){activeRun?.cancel(silent)}
function interpret(jobs,target){
 cancelPython(true);
 return new Promise(resolve=>{
  let worker,timer,settled=false;
  target.hidden=false;
  target.innerHTML=`<div class="row py-status"><span>Загружаю Python…</span><button class="stop" data-a="stop">Остановить</button></div>`;
  function finish(data,message){
   if(settled)return;
   settled=true;clearTimeout(timer);worker?.terminate();activeRun=null;
   if(message)target.innerHTML=`<div class="feedback">${esc(message)}</div>`;
   else target.innerHTML='';
   if(data)preparePython();
   resolve(data)
  }
  activeRun={cancel:silent=>finish(null,silent?'':'Выполнение остановлено. Код сохранён в редакторе.')};
  try{
   const warm=spare;spare=null;
   if(warm)clearTimeout(warm.timer);
   worker=warm?.w??new Worker(workerUrl);
   timer=setTimeout(()=>finish(null,'Python не загрузился за 90 секунд. Проверь интернет и повтори запуск.'),90000);
   worker.onerror=()=>finish(null,'Среда Python не загрузилась. Обнови страницу и повтори запуск.');
   worker.onmessage=({data})=>{
    if(data?.ready){
     clearTimeout(timer);
     target.querySelector('span').textContent=jobs.length>1?'Проверяю решение…':'Программа выполняется…';
     timer=setTimeout(()=>finish(null,'Прошло 12 секунд. Выполнение остановлено. Проверь, меняется ли условие в цикле.'),12000);
     worker.postMessage(jobs)
    }else if(data?.failure)finish(null,String(data.failure));
    else if(Array.isArray(data?.results)&&data.results.length===jobs.length)finish(data.results)
   }
   if(warm?.ready)worker.onmessage({data:{ready:true}});
  }catch{finish(null,'В этом браузере не удалось создать рабочий поток Python.')}
 })
}
function errorHelp(s){
 const tips={MemoryError:'Уменьши размер коллекций. Память Python ограничена 128 МиБ.',ImportError:'В учебной среде недоступны сетевые и системные интерфейсы.',OverflowError:'Число слишком велико для операции.',RecursionError:'Проверь базовый случай и уменьшается ли аргумент.',AttributeError:'Проверь тип объекта и имя метода.',UnboundLocalError:'Присвой переменной начальное значение внутри функции.',SyntaxError:'Проверь скобки, кавычки и двоеточия.',IndentationError:'Проверь отступы внутри блока.',NameError:'Проверь имя и место присваивания переменной.',IndexError:'Индексы списка начинаются с нуля. Последний индекс равен длине минус один.',KeyError:'Такого ключа нет в словаре. Проверь ключ или используй get().',TypeError:'Проверь типы значений в этой операции.',ValueError:'Значение не подходит для этой операции.',ZeroDivisionError:'Делитель оказался нулём.',EOFError:'Добавь по одной строке в поле ввода для каждого вызова input().',ModuleNotFoundError:'Этот модуль отсутствует в браузерной сборке Python.'};
 const msg=tips[s.trim().split('\n').pop().split(':')[0]];
 return `<div class="pyerror"><strong>${esc(msg||'Python сообщил об ошибке')}</strong><pre>${esc(s)}</pre></div>`
}
const defaultCode='from statistics import mean\n\nlevels = [72, 81, 90, 77]\nprint("Средняя громкость:", mean(levels))\n';
function shellPage(){
 return `<div class="playtitle"><h1>Редактор Python</h1><span>CPython 3.12.7</span></div>
 <p>Пиши и запускай программы прямо в браузере. Для запуска с клавиатуры нажми Ctrl + Enter.</p>
 <div class="actions shelltools"><button class="secondary" data-a="new">Новый файл</button><button class="secondary" data-a="load">Открыть .py</button><button class="secondary" data-a="download">Скачать .py</button><input id="upload" type="file" accept=".py,.txt" hidden></div>
 <div class="codebox"><div class="codehead"><span>${py}main.py</span><div><button class="icon" data-a="copy" aria-label="Копировать код">${icon('copy',18)}</button><button class="lime" data-a="run">${icon('play',15,true)}Запустить</button></div></div><div id="cm"></div>${indentBar()}</div>
 ${inputArea('shell',true)}
 <section class="console"><div class="row"><h3>${icon('terminal')}Консоль</h3><button data-a="clear">Очистить</button></div><div id="output" aria-live="polite"><small>Здесь появится результат.</small></div></section>
 <details><summary>Как работает Python в браузере?</summary><p>Pyodide загружает CPython и стандартную библиотеку при первом запуске (около 14 МБ). Программа каждый раз запускается заново. Для ввода через input() заполни поле заранее. Поддерживаются функции, классы, импорты и работа с временными файлами. Установки через pip, системных процессов и доступа к диску компьютера здесь нет.</p><p>Память WebAssembly ограничена 128 МиБ. Сетевые возможности и прямой импорт js отключены. Лимит выполнения — 12 секунд, вывода — 65 536 символов. Запускай только знакомый код. Черновик сохраняется в этом браузере.</p></details>`
}
function indentBar(){return `<div class="indentbar">${['    ',':','(',')','[',']','=','"','_'].map((x,i)=>`<button data-insert="${i}">${i?x:'Отступ'}</button>`).join('')}</div>`}
function inputArea(k,visible=false){
 return `<details class="stdin" ${visible||state.inputs[k]?'open':''}><summary>Ввод для input()</summary><textarea id="stdin" aria-label="Ввод для input()" rows="2" maxlength="16000" placeholder="По одному значению на строку">${esc(state.inputs[k]??(k==='demo'?l.demo:k==='shell'?'':l.traceInput)??'')}</textarea></details>`
}
function mountEditor(){
 const box=$('#cm');if(!box)return;preparePython();
 const labMode=!!$('#tests'),free=route()==='shell';
 const project=labMode&&route()==='projects'?projects[work.i]:null;
 const seed=project?(activeTask.seed??(work.j===2?[project.extra[0].id]:[])):[];
 const prior=seed.map(id=>state.solutions[id]).filter(Boolean).join('\n\n');
 const initial=free?state.script??defaultCode:labMode?state.solutions[activeTask.id]??activeTask.starter??prior??'':state.draft[index]??l.trace;
 if(seed.length&&initial&&state.solutions[activeTask.id]===undefined){state.solutions[activeTask.id]=initial;save()}
 cm=makeEditor(box,initial,v=>{
  cancelPython(true);
  if(free)state.script=v;
  else if(labMode){state.solutions[activeTask.id]=v;$('#tests').innerHTML='';if($('#report'))$('#report').innerHTML=''}
  else{state.draft[index]=v;$('#output').hidden=true}
  save()
 },()=>labMode?test():execute(0),!free)
}
function printResult(out,r){
 out.innerHTML=`<small>${r.error?'Ошибка':'Вывод'}</small><pre>${esc(r.text||(r.error?'':'Нет вывода'))}</pre>${r.error?errorHelp(r.error):''}`
}
let tracedText='';
function showStep(move){
 step=Math.min(historySteps.length,Math.max(1,step+move));
 const snap=historySteps[step-1],previous=historySteps[step-1-move];
 $('#cm').hidden=true;$('.indentbar').hidden=true;$('#traced').hidden=false;
 $('#traced').querySelector('.highlight')?.classList.remove('highlight');
 let active=$('#traced [data-l="'+snap.line+'"]');active?.classList.add('highlight');
 if(active)$('#traced').scrollTop=active.offsetTop-45;
 btn('step').textContent=step===historySteps.length?'Сначала':'Ещё шаг';btn('prev').hidden=btn('edit').hidden=false;btn('prev').disabled=step<=1;
 $('#memory').innerHTML=`<section class="result"><h3>Шаг ${step} из ${historySteps.length} · строка ${esc(snap.line)}</h3><p class="scope">${esc((snap.stack||[]).map(x=>x==='<module>'?'main.py':x+'()').join(' / '))}</p><div class="chips">${Object.entries(snap.vars).map(([k,v])=>`<code class="${previous?.vars?.[k]!==v?'changed':''}">${esc(k)} = ${esc(v)}</code>`).join('')||'Пока нет переменных'}</div>${objectView(snap,previous)}${historySteps.length===500?'Показаны первые 500 шагов.':''}</section>`;
 $('#output').hidden=false;$('#output').innerHTML=`<small>Вывод</small><pre>${esc([...tracedText].slice(0,snap.offset).join('')||'Пока нет вывода')}</pre>`
}
async function execute(move){
 if(move&&historySteps.length){showStep(move);return}
 const source=cm?cm.read():l.code, out=$('#output'),stdin=$('#stdin')?.value||'';
 if(route()==='shell'&&mobile.matches)out.scrollIntoView({block:'nearest'});
 if(!move&&historySteps.length){historySteps=[];step=0;$('#memory').innerHTML='';$('#traced').hidden=true;$('#cm').hidden=false;$('.indentbar').hidden=false;btn('step').textContent='По шагам';btn('prev').hidden=btn('edit').hidden=true}
 const results=await interpret([{source,stdin,trace:!!move}],out);
 if(!results||!out.isConnected)return;
 const r=results[0];
 if(move&&r.steps.length&&!r.error){
  historySteps=r.steps;tracedText=r.text;step=0;
  $('#traced').innerHTML=high(source);showStep(1)
 }else printResult(out,r)
}
function resetEditor(value){
 if(cm.read()!==''&&cm.read()!==value){
  modal('Заменить текущий код?',`<p>Если нужен предыдущий вариант, сначала скачай его в виде файла .py.</p><div class="actions">${action('close','Отмена','secondary')}<button id="replace" class="primary">Заменить</button></div>`);
  $('#replace').onclick=()=>{dialog.close();cm.set(value);$('#output').textContent=''}
 }else cm.set(value)
}
document.addEventListener('change',async e=>{
 if(e.target.id!=='upload')return;
 const f=e.target.files[0];if(!f)return;
 e.target.value='';if(f.size>100000)return toast('Выбери файл до 100 КБ');
 const text=await f.text();if(route()==='shell')resetEditor(text)
})
