// Append only. Existing lesson numbers and work positions are persisted in browsers.
function installSystems({lessons,modules,order,projects,assessments,predictionKeys}) {
  const offset=lessons.length, at=n=>offset+n-1;
  const tasks=unit=>unit.tasks.map(t=>({...t,lesson:at(unit.n||unit.after),
    rubric:t.checks.map(c=>c.name)}));
  modules[3]=['Linux, Git и среда разработки','24 урока · От первых команд до командной работы над CLI и выпуска из чистого клона.'];
  const roadmap=[
    ['SQL и PostgreSQL','Схема бронирований, ограничения и транзакции.'],
    ['Django, DRF и FastAPI','Валидация, права доступа и HTTP API.'],
    ['Docker, тестирование и асинхронность','Фоновые задачи, интеграционные тесты, CI/CD и развёртывание.'],
    ['Математика для ИИ','Векторы, производные, вероятность и вычислительные эксперименты. Можно начать после модуля 3.'],
    ['Машинное обучение, нейросети и PyTorch','Базовая модель, обучение и оценка на отдельных данных.'],
    ['Генеративный ИИ и RAG','Поиск по документации, ответы с источниками и оценка качества.'],
    ['ИИ-агенты','Инструменты, разрешения и подтверждение действий.'],
    ['Собственный продукт','Проверка идеи, разработка, выпуск и защита проекта.']
  ];
  roadmap.forEach(([title,desc],j)=>modules[4+j].splice(0,2,title,'В плане · '+desc));
  order.push(systemsModule.lessons.map(u=>at(u.n)));
  for(const u of systemsModule.lessons) {
    const {n,level,predict,decision}=u, all=tasks(u);
    lessons.push({...u, lessonId:all[0].lessonId, head:u.goal,
      min:level==='B'?30:level.includes('U')?55:45,
      req:n===1?[order[2].at(-1)]:[at(n-1)], future:n===24?[]:[at(n+1)],
      items:all.slice(0,4), debug:all.slice(4), must:[all[0].id,all[1].id,all[4].id],
      why:predict.why, ask:decision.question, model:decision.model});
    predictionKeys.push([predict.answer]);
  }
  for(const p of systemsModule.projects) {
    const [first,...extra]=tasks(p);
    projects.push({...first,stageTitle:first.name,name:p.title,summary:p.desc,extra,module:3});
  }
  for(const a of systemsModule.assessments)
    assessments.push({title:a.title,summary:a.desc,end:at(a.after),items:tasks(a)});
}
