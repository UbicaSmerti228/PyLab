
const $=s=>document.querySelector(s),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const shapes={
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 practice:'M8 6l-6 6 6 6m8-12 6 6-6 6M14 4l-4 16',
 roadmap:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15',
 moon:'M21 13A9 9 0 1 1 11 3a8 8 0 0 0 10 10Z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 down:'m6 9 6 6 6-6',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
 signal:'M4 20v-4h3v4zm6 0v-9h3v9zm6 0V5h3v15z',terminal:'M5 4h14q3 0 3 3v10q0 3-3 3H5q-3 0-3-3V7q0-3 3-3Zm2 5 3 3-3 3m6 0h4',
 task:'M9 5H6Q4 5 4 7v12q0 2 2 2h12q2 0 2-2V7q0-2-2-2h-3M9 3h6v4H9zm0 11 2 2 5-5',
 bookmark:'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4Z',
 play:'M6 4v16l13-8Z',copy:'M9 9h12v12H9zM15 5V3H3v12h2',
 check:'m4 12 5 5L20 6',x:'M5 5l14 14m0-14L5 19',note:'M5 3h14q2 0 2 2v10l-6 6H5q-2 0-2-2V5q0-2 2-2Zm10 18v-6h6M7 8h9m-9 4h5',
 edit:'M3 21l4-1L21 6l-3-3L4 17zm12-15 3 3',bulb:'M9 21h6m-6-4c0-4-4-4-4-8a7 7 0 0 1 14 0c0 4-4 4-4 8z',
 reset:'M4 4v6h6M4 10a8 8 0 1 1 1 7',list:'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',
 layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5'
};
function icon(k,n=20,fill=false){return `<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${shapes[k]}"/></svg>`}
const py=`<svg viewBox="0 0 32 32" width="21" height="21" aria-hidden="true"><defs><path id="sn" fill-rule="evenodd" d="M16 1Q9 1 9 5v3h7v1H6q-5 0-5 7t5 7h2v-3q0-5 5-5h7q3 0 3-4V5q0-4-7-4M12 3.5a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 1 1 0-2.8"/></defs><use href="#sn" fill="#4898d1"/><use href="#sn" fill="#ffcf4b" transform="rotate(180 16 16)"/></svg>`;
let state,offline=false;
try{state=progressStore.load()}catch{state=progressStore.empty();offline=true}
let timer;
function toast(msg){$('.toast').textContent=msg;$('.toast').classList.add('show');clearTimeout(timer);timer=setTimeout(()=>$('.toast').classList.remove('show'),2500)}
function save(){try{progressStore.write(state)}catch{if(!offline)toast('Хранилище недоступно. Прогресс сохранится только до обновления.');offline=true}}
let index=state.current,tab=state.tab,l=lessons[index],step=0,historySteps=[],hint=0;
const main=$('main'),dialog=$('dialog');
function reveal(el,x=0){
 if(!el.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 el.animate([{opacity:.42,transform:`translate(${x}px,${x?0:6}px)`},{opacity:1,transform:'none'}],{duration:225,easing:'cubic-bezier(.2,.8,.2,1)'});
}
function theme(){document.body.classList.toggle('dark',state.dark);$('#theme').innerHTML=icon(state.dark?'sun':'moon',21);$('#theme').title=state.dark?'Светлая тема':'Тёмная тема'}
$('#theme').onclick=()=>{state.dark=!state.dark;save();theme();$('#theme svg').classList.add('turn')};theme();
function modal(title,content){
 dialog.innerHTML=`<div class="row"><h2>${title}</h2><button class="icon" data-a="close" aria-label="Закрыть">${icon('x')}</button></div>${content}`;dialog.showModal()
}
dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}}
$('#profile').innerHTML+=icon('down',16);
$('#profile').onclick=()=>{modal('Мой прогресс',`<p>Python и ИИ с нуля</p>${progress()}<h3>Закладки</h3>${state.saved.map(i=>`<button class="line" data-lesson="${i}">${icon('bookmark',18)} ${lessons[i].title}</button>`).join('')||'<p>Нажми на закладку в уроке, чтобы вернуться к нему позже.</p>'}<p class="muted">${offline?'Хранилище браузера недоступно.':'Заметки, ответы и прогресс хранятся в этом браузере.'}</p>${progressStore.controls()}`);progressStore.bind()};
function progress(){return `<div class="row muted"><span>Пройдено уроков</span><strong>${state.done.length} из ${lessons.length}</strong></div><progress max="${lessons.length}" value="${state.done.length}"></progress>`}
function list(m){return `<div class="lessonlist">${order[m].map(i=>`<button class="lesson ${i===index?'current':''}" data-lesson="${i}" ${i===index?'aria-current="true"':''}><span class="marker ${state.done.includes(i)?'done':''}">${state.done.includes(i)?icon('check',15):i===index?icon('play',12,true):''}</span><span>${lessons[i].title}</span><small>${lessons[i].min} мин</small></button>`).join('')}</div>`}
function lessonLevel(i){
 if(lessons[i].runtime)return ({B:'Базовый',P:'Практика','B/P':'Практика','P/U':'Углублённый',U:'Углублённый'})[lessons[i].level];
 const level=moduleOf(i);
 if(level===0)return 'Начальный';
 if(level===1)return sequence.indexOf(i)<44?'Базовый':'Углублённый';
 return i<60?'Базовый':i<66?'Средний':'Углублённый'
}
function hero(){return `<section data-index="${index}" class="hero arrive ${['','algorithms','oop','systems-hero'][moduleOf(index)]}"><div class="grid"></div>${lessonArt(index)}<div class="herotext">
<div class="eyebrow"><span>${icon('layers',16)} Модуль ${moduleOf(index)+1}</span> ${['Основы Python','Алгоритмы','ООП','Linux и Git'][moduleOf(index)]}</div>
<h1 class="${l.title.split(' ').some(x=>x.length>14)?'long':''}">${l.title}</h1><div class="meta"><span>${icon('book',18)}Урок ${order[moduleOf(index)].indexOf(index)+1} из ${moduleLength(moduleOf(index))}</span><i></i><span>${icon('clock',18)}${l.min} мин</span><i></i><span>${icon('signal',18)}${lessonLevel(index)}</span></div></div></section>`}
function high(code){
 return code.split('\n').map((line,i)=>`<div class="codeline" data-l="${i+1}"><em>${i+1}</em><span>${line.split(/("[^"]*"|'[^']*'|\b(?:print|int|str|len|range|max|min|sum|input|enumerate|sorted)\b|\b(?:True|False|if|else|for|in|while|break|continue|return|def|class|self|super|import|from|try|except|raise|as|assert|is|not|None|pass|finally|and|or|elif|with|property|staticmethod|classmethod|NotImplemented)\b|\b\d+\b|[=+/*%<>!-]+)/g).map((w,j)=>j%2?`<b class="${/^["']/.test(w)?'str':/^(\d|True|False)/.test(w)?'num':/^(print|len|str|int)$/.test(w)?'fn':'op'}">${esc(w)}</b>`:esc(w)).join('')}</span></div>`).join('')
}
function codebox(code,canRun=false,label='main.py'){
 return `<div class="codebox"><div class="codehead"><span>${py}${label}</span><div><button class="icon" data-a="copy" aria-label="Копировать код" title="Копировать код">${icon('copy',18)}</button>${canRun?`<button class="lime" data-a="run">${icon('play',15,true)}Запустить</button>`:''}</div></div><div class="code">${high(code)}</div><div id="output" aria-live="polite" hidden></div></div>`
}
const action=(a,label,cls='primary')=>`<button class="${cls}" data-a="${a}">${label}</button>`
function rich(text){return esc(text).replaceAll('&lt;code&gt;','<code>').replaceAll('&lt;/code&gt;','</code>').replaceAll('&amp;lt;','&lt;').replaceAll('&amp;gt;','&gt;')}
function theory(){return `<section class="objective"><svg class="target" aria-hidden="true" viewBox="0 0 32 32" width="32" height="32" stroke="currentColor" fill="none" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17 4A12.5 12.5 0 1 0 28 15M16 10a6.6 6.6 0 1 0 6 6M15.5 16.5l8-8M22 10V6l5-5v4h4l-5 5z"/></svg><strong>Цель урока</strong><p>${esc(l.goal)}</p>${dependencies(l)}</section>
<h2>${esc(l.head===l.goal?'Разберём на примере':l.head)}</h2>${l.idea?`<p>${esc(l.idea)}</p>`:''}<p>${rich(l.intro)}</p>${codebox(l.code,true)}${l.demo?inputArea("demo",true):""}
<h2>${esc(l.sub)}</h2><p>${rich(l.explain)}</p><p>${rich(l.more)}</p><h3>Второй пример</h3><p>${esc(l.walk)}</p>${visual()}${[29,68].includes(index)?"":"<div data-scene-slot></div>"}<h3>Что важно проверить</h3><p>${esc(l.depth)}</p>${l.trap?`<p>${esc(l.trap)}</p>`:''}<p class="experiment"><b>Эксперимент.</b> ${esc(l.experiment)}</p>${index===29?searchLab():''}${index===68?moduleLab():''}${decisionLab(index)}${bridge()}${reading(l)}<div class="actions">${action('train',icon('terminal')+'Открыть тренажёр')}${action('task','К прогнозу','secondary')}</div>`}
function trainer(){
 return `<h2>Разбери код по шагам</h2><p>Меняй программу и следи за переменными после каждой строки. Можно вернуться назад и сравнить значения.</p>
 <div class="codebox"><div class="codehead"><span>${py}practice.py</span><div><button class="icon" data-a="reset" title="Вернуть пример" aria-label="Вернуть пример">${icon('reset',18)}</button><button class="lime" data-a="run">${icon('play',15,true)}Запустить</button></div></div>
 <div id="cm"></div>${indentBar()}
 <div class="code" hidden id="traced"></div><div id="output" aria-live="polite" hidden></div></div>
 <div class="actions">${action('step','По шагам')}${action('prev','Шаг назад','secondary')}${action('edit','Изменить код','secondary')}</div>
 <div id="memory" aria-live="polite"></div>${inputArea(index,!!l.traceInput)}
 <details><summary>Как устроен разбор?</summary><p>CPython выполняет программу один раз и записывает до 500 шагов. Видны локальные переменные текущей функции и уже напечатанный текст. Длинные значения сокращаются. Чтобы разобрать другую программу, замени код примера.</p></details>
 ${action('task','Предсказать вывод')}`
}

function task(){
 let done=!!state.answers[index];
 return `<h2>Предскажи результат</h2><p>${l.question}</p>${codebox(l.task,false,'task.py')}
 <form id="answer"><div class="fields">${[0,1].map(i=>`<label>Строка ${i+1}<input maxlength="50" autocomplete="off" autocapitalize="off" name="ans${i}" placeholder="Твой ответ" value="${esc(state.answers[index]?.[i]||'')}" required></label>`).join('')}</div>
 <div class="actions"><button class="primary" type="submit">Проверить</button><button class="secondary" type="button" data-a="help">${icon('bulb',18)}Подсказка</button></div></form>
 <div id="hint" hidden></div><div id="verdict" aria-live="polite">${done?success():''}</div>`
}
function success(){return `<div class="result"><h3>${icon('check')}Верный прогноз</h3><p>${rich(l.why)}</p></div>${l.runtime?`<button id="replay" class="secondary">${icon('play',16)} Проверить в тренажёре</button><div id="demoOutput" aria-live="polite"></div>`:''}<h3>${l.runtime?'Выбор решения · самооценка':'Объясни своими словами'}</h3><p>${rich(whyQuestions[index])}</p><textarea id="reason" placeholder="Твоё объяснение…" aria-label="Твоё объяснение" maxlength="1600">${esc(state.reason[index]||'')}</textarea>${reflection()}${action('lab',l.runtime?'Перейти к практике':'Написать свой код')}`}
const lessonAdapter=()=>platform.adapters.get(l.runtime||'python');
const tabLabels=()=>lessonAdapter().labels||[['book','Теория',0],['terminal','Разбор',1],['task','Прогноз',2],['practice','Код',3]];
const tabPosition=()=>tabLabels().findIndex(([, ,i])=>i===tab);
function tabs(){return `<div class="tabrail"><div class="tabs" role="group" aria-label="Разделы урока" style="--tab:${tabPosition()}">${tabLabels().map(([k,t,i])=>`<button data-tab="${i}" aria-pressed="${i===tab}">${icon(k,19)}${t}</button>`).join('')}</div></div>`}


shapes.panel='M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM9 3v18'
document.querySelectorAll('button[data-a=toggle]').forEach(x=>x.innerHTML=icon('panel'))
const routes={learn:['book','Обучение'],practice:['practice','Практика'],projects:['layers','Мини-проекты'],exams:['task','Проверочные'],shell:['terminal','Редактор Python'],program:['roadmap','Программа'],saved:['bookmark','Закладки']};
const route=()=>Object.hasOwn(routes,location.hash.slice(1))?location.hash.slice(1):'learn'
function library(mode){
 if(mode==='practice')return practicePage();
 if(mode==='projects'||mode==='exams')return workPage(mode);
 if(mode==='shell')return shellPage();
 if(mode==='program')return `<h1>Программа курса</h1><p>12 модулей от основ Python до своего ИИ-сервиса. Доступно модулей · ${order.length} из ${modules.length}. Материалы по ИИ уже доступны на GitHub.</p>${courseIndex()}${modules.map(([title,text,name,url],i)=>`<section class="module"><span>${i+1}</span><div><h3>${title}</h3><p>${text}</p>${i<order.length?`<button class="primary" data-lesson="${moduleStarts[i]}">Открыть модуль</button>`:''}${name?`<a href="https://github.com/microsoft/${url}/blob/main/translations/ru/README.md" target="_blank" rel="noopener">${name} · на русском</a>`:''}</div><small>${name?'На GitHub':i>=order.length?'В плане':'Доступен'}</small></section>`).join('')}`;
 return `<h1>Закладки</h1><p>${state.saved.length?'Сохранённые уроки':'Нажми на закладку вверху урока, чтобы сохранить его здесь.'}</p>${state.saved.map(i=>tile(sequence.indexOf(i),lessons[i].title,state.notes[i]||lessons[i].head,lessons[i].min+' мин',`data-lesson="${i}"`)).join('')||action('learn','Открыть урок')}`
}
let expandedModule=moduleOf(index);
function lessonScroll(){
 return getComputedStyle($('#syllabus')).overflowY==='auto'?$('#syllabus'):$('.scroll');
}
function updateSide(){
 $('nav').innerHTML=Object.entries(routes).map(([k,[ico,t]])=>`<a href="#${k}" ${route()===k?'aria-current="page"':''}>${icon(ico,19)}${t}</a>`).join('');
 const sc=lessonScroll(),sideScroll=sc.scrollTop;
 $('#syllabus').innerHTML=moduleLabels.map((t,m)=>{
 const opened=expandedModule===m;
 return `<button class="row modrow" data-a="fold" data-group="${m}" aria-expanded="${opened}"><span>${m+1}. ${t}</span>${icon('down',16)}</button>${opened?list(m):''}`
 }).join('');
 sc.scrollTop=sideScroll;
 $('#bottom').innerHTML=progress();
 $('#tools').innerHTML=route()==='learn'?`<button class="icon" data-a="note" title="Мои заметки" aria-label="Мои заметки">${icon('note')}</button><button class="icon" data-a="bookmark" title="${state.saved.includes(index)?'Удалить из закладок':'Добавить в закладки'}" aria-label="Закладка" aria-pressed="${state.saved.includes(index)}">${icon('bookmark',20,state.saved.includes(index))}</button>`:''
}
function render(top=true){
 const sameLesson=route()==='learn'&&$('.hero')?.dataset.index===String(index);
 const oldTab=$('.tabs [aria-pressed=true]')?.dataset.tab;
 const switching=sameLesson&&String(tab)!==oldTab;
 const focusTab=switching&&document.activeElement?.hasAttribute('data-tab');
 const oldTop=switching?$('.hero').getBoundingClientRect().bottom:0;
 sceneEngine.dispose();systemsLab.cancel();disposeModuleLab();cancelPython(true);cm?.destroy();cm=null;historySteps=[];l=lessons[index];step=hint=0;updateSide();
 $('#crumb').innerHTML=`<button data-a="program">Python и ИИ с нуля ${icon('down',16)}</button>`;
 document.title=(route()==='learn'?l.title:routes[route()][1])+' · PyLab';
 if(route()==='learn'){
  if(!sameLesson)main.innerHTML=hero()+tabs()+'<article></article>';
  else if(switching){
   $('.tabs').style.setProperty('--tab',tabPosition());
   document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.tab===tab));
   if(focusTab)$('.tabs [aria-pressed=true]').focus({preventScroll:true});
  }
  const article=$('article');
  article.innerHTML=(lessonAdapter().views||[theory,trainer,task,lab])[tab]()+credit(index);
  if(tab===0){
   if(!l.runtime)showTraceLine(0);
   const m=moduleOf(index);
   sceneEngine.mount(article.querySelector('[data-scene-slot]'),platform.catalog[m].lessons[order[m].indexOf(index)].lessonId);
  }
  if(switching||!sameLesson)reveal(article,switching?Math.sign(tab-oldTab)*10:0);
 }else{
  main.innerHTML=`<div class="page">${library(route())}</div>`;
  if(route()==='projects'&&work){
   const id='project.'+projects[work.i].id;
   if(experiments.byId.has(id)){
    const slot=document.createElement('div');
    $('.page').append(slot);sceneEngine.mount(slot,id);
   }
  }
  if(top)reveal($('.page'));
 }
 mountEditor();mountModuleLab();systemsLab.mount();if($('#traced')){btn('prev').hidden=true;btn('edit').hidden=true}
 if(top)window.scrollTo(0,0);
 else if(switching&&oldTop<0)window.scrollTo(0,$('.hero').offsetTop+$('.hero').offsetHeight);
 if(route()==='learn'&&$('#syllabus .current')){
  const cur=$('#syllabus .current'),sc=lessonScroll();
  if(cur.getBoundingClientRect().bottom>sc.getBoundingClientRect().bottom||cur.getBoundingClientRect().top<sc.getBoundingClientRect().top)sc.scrollTop+=cur.getBoundingClientRect().top-sc.getBoundingClientRect().top-50
 }
}
const btn=k=>$('button[data-a="'+k+'"]');
const mobile=matchMedia('(max-width: 860px)');
function showSide(on,animate=false){
 const slide=animate&&!mobile.matches&&main.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 const before=slide?main.getBoundingClientRect().left:0;
 document.body.classList.toggle('expanded',on);
 $('#side').inert=!on;
 main.inert=$('header').inert=mobile.matches&&on;
 if(slide){
  const shift=before-main.getBoundingClientRect().left;
  main.animate([{transform:'translateX('+shift+'px)'},{transform:'none'}],{duration:280,easing:'cubic-bezier(.2,.8,.25,1)'});
 }
}
function resetSide(){showSide(!mobile.matches&&!state.collapsed)}
mobile.onchange=resetSide;resetSide()
function closeMenus(){dialog.close();if(mobile.matches)showSide(false)}
function openLesson(n,part=0,top=true){
 closeMenus();expandedModule=moduleOf(n);state.current=index=n;state.tab=tab=part;save();
 if(route()!=='learn')location.hash='learn';else render(top)
}
function deepLink(){
 const m=order.findIndex((_,i)=>location.hash==='#module'+(i+1));
 if(m<0)return;
 expandedModule=m;state.current=index=moduleStarts[expandedModule];state.tab=tab=0;save();
 history.replaceState(null,'','#learn')
}
window.onhashchange=()=>{work=null;closeMenus();deepLink();render()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&mobile.matches)showSide(false)});
function check(e){
 if(e.target.id!=="answer")return;
 e.preventDefault();const inputs=[...e.target.querySelectorAll('input')],expected=predictionKeys[index];
 const ok=inputs.map((input,i)=>{let hit=matches(input.value,expected[i],l);input.setAttribute('aria-invalid',!hit);return hit});
 let v=$('#verdict');if(ok.every(Boolean)){
 track(index,true);schedule(index);
 state.answers[index]=expected;recount();save();updateSide();v.innerHTML=success()
 }else {track(index,false);save();v.innerHTML=l.runtime?`<div class="result warn">Пока не совпало. Проверь регистр, пробелы и условие. <details><summary>Посмотреть разбор</summary><p>${esc(l.why)}</p></details></div>`:`<div class="result warn">Проверь ${ok[0]?'вторую строку':ok[1]?'первую строку':'обе строки'}. ${rich(l.hints[0])}</div>`;}
 if($('.credit'))$('.credit').outerHTML=credit(index);
 v.scrollIntoView({block:'nearest'})
}
document.addEventListener('submit',check);
document.addEventListener('input',e=>{
 if(e.target.id==='stdin'){
  state.inputs[route()==='shell'?'shell':tab===0?'demo':index]=e.target.value;save();
  if(historySteps.length){step=0;historySteps=[];render(false);$('#stdin').focus()}
 }
 if(e.target.id==='reason'){state.reason[index]=e.target.value;delete state.reflected[index];$('#reflect').innerHTML=reflectionBody();save()}

 if(e.target.id==='note'){state.notes[index]=e.target.value;save();$('#saved').textContent=offline?'Только до обновления страницы':'Сохранено в браузере'}
 if(e.target.closest('#answer')){e.target.removeAttribute('aria-invalid');$('#verdict').innerHTML=''}
});
document.addEventListener('click',async e=>{
 const b=e.target.closest('button,a');if(!b)return;
 if(b.matches('a')){if(!b.target)closeMenus();if(b.hash===location.hash&&work){work=null;delete state.place[route()];save();render()}return}
 let {a,lesson,mode}=b.dataset;
 if(lesson!==undefined)return openLesson(+lesson,+(mode||0))
 if(b.dataset.tab!==undefined){if(tab!==+b.dataset.tab)openLesson(index,+b.dataset.tab,false);return}
 if(b.dataset.insert!==undefined){cm?.insert(['    ',':','(',')','[',']','=','"','_'][+b.dataset.insert]);return}
 switch(a){
 case 'clear':cancelPython(true);$('#output').textContent='';break;
 case 'stop':cancelPython();break;
 case 'new':resetEditor('');break;
 case 'load':$('#upload').click();break;
 case 'download':{const link=document.createElement('a');link.download='main.py';link.href=URL.createObjectURL(new Blob([cm.read()],{type:'text/plain;charset=utf-8'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);break}

 case 'test':test();break;
 case 'lab':openLesson(index,3);break;
 case 'practice':location.hash='practice';break;
 case 'review':recall(b.dataset.topic);break;
 case 'toggle':{const on=!document.body.classList.contains('expanded');if(!mobile.matches){state.collapsed=!on;save()}showSide(on,true);(on?$('.sidetop button'):$('#open')).focus({preventScroll:true});break}
 case 'fold':expandedModule=expandedModule===+b.dataset.group?-1:+b.dataset.group;updateSide();
  const control=$('[data-group="'+b.dataset.group+'"]');
  const sc=lessonScroll();
  sc.scrollTop+=control.getBoundingClientRect().top-sc.getBoundingClientRect().top-10;
  control.focus({preventScroll:true});
  if(expandedModule!==-1)reveal($('.lessonlist'));break;
 case 'close':dialog.close();break;
 case 'learn':openLesson(index,tab);break;
 case 'program':location.hash='program';break;
 case 'next':if(nextLesson(index)!==undefined)openLesson(nextLesson(index));break;
 case 'train':case 'task':openLesson(index,a==='train'?1:2);break;
 case 'note':modal('Мои заметки',`<p>Урок ${sequence.indexOf(index)+1} · ${l.title}</p><textarea id="note" aria-label="Текст заметки" maxlength="4000" placeholder="Запиши главное из урока…">${esc(state.notes[index]||'')}</textarea><div class="row"><small id="saved">${offline?'Хранилище недоступно':'Автосохранение в браузере'}</small>${action('close','Готово')}</div>`);$('#note').focus();break;
 case 'bookmark':{let was=state.saved.includes(index);state.saved=was?state.saved.filter(i=>i!==index):[...state.saved,index];save();updateSide();btn('bookmark').focus({preventScroll:true});btn('bookmark').classList.add('pop');toast(was?'Закладка удалена':'Урок добавлен в закладки');break}
 case 'copy':{const text=cm?cm.read():tab===0?l.code:l.task;try{await navigator.clipboard.writeText(text);toast('Код скопирован')}catch{if(cm){toast('Буфер обмена недоступен. Выдели код вручную.');return}let range=document.createRange();range.selectNodeContents($('.code'));getSelection().removeAllRanges();getSelection().addRange(range);toast('Код выделен для копирования')}break}
 case 'run':execute(0);break;
 case 'step':if(step===historySteps.length)step=0;execute(1);break;
 case 'prev':execute(-1);break;
 case 'reset':delete state.inputs[index];delete state.draft[index];save();render(false);break;
 case 'edit':render(false);$('#cm [contenteditable]')?.focus();break;
 case 'help':$('#hint').hidden=false;$('#hint').innerHTML=l.hints.slice(0,++hint).map(t=>`<p>${esc(t)}</p>`).join('');b.disabled=hint>=l.hints.length;b.textContent=b.disabled?'Подсказки открыты':'Ещё подсказка';$('#hint').scrollIntoView({block:'nearest'});break
 }
});
deepLink();recount();work=state.place[route()]||null;render();
