// Keep the old record intact so an unsuccessful upgrade is reversible.
const progressStore = (() => {
  const key='pylab-v5';
  const empty=()=>({
    version:5, current:34, tab:0, dark:false, previous:[], read:[], done:[], saved:[],
    attempts:{}, probes:{}, expanded:{}, place:{}, inputs:{}, review:{}, solutions:{},
    reason:{}, notes:{}, draft:{}, answers:{}, passed:{}, weak:{}, picks:{},
    scores:{}, previousScores:{}, reflected:{}, projectNotes:{}, local:{}
  });
  const str=x=>typeof x==='string';
  const uint=x=>Number.isSafeInteger(x)&&x>=0;
  const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const position=i=>uint(i)&&i<lessons.length;
  const topic=k=>String(+k)===k&&position(+k);
  function check(valid){if(!valid)throw Error('Неверный формат прогресса.')}
  function parse(raw){
    const value=JSON.parse(raw);
    check(obj(value)&&value.format==='pylab-progress'&&value.version===5);
    const s=value.state, out=empty();
    check(obj(s)&&s.version===5&&position(s.current)&&uint(s.tab)&&s.tab<4);
    check(Object.keys(out).every(k=>Object.hasOwn(s,k)));
    for(const k of ['version','tab','current'])out[k]=s[k];
    for(const k of ['dark','collapsed'])if(k in s){check(typeof s[k]==='boolean');out[k]=s[k]}
    if('script' in s){check(str(s.script));out.script=s.script}
    if('moduleFiles' in s){
      check(obj(s.moduleFiles)&&['main.py','books.py'].every(k=>str(s.moduleFiles[k])));
      out.moduleFiles={'main.py':s.moduleFiles['main.py'],'books.py':s.moduleFiles['books.py']};
    }
    for(const k of ['previous','done','saved','read']){
      check(Array.isArray(s[k])&&s[k].every(k==='read'?x=>str(x)&&/^\d+-\d+$/.test(x):position));
      out[k]=[...new Set(s[k])];
    }
    function map(field,valid){
      check(obj(s[field]));
      for(const [k,v] of Object.entries(s[field])){
        check(/^[\w.:-]+$/.test(k)&&!(k in Object.prototype)&&valid(v,k));
        out[field][k]=v;
      }
    }
    for(const f of ['probes','inputs','solutions','reason','notes','draft','reflected','projectNotes'])map(f,str);
    for(const f of ['passed','expanded'])map(f,v=>typeof v==='boolean');
    map('weak',(v,k)=>topic(k)&&uint(v));
    map('picks',(v,k)=>topic(k)&&uint(v)&&v<lessons[k].items.length+lessons[k].debug.length);
    map('answers',(v,k)=>topic(k)&&Array.isArray(v)&&v.every(str));
    map('attempts',v=>Array.isArray(v)&&v.every(x=>obj(x)&&str(x.status)&&uint(x.ms)&&uint(x.date)));
    map('review',(v,k)=>topic(k)&&obj(v)&&uint(v.time)&&uint(v.streak)&&uint(v.round));
    for(const f of ['scores','previousScores'])map(f,v=>obj(v)&&uint(v.best)&&uint(v.n)&&uint(v.score));
    map('place',(v,k)=>obj(v)&&uint(v.i)&&uint(v.j)&&
      (k==='projects'?v.i<projects.length&&v.j<3:k==='exams'&&v.i<assessments.length&&v.j<assessments[v.i].items.length));
    map('local',(v,k)=>platform.adapters.get(k)?.validateLocal?.(v));
    return out;
  }
  function load(){
    for(const k of [key,'pylab-v4','pylab-v3','pylab-v1']){
      const raw=localStorage.getItem(k);
      if(raw){
        const previous=JSON.parse(raw);
        return {...empty(),...(k===key?previous:upgrade(previous)),version:5};
      }
    }
    return empty();
  }
  function write(s){localStorage.setItem(key,JSON.stringify(s))}
  function controls(){
    return `<h3>Перенос прогресса</h3><p>Файл содержит решения и заметки. Храни его у себя и восстанавливай данные только из своей копии.</p>
      <div class="actions"><button id="backup" class="secondary">Скачать JSON</button>
      <button id="restore" class="secondary">Восстановить</button></div>
      <input type="file" id="backupFile" accept=".json" hidden><div id="backupStatus" role="status"></div>`;
  }
  function bind(){
    $('#backup').onclick=()=>{
      const file=new Blob([JSON.stringify({format:'pylab-progress',version:5,state})],{type:'application/json'});
      const a=document.createElement('a');
      a.href=URL.createObjectURL(file);a.download='pylab-progress.json';a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),10000);
    };
    const input=$('#backupFile'), status=$('#backupStatus');
    $('#restore').onclick=()=>input.click();
    input.onchange=async()=>{
      const file=input.files[0];if(!file)return;
      input.value='';
      try{
        check(file.size<=20*1024*1024);
        const next=parse(await file.text());
        status.innerHTML=`<p>В копии закладок — ${next.saved.length}, заметок — ${Object.keys(next.notes).length}. Текущие данные будут заменены.</p>
          <button class="primary" id="confirmImport">Заменить и открыть курс</button>`;
        $('#confirmImport').onclick=()=>{
          try{write(next)}catch{status.textContent='Не удалось сохранить копию. Проверь место в браузере.';return}
          history.replaceState(null,'','#learn');location.reload();
        };
      }catch{status.textContent='Файл не подходит. Прогресс не изменён.'}
    };
  }
  return {empty,load,write,parse,controls,bind};
})();
