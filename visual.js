function searchLab(){
 return `<section class="searchlab"><h3>Сравни два способа поиска</h3><p>Выбери отметку времени. Цифры под ячейками показывают порядок проверок.</p><div id="searches">${paths(4)}</div><div data-scene-slot></div></section>`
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
 const cells=items.filter(([,v])=>!Object.hasOwn(f.objects||{},v)).map(([name,v])=>{
  const diff=v!==prev?.vars[name],arr=f.cells?.[name];
  return `<div class="strip"><code>${esc(name)}</code>${arr?arr.map(([k,x],j)=>`<span class="unit ${prev?.cells?.[name]?.[j]?.[1]!==x?'hot':''}"><small>${esc(k)}</small>${esc(x)}</span>`).join(''):`<span class="unit ${diff?'hot':''}">${esc(v)}</span>`}</div>`
 }).join('');
 return `<div class="headline"><small>Строка ${f.line}${f.scope==='<module>'?'':' · '+esc(f.scope)+'()'}</small><pre>${esc(l.trace.split('\n')[f.line-1].trim())}</pre></div>
 ${cells||(f.objects?'':'<small>Пока нет локальных значений</small>')}
 ${objectView(f,prev)}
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


// Both the authored trace and the live debugger use the interpreter's object labels.
function objectView(step, previous) {
 if(!step.objects)return '';
 const rows=Object.entries(step.objects).map(([label,fields])=>{
  const names=Object.keys(step.vars).filter(k=>step.vars[k]===label);
  const props=Object.entries(fields).map(([k,v])=>{
   const changed=previous?.objects?.[label]?.[k]!==v;
   return `<span class="unit ${changed?'hot':''}"><small>${esc(k)}</small>${esc(v)}</span>`
  }).join('');
  return `<div class="instance"><strong>${names.length?esc(names.join(', '))+' → ':''}${esc(label)}</strong><div class="strip">${props||'<small>Пока нет собственных атрибутов</small>'}</div></div>`
 }).join('');
 return `<section class="instances" aria-label="Объекты в памяти"><small>Номер обозначает один и тот же объект на всех шагах.</small>${rows}</section>`
}

function reading(lesson) {
 if(!lesson.source)return '';
 const links=[lesson.source,lesson.further].filter(Boolean).map(([label,url,topic])=>
  `<p>${esc(topic)}</p><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`
 ).join('');
 return `<details class="reading"><summary>К теме урока · материалы на английском</summary>${links}</details>`
}

const exampleFiles={
 'books.py':`class Book:
    def __init__(self, title):
        self.title = title

    def label(self):
        return "Книга «" + self.title + "»"


print("Загружен модуль", __name__)
if __name__ == "__main__":
    print("Запущена проверка книги")`,
 'main.py':`from books import Book
import books

book = Book("Остров сокровищ")
print(book.label())
print("Запущен файл", __name__)`
};
let fileEditor=null;
function moduleLab(){
 return `<section id="fileLab">
 <h3>Практикум с двумя файлами</h3>
 <p>Открой <code>books.py</code> и найди два вызова <code>print</code>. Какие из них сработают при запуске <code>main.py</code>? Посчитай, сколько раз загрузится модуль при двух импортах.</p>
 <div class="codebox"><div class="codehead"><div class="fileTabs" role="group" aria-label="Файлы программы">
 ${Object.keys(exampleFiles).map(name=>`<button data-file="${name}" aria-pressed="false">${name}</button>`).join('')}
 </div><button id="runFiles" class="lime">${icon('play',15,true)}Запустить main.py</button></div>
 <div id="fileEditor"></div><div id="fileOutput" aria-live="polite" hidden></div></div>
 <div class="actions"><button id="restoreFiles" class="secondary">Вернуть оба примера</button></div>
 <details><summary>Проверить рассуждение</summary><p>Первый импорт выполняет код книги с именем <code>books</code>. Второй использует уже загруженный модуль. Условие в конце <code>books.py</code> ложно, поскольку имя <code>__main__</code> получил файл запуска. Попробуй убрать условие и сдвинуть последнюю строку влево.</p></details>
 <div data-scene-slot></div>
 </section>`
}
function disposeModuleLab(){
 fileEditor?.destroy();
 fileEditor=null;
}
function mountModuleLab(){
 if(!$('#fileLab'))return;
 const out=$('#fileOutput'), tabs=[...document.querySelectorAll('[data-file]')];
 const files=state.moduleFiles??={...exampleFiles};
 async function runFiles(){
  const data=await interpret([{source:files['main.py'],books:files['books.py']}],out);
  if(data&&out.isConnected)printResult(out,data[0])
 }
 function select(name){
  disposeModuleLab();
  for(const button of tabs)button.setAttribute('aria-pressed',button.dataset.file===name);
  fileEditor=makeEditor($('#fileEditor'),files[name],value=>{
   cancelPython(true);out.hidden=true;files[name]=value;save()
  },runFiles,true);
  $('#fileEditor [contenteditable]').setAttribute('aria-label','Редактор '+name)
 }
 for(const button of tabs)button.onclick=()=>select(button.dataset.file);
 $('#runFiles').onclick=runFiles;
 $('#restoreFiles').onclick=()=>{
  modal('Вернуть оба примера?',`<p>Правки в books.py и main.py будут потеряны.</p><div class="actions">${action('close','Отмена','secondary')}<button id="resetFiles" class="primary">Вернуть</button></div>`);
  $('#resetFiles').onclick=()=>{
   dialog.close();cancelPython(true);Object.assign(files,exampleFiles);save();out.hidden=true;select('main.py')
  }
 };
 select('main.py')
}
