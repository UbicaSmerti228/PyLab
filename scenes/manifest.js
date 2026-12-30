// Keys match platform.catalog. Models return immutable views, never course records.
const experiments=(()=>{
  const byId=new Map();
  function add(id,slug,title,objective,fields,build){
    const lessonId=typeof id==='number'?'python.'+id:id;
    if(byId.has(lessonId))throw Error('Повтор сцены '+lessonId);
    const unit=platform.catalog.find(m=>m.lessons.some(l=>l.lessonId===lessonId));
    if(!unit&&!lessonId.startsWith('project.'))throw Error(lessonId);
    const inputs=fields.map(f=>Array.isArray(f)?{label:f[0],choices:f.slice(1),value:f[1]}:f);
    byId.set(lessonId,{lessonId,sceneId:lessonId+'.'+slug,version:1,module:unit?.moduleId,
      title,objective,inputs,build,defaults:inputs.map(f=>f.value)});
  }
  const num=(label,value,min,max,step=1)=>({label,value,min,max,step,type:'number'});
  const text=(label,value,maxLength=24)=>({label,value,maxLength,type:'text'});
  const frame=(line,caption,...parts)=>({line,caption,parts:parts.filter(Boolean)});
  const story=(code,question,answer,why,frames,options=[],expected=answer)=>({
    code,question,answer:String(answer),why,frames,options:[...new Set(options.map(String))],expected});
  const py=v=>v===null?'None':typeof v==='boolean'?(v?'True':'False'):
    Array.isArray(v)?'['+v.map(py).join(', ')+']':typeof v==='string'?
    "'"+v.replaceAll('\\','\\\\').replaceAll("'","\\'").replaceAll('\n','\\n')+"'":String(v);
  const strip=(...values)=>({type:'flow',values});
  const box=(label,value,hot=false,key=label)=>({type:'box',label,value:String(value),hot,key});
  const tape=(items,selected=[],label='Позиции',keys)=>({type:'tape',items:Array.from(items,String),selected:[selected].flat(),label,keys});
  const table=(headers,rows,active=-1)=>({type:'table',headers,rows,active});
  const bars=(rows,max)=>({type:'bars',rows,max:max||Math.max(1,...rows.map(r=>Math.abs(r[1])))});
  const path=(items,active)=>({type:'path',items,active});
  const axis=(marks,x)=>({type:'axis',marks,x});
  const out=value=>box('Вывод',value===''?'—':value,true,'stdout');
  return {byId,add,num,text,frame,story,py,strip,box,tape,table,bars,path,axis,out};
})();
