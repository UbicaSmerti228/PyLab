// A disposable worker isolates each run from the UI and subsequent runs.
const root = new URL('./runtime/',self.location.href).href;
const send=self.postMessage.bind(self);
(async()=>{
 try {
    importScripts(root+'pyodide.js');
    const [runtime, program] = await Promise.all([
      loadPyodide({indexURL:root,jsglobals:Object.create(null)}),
      fetch(root+'execute.py'+self.location.search).then(r=>{if(!r.ok)throw Error('execute.py');return r.text()})
    ]);
    runtime.runPython(program);
    const batch=runtime.globals.get('_batch');
    // Disable direct worker networking after fetching the bundled runtime.
    for(const key of ['fetch','XMLHttpRequest','WebSocket','EventSource','Worker','importScripts','indexedDB','caches','BroadcastChannel']){
      try{Object.defineProperty(self,key,{value:undefined,writable:false,configurable:false})}catch{}
    }
    self.onmessage=({data})=>{
      try{send({results:JSON.parse(batch(JSON.stringify(data)))})}
      catch(e){send({failure:String(e).slice(-600)})}
    };
    send({ready:true});
 } catch(e){send({failure:'Не удалось запустить Python. Проверь соединение и повтори запуск. '+String(e).slice(0,200)})}
})();

