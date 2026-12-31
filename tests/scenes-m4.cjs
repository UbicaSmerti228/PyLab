// Use the very same payload as in a dedicated web worker.
const assert=require('node:assert/strict');
const {runGit}=require('../labs/m4/git.js');
require('../labs/m4/shell.js');
require('./scenes-unit.cjs');
let trace,failures=0;
global.releaseQuery='';
global.Worker=class {
 async postMessage({task,commands}){
  try{
   const result=await (task.runtime==='git'?runGit:runShell)(task,commands);
   trace=result.visualFrames;
   if(!task.fixture.exampleConfig){
    const plain=await (task.runtime==='git'?runGit:runShell)({...task,visualMode:false},commands);
    const {visualFrames,...rest}=result;
    assert.deepEqual(rest,plain);
   }
   this.onmessage({data:result});
  }catch(err){console.error(commands,err);this.onerror()}
 }
 terminate(){}
};
const defaults=['Да','reports','Нет','2','Да','2','740','8001','/opt/tools','A','0','Нет','Нет','B','B','1','13','C','Нет','SSH','Нет','Нет','Да','Нет'];
const second=['Да','work','Да','2','Нет','2','640','8002','/usr/bin','B','2','Да','Да','C','A','2','12','B','Да','Стоп','Да','Да','Нет','Да'];
const file=repo=>repo.files.find(v=>v.path==='note');
function inspect(n,mode){
 const states=trace.map(x=>x.state),z=states.at(-1),repo=z.repos?.[0];
 const head=r=>r.commits.find(c=>c.oid===r.head.oid);
 if(n===2&&mode==='cd missing')assert.equal(states[1].cwd,states[2].cwd);
 if(n===6&&mode==='2> errors')assert(states[1].segments[0].err&&states[1].segments[0].errTo.endsWith('/errors'));
 if(n===9)assert.equal(z.python,z.segments[0].out.trim());
 if(n===6&&mode==='| wc -l')assert.equal(states[1].segments[1].input,'WARN delay\nWARN retry\n');
 if(n===8)assert(z.procs.length>=1);
 if(n===12)assert.deepEqual(states[4].debug.locals,[['seats','6']]);
 if(n===13&&mode==='.gitignore'){
  const cache=repo.files.find(x=>x.path==='cache/new');assert(cache.ignored&&!cache.index&&cache.worktree);
 }
 if(n===14){
  const v=file(states[3].repos[0]);assert.deepEqual([v.head,v.index,v.worktree],['A\n','B\n','C\n']);
 }
 if(n===15)assert.equal(states.at(-3).repos[0].head.oid,repo.head.oid);
 if(n===16||n===17&&mode!=='Отменить'){
  const prior=states.at(-2).repos[0],feature=repo.refs.find(v=>v.name==='feature').oid;
  if(mode==='Одна линия')assert.equal(repo.head.oid,feature);
  else assert.deepEqual(head(repo).parents,[prior.head.oid,feature]);
 }
 if(n===17){
  assert.deepEqual(states[1].repos[0].conflict,['note']);
  assert(file(states[1].repos[0]).unresolved);
  assert(!file(repo).unresolved);
  assert.deepEqual(repo.conflict,[]);
  if(mode==='Отменить')assert.deepEqual(repo.files,states[0].repos[0].files);
 }
 if(n===18&&mode==='revert')assert.equal(head(repo).parents[0],states[0].repos[0].head.oid);
 if(n===19&&mode!=='Только push'){
  const [work,peer,origin]=states[7].repos;
  assert.equal(work.head.oid,states[0].repos[0].head.oid);
  assert.equal(work.refs.find(v=>v.name==='origin/main').oid,origin.head.oid);
  assert.equal(peer.head.oid,origin.head.oid);
 }
 if(n===21&&z.prs.length)assert.equal(states.find(s=>s.prs.length).repos.at(-1).head.oid,states[0].repos[0].head.oid);
 if(n===22&&z.release)assert.equal(z.release.oid,repo.tags[0].oid);
 if(n===24){assert(z.checked.work&&!z.checked.clean);assert.equal(z.checked.verify,mode==='Сохранить в Git')}
}
(async()=>{
 let total=0;
 for(let n=1;n<=24;n++){
  const d=experiments.byId.get('m4.l'+String(n).padStart(2,'0')),trials=[d.defaults];
  d.inputs.forEach((v,i)=>{
   for(const x of v.choices??(v.type==='number'?[v.min,v.max]:['','Тест',"О'Брайен"])){
    const row=d.defaults.slice();row[i]=x;trials.push(row);
   }
  });
  const answers=[];
  for(const entry of new Set(trials.map(t=>JSON.stringify(t)))){
   const args=JSON.parse(entry),m=d.build(...args);
   try{
    const v=await m.load(new AbortController().signal);
    assert(v.frames.length===m.frames.length&&v.frames.every((f,k)=>f.line===k&&f.parts.length));
    assert(m.options.includes(v.answer),v.answer);
    if(n>=14||n===13&&args[0]==='.gitignore')assert(!trace.some(v=>v.exitCode),JSON.stringify(trace.filter(v=>v.exitCode).map(v=>v.output)));
    inspect(n,args[0]);answers.push(v.answer);total++;
   }catch(error){failures++;console.error(n,args,error.message)}
  }
  console.log(n,answers);
  if(answers[0]!==defaults[n-1]||answers[1]!==second[n-1]){failures++;console.error('Expected',defaults[n-1],second[n-1])}
 }
 console.log(total,'worker fixtures,',failures,'errors');assert.equal(failures,0)
})();
