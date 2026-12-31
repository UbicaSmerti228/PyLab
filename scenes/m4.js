(()=>{
const {add,num,text,py,frame:f,story:s,box:b,strip:flow,tape:t,table:T,bars,path,axis,out}=experiments;
function simulate(task,commands,signal){
 return new Promise((resolve,reject)=>{
  const w=new Worker('labs/m4/worker.js'+releaseQuery);
  function close(data){
    clearTimeout(timer);w.terminate();signal.removeEventListener('abort',cancel);
    if(data?.visualFrames)resolve(data.visualFrames);else reject(Error('Нет трассы'));
  }
  const cancel=()=>close(),timer=setTimeout(cancel,15000);
  signal.addEventListener('abort',cancel);w.onerror=cancel;w.onmessage=e=>close(e.data);
  w.postMessage({task,commands});
 });
}
function demo(runtime,fixture,commands,question,options,why,describe,answer){
 const code=commands.join('\n');
 const initial=f(0,'Учебная модель в браузере. Команды выполняются в изолированной копии.',b('Среда',runtime==='git'?'Git в памяти':'Симулятор shell'));
 const view=s(code,question,'',why,[initial,...commands.map(()=>initial)],options);
 view.load=async signal=>{
   const trace=await simulate({runtime,fixture,visualMode:true},code,signal);
   const frames=trace.map((r,i)=>{
     const [caption,...parts]=describe(r.state,i,r,trace.slice(0,i+1));
     return f(i,caption,...parts,i&&r.output?b('Вывод · код '+r.exitCode,r.output):null);
   });
   return {frames,answer:String(answer(trace.at(-1).state,trace))};
 };
 return view;
}
const fileTable=repo=>T(['Файл','Рабочий','Индекс','HEAD'],repo.files.map(row=>[row.path,...[row.worktree,row.unresolved?'Конфликт':row.index,row.head].map(x=>x?.trimEnd()??'∅')]));
add('m4.l14','git-layers','Что войдёт в коммит?','Сопоставь три версии note. Индекс хранит выбранное состояние файла.',
 [['После правки C','Только commit','Снова добавить note'],['Второй файл','Не менять','Записать D']],(mode,extra)=>{
 const stage=mode.startsWith('Снова');
 return demo('git',{base:{note:'A\n',plan:'A\n'}},
 ['write note B','git add note','write note C',...(extra==='Не менять'?[]:['write plan D']),...(stage?['git add note']:[]),'git commit -m Снимок','git status'],
 'Какое содержимое note будет в HEAD?',['A','B','C'],'Коммит берёт подготовленное содержимое. После новой правки индекс обновляет только следующий git add.',
 ({repos:[repo]},i,r)=>[!i?'Сначала все три версии одинаковы.':r.command.startsWith('write')?'Редактирование меняет рабочий файл.':r.command.startsWith('git add')?'Текущая версия note попадает в индекс.':r.command.startsWith('git commit')?'Снимок построен из индекса.':'Проверь, какие правки остались вне коммита.',fileTable(repo),b('HEAD → '+repo.head.symbolicRef,repo.head.oid.slice(0,7))],
 state=>state.repos[0].files.find(v=>v.path==='note').head.trim());
});
const lesson=(n,...args)=>add('m4.l'+String(n).padStart(2,'0'),...args);
const shell=(...args)=>demo('shell',...args),gitLab=(...args)=>demo('git',...args);
const cwd='/home/learner/work',file=(st,name)=>st.files.find(v=>v.path===cwd+'/'+name);
const tree=st=>T(['Путь от work','Содержимое'],st.files.filter(v=>v.path.startsWith(cwd+'/')).map(v=>[v.path.slice(cwd.length+1)+(v.dir?'/':''),v.dir?'папка':v.text||'пусто']));
const tokens=st=>st.segments.map(x=>t(x.argv,0,'Аргументы · программа под номером 0'));
const yes=['Да','Нет'],yn=v=>v?'Да':'Нет',last=(st,trace)=>trace.at(-1),exit=(st,trace)=>last(st,trace).exitCode;
lesson(1,'prompt','Кто выполняет команду?','Терминал показывает приглашение. Введи команду у $ в shell. Из >>> сначала выйди из Python. Версия учебная.',
 [['Ввод','echo привет','python3 --version','unknown'],['Приглашение','$','>>>']],(cmd,prompt)=>
 shell({},[cmd],'Завершится ли команда в shell с кодом 0?',yes,'Shell ищет программу или встроенную команду. Если имя неизвестно, запуск не состоится.',
 (st,i,r)=>[i?'Управление вернулось к shell.':prompt==='>>>'?'У >>> ожидается выражение Python. Сначала выйди в shell.':'Терминал передаёт ввод в shell.',flow('Терминал',...prompt==='>>>'?['Python · >>>','выход']:[],'shell · $'),...tokens(st),i&&b('Статус',r.exitCode,true)],(st,tr)=>yn(!exit(st,tr))));
lesson(2,'cwd','Точка отсчёта','В какой папке ты окажешься? Сравни чтение каталога и переход в него.',
 [['Маршрут','cd reports','ls reports','cd missing','cd /home/learner/work/reports','cd reports и обратно']],mode=>
 shell({files:{'reports/day.txt':'понедельник'}},['ls reports',...mode.endsWith('обратно')?['cd reports','cd ..']:[mode],'pwd'],
 'Как называется конечная папка?',['reports','work','missing'],'ls показывает содержимое. Только успешный cd меняет текущую папку.',
 (st,i,r)=>[r.exitCode?'Путь не найден. Положение сохранилось.':'Текущая папка отмечена в пути.',flow(...st.cwd.split('/').filter(Boolean)),tree(st)],st=>st.cwd.split('/').at(-1)));
lesson(3,'paths','Копия или перенос?','Копия живёт отдельно. В опыте с занятым именем проверь содержимое назначения до перезаписи.',
 [['Последнее действие','mv','cp'],['Путь назначения','Свободен','Занят']],(cmd,mode)=>
 shell({files:{'source.txt':'A\n',...mode==='Занят'?{'archive/result.txt':'C\n'}:{}},dirs:['archive']},
 ['mkdir backup','cp source.txt backup/source.txt','echo B > backup/source.txt',cmd+' backup/source.txt archive/result.txt'],
 'Останется ли backup/source.txt?',yes,'cp создаёт ещё один файл. mv переносит его и убирает прежний путь.',
 (st,i)=>[i===3&&mode==='Занят'?'Следующая операция заменит C в архиве.':'Сверь пути и значения.',tree(st)],st=>yn(file(st,'backup/source.txt'))));
const log='INFO start\nWARN delay\nINFO ready\nERROR disk\nWARN retry\n';
lesson(4,'log','Строки журнала','Меняй способ отбора. Исходный журнал останется прежним.',
 [['Чтение','head','tail','grep -F WARN','grep -F DEBUG'],num('Число строк для head и tail',2,1,5)],(cmd,n)=>
 shell({files:{'service.log':log}},['cat service.log',(cmd.startsWith('grep')?cmd:cmd+' -n '+n)+' service.log'],
 'Сколько строк вернёт последняя команда?',[0,1,2,3,4,5],'head и tail отбирают позиции. grep ищет в каждой строке подстроку и возвращает код 1 при отсутствии совпадений.',
 (st,i,r)=>[i===2?'Сверь отобранные строки и исходник.':'Чтение не изменяет файл.',T(['№','Событие','Отбор'],file(st,'service.log').text.trim().split('\n').map((line,k)=>[k+1,line,r.output?.includes(line)?'✓':'—']))],
 st=>st.segments[0].out.split('\n').length-1));
lesson(5,'glob','Как shell делит строку','Сравни список аргументов с исходной строкой команды. Правила относятся к учебной оболочке.',
 [['Шаблон',"'*.txt'",'*.txt'],['Имя',"'team notes.txt'",'team notes.txt'],['daily.txt','В work','В sub']],(glob,name,folder)=>
 shell({files:{'team notes.txt':'plan','raw.log':'log','sub/week.txt':'week',[folder==='В work'?'daily.txt':'sub/daily.txt']:'day'}},
 ['cat '+name,'find . -name '+glob],'Будет ли среди результатов find файл sub/week.txt?',yes,'Кавычки передают шаблон как один аргумент find. Без них shell сначала ищет совпадения в текущей папке.',
 (st,i,r)=>[r.exitCode?'Проверь, сколько аргументов получила программа.':'Сравни имена и позиции аргументов.',tree(st),...tokens(st)],st=>yn(st.segments[0].out.includes('sub/week.txt'))));
lesson(6,'streams','Куда уходят потоки?','Сравни трубу и файлы. Осторожно с > в исходный журнал — файл очищается ещё до чтения.',
 [['Назначение','| wc -l','> report','>> report','> service.log','2> errors']],mode=>{
 const err=mode==='2> errors';
 return shell({files:{'service.log':log,report:'вчера\n'}},['grep -F WARN '+(err?'missing':'service.log')+' '+mode,err?'cat errors':mode[0]==='>'?'cat '+mode.split(' ').at(-1):'wc -l service.log'],
 'Сколько строк выдаст сам grep через stdout?',[0,1,2,5],'Труба передаёт stdout. Ошибки идут через stderr, а >> сохраняет старое содержимое.',
 (st,i,r)=>[i===1?'Сверь выход первой программы и вход второй или файл.':'Проверь содержимое файлов.',
 ...st.segments.flatMap(x=>[flow(x.argv[0],x.outTo||'stdout',x.out||'пусто'),x.input&&b('stdin',x.input),x.err&&b('stderr → '+(x.errTo||'терминал'),x.err)]),tree(st),b('Маршрут',mode)],(st,tr)=>tr[1].state.segments[0].out.split('\n').length-1)
});
lesson(7,'permissions','Матрица прав','Чтение r даёт 4, запись w даёт 2, исполнение x даёт 1. Сложи права внутри каждой строки.',
 [['Изменение','u+x','o-r','g+w','u-x','777'],['Начать с','640','740','644']],(mode,start)=>
 shell({files:{run:{text:'demo',mode:parseInt(start,8)}}},['stat -c %a run','chmod '+mode+' run','stat -c %a run'],
 'Какой режим получится?',['640','740','644','744','660','760','664','777'],'u, g и o меняют права владельца, группы и остальных. Разрешение всем всего редко оправдано.',
 (st,i)=>{
  const digits=file(st,'run').mode.toString(8).padStart(3,'0');
  return [i===2?'Сравни изменённую строку.':'Одна восьмеричная цифра на строку.',T(['Кто','r','w','x'],[...digits].map((n,j)=>[['Владелец','Группа','Остальные'][j],...[4,2,1].map(bit=>n&bit?'✓':'—')]),'ugo'.indexOf(mode[0])),b('Режим',digits,true)];
 },st=>file(st,'run').mode.toString(8)));
lesson(8,'signals','Кто слушает порт?','Посмотри таблицу jobs и выбери, кому отправить TERM. PID обозначает процесс, % — задание.',
 [['Цель','%1','%2','410','411','8001']],target=>
 shell({procs:[{pid:410,job:1,port:8001,name:'api'},{pid:411,job:2,port:8002,name:'web'}]},
 ['jobs','ss -ltn','kill -TERM '+target,'ss -ltn'],'Какой порт освободится?',['8001','8002','Ни один'],'Сигнал направляют по PID или номеру задания. Номер порта для этого не подходит.',
 (st,i,r)=>[r.exitCode?'Такого процесса нет.':'Здесь только учебные процессы.',T(['PID','Имя','Порт','Задание'],st.procs.map(p=>[p.pid,p.name,p.port,'%'+p.job])),b('Занятые порты',st.procs.map(p=>p.port).join(', '))],
 (st,tr)=>tr[0].state.procs.find(p=>!st.procs.some(x=>x.pid===p.pid))?.port||'Ни один'));
lesson(9,'path','Поиск в PATH','Поставь нужный каталог первым. Проследи, где остановится поиск.',
 [['Порядок','/opt/tools:/usr/bin','/usr/bin:/opt/tools','/usr/local/bin:/usr/bin','/empty']],dirs=>
 shell({files:{'/opt/tools/python3':{text:'demo',mode:0o755}}},['export PATH='+dirs,'command -v python3'],
 'Где найден python3?',['/usr/bin','/usr/local/bin','/opt/tools','Не найден'],'Оболочка просматривает каталоги слева направо до первого исполняемого файла.',
 st=>['Сверь порядок и результат поиска.',t(st.env.PATH.split(':'),st.env.PATH.split(':').findIndex(v=>st.python===v+'/python3'),'PATH'),b('python3',st.python||'Не найден')],st=>st.python.replace('/python3','')||'Не найден'));
lesson(10,'venv','Куда установился пакет?','Создай две среды. В симуляторе пакеты устанавливаются только через выбранный Python. На компьютере pip может вести к другому интерпретатору.',
 [['Установка','A','B'],['Способ','python -m pip','pip']],(name,pip)=>
 shell({files:{'deps.lock':'pylab-demo==1.0.0\n','tools.lock':'sample-utils==2.1.0\n'}},
 ['python3 -m venv A','python3 -m venv B','source B/bin/activate','python -m pip install -r tools.lock','deactivate','source '+name+'/bin/activate',pip+' install -r deps.lock','deactivate'],
 'Где окажется pylab-demo?',['A','B','Нигде'],'В этом тренажёре отдельная команда pip недоступна. Деактивация восстанавливает PATH, пакеты остаются в среде.',
 (st,i,r)=>[r.exitCode?'Вызови pip как модуль интерпретатора.':'В первой строке виден активный интерпретатор.',b('python3',st.python),b('PATH',st.env.PATH),T(['Среда','Установленные пакеты'],[['Система','без изменений'],...st.packages.map(([p,v])=>[p.split('/').at(-1),v.join(', ')||'—'])])],
 st=>st.packages.find(([,v])=>v.includes('pylab-demo==1.0.0'))?.[0].split('/').at(-1)||'Нигде'));
lesson(11,'argv','Заявка на бронь','Проверь имя с пробелами и границы от 1 до 180 минут. Здесь запускается модель booking.py.',
 [text('Комната','Small room'),num('Минуты',30,0,240)],(room,n)=>
 shell({files:{'booking.py':'# учебный CLI'}},['pwd',`python3 booking.py --room '${room.replaceAll("'","'\\''")}' --minutes ${n}`],
 'Какой код выхода получит shell?',[0,1,2],'Одна пара кавычек сохраняет пробелы в имени. Пустое имя и недопустимое число минут отклоняются.',
 (st,i,r)=>[i===2?r.exitCode?'Бронь отклонена.':'Бронь подтверждена.':'Сначала проверим рабочую папку.',b('Папка',st.cwd),...tokens(st),i===2&&b('Код выхода',r.exitCode,true)],exit));
lesson(12,'debugger','Перед какой строкой пауза?','Учебный cost.py вычисляет стоимость шести мест. Сравни локальные переменные до и после шага.',
 [['Когда читать total','До шага','После шага']],mode=>{
 const step=mode==='После шага';
 return shell({files:{'cost.py':'seats = 6\ntotal = seats * 5\nprint(total)'}},['pwd','debug open cost.py','debug break 2','debug run',...step?['debug step']:[],'debug inspect total'],
 'Доступно ли total при чтении?',yes,'Точка останова ставит выполнение на паузу перед указанной строкой. step выполняет её.',
 (st,i,r)=>[r.exitCode?'Присваивание ещё не выполнено.':'Стрелка отмечает следующую строку.',b('Папка',st.cwd),T(['№','cost.py'],file(st,'cost.py').text.split('\n').map((line,j)=>[j+1,line]),st.debug.line-1),b('Локальные имена',st.debug.locals.map(v=>v.join(' = ')).join(', ')||'—')],st=>yn(st.debug.locals.some(([key])=>key==='total')))
});
const getRepo=(st,id=st.active)=>st.repos.find(repo=>repo.repo===id);
const short=id=>id?.slice(0,7)??'—',ref=(repo,name)=>repo.refs.find(v=>v.name===name)?.oid;
const tip=repo=>repo.commits.find(c=>c.oid===repo.head.oid);
function graph(repo){
 const rows=repo.commits.map(c=>[short(c.oid)+' · '+c.message,c.parents.map(x=>'← '+short(x)).join(' ')||'корень',
  [...repo.refs,...repo.tags].filter(v=>v.oid===c.oid).map(v=>(v.name===repo.head.symbolicRef&&c.oid===repo.head.oid?'HEAD → ':'')+v.name).join(', ')||'—']);
 return T([repo.repo+' · снимок','Родители','Ссылки'],rows,repo.commits.indexOf(tip(repo)));
}
const remotes=st=>T(['Копия','main','origin/main'],st.repos.map(r=>[r.repo,short(ref(r,'main')),short(ref(r,'origin/main'))]),st.repos.indexOf(getRepo(st)));
const boundary=code=>T(['Вход','Ожидаем','Факт'],[99,100,101].map(n=>[n,yn(n>=100),yn(code.includes('>=')?n>=100:n>100)]),1);
lesson(13,'quality','Три разные проверки','Учебный Ruff проверяет импорт и пробелы. Тест сравнивает два известных условия. В опыте с Git проследи за кэшем.',
 [['Опыт','Условие >','Условие >=','.gitignore'],['Ruff','Исправить оба','Только check','Только format']],(mode,fix)=>{
 if(mode==='.gitignore')return gitLab({base:{'cache/old':'1\n'},inspect:['cache/old','cache/new']},
 ["write .gitignore 'cache/'",'write cache/new 2','git add .','git status'],'Останется ли cache/old в индексе?',yes,'Правила исключают новые файлы. Уже отслеживаемый файл остаётся под контролем Git.',
 st=>['Сравни рабочий каталог и индекс.',fileTable(getRepo(st)),b('Вне индекса',getRepo(st).files.filter(v=>v.ignored&&!v.index).map(v=>v.path).join(', ')||'—')],st=>yn(getRepo(st).files.find(v=>v.path==='cache/old')?.index));
 const code='import os\nfree = total '+mode.split(' ')[1]+' 100  \n';
 return shell({files:{'booking.py':code}},['ruff check booking.py','ruff format --check booking.py',...fix!=='Только format'?['ruff check --fix booking.py']:[],...fix!=='Только check'?['ruff format booking.py']:[],'cat booking.py'],
 'Сработает ли бесплатная доставка на 100?',yes,'Сравни > и >= при равенстве. Форматирование не меняет условие.',
 st=>{
  const source=file(st,'booking.py').text;
  return ['Тесты на фиксированных примерах выполняются отдельно от Ruff.',b('Импорт',source.startsWith('import')?'F401':'✓'),b('Формат',/ +\n/.test(source)?'Лишние пробелы':'✓'),boundary(source)]
 },st=>yn(file(st,'booking.py').text.includes('>=')))
});
lesson(15,'history','Читаем историю','Сравни один общий коммит и два отдельных. Посмотри, что видно у первого родителя HEAD.',
 [['Стратегия','Два коммита','Один коммит']],mode=>
 gitLab({base:{readme:'A\n',config:'1\n'}},['write readme B','git add readme',...mode.startsWith('Два')?['git commit -m Текст']:[],
 'write config 2','git add config','git commit -m Настройка','git log --oneline','git show HEAD~1:readme'],
 'Какой readme сохранён в HEAD~1?',['A','B'],'~1 идёт к первому родителю. Чтение снимка не перемещает HEAD.',
 st=>['Стрелки направлены к родителям.',graph(getRepo(st)),fileTable(getRepo(st))],(st,tr)=>tr.at(-1).output.trim()));
lesson(16,'branches','Движение веток','Слей feature в main. Сравни общий путь и две независимые линии изменений.',
 [['История','Одна линия','Расхождение']],mode=>
 gitLab({base:{note:'A\n'}},['git switch -c feature','write note B','git add note','git commit -m Правка','git switch main',
 ...mode==='Расхождение'?['write plan C','git add plan','git commit -m План']:[],'git merge feature'],
 'Сколько родителей у итогового HEAD?',[0,1,2],'При fast-forward main переходит на готовый снимок. После расхождения слияние записывает обоих родителей.',
 (st,i,r)=>[r.command==='git merge feature'?'Найди новый адрес main.':'HEAD показывает текущую ветку.',graph(getRepo(st)),fileTable(getRepo(st))],st=>tip(getRepo(st)).parents.length));
lesson(17,'conflict','Разрешение конфликта','Две ветки изменили время встречи. Выбери итог или отмени слияние и проверь новый файл plan.',
 [['Решение','Объединить','Отменить'],['Время','13','12','14']],(mode,time)=>
 gitLab({base:{note:'10\n'},branches:{main:[{message:'Наше время',files:{note:'12\n'}}],feature:[{message:'Их время',files:{note:'14\n',plan:'new\n'}}]}},
 ['git merge feature','git status',...mode==='Отменить'?['git merge --abort']:['write note '+time,'git add note','git commit -m Встреча']],
 'Какое время будет в note у HEAD?',['10','12','13','14'],'После разрешения конфликта подготовь файл. Отмена возвращает исходное состояние main, включая отсутствие plan.',
 (st,i,r)=>{
  const repo=getRepo(st);
  return [r.command.endsWith('--abort')?'Слияние отменено. Проверь индекс.':repo.files.some(v=>v.unresolved)?'В индексе пока три версии. Подготовь согласованный результат.':repo.conflict.length?'Файл подготовлен. Осталось записать коммит слияния.':'Сопоставь ветки и результат.',T(['Предок','main','feature'],[['10','12','14']]),graph(repo),fileTable(repo)]
 },st=>getRepo(st).files.find(v=>v.path==='note').head.trim()));
lesson(18,'undo','Что именно отменится?','Сопоставь изменения индекса, рабочего файла и истории. Журнал reflog локален для этой копии.',
 [['Действие','restore --staged','restore','Оба по очереди','revert']],action=>{
 const undo=action==='revert';
 return gitLab({base:{note:'A\n'},...undo?{branches:{main:[{message:'B',files:{note:'B\n'}},{message:'C',files:{note:'C\n'}}]}}:{staged:{note:'B\n'},dirty:{note:'C\n'}}},
 [...undo?['git revert HEAD']:action.startsWith('Оба')?['git restore --staged note','git restore note']:['git '+action+' note'],'git reflog'],
 'Какой текст останется в рабочем файле?',['A','B','C'],'Обычный restore читает индекс. --staged восстанавливает индекс из HEAD. revert добавляет обратный коммит.',
 st=>{
  const repo=getRepo(st);
  return ['Смотри на три версии note и на историю.',fileTable(repo),graph(repo),b('reflog · новые сверху',repo.reflog.map(x=>short(x)).join(' · '))]
 },st=>getRepo(st).files[0].worktree.trim())
});
lesson(19,'clones','Один сервер и две копии','Отправь обновление из peer и проверь, что изменит fetch в work.',
 [['Последний шаг','fetch','merge','Только push']],mode=>
 gitLab({base:{note:'A\n'},remote:true,clones:['peer']},['cd peer','write note B','git add note','git commit -m Правка','git push origin main','cd work',
 ...mode!=='Только push'?['git fetch origin']:[],...mode==='merge'?['git merge origin/main']:[]],
 'Совпадут ли work/main и серверная main?',yes,'fetch обновляет origin/main в локальной копии. Для движения самой main нужен ещё один шаг.',
 st=>['Стрелка в таблице указывает активную копию.',remotes(st),graph(getRepo(st))],
 st=>yn(ref(getRepo(st),'main')===ref(getRepo(st,'origin'),'main'))));
lesson(20,'trust','Доверие к серверу','Упрощённая проверка SSH с вымышленными метками. HTTPS здесь только обозначает другой маршрут. Сетевых запросов нет.',
 [['Маршрут','SSH · F1','SSH · F2','HTTPS']],mode=>{
 const presented=mode.endsWith('2')?'F2':'F1',https=mode==='HTTPS';
 return gitLab({transport:{trusted:'F1',presented}},['pylab host',https?'pylab connect https':presented==='F1'?'pylab connect ssh F1':'pylab reject ssh'],
 'Какой путь выбран в модели?',['SSH','HTTPS','Стоп'],'При несовпадении остановись и сверь отпечаток с независимым источником. Совпадение не исключает других рисков.',
 (st,i)=>[https?'HTTPS использует другую проверку доверия.':'Сверь две независимые метки.',flow('Клиент','git.example.test'),!https&&T(['Доверенный','Предъявлен'],[['F1',presented]]),b('Решение',st.transports[0]?.[1]||'ожидается')],
 st=>({ssh:'SSH',https:'HTTPS','rejected-ssh':'Стоп'})[st.transports[0][1]])
});
lesson(21,'review','От заявки до слияния','Учебная заявка №1. Сравни отправку ветки, открытие PR и отдельное слияние после успешной проверки.',
 [['Остановиться','После PR','После слияния','При провале теста'],['Ветка','feature','fix']],(mode,branch)=>{
 const fail=mode.startsWith('При'),merge=mode==='После слияния';
 const commands=['pylab issue','git switch -c '+branch,'write note B','git diff','pylab test',
 ...fail?[]:['write note C','pylab test','git add note','git commit -m Исправление','pylab review main '+branch,'git push origin '+branch,'pylab pr main '+branch+' Правка'],
 ...merge?['git switch main','git merge '+branch,'git push origin main']:[]];
 return gitLab({base:{note:'A\n'},issue:'#1 · Нужна версия C',tests:{note:'C\n'},remote:true},commands,
 'Изменилась ли main на сервере?',yes,'PR предлагает изменения. В этом опыте main обновляется только после явного слияния и отправки.',
 (st,i,r,tr)=>['Это локальная симуляция. Открытие PR и обновление main — отдельные операции.',flow('#1',branch,st.checked.work==null?'без теста':st.checked.work?'✓ тест':'сбой',tr.some(v=>v.command.startsWith('pylab review'))?'✓ ревью':'без ревью'),b('Открывали PR',st.prs.map(v=>v.branch+' → '+v.base).join()||'нет'),remotes(st),graph(getRepo(st))],
 (st,tr)=>yn(ref(getRepo(st,'origin'),'main')!==ref(getRepo(tr[0].state,'origin'),'main')))
});
lesson(22,'release','Какой снимок выпущен?','Поставь v1.0, продвинь ветку и проверь адрес тега перед публикацией. Используем простой тег.',
 [['Тег','На первой правке','На второй правке'],['Публикация','Да','Нет']],(mode,publish)=>{
 const early=mode==='На первой правке';
 return gitLab({base:{note:'A\n'},remote:true},['write note B','git add note','git commit -m Первая',...early?['git tag v1.0']:[],
 'write note C','git add note','git commit -m Вторая',...early?[]:['git tag v1.0'],'git push origin main',...publish==='Да'?['git push origin refs/tags/v1.0','pylab release v1.0 Демо']:[]],
 'Совпадут ли локальный тег и итоговая main?',yes,'Тег остаётся на выбранном снимке. Отправка ветки не публикует тег.',
 st=>{
  const repo=getRepo(st),tag=repo.tags[0]?.oid;
  return [tag&&repo.commits.find(c=>c.oid===tag)?.message==='Вторая'?'Для выпуска первой правки этот тег поставлен слишком поздно.':'Сопоставь тег и положение main.',graph(repo),b('v1.0 · локально',short(tag)),b('v1.0 · origin',short(getRepo(st,'origin').tags[0]?.oid)),b('Выпуск',st.release?st.release.tag+' → '+short(st.release.oid):'нет')]
 },st=>yn(getRepo(st).tags[0].oid===getRepo(st).head.oid))
});
lesson(23,'patch','Ревью двух правок','Нужна доставка от 100 включительно. Сравни два известных варианта условия и выбери, что попадёт в индекс.',
 [['Добавить','Только правило','Оба файла','Только отладку'],['Тестовые данные','Все три','Без сотни']],(mode,sample)=>
 gitLab({base:{rule:'total > 100\n',log:'pass\n'}},["write rule 'total >= 100'","write log 'print(debug)'",'git diff','git add '+(mode==='Только правило'?'rule':mode==='Оба файла'?'rule log':'log'),'git diff --staged'],
 'В индексе только нужное изменение?',yes,'Для порога важен вход 100. Проверь также, не захватил ли git add посторонний вывод.',
 st=>{
  const repo=getRepo(st),table=boundary(repo.files.find(v=>v.path==='rule').index);
  if(sample==='Без сотни'){table.rows.splice(1,1);table.active=-1}
  return ['Таблица проверяет условие в индексе на выбранных значениях.',fileTable(repo),table]
 },st=>yn(getRepo(st).files.every(v=>v.path==='rule'?v.index.includes('>='):v.index===v.head))));
lesson(24,'clean','Проверка из чистого клона','Модель приложения ищет demo в local.cfg либо в default.cfg. Сравни один и тот же снимок с локальной настройкой и без неё.',
 [['Исправление','Только локально','Сохранить в Git']],mode=>
 gitLab({base:{'.gitignore':'local.cfg\n',app:'local.cfg or default.cfg\n'},dirty:{'local.cfg':'demo\n'},inspect:['local.cfg','default.cfg'],remote:true,exampleConfig:true},
 ['pylab test','git clone origin clean','cd clean','pylab test','cd work','write default.cfg demo',...mode==='Сохранить в Git'?['git add default.cfg','git commit -m Настройка','git push origin main']:[],'git clone origin verify','cd verify','pylab test'],
 'Пройдёт ли тест в последней копии?',yes,'Неотслеживаемая настройка остаётся в work. В новый клон попадёт только опубликованный снимок.',
 st=>['Сравни адреса main и наличие настроек. Указан последний запуск теста в каждой копии.',remotes(st),T(['Копия','local','default','Тест'],st.repos.filter(r=>r.repo!=='origin').map(r=>[r.repo,...['local.cfg','default.cfg'].map(name=>r.files.find(v=>v.path===name)?.worktree?.trim()||'—'),st.checked[r.repo]==null?'—':st.checked[r.repo]?'✓':'Сбой'])),fileTable(getRepo(st))],st=>yn(st.checked.verify)));
})();
