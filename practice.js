


let activeTask=null,work=null;
const interval=[1,3,7,14,30], day=86400000;
function migrate(old){
 const ids=a=>(a||[]).map(n=>oldids[n]).filter(Number.isInteger);
 const map=(m,s='')=>Object.fromEntries(Object.entries(m||{}).map(([k,v])=>[(oldids[k]??k)+s,v]));
 const next={...old,version:3,current:oldids[old.current]??0,done:ids(old.done),saved:ids(old.saved),solutions:map(old.solutions,'.0'),passed:{}};
 for(const k of ['answers','notes','reason','draft','inputs','review'])next[k]=map(old[k]);
 delete next.answers[29];delete next.reason[29];
 for(const i of next.done)next.passed[i+'.0']=true;
 return next
}
const dates=()=>Object.keys(state.review).map(Number).sort((a,b)=>state.review[a].time-state.review[b].time)
const dateText=t=>new Date(t).toLocaleDateString('ru-RU',{day:'numeric',month:'long'})
function schedule(i){state.review[i]??={time:Date.now()+day,streak:0,round:0}}
function track(i,ok){
 state.weak[i]=Math.max(0,Math.min(10,(state.weak[i]||0)+(ok?-2:1)));
 if(!ok){schedule(i);state.review[i].streak=0;state.review[i].time=Math.min(Date.now()+day,state.review[i].time)}
}
function reviews(){
 const list=dates(),due=list.filter(i=>state.review[i].time<=Date.now());
 if(!list.length)return '<p class="muted">После первого задания появятся карточки на повторение.</p>'
 return `<section class="review row"><div><h3>Повторение по памяти</h3><span>${due.length?'На сегодня · '+due.length:'Следующий подход · '+dateText(state.review[list[0]].time)}</span></div>${action('review',due.length?'Начать':'Повторить сейчас','secondary')}</section>`
}
const cardIndex=(i,round)=>(round+i*5)%lessons[i].review.length;
function matches(text,key,lesson){
 if(!lesson.runtime)return text.trim()===key;
 const norm=s=>s.trim().replace(/\s+/g,' ').replace(/[А-ЯЁ]/g,c=>c.toLowerCase());
 return norm(text)===norm(key);
}
function recall(topic){
 const i=topic===undefined?dates()[0]:+topic;schedule(i);
 const item=state.review[i], [q,key]=lessons[i].review[cardIndex(i,item.round)];
 const prompt=lessons[i].runtime?`<h3>${esc(lessons[i].title)}</h3><p class="prompt">${esc(q)}</p>`:`<p>${lessons[i].title} · Что выведет код?</p>${codebox(q,false,'review.py').replace(/<button.*?<\/button>/,'')}`;
 modal('Вспомни без подсказки',`${prompt}<form id="recall"><input aria-label="Ответ" placeholder="Ответ" required autocomplete="off" autocapitalize="off"><div class="actions"><button class="primary">Проверить</button></div></form><div id="recallMsg" role="status"></div>`);
 $('#recall input').focus();
 $('#recall').onsubmit=e=>{
  e.preventDefault();e.stopPropagation();
  if(e.target.hidden)return;
  const ok=matches($('#recall input').value,key,lessons[i]);
  item.round++;item.streak=ok?Math.min(item.streak+1,4):0;item.time=Date.now()+interval[item.streak]*day;
  track(i,ok);save();e.target.hidden=true;
  $('#recallMsg').innerHTML=`<div class="result ${ok?'':'warn'}">${ok?'Верно!':'Ответ — '+esc(key)+'.'}<p>Следующее повторение · ${dateText(item.time)}</p></div><div class="actions">${action('close','Готово')}${ok?action('review','Ещё карточка','secondary'):`<button class="secondary" data-lesson="${i}" data-mode="0">Разобрать тему</button>`}<button class="secondary" data-jump="${i},${lessons[i].items.length}">Повторить отладку</button></div>`;
  render(false)
 }
}
function reflectionBody(){
 const answer=(state.reason[index]||'').trim();
 if(!answer)return '<p class="muted">Объясни причину, затем проверь себя на другом примере.</p>';
 return `<p class="muted">Объяснение остаётся в заметках к прогнозу. Для зачёта реши задачи и исправь ошибку.</p><details><summary>Сравнить с объяснением</summary><p>${rich(l.model)}</p><p>Можешь объяснить это на другом входе?</p><div class="actions"><button class="secondary" data-reflect="yes">Да, могу</button><button class="secondary" data-reflect="no">Ещё потренироваться</button></div></details>${platform.selfReview(state.reflected[index]).status==='self_review'?'<p>Самооценка · '+(state.reflected[index]==='yes'?'понятно':'добавлено к повторению')+'</p>':''}`
}
function reflection(){return `<div id="reflect">${reflectionBody()}</div>`}
function tile(i,title,desc,tail,attrs){
 return `<button class="module" ${attrs}><span>${i+1}</span><div><h3>${esc(title)}</h3><p>${esc(desc)}</p></div><small>${esc(tail)}</small></button>`
}
const countPassed=arr=>arr.filter(a=>state.passed[a.id]).length;
const allTasks=lessons.flatMap(l=>l.items),allBugs=lessons.flatMap(l=>l.debug);
const job=(a,t,src)=>({source:[t.given,src,a.suffix].filter(Boolean).join('\n'),stdin:t.stdin,lesson:a.rule,initial:t.initial,definitions:a.definitions,skill:a.skill});
function verdict(r,t){return !r.error&&!r.hint&&r.text.replace(/\r\n/g,'\n').replace(/\n$/,'')===t.want && (t.want!==''||r.text.length>0)}
function mismatch(t,r){
 const v=r.text.replace(/\r\n/g,'\n').replace(/\n$/,'');
 if(r.error)return errorHelp(r.error)+`<p>Ожидалось</p><pre>${esc(t.want)}</pre><p>До остановки</p><pre>${esc(v.slice(0,350)||'пусто')}</pre>`;
 if(r.hint)return `<p>${esc(r.hint)}</p>`;
 const cause=v===t.want?'Проверь, напечатана ли пустая строка и нет ли лишних переносов.':v===''?'Вывод пуст. Проверь, вызывается ли print.':v.trim()===t.want.trim()?'Проверь пробелы в начале и конце.':v.split('\n').length!==t.want.split('\n').length?'Число строк отличается. Сверь каждый вызов print.':/=\s*(0|1|100|101|90|\[\])$/.test(t.given)?'Проверь граничный случай и строгость сравнения.':'Пройди этот пример по шагам и сравни промежуточные значения.';
 return `<p>${cause}</p><div class="example"><div><small>Нужно</small><pre>${esc(t.want||'пусто')}</pre></div><div><small>Получилось</small><pre>${esc(v.slice(0,300)||'пусто')}</pre></div></div>`
}
async function submitAll(){
 const {i}=work,items=assessments[i].items.map(a=>({...a})),dest=$('#report');
 const source=a=>state.solutions[a.id]??'';
 const blank=items.findIndex(a=>!source(a).trim());
 if(blank!==-1){
  dest.innerHTML=`<p>Для сдачи заполни все решения.</p><button class="secondary" data-pick="${blank}">Перейти к задаче ${blank+1}</button>`;return
 }
 const checks=await moreTests(dest,items[0]);if(!checks||!dest.isConnected)return;
 for(const a of items)a.tests=a.tests.concat(checks[a.id]);
 const started=performance.now();
 const result=await interpret(items.flatMap(a=>a.tests.map(t=>job(a,t,source(a)))),dest);
 if(!result||!dest.isConnected)return;
 let pos=0,score=0;
 const rows=items.map((a,j)=>{
  const results=result.slice(pos,pos+=a.tests.length),bad=platform.grade(a,results,started).cases.findIndex(c=>!c.passed);
  const ok=bad===-1;
  logAttempt(a,ok?"Зачтено":"Доработать",started);if(ok){score++;schedule(a.lesson)}
  track(a.lesson,ok);
  return `<div class="result ${ok?'':'warn'}"><strong>${j+1}. ${esc(a.name)} · ${ok?'зачтено':'доработать'}</strong>${ok?'':`<pre>${esc(a.tests[bad].given||a.tests[bad].stdin)}</pre>${mismatch(a.tests[bad],results[bad])}<div class="actions"><button class="secondary" data-pick="${j}">Исправить</button><button class="secondary" data-lesson="${a.lesson}">Повторить тему</button></div>`}</div>`
 }).join('');
 const last=state.scores[i];state.scores[i]={n:(last?.n||0)+1,best:Math.max(last?.best||0,score),score};save();
 $('main .muted').textContent=`Попыток · ${state.scores[i].n}　 Лучший результат · ${state.scores[i].best}/${items.length}`;
 const concepts=[...new Set(items.map(a=>a.lesson))].filter(k=>k>=54&&k<=71);
 const review=concepts.length?`<details><summary>Повторить понятия ООП</summary><div class="actions">${concepts.map(k=>`<button class="secondary" data-lesson="${k}" data-mode="0">${esc(lessons[k].title)}</button>`).join('')}</div></details>`:'';
 dest.innerHTML=`<h2>Результат · ${score} из ${items.length}</h2>${rows}${review}`;dest.scrollIntoView({block:'start'})
}
document.addEventListener('input',e=>{
 if(e.target.id==='projectNotes'){state.projectNotes[projects[work.i].id]=e.target.value;save()}
});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.reflect){
  if(state.reflected[index]!==d.reflect&&d.reflect==='no'){track(index,false);state.review[index].time=Date.now()}
  state.reflected[index]=d.reflect;save();$('#reflect').innerHTML=reflectionBody()
 }else if(d.pick!==undefined){
  if(route()==='exams'||route()==='projects'){work.j=+d.pick;state.place[route()]=work;save()}
  else{state.picks[index]=+d.pick;save()}
  render(false);$('.picker').scrollIntoView({block:'nearest'})
 }else if(d.open!==undefined){work={i:+d.open,j:0};state.place[route()]=work;save();render()}
 else if(d.back){work=null;delete state.place[route()];save();render()}
 else if(d.submitAll){(platform.adapters.get(activeTask.runtime)?.submitAll||submitAll)()}
 else if(d.restore){modal('Вернуть пример?',`<p>Текущая правка этой задачи заменится исходным кодом.</p><div class="actions"><button class="secondary" data-a="close">Отмена</button><button class="primary" data-confirm-restore="1">Вернуть</button></div>`)}
 else if(d.confirmRestore){delete state.solutions[activeTask.id];save();dialog.close();render(false)}
})


function upgrade(old){
 if(old.version===4)return old;
 const m=old.version===3?old:migrate(old);
 return {...m,previous:[...m.done],previousScores:m.scores||{},scores:{},version:4,done:[]}
}
const met=(i,s=state)=>!!s.answers[i]&&lessons[i].must.every(id=>s.passed[id]);
function recount(){state.done=sequence.filter(i=>met(i))}
function dependencies(a){
 const buttons=ids=>ids.map(i=>`<button class="link" data-lesson="${i}">${esc(lessons[i].title)}</button>`).join(' · ');
 return `<details><summary>Связи с другими темами</summary><p>До урока · ${buttons(a.req)||'Начни здесь, подготовка не нужна.'}</p><p>Дальше · ${buttons(a.future)||'Примени навык в итоговой работе.'}</p><p>Проверка навыка · ${a.items[0].name}, ${a.items.at(-1).name}, исправление ошибки.</p></details>`
}
function checkpoint(i){
 if(moduleOf(i)<2)return '';
 const project=projects.findIndex(p=>p.lesson===i&&p.module===moduleOf(i));
 const exam=assessments.findIndex(a=>a.end===i);
 if(project<0||exam<0)return '';
 return `<h3>Закрепи пройденное</h3>
 <button data-activity="projects" data-slot="${project}">${icon('layers',17)}Проект · ${esc(projects[project].name)}</button>
 <button data-activity="exams" data-slot="${exam}">${icon('task',17)}${esc(assessments[exam].title)}</button>`
}
function credit(i){
 const a=lessons[i],arr=a.items.concat(a.debug),ready=met(i);
 return `<section class="credit"><h3>${ready?'Урок зачтён':'Для зачёта'} · ${Number(!!state.answers[i])+a.must.filter(k=>state.passed[k]).length} из 4</h3>
 ${!ready&&state.previous.includes(i)?'<p>Прежний зачёт сохранён. Ниже видны оставшиеся задания новой версии.</p>':''}
 <button data-lesson="${i}" data-mode="2">${icon(state.answers[i]?'check':'task',17)}${a.runtime?'Сделать прогноз':'Предсказать вывод'}</button>
 ${a.must.map(id=>{const j=arr.findIndex(t=>t.id===id);return `<button data-jump="${i},${j}">${icon(state.passed[id]?'check':'practice',17)}${esc(arr[j].name)}</button>`}).join('')}${checkpoint(i)}</section>`
}
const stages=p=>[p,...p.extra];
function historyView(a){
 const log=state.attempts[a.id]||[];
 return log.length?`<details><summary>Последние попытки · ${log.length}</summary>${log.map(r=>`<p>${esc(r.status)} · ${new Date(r.date).toLocaleString('ru-RU')} · ${r.ms} мс</p>`).join('')}</details>`:''
}
function logAttempt(a,status,start){
 const log=state.attempts[a.id]??=[];
 log.unshift({date:Date.now(),status,ms:Math.round(performance.now()-start)});
 log.length=Math.min(10,log.length);save()
}
const banks={};
async function moreTests(dest,a){
 const path=moduleOf(a.lesson)===2?'module3-checks.json':'checks.json';
 if(banks[path])return banks[path];
 try{
  const response=await fetch(path+releaseQuery);if(!response.ok)throw Error();
  banks[path]=await response.json();return banks[path]
 }catch{dest.textContent='Не удалось загрузить проверочные случаи. Повтори отправку.';return null}
}
function preset(a){
 const t=a.tests[0],data=state.probes[a.id]??(t.given||t.stdin);
 return t.given?data:'# Ввод\n# '+data.replaceAll('\n','\n# ')
}
function diagnosed(a,t,r){
 const sig=r.error.trim().split('\n').pop().split(':')[0];
 let n=moduleOf(a.lesson)===2?a.lesson:({SyntaxError:34,NameError:0,TypeError:1,IndexError:16,ValueError:14,ZeroDivisionError:3,KeyError:21,UnboundLocalError:40,EOFError:2,IndentationError:12,RecursionError:27})[sig]??a.lesson;
 if(sequence.indexOf(n)>sequence.indexOf(a.lesson))n=a.lesson;
 const cause=moduleOf(a.lesson)===2?lessons[a.lesson].trap:t.given.includes('[]')?'Пустая коллекция. Проверь начальное значение и случай без шагов.':/=\s*(0|1|100|101|90)$/.test(t.given)?'Граница диапазона. Сравни результат с соседним значением.':lessons[n].trap||lessons[n].depth;
 return `<p>${esc(cause)}</p><div class="actions"><button class="secondary" data-lesson="${n}">Разобрать · ${esc(lessons[n].title)}</button><button class="secondary" data-jump="${n},1">Ещё упражнение</button></div>`
}
async function probe(trace){
 const a=activeTask,t=a.tests[0],v=$('#probe').value,dest=$('#tests');
 if(!cm.read().trim()){dest.textContent='Напиши код для запуска.';return}
 const j=job(a,t.given?{...t,given:v}:{...t,stdin:v},cm.read());
 const rs=await interpret([{...j,trace,lesson:-1,definitions:undefined,skill:undefined}],dest);
 if(!rs||!dest.isConnected)return;
 const r=rs[0];printResult(dest,r);
 if(trace&&r.steps.length){
  dest.insertAdjacentHTML('beforeend',`<section class="frame"><h3>Твой запуск</h3><input type="range" min="0" max="${r.steps.length-1}" value="0" aria-label="Шаг программы" id="debugStep"><div id="debugSnapshot"></div></section>`);
  const seek=$('#debugStep');
  seek.oninput=()=>{
   const step=r.steps[+seek.value];
   $('#debugSnapshot').innerHTML=`<small>Шаг ${+seek.value+1} из ${r.steps.length} · ${esc(step.stack.join(' / '))}</small><pre>${esc(j.source.split('\n')[step.line-1])}</pre><div class="chips">${Object.entries(step.vars).map(([k,val])=>`<code>${esc(k)} = ${esc(val)}</code>`).join('')}</div>${objectView(step,r.steps[+seek.value-1])}<small>Вывод к этому шагу</small><pre>${esc([...r.text].slice(0,step.offset).join(''))}</pre>`
  };seek.oninput()
 }
 dest.scrollIntoView({block:'nearest'})
}
function diagnostic(j=0){
 const ids=[0,1,7,11,15,19,21,29,55,57,64,69,...(order[3]||[]).filter((_,j)=>[3,7,13,16].includes(j))],i=ids[j],holder=$('#diagnostic');
 if(j===ids.length){holder.innerHTML='<p>Диагностика завершена. Продолжай с первой незачтённой темы.</p>';return}
 const a=lessons[i],q=a.review[(state.review[i]?.round||0)%a.review.length];
 holder.innerHTML=`<h3>${j+1} из ${ids.length} · ${a.title}</h3>${a.runtime?'':'<p>Что напечатает программа?</p>'}<div class="codebox"><div class="code">${high(q[0])}</div></div><form id="diag"><input aria-label="Прогноз" required autocomplete="off"><button class="primary">Проверить</button></form><div id="dres" role="status"></div>`;
 $('#diag').onsubmit=e=>{
  e.preventDefault();const ok=matches($('#diag input').value,q[1],a);track(i,ok);schedule(i);state.review[i].round++;save();
  $('#diag').hidden=true;
  $('#dres').innerHTML=`<div class="result ${ok?'':'warn'}">${ok?'Верно.':`Ответ · ${esc(q[1])}<p>${esc(a.trap||a.depth)}</p><div class="actions"><button class="secondary" data-lesson="${i}">Разобрать тему</button><button class="secondary" data-jump="${i},1">Потренироваться</button></div>`}<button class="primary" data-diagnose="${j+2}">Дальше</button></div>`
 }
}
document.addEventListener('input',e=>{if(e.target.id==='probe'){state.probes[activeTask.id]=e.target.value;$('#preset').textContent=preset(activeTask);save()}});
document.addEventListener('click',e=>{
 const d=e.target.closest('button')?.dataset;if(!d)return;
 if(d.activity){
  const i=+d.slot, saved=state.place[d.activity];
  work=saved?.i===i?saved:{i,j:0};
  state.place[d.activity]=work;save();
  history.pushState(null,'','#'+d.activity);closeMenus();render();return
 }
 if(d.jump){const [i,j]=d.jump.split(',').map(Number);state.picks[i]=j;openLesson(i,3)}
 if(d.diagnose)diagnostic(+d.diagnose-1);
 if(d.probe)probe(d.probe==='trace');
 if(d.sample!==undefined){const t=activeTask.tests[+d.sample];$('#probe').value=t.given||t.stdin;$('#probe').dispatchEvent(new Event('input',{bubbles:true}))}
})


function practicePage(){
 const weak=Object.keys(state.weak).map(Number).filter(i=>state.weak[i]>0).sort((a,b)=>state.weak[b]-state.weak[a]);
 return `<h1>Практика</h1><p>Решено задач · ${countPassed(allTasks)} из ${allTasks.length}　 Исправлено ошибок · ${countPassed(allBugs)} из ${allBugs.length}</p>
 ${reviews()}<div class="actions"><button class="secondary" data-diagnose="1">Диагностика навыков</button></div><div id="diagnostic"></div>${weak.length?`<h2>Что стоит повторить</h2><p>Здесь темы, где были ошибки или ты отметил затруднение. Успешные решения снижают их приоритет.</p>${weak.slice(0,4).map(i=>`<button class="line" data-a="review" data-topic="${i}">${icon('reset')} ${lessons[i].title} · вспомнить</button>`).join('')}`:''}
 <div class="actions"><a class="secondary" href="#projects">Мини-проекты</a><a class="secondary" href="#exams">Проверочные</a></div>
 <p>Для зачёта нужны прогноз, две обязательные задачи и отладка. Прогресс хранится в этом браузере.</p>
 ${moduleLabels.map((t,m)=>`<h2>${t}</h2>${sequence.map(i=>lessons[i]).map((a,k)=>moduleOf(sequence[k])!==m?'':tile(k,a.title,a.goal,`${countPassed(a.items)}/${a.items.length} · Отладка ${countPassed(a.debug)}/${a.debug.length}`,`data-lesson="${sequence[k]}" data-mode="3"`)).join('')}`).join('')}`
}
const isDebug=t=>t.kind?t.kind==='debug':!!t.starter;
function taskPicker(arr,id){
 return `<div class="picker">${arr.map((t,j)=>`<button data-pick="${j}" aria-label="${j+1}. ${esc(t.name)}" title="${esc(t.name)}" aria-pressed="${t.id===id}">${state.passed[t.id]?icon('check',15):''}${isDebug(t)?'Ошибка '+(arr.filter(isDebug).indexOf(t)+1):route()==='projects'?'Этап '+(j+1):j+1}</button>`).join('')}</div>`
}
function lab(){
 const arr=l.items.concat(l.debug);
 activeTask=arr[state.picks[index]||0]||arr[0];
 return `<div class="row"><strong>Напиши код</strong><small>Задач · ${countPassed(l.items)}/${l.items.length}</small></div>${taskPicker(arr,activeTask.id)}<p class="label">${l.must.includes(activeTask.id)?'Обязательно для зачёта':'Дополнительная тренировка'}</p>${challenge(activeTask)}`
}
function challenge(a){
 const sample=a.tests[0],exam=route()==='exams',project=route()==='projects';
 return `<h2>${esc(a.name)}</h2>${a.starter?'<p class="experiment">В редакторе уже есть ошибка. Предскажи, где код даст неверный результат, и исправь его.</p>':''}<p>${esc(a.desc)}</p>
 <p class="muted">${sample.given?'Данные уже заданы над редактором.':'Данные поступают через input(), по одной строке.'} ${a.suffix?'Код под редактором запустится после твоего решения.':''} Открытых примеров · ${a.tests.length}. Дополнительных проверок · ${a.total-a.tests.length}.</p>
 ${!exam?`<div class="example"><div><small>${sample.given?'Дано':'Ввод'}</small><pre>${esc(sample.given||sample.stdin)}</pre></div><div><small>Ожидаемый вывод</small><pre>${esc(sample.want||'пусто')}</pre></div></div>`:''}
 <details class="probe"><summary>Попробовать другие данные</summary><p>Меняй ${sample.given?'значения в готовых строках Python':'строки ввода'}. Для сдачи используются исходные тесты.</p>
 <div class="picker">${a.tests.map((_,j)=>`<button data-sample="${j}">Пример ${j+1}</button>`).join('')}</div>
 <textarea id="probe" aria-label="Данные для запуска" maxlength="8000">${esc(state.probes[a.id]??(sample.given||sample.stdin))}</textarea></details>
 <div class="codebox"><div class="codehead"><span>${py}solution.py</span><div>${a.starter?`<button class="icon" data-restore="1" aria-label="Вернуть исходную ошибку">${icon('reset',18)}</button>`:''}<button class="lime" data-probe="1">${icon('play',15,true)}Запустить</button></div></div>
 <div class="given" id="preset">${esc(preset(a))}</div><div id="cm"></div>${a.suffix?`<div class="given">${esc(a.suffix)}</div>`:''}${indentBar()}</div><div class="actions">${exam?'':action('test','Сдать решение')}<button class="secondary" data-probe="trace">По шагам</button></div><div id="tests" aria-live="polite">${!exam&&state.passed[a.id]?'<p>Уже решено. Можно проверить другой способ.</p>':''}</div>
 ${exam?'':`<div class="guides">${a.hints.map((h,j)=>`<details><summary>${['1 · С чего начать','2 · Проверка вручную','3 · Каркас решения'][j]}</summary><p>${esc(h)}</p></details>`).join('')}</div>`}<div id="past">${historyView(a)}</div>
 ${project?`<h3>Защита проекта</h3><p>Какой случай мог сломать твоё решение? Приведи вход и ожидаемый результат. Объясни, как проверить их без программы.</p><textarea id="projectNotes" placeholder="Мой разбор…" aria-label="Защита проекта" maxlength="3000">${esc(state.projectNotes[projects[work.i].id]||'')}</textarea>`:''}
 <div id="advance">${state.passed[a.id]&&!exam?advance(a):''}</div>`
}
function advance(a){
 if(route()==='projects')return work.j<2?`<button class="primary" data-pick="${work.j+1}">Следующий этап</button>`:'<button class="secondary" data-back="1">К проектам</button>';
 const arr=l.items.concat(l.debug),j=arr.findIndex(t=>l.must.includes(t.id)&&!state.passed[t.id]);
 const end=order[moduleOf(index)].at(-1)===index;
 const exam=assessments.findIndex(group=>group.end===index);
 const finish=end&&exam>=0?`<button class="primary" data-activity="exams" data-slot="${exam}">К экзамену</button>`:action('next','Следующий урок');
 return `<div class="actions">${j===-1?'':`<button class="secondary" data-pick="${j}">${isDebug(arr[j])?'К отладке':'К задаче '+(j+1)}</button>`}${!state.answers[index]?action('task','К прогнозу'):!met(index)?'':finish}</div>`
}
async function test(){
 const a={...activeTask},dest=$('#tests'),src=cm.read(),exam=route()==='exams';
 if(!src.trim()){dest.textContent='Сначала напиши решение.';return}
 if(exam)return probe(false);
 const checks=await moreTests(dest,a);if(!checks||!dest.isConnected||src!==cm.read())return;
 a.tests=a.tests.concat(checks[a.id]);const start=performance.now();
 const results=await interpret(a.tests.map(t=>job(a,t,src)),dest);
 if(!dest.isConnected)return;
 const report=platform.grade(a,results,start);
 if(report.status==='unavailable')return;

 const hit=report.cases.map(c=>c.passed),hits=report.passed,ok=report.status==='passed',first=hit.indexOf(false);
 logAttempt(a,ok?'Зачтено':`${hits}/${hit.length} · ${results[first].error.trim().split('\n').pop().split(':')[0]||'Расхождение'}`,start);
 track(a.lesson,ok);
 if(ok){
  state.passed[a.id]=true;
  recount();
  schedule(a.lesson);updateSide();
  if(route()==='learn'){
   $('.picker').outerHTML=taskPicker(l.items.concat(l.debug),a.id);
   $('article .row small').textContent='Задач · '+countPassed(l.items)+'/'+l.items.length;$('.credit').outerHTML=credit(index);
  }else if(route()==='projects')$('.picker').outerHTML=taskPicker(stages(projects[work.i]),a.id);
  $('#advance').innerHTML=advance(a)
 }
 save();$('#past').innerHTML=historyView(a);
 const row=j=>`<div class="case">${icon(hit[j]?'check':'x',17)}<code>${esc(a.tests[j].given||a.tests[j].stdin)}</code></div>`;
 dest.innerHTML=`<section class="result ${ok?'':'warn'}"><h3>Пройдено тестов · ${hits} из ${hit.length}</h3>
 ${ok?`<p>${route()==='learn'&&met(index)?'Урок зачтён.':route()==='projects'&&countPassed(stages(projects[work.i]))===3?'Проект завершён.':'Задача решена.'} Повторение · ${dateText(state.review[a.lesson].time)}.</p>`:`<p>${first<2?'Открытый пример':'Проверочный случай'}</p>`+row(first)+mismatch(a.tests[first],results[first])+diagnosed(a,a.tests[first],results[first])}
 <details><summary>Открытые примеры</summary>${hit.slice(0,2).map((good,j)=>row(j)+(good||j===first?'':mismatch(a.tests[j],results[j]))).join('')}</details></section>`;
 dest.scrollIntoView({block:'nearest'})
}


function workPage(mode){
 const proj=mode==='projects',title=routes[mode][1];
 if(!work)return `<h1>${title}</h1><p>${proj?'У каждого проекта три этапа. Начни с одного действия, затем расширь решение и объедини части программы. После тестов объясни решение и предложи свой граничный случай.':'По две контрольные и экзамен на каждый модуль. Пробный запуск помогает проверить решение без оценки. Итоговая проверка оценит все задачи вместе. Пересдавать можно сколько угодно.'}</p>
 ${moduleLabels.map((t,m)=>`<h2>${t}</h2>${(proj?projects:assessments).map((a,i)=>{
  const end=proj?a.lesson:a.end,score=state.scores[i];
  return (proj?a.module:moduleOf(end))===m?tile(i,a.name||a.title,(proj?'Для финала нужна тема «':'После темы «')+lessons[end].title+'»'+(proj?'':' · Задач '+a.items.length),proj?`Этапов · ${countPassed(stages(a))}/3`:score?`Лучший · ${score.best}/${a.items.length}`:state.previousScores?.[i]?'Есть прежний результат':'Начать',`data-open="${i}"`):''
 }).join('')}`).join('')}`
 const i=work.i,group=assessments[i],score=state.scores[i];
 activeTask=proj?stages(projects[i])[work.j]:group.items[work.j];
 if(activeTask.runtime)return platform.adapters.get(activeTask.runtime).workView(proj);
 return `<button class="secondary" data-back="1">Все · ${title}</button>
 ${proj?`<h2>${esc(projects[i].name)}</h2>${taskPicker(stages(projects[i]),activeTask.id)}${work.j?`<details><summary>Предыдущие этапы и мой код</summary>${stages(projects[i]).slice(0,work.j).map(a=>`<p>${esc(a.desc)}</p><pre>${esc(state.solutions[a.id]||'Пока нет решения')}</pre>`).join('')}</details>`:''}`:`<h2>${group.title}</h2><p class="muted">${!score&&state.previousScores?.[i]?'Прежняя версия · '+state.previousScores[i].best+'/'+(group.items.length-1)+'. ':''}${score?`Попыток · ${score.n}　 Лучший результат · ${score.best}/${group.items.length}`:'Код сохраняется в этом браузере. Для каждой задачи добавлены проверочные случаи.'}</p>${taskPicker(group.items,activeTask.id)}`}
 ${challenge(activeTask)}
 ${proj?`<div class="actions"><button class="secondary" data-lesson="${activeTask.lesson}">К уроку</button></div>`:`<div class="actions">${work.j+1<group.items.length?`<button class="secondary" data-pick="${work.j+1}">Следующая задача</button>`:''}<button class="primary" data-submit-all="1">Сдать всю работу</button></div><div id="report" aria-live="polite"></div>`}`
}
