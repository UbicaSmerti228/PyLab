// Positional keys remain the storage contract for the original course.
const platform = (() => {
  const adapters = new Map(), tasks = new Map();
  const id = i => lessons[i].lessonId || 'python.' + i;
  const catalog = order.map((row, m) => {
    const moduleId = 'm' + (m+1);
    const groups = projects.filter(p => p.module === m);
    const units = row.map(i => {
      const l = lessons[i];
      const projectRef = l.projectRef ?? groups.find(p => row.indexOf(p.lesson) >= row.indexOf(i))?.id;
      return {
        moduleId, lessonId:id(i), prereqIds:l.req.map(id), learningOutcome:l.goal,
        runtime:l.runtime || 'python', review:l.review, sourceRefs:l.sourceRefs || [],
        projectRef, taskIds:[...l.items,...l.debug].map(t=>t.id)
      };
    });
    function add(t, i, projectRef) {
      if(tasks.has(t.id)) throw Error('Duplicate task '+t.id);
      const runtime = t.runtime || 'python';
      tasks.set(t.id, {
        moduleId, lessonId:id(i), taskId:t.id, runtime, grader:runtime,
        fixtureVersion:t.fixtureVersion || 1, hints:t.hints || [],
        starterFiles:t.starterFiles || {[runtime==='python'?'main.py':'commands.txt']:t.starter || ''},
        rubric:t.rubric || [t.desc], projectRef
      });
    }
    for(const i of row) for(const t of [...lessons[i].items,...lessons[i].debug]) add(t,i);
    for(const p of groups) for(const t of [p,...p.extra]) add(t,p.lesson,p.id);
    for(const a of assessments.filter(a=>row.includes(a.end))) for(const t of a.items) add(t,t.lesson ?? a.end);
    return {moduleId,title:moduleLabels[m],lessons:units};
  });

  function report({cases=[],status,diagnostic='',durationMs=0,environment='browser'}={}) {
    const passed = cases.filter(c=>c.passed===true).length;
    status ??= !cases.length ? 'not_run' : passed===cases.length ? 'passed' : 'failed';
    return {status,passed,total:cases.length,cases,diagnostic:diagnostic ||
      cases.find(c=>!c.passed)?.diagnostic || '',durationMs:Math.round(durationMs),environment};
  }
  function register(runtime,adapter) {
    if(adapters.has(runtime)) throw Error('Duplicate adapter '+runtime);
    adapters.set(runtime, adapter);
  }
  function grade(task,...args) {
    return adapters.get(tasks.get(task.id).grader).grade(task,...args);
  }
  register('python',{
    grade(task,results,start) {
      const durationMs=performance.now()-start;
      if(!results || results.length!==task.tests.length)
        return report({status:'unavailable',diagnostic:'Среда Python не вернула результат.',durationMs});
      const cases=results.map((r,j)=>({
        name:'Тест '+(j+1),passed:verdict(r,task.tests[j]),diagnostic:r.error||r.hint||(verdict(r,task.tests[j])?'':'Проверь вывод.')
      }));
      return report({cases,durationMs});
    }
  });
  function selfReview(reflection) {
    return report({status:reflection?'self_review':'not_run',environment:'browser'});
  }
  return {catalog,tasks,adapters,register,grade,report,selfReview};
})();
