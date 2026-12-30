(()=>{
const {add,num,text,py,frame:f,story:s,box:b,strip:flow,tape:t,table:T,bars,path,axis,out}=experiments;
add(34,'print-call','Что получает print()?','Сравни выражение и тот же текст в кавычках.',
 [['Пример','2+3','1+7','0+9'],['Аргумент','Выражение','Текст']],(x,k)=>{
 const quoted=k==='Текст',arg=quoted?py(x):x,sum=x.split('+').map(Number).reduce((a,b)=>a+b),v=quoted?x:sum;
 const why=quoted?'В кавычках плюс — символ текста. Сложения нет.':'Python складывает числа до вызова print().';
 return s(`print(${arg})`,'Что появится в консоли?',v,why,[
 f(0,'Сначала найди аргумент внутри скобок.',flow('print',arg),out('')),
 {...f(1,'Имя print обозначает функцию вывода.',b('Функция','print',true),out('')),focus:'print'},
 {...f(1,'Скобки отделяют аргумент вызова.',flow('(',arg,')'),out('')),focus:'('+arg+')'},
 {...f(1,why,flow(arg,py(v)),out('')),focus:arg},
 f(1,'Теперь готовое значение передаётся функции.',flow((quoted?'str ':'int ')+py(v),'print'),out('')),
 f(1,'Функция выводит значение и переводит строку.',out(String(v)))],[sum,x]);
});

add(0,'binding-snapshot','Когда сохранить прежнее значение?','Следи за двумя именами. Изменение volume не пересчитывает original.',
 [['Порядок','Сохранить прежнее → прибавить 5','Прибавить 5 → сохранить прежнее'],num('Начальная громкость',80,0,100),num('Прибавлений',1,1,5)],(order,x,n)=>{
 const first=order.startsWith('С'),code=[`volume = ${x}`],frames=[];
 let v=x,old;
 const step=(why,part)=>frames.push(f(code.length,why,b('volume','→ '+v,true),b('original',old==null?'—':'→ '+old),part));
 const save=()=>{code.push('original = volume');old=v;step('Оба имени сейчас указывают на одно число.')};
 step('Пока известно только одно имя.');
 if(first)save();
 while(n--){
   code.push('volume = volume + 5');step('Сначала вычисляем правую часть.',flow(v,'+ 5',v+5));
   v+=5;step('Только volume получает новую связь.');
 }
 if(!first)save();
 const ans=old+' '+v;
 code.push('print(original, volume)');step('Сравни числа в порядке вывода.',out(ans));
 return s(code.join('\n'),'Какими станут original и volume через пробел?',ans,first?'Сохранённое имя всё ещё указывает на прежнее число.':'До сохранения прежнее число уже потеряло связь с volume.',frames,[x+' '+v,v+' '+v]);
});
add(1,'typed-plus','Сложение или склейка?','Получи число 10. Попробуй заменить оба числа строками, а затем преобразовать их обратно.',
 [['Пара','8 и 2','12 и 3','кот и 2'],...['Слева','Справа'].map(k=>[k,'int','str','str → int()'])],(pair,l,r)=>{
 const raw=pair.split(' и '),mode=[l,r],a=raw.map((v,i)=>mode[i]==='int'&&v!=='кот'?+v:v);
 const converted=a.map((v,i)=>mode[i].endsWith('()')?Number(v):v);
 const [x,y]=converted,ans=converted.some(Number.isNaN)?'ValueError':typeof x!==typeof y?'TypeError':x+y;
 const formula=['a','b'].map((v,i)=>mode[i].endsWith('()')?'int('+v+')':v).join(' + ');
 const typed=v=>Number.isNaN(v)?'ValueError':(typeof v==='string'?'str ':'int ')+py(v);
 const why=ans==='ValueError'?'Целое число нельзя прочитать из букв.':ans==='TypeError'?'У + нет такой операции между str и int.':typeof ans==='string'?'Две строки соединяются без пробела.':'Два целых числа складываются.';
 return s(`a, b = ${a.map(py).join(', ')}\nprint(${formula})`,'Что увидишь в консоли или какую ошибку получишь?',ans,why,
 [f(1,'Тип зависит от кавычек.',b('a',typed(a[0])),b('b',typed(a[1]))),f(2,'Преобразование создаёт число. Исходная строка остаётся на месте.',flow(typed(x),'+',typed(y))),f(2,why,b('Операция',String(ans).endsWith('Error')?ans:typed(ans)),out(ans))]);
});
add(35,'print-tape','Куда перемещается курсор?','Собери a:b.2 на одной строке. Разделитель стоит между аргументами, end завершает вызов.',
 [['sep','Пробел',':','Нет'],['end','Перенос','.','Нет','Два переноса'],['Пробельные знаки','Обычные','· и ↵']],(sep,end,show)=>{
 const a=sep==='Пробел'?' ':sep==='Нет'?'':sep,e=({'Перенос':'\n','Нет':'','Два переноса':'\n\n'})[end]??end;
 let line='';
 const frames=[f(0,'Вертикальная черта обозначает курсор.',b('Лента','│'))];
 for(const [i,token] of ['a',a,'b',e,'2\n'].entries()){
   line+=token;
   frames.push(f(i===4?2:1,['Первый аргумент.','Теперь sep.','Второй аргумент.','Теперь end.','Второй print добавляет свой перенос.'][i],
     b('Лента',(show==='Обычные'?line:line.replaceAll(' ','·').replaceAll('\n','↵\n'))+'│',true),b('Запись со спецсимволами',py(line))));
 }
 return s(`print('a', 'b', sep=${py(a)}, end=${py(e)})\nprint(2)`,'На какой строке появится 2?',String(1+e.length*(e.startsWith('\n')?1:0)),'Только переводы строки в end первого вызова сдвигают 2 вниз.',frames,[1,2,3],line.slice(0,-1));
});
add(2,'stdin-queue','Какая строка следующая?','Отличи пустую строку от конца входа. На ленте видны кавычки вокруг каждого значения.',
 [['Поток','04 и пустая','05 и 7'],['Прочитать строк','1','2','3'],['Действие','s + s','int(s) + int(s)','int(s)','repr(s)']],(data,n,op)=>{
 const queue=data.startsWith('04')?['04','']:['05','7'],left=queue.slice(),frames=[f(0,'Чтение начинается с головы очереди.',t(queue.map(py),0,'stdin'))],code=[];
 let v;
 for(let i=0;i<+n;i++){
  code.push('s = input()');v=left.shift();
  frames.push(f(i+1,v==null?'Вход закончился.':v===''?'Перевод строки без текста даёт пустую строку.':'Сняли одну строку без завершающего переноса.',t(left.map(py),0,'Осталось в stdin'),b('Чтение',v==null?'EOFError':py(v))));
 }
 const ans=v==null?'EOFError':op.includes('int')&&!v?'ValueError':op==='s + s'?v+v:op==='repr(s)'?py(v):+v*(op.includes('+')?2:1);
 code.push('print('+op+')');const why='input возвращает текст. int требует цифр, а отсутствие следующей строки вызывает EOFError.';
 frames.push(f(v==null?+n:code.length,why,b('Результат',ans===''?"''":ans,true)));
 return {...s(code.join('\n'),'Что даст последнее действие? Для пустой строки введи две кавычки.',ans===''?"''":ans,why,frames,[],ans),stdin:queue.join('\n')+'\n'};
});
add(36,'expression-collapse','Какое действие первое?','Найди часть выражения, которую уже можно вычислить. Скобки меняют группировку.',
 [['Выражение','2+3*4','(2+3)*4','-3**2','(-3)**2','2**3**2']],x=>{
 const [op,reduced,value,why]=({
 '2+3*4':['3*4','2+12',14,'Умножение выполняют прежде сложения.'],
 '(2+3)*4':['2+3','5*4',20,'Скобки объединяют сумму.'],
 '-3**2':['3**2','-9',-9,'Минус применяется к уже вычисленной степени.'],
 '(-3)**2':['-3','(-3)**2',9,'В скобках отрицательное основание.'],
 '2**3**2':['3**2','2**9',512,'Степени группируются справа.']
 })[x];
 return s('print('+x+')','Какую часть вычислить первой?',op,why,[f(0,'Выбери действие до первого шага.',b('Выражение',x)),f(1,why,flow(x,op,reduced)),f(1,'Подставь результат и заверши вычисление.',flow(reduced,value),out(value))],
 x.includes('+')?['2+3','3*4']:x.startsWith('2')?['2**3','3**2']:['-3','3**2'],value);
});
add(3,'quotient-remainder','Сколько полных минут?','Отделяй группы по 60 секунд. Начатая минута не всегда полная.',
 [num('Секунды',137,0,360),['Считать','Полные минуты','Начатые минуты','Остаток']],(n,kind)=>{
 const q=Math.floor(n/60),r=n%60,ans=[q,Math.ceil(n/60),r][['Полные минуты','Начатые минуты','Остаток'].indexOf(kind)];
 const frames=[f(1,'Делитель всегда положителен.',b('Секунды',n))];
 for(let i=1;i<=q;i++)frames.push(f(2,'Отделили ещё одну полную минуту.',bars([['Полные группы',60*i],['Осталось',n-i*60]],n),b('Минуты',i)));
 const why='Остаток меньше 60. Только ненулевой остаток добавляет начатую минуту.';
 frames.push(f(2,why,flow(n,q+' × 60 + '+r),b('Полные / начатые',q+' / '+Math.ceil(n/60))),f(3,'Сравни результат с выбранной величиной.',out(ans)));
 return s(`n = ${n}\nq, r = divmod(n, 60)\nprint(${kind==='Остаток'?'r':kind.startsWith('П')?'q':'q + (r > 0)'})`,kind+' — сколько?',ans,why,frames);
});
add(4,'float-magnifier','Число и его запись','Сравни полное представление числа с округлением и форматом текста.',
 [['Выражение','0.1+0.2','7/2','7//2','2.5','3.5','(10+20)/100'],num('Знаков',2,1,3)],(x,k)=>{
 const v=[.1+.2,3.5,3,2.5,3.5,.3][['0.1+0.2','7/2','7//2','2.5','3.5','(10+20)/100'].indexOf(x)];
 const rounded=v===2.5?2:Math.round(v),fmt=v.toFixed(k);
 const why='При точной середине round выбирает чётное целое. Формат задаёт число знаков строки.';
 return s(`x = ${x}\nprint(repr(x))\nprint(round(x))\nprint(f'{x:.${k}f}')`,'Каким будет round(x)?',rounded,why,
 [f(0,'Пока видна только формула.',b('Вход',x)),f(2,'Десятичные дроби могут храниться приближённо.',b('repr(x)',v,true)),f(3,why,axis([Math.floor(v),v,Math.ceil(v)],v),b('round(x)',rounded)),f(4,'Нули в конце относятся к строке.',b('round(x, 2)',v===3?'3':Number(fmt)),b('Текст',py(fmt),true))],[],[v,rounded,fmt].join('\n'));
});
add(37,'math-number-line','Куда ведёт округление?','У отрицательного числа направление к нулю отличается от направления к меньшему целому.',
 [['x',-2.3,-.1,.1,2.9,-2],['Операция','math.floor','math.ceil','int']],(v,op)=>{
 const a=Math.floor(v),c=Math.ceil(v),i=Math.trunc(v),ans=op==='int'?i:op==='math.floor'?a:c;
 const why='floor идёт к меньшему целому, ceil к большему, int отбрасывает дробную часть к нулю.';
 return s(`import math\nx = ${v}\nprint(${op}(x))`,'В какую точку попадём?',ans,why,[f(1,'Имя math загружается импортом. int уже доступен.',b('Операция',op)),f(2,'Найди соседей x.',axis([...new Set([a-1,a,v,c,c+1])],v)),f(3,why,axis([a-1,a,...(a===c?[]:[c]),c+1],ans),T(['floor ←','ceil →','int → 0'],[[a,c,i]]))],[a-1,a,c,c+1]);
});
add(5,'size-and-percentage','Размер и экономия','Сравни несжатый звук без заголовка и долю сэкономленных байтов.',
 [['Расчёт','Размер','Экономия'],['Частота, Гц',48000,96000,24000],['Каналы',2,1],['Байт на отсчёт',2,1,3],num('Секунды',3,1,10),['До, Б',120,0],['После, Б',30,120,0]],(kind,rate,ch,bytes,sec,a,z)=>{
 if(kind==='Размер'){
   const v=rate*ch*bytes*sec;
   return s(`rate = ${rate}\nsize = rate * ${ch} * ${bytes} * ${sec}\nprint(size)`,'Сколько байтов займёт запись?',v,'Частота измеряется на один канал. Каждый множитель входит ровно один раз.',[f(1,'Считаем отсчёты за секунду.',b('Гц',rate)),f(2,'Умножаем на каналы, байты и секунды.',flow(rate,'× '+ch,'× '+bytes,'× '+sec)),f(3,'В одном КиБ 1024 байта.',b('Байты',v),b('КиБ',v/1024,true))]);
 }
 const result=a?String((a-z)/a*100):'нет';
 return s(`a, b = ${a}, ${z}\nprint(round((a-b)/a*100) if a else 'нет')`,'Сколько процентов сэкономили? Если доля не определена, введи «нет».',result,'Доля экономии считается от исходного размера. При нуле в знаменателе отношение не определено.',[f(1,'Обе полосы в одном масштабе.',bars([['До',a],['После',z]])),f(2,'Отдели оставшуюся часть от разницы.',b('Разница, Б',a-z),b('Во сколько раз',z?a/z:'не определено'),b('Экономия, %',result,true))]);
});

add(6,'string-tape','Из чего состоит строка?','Точка посередине обозначает пробел. Индексы считают кодовые точки Unicode.',
 [['Выражение',"track + str(version) + '.wav'","track + version + '.wav'","'la' * 3","''","' '","'é'"]],expr=>{
 const value=expr.includes('str(')?'mix3.wav':expr.includes('version')?null:expr.includes('*')?'lalala':expr.slice(1,-1);
 const n=value===null?'TypeError':[...value].length;
 return s(`track, version = 'mix', 3\ns = ${expr}\nprint(len(s))`,'Какова длина или тип ошибки?',n,'Для склейки нужна строка с обеих сторон. Один видимый знак может состоять из нескольких кодовых точек.',[f(1,'Число 3 пока не текст.',b('track',"'mix'"),b('version',3)),f(2,'Посмотри, совместимы ли части.',value==null?flow('str','+ int','TypeError'):t(value,[],'Символы · пробел показан точкой')),f(value==null?2:3,'Длина пустой строки равна нулю.',b('Значение',value===null?'—':py(value)),b('Длина или ошибка',n,true))]);
});
const bound=['—',...Array.from({length:27},(_,i)=>i-13)];
add(7,'slice-rail','Где остановится срез?','Сопоставь два ряда индексов. Прочерк означает пропущенную границу.',
 [['Пример','[1:4]','[::2]','[::-1]','[10:13]','[::0]','X[:3]','X[3]','Задать границы'],['start',...bound],['stop',...bound],['step',...bound]],(mode,a,z,k)=>{
 const custom=mode==='Задать границы',str=mode.startsWith('X')?'X':'Python',letters=[...str],n=letters.length;
 const suffix=custom?'['+[a,z,k].map(v=>v==='—'?'':v).join(':')+']':mode.replace('X','');
 const direct=suffix==='[3]',[start,stop,step]=suffix.slice(1,-1).split(':'),d=step?+step:1;
 const fix=(v,def)=>!v?def:Math.max(d<0?-1:0,Math.min(d<0?n-1:n,+v+(+v<0?n:0)));
 let i=fix(start,d<0?n-1:0),end=fix(stop,d<0?-1:n);
 const indices=[],frames=[f(1,'Верхние индексы считаем слева, нижние — от конца.',t(str))];
 if(!direct&&d)for(;d<0?i>end:i<end;i+=d){
  indices.push(i);frames.push(f(2,`${d<0?'←':'→'} Берём позицию ${i}. Граница stop не входит в срез.`,t(str,indices),b('Собрано',indices.map(j=>letters[j]).join(''))));
 }
 const result=direct?'IndexError':!d?'ValueError':py(indices.map(j=>letters[j]).join(''));
 const why=direct?'Один индекс обязан существовать.':!d?'Шаг ноль недопустим.':d<0?'При движении влево пропущенный stop означает выход за левый край. Явный −1 означает последний символ.':'Срез ограничен длиной строки. Правая граница исключается.';
 frames.push(f(2,why,t(str,indices),b('Итог',result,true)));
 return s(`s = ${py(str)}\nprint(repr(s${suffix}))`,'Какие символы получатся? Введи строку в кавычках или имя ошибки.',result,why,frames);
});
experiments.byId.get('python.7').sync=(v,i)=>{
 if(i>0){v[0]='Задать границы';return}
 if(v[0]==='Задать границы')return;
 const [a,z,k]=v[0].split('[')[1].slice(0,-1).split(':');
 v.splice(1,3,...[a,z,k].map(x=>x?+x:'—'));
};
experiments.byId.get('python.7').defaults=['[1:4]',1,4,'—'];
add(8,'text-pipeline','Меняет ли порядок результат?','Пробел, заменённый подчёркиванием, уже нельзя убрать с помощью strip.',
 [['Операции','strip → lower → replace','replace → strip → lower','lower → strip → replace','lower без записи','split()',"split(' ')"],['Текст','  A B  ','a  b','La La']],(mode,input)=>{
 let v=input,code=['s = '+py(input)],frames=[f(1,'Запомни исходную строку.',b('s',py(input)))],rows=[];
 for(const part of mode.split(' → ')){
   const fn=part.split(' без')[0],expr=fn==='replace'?"replace(' ', '_')":fn.startsWith('split')?fn:fn+'()';
   const rhs=(rows.length?'v':'s')+'.'+expr;
   code.push((mode.includes('без')?'':'v = ')+rhs);
   const next=fn==='strip'?v.trim():fn==='lower'?v.toLowerCase():fn==='replace'?v.replaceAll(' ','_'):fn==='split()'?v.trim().split(/\s+/):v.split(' ');
   rows.push([fn,py(next)]);if(!mode.includes('без'))v=next;
   frames.push(f(code.length,'Старая строка не меняется. Проверь, куда записан результат.',b('s',py(input)),T(['Метод','Получено'],rows.slice(),rows.length-1)));
 }
 code.push(mode.includes('без')?'print(repr(s))':'print(repr(v))');
 const why='strip убирает пробелы только по краям. split с явным разделителем сохраняет пустые поля. Без присваивания новое значение теряется.';
 frames.push(f(code.length,'Сравни источник и результат.',b('s',py(input)),out(py(v))));
 return s(code.join('\n'),'Как выглядит результат в записи Python?',py(v),why,frames,[py(input),"'a_b'","'__a_b__'","['a', 'b']",py(v)]);
});
add(9,'format-display','Как заполняется табло?','Ширина поля задаёт минимум. При необходимости табло расширится.',
 [['Секунды',125,61,0,59,6000],['Спецификатор','02d','2d','Без формата','03d для 7','.2f для 7/2']],(n,mode)=>{
 const a=Math.floor(n/60),r=n%60,fmt=x=>String(x).padStart(mode==='Без формата'?1:2,mode==='02d'?'0':' '),spec=mode==='Без формата'?'':mode;
 const extra=mode.includes('для'),val=extra?(mode.startsWith('03')?'007':'3.50'):fmt(a)+':'+fmt(r);
 const code=extra?`x = 7\nprint(repr(f'{${mode.startsWith('03')?'x:03d':'x/2:.2f'}}'))`:`n = ${n}\nprint(repr(f'{n//60:${spec}}:{n%60:${spec}}'))`;
 return s(code,'Как выглядит строка в кавычках?',py(val),'Ноль перед шириной задаёт заполнение нулями. Трёхзначное число не обрезается.',[f(1,'Определи исходное число.',b(extra?'x':'n',extra?7:n)),f(2,'Сначала вычисляются поля.',extra?b('Значение',val==='007'?7:3.5):flow('Минуты '+a,'Секунды '+r)),f(2,'Пробел обозначен точкой.',t(val),out(py(val)))]);
});
add(10,'comparison-gate','Кому открыт проход?','Выбери правило «не меньше 20» и проверь саму границу.',
 [['Оператор','>','>=','==','!=','Сохранить ok']],op=>{
 if(op==='Сохранить ok')return s('x = 10\nok = x == 10\nx = 12\nprint(ok, x == 10)','Каковы два значения?','True False','Присваивание сохраняет вычисленное значение.',[f(1,'Начальное значение.',b('x',10)),f(2,'Два знака равенства задают сравнение.',b('ok','True')),f(3,'Меняется только x.',b('x',12),b('ok','True')),f(4,'Новое сравнение даёт другой ответ.',out('True False'))],['True False','False False']);
 const xs=[19,20,21],result=xs.map(v=>py(({'>':v>20,'>=':v>=20,'==':v===20,'!=':v!==20})[op]));
 return s(`for x in [19, 20, 21]:\n    print(x ${op} 20)`,'Пройдёт ли 20?',result[1],'Знак > исключает границу, >= включает. Проверь также соседей.',[f(1,'На пороге решает равенство.',axis(xs,20)),...xs.map((v,j)=>f(2,`Сравниваем ${v} с 20.`,axis(xs,v),T(['Число','Проход'],xs.map((x,i)=>[x,i<=j?result[i]:'—']),j)))],['True','False'],result.join('\n'));
});
add(38,'lexicographic-race','Первое различие','Сравнивай кодовые точки слева направо, пока не найдёшь отличие.',
 [['Пара','10 / 2','9 / 10','a / aa','A / a','mix  / mix'],['Метод','Строки','int','strip']],(pair,mode)=>{
 let [x,y]=pair.split(' / ');const numeric=mode==='int',prep=v=>mode==='strip'?v.trim():v,a=prep(x),z=prep(y);
 const expr=v=>numeric?`int(${v})`:mode==='strip'?v+'.strip()':v;
 const ans=numeric&&Number.isNaN(+a)?'ValueError':py(numeric?+a<+z:a<z);
 const frames=[f(1,'Точка показывает пробел.',t(x),t(y))];
 if(!numeric)for(let i=0;i<Math.min(a.length,z.length);i++){
   frames.push(f(2,'Индекс '+i+'. Сопоставь коды.',t(a,i),t(z,i),flow(a.codePointAt(i),a[i]===z[i]?'=':a[i]<z[i]?'<':'>',z.codePointAt(i))));
   if(a[i]!==z[i])break;
 }
 const why=numeric?'int требует числового текста. После преобразования сравниваются числа.':'Первое различие решает исход. Если различий до конца короткой строки нет, она меньше длинной.';
 frames.push(f(2,why,b('Слева и справа',py(a)+' · '+py(z)),out(ans)));
 return s(`a, b = ${py(x)}, ${py(y)}\nprint(${expr('a')} < ${expr('b')})`,'Чему равно сравнение?',ans,why,frames,['True','False','ValueError']);
});
add(11,'logic-shortcut','Когда проверка пропускается?','Поменяй порядок условий. Проследи, удастся ли избежать деления на ноль.',
 [['Схема','Защита сначала','Деление сначала','Закон де Моргана'],['x',0,5,1],['A','True','False'],['B','True','False']],(mode,x,A,B)=>{
 if(mode.startsWith('Закон')){
 const rows=[true,false].flatMap(a=>[true,false].map(z=>[py(a),py(z),py(!(a&&z)),py(!a||!z)]));
 const j=rows.findIndex(r=>r[0]===A&&r[1]===B),ans=rows[j].slice(2).join(' ');
 return s(`A, B = ${A}, ${B}\nprint(not(A and B), (not A) or (not B))`,'Каковы два выхода?',ans,'Обе формулы ложны только при двух истинных входах.',[f(1,'Два булевых входа.',flow(A,B)),f(2,'Проверь выбранную строку в таблице.',T(['A','B','not and','or'],rows,j),out(ans))],['True True','False False','True False']);
 }
 const safe=mode.startsWith('Защита'),a='x != 0',z='10/x > 2',terms=safe?[a,z]:[z,a];
 const div=x?py(10/x>2):'ZeroDivisionError',first=safe?py(x!==0):div,last=first==='True'?(safe?div:'True'):'пропущено',ans=first==='True'?last:first;
 const why='and вычисляет правую часть только при истинной левой. Здесь оба операнда — сравнения. Вообще and может вернуть сам операнд.';
 return s(`x = ${x}\nprint(${terms.join(' and ')})`,'Результат или ошибка?',ans,why,[f(1,'Смотри на порядок слева направо.',b('x',x)),f(2,'Сначала левый операнд.',b(terms[0],first,true)),f(2,why,b(terms[0],first),b(terms[1],last,true),out(ans))],['True','False','ZeroDivisionError']);
});
add(12,'if-road','Куда попадёт ровно 100?','Удержи уровень не выше ста и проверь, как отступ влияет на печать.',
 [['Уровень',100,99,101],['Порог','>','>='],['Печать','После условия','Внутри else']],(x,op,inside)=>{
 const yes=op==='>'?x>100:x>=100,v=yes?100:x+1,skip=yes&&inside!=='После условия';
 const why='При равенстве строгая проверка ложна. Команда с отступом внутри else выполняется только на этом пути.';
 return s(`level = ${x}\nif level ${op} 100:\n    level = 100\nelse:\n    level += 1\n${inside==='После условия'?'':'    '}print(level)`,'Что напечатает программа?',skip?'Нет вывода':v,why,[f(1,'Проверь границу.',axis([99,100,101],x)),f(2,'Выбираем ровно один путь.',path(['if · ограничить','else · увеличить'],yes?0:1)),f(yes?3:5,v>100?'Нарушена верхняя граница.':'Уровень допустим.',b('level',v)),f(skip?3:6,skip?'Печать пропущена.':'Выводим новый уровень.',b('level',v),out(skip?'':v))],[100,101,'Нет вывода'],skip?'':v);
});
add(13,'ordered-branches','Какое правило сработает первым?','Переставь проверки и найди недостижимую оценку.',
 [['Сначала','≥ 90','≥ 70'],num('Баллы',95,0,100)],(order,x)=>{
 const high=order==='≥ 90',rules=high?[[90,'S'],[70,'A']]:[[70,'A'],[90,'S']];
 const grade=n=>rules.find(([v])=>n>=v)?.[1]||'B',ans=grade(x),j=[rules[0][1],rules[1][1],'B'].indexOf(ans);
 const labels=rules.map(([n,v])=>`≥ ${n} → ${v}`).concat('иначе → B');
 return s(`score = ${x}\nif score >= ${rules[0][0]}:\n    print('${rules[0][1]}')\nelif score >= ${rules[1][0]}:\n    print('${rules[1][1]}')\nelse:\n    print('B')`,'Какая оценка получится?',ans,'После первого совпадения остальные правила пропускаются. Если начать с 70, до S никто не дойдёт.',[f(1,'Посмотри на порядок проверок.',path(labels,-1)),...labels.slice(0,j+1).map((_,i)=>f(2+i*2,i===j?'Правило подошло.':'Условие ложно, идём ниже.',path(labels,i))),f(3+j*2,'Проверь соседние баллы.',T(['Баллы','Оценка'],[69,70,89,90].map(v=>[v,grade(v)])),out(ans))],['S','A','B']);
});
add(39,'nested-gates','Сработает ли вторая проверка?','Вложенное условие доступно только внутри выбранной внешней ветви.',
 [['n',0,2,1,-1],['Режим','Чётность','Безопасное деление']],(n,mode)=>{
 const even=mode==='Чётность',open=even?n>0:n!==0,result=even?open?n%2?'один':'пара':'нет':open?(100/n).toFixed(1):'0';
 return s(even?`n = ${n}\nif n > 0:\n    if n % 2 == 0:\n        print('пара')\n    else:\n        print('один')\nelse:\n    print('нет')`:`n, rate = ${n}, 0\nif n != 0:\n    rate = 100/n\nprint(rate)`,'Каков вывод?',result,'Ноль чётный, но проверка n > 0 его не пропустит. В режиме деления исходный rate сохраняется при нуле.',[f(1,'Сначала внешний уровень.',b('n',n)),f(2,'Проверь вход во внутренний блок.',path([even?'n > 0':'n != 0',open?'Вход разрешён':'Блок пропущен'],1)),f(even?open?n%2?6:4:8:4,'Вывод выбранной ветви.',out(result))]);
});

add(14,'validation-pipeline','Где отклоняется ввод?','Отдели ошибки преобразования от выхода за диапазон.',
 [['Ввод',"'0'","''","'8.5'","'101'","'-1'","'abc'","' 7 '","'+9'"]],raw=>{
 const v=raw.slice(1,-1),valid=/^[+-]?\d+$/.test(v.trim()),x=valid?Number(v):null;
 const result=v=>!v.trim()||!Number.isInteger(+v)?'Ошибка':+v>=0&&+v<=100?'Допустимо':'Вне границ';
 const why='Сначала int читает целое со знаком. Если преобразование не удалось, сравнение пропускается.';
 return s(`s = ${raw}\ntry:\n    x = int(s)\nexcept ValueError:\n    x = None\nif x is None:\n    print('Ошибка')\nelif 0 <= x <= 100:\n    print('Допустимо')\nelse:\n    print('Вне границ')`,'Куда отнести этот текст?',result(v),why,[f(1,'Вход — строка.',b('s',raw)),f(valid?3:5,valid?'Преобразование удалось.':'Перехвачен ValueError.',flow(raw,'int',py(x))),f(!valid?7:result(v)==='Допустимо'?9:11,valid?'Теперь проверяется диапазон.':'Сравнение с None пропущено.',T(['Допустимо','Вне границ','Ошибка'],[["'0', ' 7 ', '+9'","'101', '-1'","'', '8.5', 'abc'"]]),out(result(v)))],['Допустимо','Вне границ','Ошибка']);
});
add(15,'return-vs-print','Что получит вызывающий код?','Сравни два канала функции. Один передаёт значение в y, другой пишет в консоль.',
 [['В теле','return','print','pass'],num('n',5,0,9)],(mode,n)=>{
 const v=n+2,y=mode==='return'?String(v):'None',printed=mode==='print'?String(v):'',output=(printed?printed+'\n':'')+y;
 return s(`def add(n):\n    ${{return:'return n + 2',print:'print(n + 2)',pass:'pass'}[mode]}\ny = add(${n})\nprint(y)`,'Что запишется в y?',y,'Печать не заменяет return. Если выполнение дошло до конца функции, результат равен None.',[f(1,'Пока определена только функция.',out('')),f(3,'Аргумент попадает в локальный кадр.',flow(n,'add','n = '+n)),f(2,'Следи за каналами отдельно.',b('Возврат',y),out(printed)),f(3,'Функция завершилась.',b('y',y,true),out(printed)),f(4,'Внешний print выводит y.',out(output))],[v,'None'],output);
});
add(40,'call-frames','Где живёт параметр?','Пропущенный аргумент и переданный ноль дают разные значения.',
 [['Вызов','shift(x)','shift(x, 0)','shift(x, 3)','step(x) → step(a)','Два вызова без записи']],mode=>{
 const shift=mode.startsWith('shift'),save=mode.startsWith('step'),delta=shift?mode.includes('0')?0:mode.includes('3')?3:1:2;
 const value=shift?5+delta:save?9:5;
 const code=shift?`def shift(x, delta=1):\n    return x + delta\nx = 5\nprint(${mode})`:`def step(x):\n    return x + 2\nx = 5\n${save?'a = ':''}step(x)\n${save?'b = step(a)':'step(x)'}\nprint(${save?'b':'x'})`;
 const ext=b('Внешний x',5);
 return s(code,'Какое число напечатает программа?',value,'Значение по умолчанию подставляется только при отсутствии аргумента. Возврат сам по себе не меняет внешний x.',[f(3,'Внешняя область.',ext),f(4,'Создан локальный кадр.',ext,b('Локальный x',5),shift&&b(mode==='shift(x)'?'delta по умолчанию':'delta из вызова',delta)),f(2,'Возврат завершает вызов.',ext,b('Результат',5+delta)),...shift?[]:[f(5,'Второй вызов получает собственный параметр.',ext,b('Локальный x',save?7:5)),f(2,'Второй возврат.',ext,b('Результат',save?9:7))],f(shift?4:6,'Кадр закрыт, внешнее имя сохранилось.',ext,out(value))]);
});
add(41,'contract-guard','Ноль или отсутствие цены?','Проверь, как receipt обрабатывает результат cost на границе.',
 [['Проверка','value is None','not value'],['n',0,-1,1,3]],(expr,n)=>{
 const cost=v=>v<0?null:v*5,receipt=v=>v<0||!v&&expr==='not value'?'нет':v*5+' руб.';
 const rows=[-1,0,1,3].map(v=>[v,py(cost(v)),receipt(v),receipt(v)===(v<0?'нет':v*5+' руб.')?'✓':'Ошибка']);
 return s(`def cost(n):\n    return None if n < 0 else n * 5\ndef receipt(n):\n    value = cost(n)\n    if ${expr}:\n        return 'нет'\n    return f'{value} руб.'\nprint(receipt(${n}))`,'Что будет в чеке?',receipt(n),'Нулевая стоимость допустима. not value объединяет ноль и None, а is None отличает их.',[f(8,'Проверь отдельный вход.',b('n',n)),f(2,'Стоимость возвращается в receipt.',flow(n,'cost',py(cost(n)))),f(5,'Условие проверяет полученное значение.',flow(py(cost(n)),expr,receipt(n))),f(8,'Сравни с контрактом все четыре входа.',T(['n','cost','Чек','Тест'],rows,[-1,0,1,3].indexOf(n)),out(receipt(n)))]);
});
})();
