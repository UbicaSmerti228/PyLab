// Load precisely the versioned scene scripts used by index.html.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {spawnSync}=require('node:child_process');
global.document={addEventListener(){}};
const scripts=[...fs.readFileSync('index.html','utf8').matchAll(/src="([\w./-]+\.js)\?/g)].map(x=>x[1]);
for(const name of scripts.filter(n=>['visual.js','module3.js','labs/m4/data.js','labs/m4/install.js','course.js','platform.js'].includes(n)||n.startsWith('scenes/')))
 vm.runInThisContext(fs.readFileSync(name,'utf8'),{filename:name});
const all=platform.catalog.flatMap(m=>m.lessons.map(l=>l.lessonId)),defs=experiments.byId;
const limit=Number(process.argv[2]||4);
assert.equal(platform.tasks.size,598);
assert.deepEqual([...defs.keys()].filter(k=>!k.startsWith('project.')).sort(),platform.catalog.slice(0,limit).flatMap(m=>m.lessons.map(l=>l.lessonId)).sort());
assert.equal(new Set([...defs.values()].map(d=>d.sceneId)).size,defs.size);
const cases=[],counts={};
for(const [id,d] of defs){
 const trials=[d.defaults];
 d.inputs.forEach((v,i)=>{
  for(const x of v.choices??(v.type==='number'?[v.min,v.max]:['','Тест'])){
   const data=d.defaults.slice();data[i]=x;trials.push(data);
  }
 });
 const variants={
 'python.59':id==='python.59'?[-1,0,1,2,3,5].flatMap(n=>d.inputs[0].choices.map(x=>[x,n,'3, запрос, 1'])):[],
 'python.60':id==='python.60'?[8,-1,10].flatMap(n=>d.inputs[1].choices.flatMap(x=>d.inputs[2].choices.map(y=>[n,x,y]))):[],
 'python.61':[['Яркость',9,8],['Яркость',9,-1]],
 'python.62':[['print([ticket])'," O'Neil ",1,'Отключён']],
 'python.63':['==','is','__eq__'].flatMap(x=>['second','alias','строка'].map(y=>[x,y,2,8])),
 'python.70':id==='python.70'?d.inputs[0].choices.flatMap(x=>d.inputs[1].choices.map(y=>[x,y,'actual == expected'])):[],
 'project.oop-p65-1':[[11,14,'A','Экран'],[11,14,'Б','Доска'],[12,14,'A','Экран']],
 'project.oop-p71-1':['оплата','ошибка?','  '].map(x=>[x,'Есть','RuleModel','label']),
 'python.29':[['2 6 8 11 18 23 30',19,'lo <= hi'],['30',30,'lo <= hi'],['30',30,'lo < hi'],['8 6',8,'lo <= hi'],['',1,'lo <= hi']],
 'python.28':[['2 2 1','>=','Вставки'],['2 2 1','>','Вставки']],
 'python.31':[['Два маршрута','LIFO'],['Два маршрута','FIFO']],
 'python.23':[['13, шаг 5','n != 0']],
 'python.42':[[5,0,-1],[2,2,1],[1,8,0]],
 'python.16':[['30 60 90','Чтение',4],['','Чтение',0]],
 'python.7':[['Задать границы',1,4,1],['Задать границы','—',-1,-1],['Задать границы',-1,'—',-2],['Задать границы','—','—',0]],
 'python.3':[0,59,60,61,137,255].flatMap(n=>['Полные минуты','Начатые минуты','Остаток'].map(x=>[n,x])),
 'python.1':d.sceneId.includes('typed-plus')?d.inputs[0].choices.flatMap(p=>d.inputs[1].choices.flatMap(l=>d.inputs[2].choices.map(r=>[p,l,r]))):[],
 'python.5':[[0,30],[120,120],[120,0]].map(([a,b])=>['Экономия',48000,2,2,3,a,b]),
 'python.11':['True','False'].flatMap(a=>['True','False'].map(b=>['Закон де Моргана',0,a,b])),
 'python.12':[[101,'>','Внутри else'],[100,'>=','После условия']],
 'python.13':[69,70,89,90,95].flatMap(x=>['≥ 90','≥ 70'].map(order=>[order,x]))
 };
 trials.push(...(variants[id]||[]));
 if(!id.startsWith('m4.')){
  // Exercise interactions between fields, including empty inputs and boundary values.
  const groups=d.inputs.map(v=>v.choices??(v.type==='number'?[v.min,v.value,v.max]:[v.value,'', " O'Neil 🐍 "]));
  if(groups.reduce((n,g)=>n*g.length,1)<=250)
   trials.push(...groups.reduce((rows,values)=>rows.flatMap(row=>values.map(v=>[...row,v])),[[]]));
 }
 for(const encoded of new Set(trials.map(t=>JSON.stringify(t)))){
  const args=JSON.parse(encoded),m=d.build(...args);
  assert(m.frames,id+encoded);
  assert((m.invalid?m.frames.length===1:m.frames.length>1)&&m.code&&m.question&&m.why,id);
  assert.deepEqual(m.frames,d.build(...args).frames,id);
  assert(m.frames.every(f=>f.line>=0&&f.line<=m.code.split('\n').length&&f.parts.length),id+encoded);
  if(!m.load){
    assert(!m.options.length||m.options.includes(m.answer),id+encoded);
    if(!m.invalid)cases.push({id,args,code:m.main??m.code,books:m.books,stdin:m.stdin||'',expected:String(m.expected)});
  }
  counts[id]=(counts[id]||0)+1;
 }
}
// Never execute browser input. Only author-controlled variants of the teaching examples.
const result=spawnSync('python',['-I','-c',String.raw`
import io, contextlib, sys, json, tempfile, pathlib
cases=json.load(sys.stdin)
fail=[]
tmp=tempfile.TemporaryDirectory()
sys.path.insert(0,tmp.name)
for case in cases:
    out=io.StringIO()
    if case.get('books'):
        sys.modules.pop('books',None)
        pathlib.Path(tmp.name,'books.py').write_text(case['books'])
    sys.stdin=io.StringIO(case['stdin'])
    try:
        with contextlib.redirect_stdout(out):
            exec(case['code'],{'__name__':'__main__'})
        got=out.getvalue().removesuffix('\n')
    except Exception as exc:
        got=type(exc).__name__
    if got!=case['expected']:
        fail.append((case['id'],case['args'],case['expected'],got))
print(len(cases),'Python variants,',len(fail),'mismatches')
for v in fail[:15]:print(v)
sys.exit(bool(fail))
`],{input:JSON.stringify(cases),encoding:'utf8',timeout:45000,maxBuffer:16000000});
console.log(result.stdout);if(result.stderr)console.error(result.stderr);
assert.equal(result.status,0);
if(process.env.RESULTS)fs.writeFileSync(process.env.RESULTS,JSON.stringify(counts));
console.log(all.filter(id=>defs.has(id)).length,'lessons,',defs.size,'models,',platform.tasks.size,'tasks');
