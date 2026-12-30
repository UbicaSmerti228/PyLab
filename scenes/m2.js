(()=>{
const {add,num,text,py,frame:f,story:s,box:b,strip:flow,tape:t,table:T,bars,path,axis,out}=experiments;
add(17,'shallow-copy','Что на самом деле скопировано?','Проследи за внешним списком и его единственным вложенным элементом. Номера обозначают объекты, а не адреса.',
 [['Связать b','a.copy()','a','[[1]]'],['Действие','b[0].append(2)','b = [[2]]','b.append(2)']],(link,op)=>{
 const outer=link==='a',shared=link!=='[[1]]',rebind=op.startsWith('b ='),nested=op.includes('[0]');
 const same=outer&&!rebind,inner=shared&&!rebind;
 const why=rebind?'Переназначение меняет только стрелку от b.':outer?'Оба имени ведут к одному списку.':shared?'Копия получает новый внешний список, но вложенная ссылка ведёт к тому же объекту.':'Второй литерал создаёт отдельные списки на обоих уровнях.';
 const view=(stage)=>{
   const changed=stage>=2,extra=changed&&!nested&&!rebind;
   const rows=[['a','#1','[#3'+(extra&&outer?', 2':'')+']']];
   if(stage)rows.push(['b',changed&&rebind?'#5':outer?'#1':'#2',changed&&rebind?'[#6]':`[${shared?'#3':'#4'}${extra?', 2':''}]`]);
   rows.push(['↳','#3',changed&&nested&&shared?'[1, 2]':'[1]']);
   if(stage&&!shared)rows.push(['↳','#4',changed&&nested?'[1, 2]':'[1]']);
   if(changed&&rebind)rows.push(['↳','#6','[2]']);
   return T(['Имя','→ ID','Список'],rows,changed&&nested?rows.length-1:stage?1:0);
 };
 const ans=py(same)+' '+py(inner);
 return s(`a = [[1]]\nb = ${link}\n${op}\nprint(a is b, a[0] is b[0])`,'Совпадают ли объекты снаружи и внутри?',ans,why,
 [f(1,'У списка #1 есть ссылка на #3.',view(0)),f(2,'Посмотри, куда ведёт имя b.',view(1)),f(3,why,view(2)),f(4,'is проверяет идентичность на каждом уровне.',view(2),out(ans))],['True True','False True','False False']);
});

// Lists and their positions. User-entered lists only accept small integer literals.
function numbers(value,limit=6){
 const tokens=value.trim()?value.trim().split(/[ ,]+/):[];
 if(tokens.length>limit||tokens.some(x=>!/^[-+]?\d{1,4}$/.test(x)))return null;
 return tokens.map(Number);
}
const invalid=message=>({...s('# '+message,'Условие запуска','—',message,[f(0,message,b('Проверь ввод',message))]),invalid:true});
add(16,'list-tape','Адрес и значение','Введи до шести целых через пробел. Проверь, как append меняет отрицательные индексы.',
 [text('Список','30 60 90'),['Операции','Чтение → запись → append','Чтение','Запись','append'],num('Индекс чтения',-1,-7,7)],(input,mode,i)=>{
 const a=numbers(input);if(!a)return invalid('Нужно не больше шести целых чисел.');
 const code=['a = '+py(a)],frames=[f(1,'Сверху позиции с начала, снизу с конца.',t(a))];
 const all=mode.includes('→');
 if(all||mode==='Чтение'){
   code.push(`x = a[${i}]`);
   const p=i<0?a.length+i:i;
   if(p<0||p>=a.length)return s(code.join('\n'),'Какая ошибка возникнет?','IndexError','Позиция вне границ. Список не меняется.',[...frames,f(2,'Запрошенной ячейки нет.',t(a),b('За границей',i,true))]);
   frames.push(f(2,'Чтение не изменяет элементы.',t(a,p),b('x',a[p])));
 }
 if(all||mode==='Запись'){
   code.push('a[1] = 70');const prev=a[1];
   if(prev===undefined)return s(code.join('\n'),'Что произойдёт при записи?','IndexError','Запись по индексу требует существующей позиции.',[...frames,f(code.length,'Нет позиции 1.',t(a),b('Ошибка','IndexError'))]);
   a[1]=70;frames.push(f(code.length,'Меняется только позиция 1.',t(a,1),flow(prev,70)));
 }
 if(all||mode==='append'){code.push('a.append(45)');a.push(45);frames.push(f(code.length,'Новая позиция справа.',t(a,a.length-1)))}
 const read=mode==='Чтение',value=read?a.at(i):a.length;
 code.push(read?'print(x)':'print(len(a))');
 return s(code.join('\n'),read?'Какое значение прочитано?':'Сколько элементов в конце?',value,'Запись заменяет одно значение. Только append удлиняет список.',[...frames,f(code.length,'Сверь позиции после операции.',t(a),out(value))]);
});
add(47,'split-join','Где остаются пустые поля?','Сначала разрежь строку, потом соедини поля. Точка обозначает пробел.',
 [['Текст','a::b','  a   b ','a:b:'],['Разрезать',':','split()','Пробел'],['Собрать','-','/','+']],(x,k,z)=>{
 const sep=k==='Пробел'?' ':k,v=k==='split()'?x.trim().split(/\s+/):x.split(sep),ans=v.join(z);
 return s(`s = ${py(x)}\nparts = s.split(${k==='split()'?'':py(sep)})\nprint(repr(${py(z)}.join(parts)))`,'Как выглядит строка в кавычках?',py(ans),'Явный разделитель сохраняет пустые поля. split() объединяет пробелы. Метод join вызывается на разделителе.',[f(1,'Текст перед разделением.',t(x)),...v.map((a,i)=>f(2,a?'Выделено очередное поле.':'Два края совпали. Получилось пустое поле.',t(v.slice(0,i+1),i,'Поля'))),f(3,'Разделитель встаёт между соседними полями.',t(v),out(py(ans)))]);
});
add(48,'list-workshop','Что вернул метод?','Проследи за позицией снятого элемента и формой добавленных данных.',
 [['Действие','pop → extend → insert','remove(7)','remove(9)','append','extend'],['Добавить','6, 7','8, 9']],(mode,pair)=>{
 let a=mode.startsWith('remove')?[7,8,7]:[4,5],extra=numbers(pair),code=['a = '+py(a)],frames=[f(1,'Исходные позиции.',t(a))],ans;
 if(mode.startsWith('pop')){
   code.push('x = a.pop(0)','a.extend('+py(extra)+')','a.insert(1, x)');
   const x=a.shift();
   frames.push(f(2,'Первый элемент ушёл в x.',t(a,[],'a',[1]),b('x',x,true)));
   a.push(...extra);frames.push(f(3,'extend добавляет значения по одному.',t(a,[1,2],'a',[1,2,3]),b('x',x)));
   a.splice(1,0,x);frames.push(f(4,'Справа освободилась позиция для x.',t(a,1,'a',[1,0,2,3])));
 }else if(mode.startsWith('remove')){
   code.push('a.'+mode);
   if(mode==='remove(9)')ans='ValueError';else a.shift();
   frames.push(f(2,ans?'Нет такого значения. Данные прежние.':'Исчезло только первое совпадение.',t(a),ans&&b('Ошибка',ans)));
   if(!ans){code.push('a.insert(0, 4)');a.unshift(4)}
 }else{
   code.push(`a.${mode}(${py(extra)})`);
   if(mode==='append')a.push(extra);else a.push(...extra);
   frames.push(f(2,'Проверь, сколько появилось новых позиций.',t(a.map(py))));
 }
 if(!ans){ans=py(a);code.push('print(a)');frames.push(f(code.length,'Итоговая лента.',t(a.map(py)),out(ans)))}
 return s(code.join('\n'),'Итоговый список или ошибка?',ans,'pop возвращает значение. append принимает один объект, extend перебирает несколько.',frames);
});
add(18,'tuple-slots','Сначала правая часть','Сравни одновременное связывание, один элемент и изменение вложенного списка.',
 [['Опыт','Обмен','(3)','(3,)','append внутри','Замена позиции']],m=>{
 if(m==='Обмен')return s('a, b = 3, 7\na, b = b, a+b\nprint(a, b)','Какими станут a и b?','7 10','Правая часть целиком вычисляется со старыми значениями.',[f(1,'Два имени.',flow('a = 3','b = 7')),f(2,'Оба результата готовы до присваивания.',t([7,10],[],'Временные значения')),f(3,'Каждое имя связано со своим результатом.',b('a',7),b('b',10))],['7 10','7 14']);
 if(m.startsWith('(')){
 const v=m.includes(',')?'tuple':'int';return s(`x = ${m}\nprint(type(x).__name__)`,'Какой тип?',v,'Для одного элемента нужна запятая.',[f(1,'Найди запятую.',b('Запись',m)),f(2,'Проверяем тип.',flow(m,v))],['int','tuple']);
 }
 const err=m.startsWith('Зам');
 return s(`p = ([1], 2)\n${err?'p[0] = [3]':'p[0].append(3)'}\nprint(p)`,'Кортеж или ошибка?',err?'TypeError':'([1, 3], 2)','Кортеж фиксирует ссылки. Изменяемый объект внутри остаётся доступен.',[f(1,'Первая позиция ссылается на список.',t(['→ #1',2]),b('#1','[1]')),f(2,err?'Позицию заменить нельзя.':'Изменился сам список.',t(['→ #1',2]),b('#1',err?'[1]':'[1, 3]'),err&&out('TypeError'))]);
});
add(19,'for-route','Где накапливается сумма?','В зачёт суммы идут только значения от пяти.',
 [['Исходные числа','2 5 8 1','Пусто','7 2 6'],['Обнулить','До цикла','Внутри']],(v,reset)=>{
 const a=numbers(v)||[],inside=reset==='Внутри';let count=0,total=0;
 const frames=[f(2,'Оба счётчика равны нулю.',t(a))];
 a.forEach((x,i)=>{
  if(inside)total=count=0;
  if(x>=5){total+=x;count++}
  frames.push(f((inside?5:4)+(x>=5?2:0),x>=5?'Элемент прошёл фильтр.':'Пропуск, тело условия не выполнено.',t(a,i),b('count',count),b('total',total)));
 });
 const result=count+' '+total;
 return s(`a = ${py(a)}\ncount = total = 0\nfor x in a:\n${inside?'    count = total = 0\n':''}    if x >= 5:\n        count += 1\n        total += x\nprint(count, total)`,'Сколько принято и какова сумма?',result,'Обнуление в теле уничтожает накопленное на прошлой итерации.',[...frames,f(inside?8:7,'Обработаны все позиции.',t(a),out(result))]);
});
add(42,'range-axis','Какие точки пройдёт range?','Правая граница остаётся открытой. Знак шага задаёт направление.',
 [num('Начало',1,-5,10),num('Стоп',8,-5,10),num('Шаг',2,-5,5)],(a,z,k)=>{
 const marks=[],frames=[f(0,'Посмотри на направление движения.',flow(a,k,'○ '+z))];let i=a;
 if(k)for(;k>0?i<z:i>z;i+=k){marks.push(i);frames.push(f(1,'Добавлена очередная точка.',t(marks,marks.length-1),b('Открытая граница',z)))}
 const ans=k?py(marks):'ValueError';
 return s(`print(list(range(${a}, ${z}, ${k})))`,'Какой список получится или какая ошибка?',ans,'Шаг не может быть нулём. Позиция stop всегда исключена.',[...frames,f(1,k?'Следующая точка вне диапазона.':'Нулевой шаг недопустим.',t(marks),b(k?'Стоп перед':'Ошибка',k?i:ans))]);
});
add(43,'best-position','Кому принадлежит рекорд?','Проверь отрицательные числа и равенство с текущим максимумом.',
 [['Данные','-4 -1 -3','2 4 4','Пусто'],['Начало','a[0]','0'],['Сравнение','>','>=']],(x,start,op)=>{
 const a=numbers(x)||[];let best=start==='0'?0:a[0],pos=0,sum=0;
 const frames=[f(1,'Высота показывает модуль. Подпись сохраняет знак.',bars(a.map((x,i)=>[i,x])),b('Начало',best??'нет значений'))];
 a.forEach((v,i)=>{const hit=v>best||op==='>='&&v===best;sum+=v;if(hit){best=v;pos=i}frames.push(f(hit?6:5,hit?'Новый рекорд.':'Предыдущее значение осталось лучшим.',t(a,pos),b('Сравнений',i+1),b('Сумма',sum),b('best',best)))});
 const ans=a.length?best+' '+pos:'пусто';
 return s(`a = ${py(a)}\nif a:\n    best, pos = ${start}, 0\n    for i, x in enumerate(a):\n        if x ${op} best:\n            best, pos = x, i\n    print(best, pos)\nelse:\n    print('пусто')`,'Максимум и индекс через пробел?',ans,'Нулевой старт может создать вымышленный максимум. При >= выигрывает последняя равная позиция.',[...frames,f(a.length?7:9,'Сверь результат с исходными числами.',t(a,pos),out(ans))]);
});
add(49,'character-filter','Какие символы пройдут?','Сравни десятичные цифры, другие цифры и буквы. Склейка сохраняет начальные нули.',
 [['Текст','a3б1','003','A7!','²','²0'],['Проверка','isdecimal','isdigit','isalpha']],(x,method)=>{
 let v='';const frames=[f(1,'Каждый символ рассматривается отдельно.',t(x))];
 [...x].forEach((ch,i)=>{const hit=method==='isalpha'?/\p{L}/u.test(ch):/\d/.test(ch)||method==='isdigit'&&ch==='²';if(hit)v+=ch;frames.push(f(3,py(ch)+'.'+method+'() → '+py(hit),t(x,i),b('Принято',py([...v]))))});
 return s(`chars = []\nfor ch in ${py(x)}:\n    if ch.${method}():\n        chars.append(ch)\nprint(repr(''.join(chars)))`,'Какая строка в кавычках?',py(v),'² проходит isdigit, но не isdecimal. join создаёт текст без преобразования в число.',[...frames,f(5,'Число и запись числа — разные данные.',out(py(v)),/^\d+$/.test(v)&&b('int',+v))]);
});
add(20,'early-exit','Где остановится поиск?','Открывай по одной позиции. Никогда не читай индекс −1 как найденный.',
 [['Цель',7,9,2],['Поиск','Первое совпадение','Все'],['Лента','2 4 7 7','Пусто']],(x,mode,v)=>{
 const a=numbers(v)||[],stop=mode.startsWith('Перв'),hits=[],frames=[f(1,'Позиции ещё не проверены.',t(a.map(()=>'?')))];
 let n=0;
 for(const [i,y] of a.entries()){n++;if(x===y)hits.push(i);frames.push(f(x===y?5:4,x===y?'Совпадение.':'Ищем дальше.',t(a.map((r,j)=>j<=i?r:'?'),i),b('Сравнений',n),b('Найдены',py(hits))));if(stop&&hits.length)break}
 const ans=stop?hits[0]??-1:py(hits);
 return s(`a = ${py(a)}\nhits = []\nfor i, v in enumerate(a):\n    if v == ${x}:\n        hits.append(i)\n${stop?'        break\n':''}print(${stop?'hits[0] if hits else -1':'hits'})`,'Индекс или список индексов?',ans,'break прекращает обход при первом совпадении. Отсутствие отмечаем отдельно.',[...frames,f(stop?7:6,n<a.length?'Остальные позиции не проверялись.':'Лента закончилась.',b('Сравнений',n),out(ans))]);
});
add(23,'while-stop','Можно ли попасть в ноль?','Делай шаг только после проверки. Сравни перескок нуля и остановку перед ним.',
 [['Сценарий','14, шаг 4','13, шаг 5','10, шаг 5'],['Условие','n >= step','n != 0','n > 0']],(v,k)=>{
 let n=parseInt(v),step=+v.at(-1),start=n,rows=[],frames=[f(1,'Проверка выполняется до вычитания.',b('n',n))];
 const ok=()=>k==='n >= step'?n>=step:k==='n != 0'?n!==0:n>0;
 while(ok()&&rows.length<30){rows.push([n,'True',n-step]);n-=step;frames.push(f(4,'Вычитаем шаг.',T(['До','Условие','После'],rows.slice(-4)),b('Вычитаний',rows.length)))}
 const ans=ok()?'лимит':String(n);
 return s(`n, step = ${start}, ${step}\ni = 0\nwhile ${k} and i < 30:\n    n -= step\n    i += 1\nprint('лимит' if ${k} else n)`,'Конечное n или «лимит»?',ans,'Неравенство нулю не защищает от перескока. Предпросмотр ограничен 30 шагами.',[...frames,f(6,ok()?`Остановка не показана. Остаток по модулю ${step} всегда ${start%step}, поэтому ноль недостижим.`:'Условие стало ложным.',b('Последнее n',n),out(ans))]);
});
add(44,'decimal-digits','Снимаем правую цифру','Не потеряй нулевые разряды. Вход — неотрицательное целое.',
 [['Число',507,1000,0,73]],x=>{
 let n=x,sum=0;const digits=[],frames=[f(1,'Начни с единиц.',b('n',x))];
 while(n>0){const d=n%10;sum+=d;digits.push(d);n=Math.floor(n/10);frames.push(f(4,'Забрали остаток. Целая часть идёт дальше.',t(digits,digits.length-1,'Снятые цифры'),b('n',n),b('Сумма',sum)))}
 return s(`n, total = ${x}, 0\nwhile n > 0:\n    total += n % 10\n    n //= 10\nprint(total)`,'Сумма цифр?',sum,'При n = 0 цикл даже не начинается. Для показа самой цифры 0 нужна особая ветвь.',[...frames,f(5,'Остаток разрядов пуст.',t(digits),out(sum))]);
});
add(45,'skip-stop','Что произойдёт с else?','Отрицательное значение пропускаем. Ноль завершает цикл досрочно.',
 [['Лента','-2 3 0 7','-2 3 7','Пусто']],v=>{
 const a=numbers(v)||[],frames=[f(1,'Счётчик равен нулю.',t(a))];let n=0,stop=false;
 for(const [i,x] of a.entries()){
   stop=x===0;if(x>0)n++;
   frames.push(f(stop?4:x<0?3:5,stop?'break выходит из цикла.':x<0?'continue пропускает остаток тела.':'Приняли элемент.',t(a,i),path(['continue','break','count += 1'],x<0?0:stop?1:2),b('count',n)));if(stop)break;
 }
 if(!stop)n+=10;
 return s(`count = 0\nfor x in ${py(a)}:\n    if x < 0: continue\n    if x == 0: break\n    count += 1\nelse:\n    count += 10\nprint(count)`,'Чему равен count?',n,'else срабатывает после обычного завершения, в том числе на пустой ленте.',[...frames,f(8,stop?'else и остаток ленты пропущены.':'Ветка else добавила 10.',out(n))]);
});
add(46,'pair-grid','Матрица пар','Сравни все пары с областью над диагональю. Считаем пары, а не проверки.',
 [num('Размер',3,2,5),['Выбор','i < j','i ≤ j','Все']],(n,mode)=>{
 const a=Array.from({length:n},(_,i)=>i),cells=a.map(i=>[i,...a.map(()=> '·')]),grid=i=>T(['i / j',...a],cells.map(r=>r.slice()),i);
 const frames=[f(1,'Строка — внешний цикл, столбец — внутренний.',grid(-1))];let total=0;
 for(const i of a)for(const j of a)if(mode==='Все'||(mode==='i < j'?i<j:i<=j)){
    cells[i][j+1]=++total;frames.push(f(4,`Пара (${i}, ${j}).`,grid(i),b('Пар',total)));
 }
 return s(`n, count = ${n}, 0\nfor i in range(n):\n    for j in range(${mode==='Все'?'':mode==='i < j'?'i+1, ':'i, '}n):\n        count += 1\nprint(count)`,'Сколько пар?',total,'Начало i+1 исключает диагональ. При старте i она входит.',frames);
});
add(50,'comprehension','Что вычисляется раньше?','Пройди фильтр до вычисления выражения слева.',
 [['Условие','x > 0','x*x > 0'],['Выражение','x*x','x + 1'],['Данные','-1 2 3','Пусто']],(cond,op,v)=>{
 const a=numbers(v)||[],result=[],frames=[f(1,'Обычный цикл сначала проверил бы if.',t(a))];
 a.forEach((x,i)=>{const hit=(cond==='x > 0'?x:x*x)>0;if(hit)result.push(op==='x*x'?x*x:x+1);
 frames.push(f(2,hit?'Фильтр пройден. Добавили значение.':'Выражение результата пропущено.',t(a,i),flow(x,cond,py(hit)),b('Результат',py(result))))});
 return s(`a = ${py(a)}\nb = [${op} for x in a if ${cond}]\nprint(b)`,'Какой список соберётся?',py(result),'Порядок записи не совпадает с порядком выполнения. Фильтр решает, нужно ли вычислять результат.',[...frames,f(3,'Готов новый список.',t(result),out(py(result)))]);
});

add(21,'dict-counts','Появится ли новый ключ?','Сравни поиск с запасным значением и чтение по индексу.',
 [['Доступ',"d.get('в', 0)","d['в']","d['а']"]],expr=>{
 const dict=new Map(),table=()=>T(['Ключ','Счётчик'],[...dict]),frames=[f(1,'Начинаем с пустого словаря.',b('d','{}'))];
 for(const x of 'аба'){
   const old=dict.get(x)??0;
   frames.push(f(3,'Чтение ещё не добавило ключ.',table(),b(x+' → get',old)));
   dict.set(x,old+1);frames.push(f(4,'Записали увеличенный счётчик.',table()));
 }
 const ans=expr.includes('get')?0:expr.includes('в')?'KeyError':2;
 return s(`d = {}\nfor x in 'аба':\n    n = d.get(x, 0)\n    d[x] = n + 1\nprint(${expr})`,'Что вернёт чтение или какая ошибка?',ans,'get возвращает запасной ответ без записи. Прямой доступ требует существующий ключ.',[...frames,f(5,'Порядок первого появления ключей сохранён.',table(),out(ans))]);
});
add(22,'set-regions','Какие элементы общие?','Порядок вывода множества не гарантирован. Для наглядности ответ сортируем.',
 [['Операция','A & B','A | B','A - B','B - A','Первые появления']],op=>{
 if(op==='Первые появления')return s('seen = set()\na = []\nfor x in [3, 3, 1]:\n    if x not in seen:\n        seen.add(x)\n        a.append(x)\nprint(a)','В каком порядке сохранятся значения?','[3, 1]','Порядок хранит список. Множество только отвечает на проверку вхождения.',[f(1,'Пустой набор.',t([])),...[[3],[3],[3,1]].map((v,i)=>f(i===1?4:6,i===1?'Повтор пропускается.':'Новый элемент.',t([3,3,1],i),t(v,[],'Результат')))]);
 const result={'A & B':[2],'A | B':[1,2,3,4],'A - B':[1,3],'B - A':[4]}[op];
 return s(`A = {1, 2, 3}\nB = {2, 4}\nprint(sorted(${op}))`,'Каким будет отсортированный список?',py(result),'Пересечение оставляет общую часть. Разность зависит от порядка операндов.',[f(1,'Первое множество.',b('A','1 2 3')),f(2,'Двойка относится к обеим группам.',T(['Только A','Общие','Только B'],[['1, 3','2','4']])),f(3,'Выбранная область.',b(op,py(result),true))]);
});
add(24,'brackets','Стек открытых скобок','Закрывающей скобке нужна ещё не снятая открывающая.',
 [['Скобки','(())',')(','(()','()()','']],v=>{
 let depth=0,ok=true;const frames=[f(1,'Стек пуст.',t(v))];
 for(const [i,c] of [...v].entries()){
   if(c==='(')depth++;else if(depth)depth--;else ok=false;
   frames.push(f(c==='('?3:ok?5:7,!ok?'Нечего снимать. Остановка.':c==='('?'Положили скобку на вершину.':'Сняли верхнюю скобку.',t(v,i),path(Array.from({length:depth},(_,j)=>j?'(':'TOP  ('),0),b('Глубина',depth)));
   if(!ok)break;
 }
 const ans=py(ok&&depth===0);
 return s(`stack = []\nfor c in ${py(v)}:\n    if c == '(': stack.append(c)\n    elif stack:\n        stack.pop()\n    else:\n        print(False)\n        break\nelse:\n    print(not stack)`,'Баланс соблюдён?',ans,'Нельзя снимать из пустого стека. В конце открытых скобок тоже не должно остаться.',[...frames,f(ok?10:7,depth?'Остались открытые скобки.':'Проверка завершена.',b('Осталось',depth),out(ans))],['True','False']);
});
add(25,'fifo','Кого обслужат первым?','Слева начало очереди. Сравни снятие с двух концов.',
 [['Очередь','2 4','7 9','Пусто'],['Снять','popleft','pop'],['Вернуть в конец','Да','Нет']],(v,op,rotate)=>{
 const a=numbers(v)||[],back=rotate==='Да',code=['from collections import deque','q = deque('+py(a)+')'],frames=[f(2,'Слева начало, справа хвост.',t(a,0))];
 if(v==='7 9'){a.push(3);code.push('q.append(3)');frames.push(f(3,'Новая заявка в хвосте.',t(a,2)))}
 code.push('x = q.'+op+'()');const x=op==='pop'?a.pop():a.shift();
 frames.push(f(code.length,x==null?'Очередь пуста.':'Снятый элемент теперь отдельно.',t(a),b('x',x??'IndexError')));
 if(back&&x!=null){code.push('q.append(x)');a.push(x);frames.push(f(code.length,'Явный append вернул x в хвост.',t(a,a.length-1)))}
 code.push('print(x, list(q))');
 return s(code.join('\n'),'Кого сняли и какая очередь осталась?',x==null?'IndexError':x+' '+py(a),'popleft снимает слева, pop справа. Снятие не означает автоматическую ротацию.',frames);
});
add(26,'links','Следующий узел','−1 отмечает конец пути. Измени связь из узла 1.',
 [['next[1]',-1,0,2,1]],end=>{
 const links=[2,end,1],seen=[],frames=[f(1,'Начинаем в 0.',flow('0 → 2','2 → 1','1 → '+(end<0?'конец':end)))];
 let p=0;while(p!==-1&&!seen.includes(p)){
   seen.push(p);const next=links[p];frames.push(f(6,`Из ${p} идём к ${next<0?'концу':next}.`,T(['Узел','Следующий'],links.map((v,i)=>[i,v]),p),b('Посещены',seen.join(' → '))));p=next;
 }
 const ans=p===-1?'конец':'цикл '+p;
 return s(`links = ${py(links)}\np = 0\nseen = set()\nwhile p != -1 and p not in seen:\n    seen.add(p)\n    p = links[p]\nprint('конец' if p == -1 else f'цикл {p}')`,'Где остановится обход?',ans,'Останавливаемся до повторной обработки узла. −1 здесь не индекс.',[...frames,f(7,'Проверяем следующий указатель.',flow(...seen,ans))],['конец','цикл 0','цикл 1','цикл 2']);
});
add(51,'frame-stack','Два локальных x','Отдели внутренний вызов от ожидающего внешнего.',
 [['inner','return x','Без return'],num('Глобальный x',3,1,7)],(mode,x)=>{
 const ok=mode==='return x',y=ok?x+2:null,ans=ok?x*y:'TypeError',ext=b('Глобальный x',x),outer=b('outer','x = '+x);
 return s(`def inner(x):\n    x += 2\n    ${ok?mode:'pass'}\ndef outer(x):\n    y = inner(x)\n    return x * y\nx = ${x}\nprint(outer(x))`,'Что напечатается или где возникнет ошибка?',ans,'Без return вызов завершается нормально. Ошибка возникает при попытке умножить число на None.',[f(7,'Внешнее имя.',ext),f(5,'outer ожидает значение y.',ext,outer),f(2,'Новый локальный x.',ext,outer,b('inner',x,true)),f(3,'Меняется только inner.',ext,outer,b('inner',x+2,true)),f(5,'Возврат в outer.',ext,outer,b('y',py(y))),f(ok?8:6,'Глобальное имя сохранилось.',ext,out(ans))]);
});
add(27,'recursive-return','Лестница возвратов','Сначала дойди до базы, затем закрой ожидающие вызовы в обратном порядке.',
 [['Формула','Сумма','Факториал','Произведение с базой 0'],num('n',3,0,5)],(mode,n)=>{
 const mul=mode!=='Сумма',op=mul?'*':'+',base=Number(mode==='Факториал'),pending=[],frames=[f(4,'Первый вызов.',b('n',n))];let value=base;
 for(let i=n;i>0;i--){pending.push(i+' '+op+' total('+(i-1)+')');frames.push(f(3,'Ожидаем вложенный вызов.',path([...pending],pending.length-1)))}
 frames.push(f(2,'База меняет направление.',b('total(0)',base)));
 for(let i=1;i<=n;i++){pending.pop();const before=value;value=mul?i*value:i+value;frames.push(f(3,'Один кадр закрыт.',path([...pending],pending.length-1),flow(i+' '+op+' '+before,value)))}
 return s(`def total(n):\n    if n == 0: return ${base}\n    return n ${op} total(n-1)\nprint(total(${n}))`,'Итоговый результат?',value,'Нейтральный элемент суммы — ноль, произведения — единица. Нулевая база произведения обнулит всё.',frames);
});
add(28,'insertion','Вставки и равные ключи','Буквы сохраняют исходную идентичность. Сравнивай только числа.',
 [['Лента','4 2 3','2 2 1','1 2 3','3 2 1'],['Сдвиг','>','>='],['Метод','Вставки','sorted','sort']],(v,op,method)=>{
 const a=numbers(v);
 if(method!=='Вставки'){
 const sorted=[...a].sort((a,b)=>a-b),inPlace=method==='sort',ans=py(inPlace?sorted:a)+' '+py(inPlace?null:sorted);
 return s(`a = ${py(a)}\nx = ${inPlace?'a.sort()':'sorted(a)'}\nprint(a, x)`,'Список a и значение x?',ans,'sort изменяет объект и возвращает None. sorted создаёт новый список.',[f(1,'Исходный объект.',t(a)),f(2,'Сравни объект и результат вызова.',t(inPlace?sorted:a),b('x',py(inPlace?null:sorted)))]);
 }
 const list=a.map((n,i)=>n+'abc'[i]),original=py(list),frames=[f(1,'Упорядоченная часть начинается слева.',t(list,0,'a',list))];
 let moves=0,checks=0;
 for(let i=1;i<list.length;i++){
   const x=list[i];let j=i;
   const view=()=>t(list.map((v,k)=>k===j?'□':v),j,'Место для вставки',list.map((v,k)=>k===j?'hole':v));
   frames.push(f(3,'Ключ временно вынесен.',view(),b('x',x)));
   while(j>0){checks++;const hit=op==='>'?list[j-1][0]>x[0]:list[j-1][0]>=x[0];
    frames.push(f(4,hit?'Сдвиг вправо.':'Место найдено.',view(),b('x',x),b('Сравнений',checks)));
    if(!hit)break;list[j]=list[j-1];j--;moves++;frames.push(f(6,'Свободная позиция сместилась влево.',view(),b('Сдвигов',moves)));
   }
   list[j]=x;frames.push(f(7,'Вернули ключ в ленту.',t(list,j,'a',[...list]),b('Сравнений / сдвигов',checks+' / '+moves)));
 }
 return s(`a = ${original}\nfor i in range(1, len(a)):\n    x, j = a[i], i\n    while j and a[j-1][0] ${op} x[0]:\n        a[j] = a[j-1]\n        j -= 1\n    a[j] = x\nprint(*a)`,'Порядок с метками через пробел?',list.join(' '),'При строгом сравнении равные ключи не перескакивают друг через друга.',frames);
});
add(29,'bounds','Границы двоичного поиска','Измени возрастающую ленту. Знак · отмечает исключённые ячейки.',
 [text('До 7 чисел','2 6 8 11 18 23 30',36),num('Цель',18,-99,99),['Условие','lo <= hi','lo < hi']],(v,x,cond)=>{
 const a=numbers(v,7);if(!a||a.some((n,i)=>i&&n<a[i-1]))return invalid('Для поиска нужны до семи целых по возрастанию.');
 let lo=0,hi=a.length-1,count=0,answer=-1;
 const frames=[f(1,'Вся лента доступна.',t(a))];
 while(cond==='lo <= hi'?lo<=hi:lo<hi){
   const mid=(lo+hi)>>1;count++;
   frames.push(f(4,'Проверяем середину текущего отрезка.',t(a.map((n,i)=>i<lo||i>hi?'·':n),mid),b('lo · mid · hi',[lo,mid,hi].join(' · ')),b('Сравнений',count)));
   if(a[mid]===x){answer=mid;break}
   const right=a[mid]<x;if(right)lo=mid+1;else hi=mid-1;
   frames.push(f(right?8:10,right?'Исключаем середину и левую часть.':'Исключаем середину и правую часть.',t(a.map((n,i)=>i<lo||i>hi?'·':n)),b('lo · hi',lo+' · '+hi)));
 }
 frames.push(f(11,answer>=0?'Цель найдена.':lo<=hi?'Последняя позиция не проверена.':'Интервал пуст. Позиция вставки — '+lo+'.',t(a,answer),b('Сравнений',count),out(answer)));
 return s(`a, x = ${py(a)}, ${x}\nlo, hi, found = 0, len(a)-1, -1\nwhile ${cond}:\n    mid = (lo + hi) // 2\n    if a[mid] == x:\n        found = mid\n        break\n    if a[mid] < x: lo = mid + 1\n    else:\n        hi = mid - 1\nprint(found)`,'Какой индекс вернётся? Если нет совпадения, введи −1.',answer,'Закрытый интервал включает оба конца. При lo == hi остаётся один кандидат.',frames);
});
add(30,'tree-preorder','Сначала в глубину','Поменяй порядок детей корня. Высота считается по рёбрам.',
 [['Дети 0','1, 2','2, 1']],x=>{
 const tree=[numbers(x),[3],[],[]],vis=[],frames=[f(1,'У листа нет детей.',T(['Узел','Дети'],tree.map((a,i)=>[i,py(a)])))];
 function walk(i,d){
   vis.push(i);frames.push(f(4,'Сначала посещаем сам узел.',path(['0','　↳ 1','　　 ↳ 3','　↳ 2'],[0,1,3,2].indexOf(i)),b('Глубина',d),b('Обход',vis.join(' → '))));
   for(const j of tree[i]){walk(j,d+1);frames.push(f(5,'Возврат к родителю.',b('Узел',i),b('Глубина',d),b('Обход',vis.join(' → '))))}
 }
 walk(0,0);
 return s(`tree = ${py(tree)}\norder = []\ndef visit(v):\n    order.append(v)\n    for child in tree[v]: visit(child)\nvisit(0)\nprint(*order)`,'Порядок обхода через пробел?',vis.join(' '),'Первое поддерево обходится полностью до начала второго. Высота остаётся равной двум.',frames);
});
function traversal(graph,start,lifo){
 const dist=graph.map(()=>-1),queue=[start],parents={},frames=[];
 dist[start]=0;
 const show=(line,caption,active)=>frames.push(f(line,caption,T(['Вершина','Дуги →','Путь, рёбер'],graph.map((a,i)=>[i,a.join(', ')||'—',dist[i]]),active),t(queue,0,'Очередь')));
 show(3,'Начало отмечаем при добавлении.',start);
 while(queue.length){
   const v=lifo?queue.pop():queue.shift();
   show(5,'Извлекаем вершину '+v+'.',v);
   for(const x of graph[v]){
    if(dist[x]>=0){show(7,'Вершина '+x+' уже отмечена.',x);continue}
    parents[x]=v;dist[x]=dist[v]+1;queue.push(x);show(9,'Обнаружена вершина '+x+' из '+v+'.',x);
   }
 }
 const code=`g = ${py(graph)}\nd = [-1]*len(g)\nq, d[${start}] = [${start}], 0\nwhile q:\n    v = q.pop(${lifo?'':'0'})\n    for w in g[v]:\n        if d[w] == -1:\n            d[w] = d[v]+1\n            q.append(w)`;
 return {code,dist,frames,parents};
}
const basicGraph=[[1,2],[3],[3],[0],[]];
add(31,'bfs-wave','Волна расстояний','Сравни очередь и стек. −1 у вершины означает, что она ещё не обнаружена.',
 [['Граф','Цикл и изолированная вершина','Два маршрута'],['Извлечение','FIFO','LIFO']],(v,how)=>{
 const graph=v.startsWith('Ц')?basicGraph:[[1,2],[4],[3],[5],[],[4]],lifo=how==='LIFO';
 const {code,dist,frames}=traversal(graph,0,lifo);
 return s(code+'\nprint(d[4])','Какое значение получит d[4]?',dist[4],'Только FIFO даёт поиск в ширину. Извлечение с конца может первым обнаружить длинный путь.',[...frames,f(10,lifo?'LIFO не гарантирует минимум.':'BFS завершён.',t(dist,4,'Расстояния'),out(dist[4]))]);
});
add(52,'memo-calls','Сколько раз вызывается ways?','Отдели вызов функции от вычисления нового значения.',
 [['Память','Без кэша','Кэш','Кэш и повтор']],mode=>{
 const memo=mode!=='Без кэша',cache={0:1,1:1},frames=[f(1,'Начальные значения.',b('База','0 → 1, 1 → 1'))];
 let n=0,hits=0;const stack=[];
 function ways(k){
  n++;stack.push(k);const hit=k in cache;
  if(hit&&memo)hits++;
  const snap=(line,caption)=>frames.push(f(line,caption,flow(...stack.map(i=>'ways('+i+')')),b('Вызовов / попаданий',n+' / '+hits),memo&&T(['n','Кэш'],Object.entries(cache))));
  snap(5,hit?memo?'Взяли готовый ответ.':'Базовый случай.':'Две меньшие подзадачи.');
  const result=hit?cache[k]:ways(k-1)+ways(k-2);
  if(memo)cache[k]=result;
  snap(8,'Возврат '+result+'.');stack.pop();return result;
 }
 ways(4);if(mode.endsWith('повтор'))ways(4);
 return s(`cache, calls = {0:1, 1:1}, 0\ndef ways(n):\n    global calls\n    calls += 1\n    if n in cache: return cache[n]\n    v = ways(n-1) + ways(n-2)\n    ${memo?'cache[n] = v':'pass'}\n    return v\nways(4)\n${mode.endsWith('повтор')?'ways(4)\n':''}print(calls)`,'Сколько всего вызовов?',n,'Попадание в кэш тоже является вызовом, но не порождает новые подзадачи.',frames);
});

add(32,'dp-steps','Откуда можно прийти?','Построй таблицу слева направо. Нулевую ступень достигаем одним пустым маршрутом.',
 [['Шаги','1, 2','1, 3'],num('Ступень',4,0,7)],(v,n)=>{
 const k=+v.at(-1),d=[1],frames=[f(1,'Начальная ячейка.',t(d,0,'dp'))];
 for(let i=1;i<=n;i++){
  const prev=i-k;d.push(d[i-1]+(prev>=0?d[prev]:0));
  frames.push(f(3,prev<0?'Второй предшественник вне диапазона.':'Складываем способы с двух доступных ступеней.',flow('dp['+(i-1)+']',prev<0?' + 0':'+ dp['+prev+']',d[i]),t(d,i,'dp')));
 }
 return s(`dp = [1]\nfor i in range(1, ${n+1}):\n    dp.append(dp[i-1] + (dp[i-${k}] if i >= ${k} else 0))\nprint(dp[-1])`,'Сколько способов?',d[n],'Учитываем только существующие ступени. Отрицательный индекс Python взял бы элемент с конца.',[...frames,f(4,'Прочитай последнюю ячейку.',t(d,n,'dp шаги '+v))]);
});
add(53,'cost-route','Какой путь дешевле?','Старт бесплатный. Отмечай всех предшественников с минимальной стоимостью.',
 [['Цены','5 2 4','2 3 100 1','3 1 2','1 1 2','Пусто']],v=>{
 const a=numbers(v)||[],d=[0],prev=[],frames=[f(1,'Цены подписаны по позициям.',t([0,...a],0))];
 for(let i=1;i<=a.length;i++){
   const possible=[i-1,i-2].filter(j=>j>=0),best=Math.min(...possible.map(j=>d[j]));
   prev[i]=possible.filter(j=>d[j]===best);d[i]=best+a[i-1];
   frames.push(f(4,'Оптимальный переход из '+prev[i].join(' или ')+'.',t(d,i,'Стоимость'),flow(best,'+ '+a[i-1],d[i])));
 }
 const routes=i=>!i?['0']:prev[i].flatMap(j=>routes(j).map(p=>p+' → '+i));
 return s(`prices = ${py(a)}\nd = [0]\nfor cost in prices:\n    d.append(min(d[-2:]) + cost)\nprint(d[-1])`,'Минимальная стоимость?',d.at(-1),'Сначала выбирается меньшая из накопленных стоимостей. При равенстве допустимы оба пути.',[...frames,f(5,'Восстанови путь по выбранным рёбрам.',t(d),b('Маршруты',routes(a.length).join('\n')))]);
});
add(33,'growth','Что изменится при удвоении?','Считай операции, а не секунды. Число делений не равно времени работы поиска.',
 [['Размер',8,16,32,0]],n=>{
 const rows=[],frames=[f(0,'Сравним три счётчика.',b('Размер',n))];
 for(const x of [n,2*n,4*n]){
   let halves=0;for(let i=x;i;i=Math.floor(i/2))halves++;
   const pairs=x*(x-1)/2;
   rows.push([x,x,halves,pairs]);
   frames.push(f(6,x?'Сортировка для двоичного поиска здесь не учитывается. При многих запросах её можно выполнить один раз.':'Ноль операций. Логарифм нуля не определён.',T(['n','Обход','÷ 2','Пары'],rows.slice()),bars([['Обход',x],['Деление',halves],['Пары',pairs]])));
 }
 return s(`for n in [${n}, ${2*n}, ${4*n}]:\n    k, steps = n, 0\n    while k:\n        k //= 2\n        steps += 1\n    pairs = sum(1 for i in range(n) for j in range(i+1, n))\n    print(n, steps, pairs)`,'Сколько пар при первом удвоении?',rows[1][3],'Пары i < j считаются по формуле n(n−1)/2. При удвоении рост близок к четырёхкратному.',frames,[],rows.map(r=>r.slice(1).join(' ')).join('\n'));
});
add('project.p3','log-delta','Сравнение журналов','Проверь отдельный учебный пример. Исходные списки остаются прежними.',
 [['Первый журнал','Info WARN warn','Пусто'],['Нормализация','lower','Без изменений']],(input,mode)=>{
 const a=input==='Пусто'?[]:input.split(' '),norm=mode==='lower',k=a.map(x=>norm?x.toLowerCase():x),count=k.filter(x=>x==='warn').length;
 return s(`a = ${py(a)}\nb = ['warn']\ncounts = {}\nfor x in a:\n    key = ${norm?'x.lower()':'x'}\n    counts[key] = counts.get(key, 0)+1\nprint(counts.get('warn',0)-b.count('warn'))`,'Разница по warn?',count-1,'Регистр влияет на ключ. Считаем отдельно и вычитаем второй счётчик.',[f(1,'Исходные данные.',t(a)),f(5,'Получили ключи.',t(k)),f(7,'Исходник не изменился.',t(a),flow(count,'− 1',count-1))]);
});
add('project.p4','undo-redo','Две истории и снимок','После нового ввода проверь, доступно ли отменённое действие.',
 [['После отмены','Ввести C','Повторить B']],m=>{
 const next=m.startsWith('В')?'C':'B';
 return s(`undo, redo = ['A','B'], []\nsaved = tuple(undo)\nredo.append(undo.pop())\n${next==='C'?"undo.append('C')\\nredo.clear()".replace('\\n','\n'):'undo.append(redo.pop())'}\nprint(undo[-1])`,'Что сейчас сверху?',next,'Новая запись очищает redo. Сохранённый кортеж не меняется.',[f(2,'Снимок готов.',t('AB')),f(3,'Отмена.',b('undo','A'),b('redo','B')),f(4,'Сравни со снимком.',b('undo','A '+next),b('redo','∅'),b('SAVE','A B'))]);
});
add('project.p5','campus-route','Маршруты с одним стартом','Измени конечную вершину. Одну таблицу расстояний можно использовать повторно.',
 [['Старт',0,4,1],['Цель',3,4,2]],(start,end)=>{
 const {code,dist,frames,parents}=traversal(basicGraph,start,false),route=[];
 if(dist[end]>=0)for(let v=end;v!=null;v=parents[v])route.unshift(v);
 return s(code+`\nmemo = {${start}: d}\nprint(memo[${start}][${end}])`,'Сколько рёбер или −1?',dist[end],'Ключ кэша — допустимый старт. Вторая цель при том же старте использует тот же обход.',[...frames,f(11,'Ответ из таблицы.',b('memo['+start+']',py(dist)),b('Маршрут',route.join(' → ')||'Нет пути'))]);
});
})();
