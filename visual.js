function searchLab(){
 return `<section class="searchlab"><h3>Сравни два способа поиска</h3><p>Выбери отметку времени. Цифры под ячейками показывают порядок проверок.</p><div id="searches">${paths(4)}</div></section>`
}
const marks=[2,6,8,11,18,23,30];
function paths(goal){
 const linear=marks.map((x,i)=>i).slice(0,goal+1),binary=[];
 let first=0,last=marks.length-1;
 while(first<=last){
  const mid=Math.floor((first+last)/2);binary.push(mid);
  if(mid===goal)break;
  if(mid<goal)first=mid+1;else last=mid-1;
 }
 return [linear,binary].map((path,j)=>`<div class="row"><strong>${j?'Двоичный':'Линейный'}</strong>Проверок · ${path.length}</div><div class="paths">${marks.map((x,i)=>`<button aria-label="${x} с" data-find="${i}" style="--visit:${path.indexOf(i)}" aria-pressed="${i===goal}" class="${path.includes(i)?'seen':''}">${x}<small>${path.includes(i)?path.indexOf(i)+1:'·'}</small></button>`).join('')}</div>`).join('')
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-find]');
 if(b){const goal=+b.dataset.find;const pos=[...document.querySelectorAll('[data-find]')].indexOf(b);$('#searches').innerHTML=paths(goal);document.querySelectorAll('[data-find]')[pos].focus({preventScroll:true})}
})



function visual(){
 const size=l.frames.length;
 return `<section class="frame"><div class="row"><h3>Ход программы</h3><span id="counter">1 / ${size}</span></div>
 ${l.traceInput?`<p>Ввод · ${esc(l.traceInput)}</p>`:''}<div class="scrub"><button class="secondary" data-move="-1" disabled aria-label="На шаг назад">←</button><input id="frame" aria-label="Шаг выполнения" type="range" min="0" max="${size-1}" value="0"><button class="secondary" data-move="1" aria-label="На шаг вперёд">→</button></div>
 <div id="snapshot" aria-live="polite">${picture(0)}</div><details open><summary>Весь пример</summary><div class="codebox"><div class="code" id="walkthrough">${high(l.trace)}</div></div></details></section>`
}
function picture(n){
 const f=l.frames[n],prev=l.frames[n-1],items=Object.entries(f.vars);
 const cells=items.map(([name,v])=>{
  const diff=v!==prev?.vars[name],arr=f.cells?.[name];
  return `<div class="strip"><code>${esc(name)}</code>${arr?arr.map(([k,x],j)=>`<span class="unit ${prev?.cells?.[name]?.[j]?.[1]!==x?'hot':''}"><small>${esc(k)}</small>${esc(x)}</span>`).join(''):`<span class="unit ${diff?'hot':''}">${esc(v)}</span>`}</div>`
 }).join('');
 return `<div class="headline"><small>Строка ${f.line}${f.scope==='<module>'?'':' · '+esc(f.scope)+'()'}</small><pre>${esc(l.trace.split('\n')[f.line-1].trim())}</pre></div>
 ${cells||'<small>Пока нет локальных значений</small>'}
 ${index===17&&f.vars.b?'<small>a и b ссылаются на один список. '+(f.vars.c?'У c своя копия.':'')+'</small>':''}
 ${index===24?' <small>Вершина стека справа</small>':index===25?' <small>Начало очереди слева</small>':''}
 <div class="console"><small>Вывод</small><pre>${esc(f.out||'—')}</pre></div>`
}
function showTraceLine(n){
 const box=$('#walkthrough');
 if(!box)return;
 box.querySelector('.highlight')?.classList.remove('highlight');
 const active=box.querySelector('[data-l="'+l.frames[n].line+'"]');
 if(!active)return;
 active.classList.add('highlight');
 if(active.offsetTop<box.scrollTop||active.offsetTop+active.offsetHeight>box.scrollTop+box.clientHeight){
  box.scrollTop=active.offsetTop-box.clientHeight/2;
 }
}
function moveFrame(delta){
 const bar=$('#frame'),n=Math.max(0,Math.min(+bar.max,+bar.value+delta));bar.value=n;
 $('#counter').textContent=`${n+1} / ${l.frames.length}`;
 showTraceLine(n);
 $('#snapshot').innerHTML=picture(n);$('[data-move="-1"]').disabled=n===0;$('[data-move="1"]').disabled=n===+bar.max
}
document.addEventListener('toggle',e=>{
 if(e.target.open&&e.target.querySelector?.('#walkthrough'))showTraceLine(+$('#frame').value)
},true);
document.addEventListener('input',e=>{if(e.target.id==='frame')moveFrame(0)});
document.addEventListener('click',e=>{const b=e.target.closest('[data-move]');if(b)moveFrame(+b.dataset.move)})

