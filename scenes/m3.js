// O1, O2 are stable labels for objects within one run.
(()=>{
const {add,num,text,py,frame:f,story:s,box:b,strip:flow,tape:t,table:T,bars,axis,out}=experiments;
const attr='AttributeError',type='TypeError',value='ValueError';
const pair=(a,c,i)=>[b('first → O1',a,i===1),b('second → O2',c,i===2)];
const bool=['True','False'];
add(54,'factory','Фабрика экземпляров','Создай две посылки. Дай им одинаковые номера и проверь, что изменит запись через точку.',
 [['Изменить','second','first'],text('first','A17'),text('second','B24'),text('Новый номер','B25'),['Прочитать','Номера','first.weight']],
 (target,a,c,n,read)=>{
 const first=target==='first',bad=read==='first.weight',x=first?n:a,y=first?c:n;
 const view=(x,y,i)=>pair('number = '+py(x),'number = '+py(y),i);
 return s(`class Parcel: pass
first = Parcel()
second = Parcel()
first.number = ${py(a)}
second.number = ${py(c)}
${target}.number = ${py(n)}
print(${bad?read:'first.number, second.number'})`,'Изменится ли номер первой посылки на шаге записи нового номера?',first&&n!==a?'Да':'Нет','Имена связаны с разными экземплярами. Даже совпадающие номера не объединяют две посылки.',[
 f(1,'Класс задаёт тип будущих посылок.',b('Parcel','0 экземпляров')),
 f(2,'Вызов создаёт первый объект.',b('first → O1','нет полей',true)),
 f(3,'Второй вызов создаёт отдельный объект.',...pair('нет полей','нет полей',2)),
 f(4,'Записали номер в O1.',...pair('number = '+py(a),'нет полей',1)),
 f(5,'Записали номер в O2.',...view(a,c,2)),
 f(6,'Меняется только выбранное поле.',...view(x,y,first?1:2)),
 f(7,bad?'У объекта и его класса нет такого атрибута.':'Считываем по одному полю с каждой посылки.',...view(x,y),out(bad?attr:x+' '+y))],['Да','Нет'],bad?attr:x+' '+y)
});
add(55,'init','Куда исчезает параметр?','Проследи путь от аргументов вызова к собственным полям читателя.',
 [['Строка','self.name = name','name = name'],text('Имя','Ирина'),num('Карта',75,1,999)],(line,name,card)=>{
 const ok=line.startsWith('self'),answer=ok?'Два имени':attr;
 const frames=[f(0,'Сначала создаётся экземпляр. Затем __init__ получает его как self.',b('Reader','нет экземпляров'))],objects=[];
 [[name,card],['Михаил',40]].forEach(([n,k],i)=>{
  const id='O'+(i+1),local=b('Вызов __init__',`self → ${id} · name = ${py(n)} · card = ${k}`);
  const own=ok?'name = '+py(n):'нет name';
  frames.push(f(5+i,'Временные параметры связаны с аргументами.',...objects,b(id,'пусто'),local),
    f(3,ok?'Поле принадлежит экземпляру.':'Переписано только локальное имя.',...objects,b(id,own,true),local));
  objects.push(b(id,own+' · card = '+k));
  frames.push(f(4,'Записали номер карты.',...objects,local),f(5+i,'Вызов завершён. Поля сохранились.',...objects));
 });
 return s(`class Reader:
    def __init__(self, name, card):
        ${line}
        self.card = card
a = Reader(${py(name)}, ${card})
b = Reader('Михаил', 40)
print(a.name, b.name)`,'Что даст обращение к полям name?',answer,'После выхода из метода параметры исчезнут. Только запись через self создаёт поле.',[...frames,f(7,'Проверяем наличие name.',...objects,out(ok?name+' Михаил':attr))],['Два имени',attr],ok?name+' Михаил':attr)
});
add(56,'receiver','Пульты счётчиков','У каждого вызова свой self. Сравни запись в поле и во временную переменную.',
 [['Счётчик','a','b'],num('Прибавить',3,-5,5),['Запись','self.total += amount','total = self.total + amount'],['Серия','Один вызов','a +3, b −2, a +0']],(who,n,line,series)=>{
 const local=line.startsWith('total'),totals={a:0,b:0},view=()=>[b('a → O1',totals.a),b('b → O2',totals.b)];
 const frames=[f(6,'Счётчики независимы.',...view())],calls=series==='Один вызов'?[[who,n]]:[['a',3],['b',-2],['a',0]];
 calls.forEach(([key,v],i)=>{
  const bind=b('self → '+(key==='a'?'O1':'O2'),'amount = '+v,true),sum=totals[key]+v;
  frames.push(f(7+i,'Метод вызван через '+key+'.',...view(),bind));
  if(!local)totals[key]=sum;
  frames.push(f(4,local?'Результат живёт до конца вызова.':'Изменилось поле получателя.',...view(),bind,local&&b('total',sum)),f(7+i,'add завершён. Временных имён больше нет.',...view()));
 });
 return s(`class Counter:
    def __init__(self): self.total = 0
    def add(self, amount):
        ${line}
    def read(self): return self.total
a, b = Counter(), Counter()
${calls.map(([k,v])=>`${k}.add(${v})`).join('\n')}
print(${who}.read())`,'Сколько вернёт '+who+'.read()?',totals[who],'read читает поле выбранного объекта. Локальная переменная total на него не влияет.',[...frames,f(5,'Чтение не меняет счётчики.',...view(),b('Получатель',who),out(totals[who]))])
});
add(57,'aliases','Коммутатор ссылок','Запиши новое значение через preview и переключи его связь. Следи за O1 и O2.',
 [['После записи','preview = spare','preview = editor'],num('level',9,0,10),['Проверить','preview is editor','preview is spare','spare is editor']],(line,n,check)=>{
 const change=line.endsWith('spare'),test=check==='preview is editor'?!change:check==='preview is spare'&&change;
 const view=(v,other)=>[T(['Имя','Ссылка'],[['editor','→ O1'],['preview',other?'→ O2':'→ O1'],['spare','→ O2']],1),b('O1 · level',v),b('O2 · level',7)];
 return s(`class Preset:
    def __init__(self, level): self.level = level
editor = Preset(7)
preview = editor
spare = Preset(7)
preview.level = ${n}
${line}
print(${check})`,'Что даст '+check+' в конце?',py(test),'При присваивании меняется связь имени. Третьего объекта здесь нет.',[
 f(3,'Первый объект.',b('editor → O1',7)),f(4,'Два имени одного объекта.',b('editor, preview → O1',7)),
 f(5,'Значения равны, но spare — отдельный экземпляр.',...view(7,false)),f(6,'Запись через preview видна и через editor.',...view(n,false)),
 f(7,'Сверь ссылки до и после присваивания.',...view(n,change)),f(8,'is сравнивает сами объекты.',...view(n,change),out(py(test)))],bool)
});
add(58,'shelves','Общая и личная полки','Проследи поиск capacity сначала у экземпляра, затем в классе.',
 [['Где books','В классе','В __init__'],num('north.capacity',20,1,50),num('Shelf.capacity',60,1,80)],(mode,n,c)=>{
 const shared=mode==='В классе';
 function view(i){
  const a=i?['Атлас']:[],d=i>1?['Словарь']:[];
  return [b('Shelf','capacity = '+(i>3?c:40)+(shared?' · books → L1':'')),
   T(['Объект','capacity','books'],[['north',i>=3?n:'↑ класс',shared?'↑ класс':'→ L1'],['south','↑ класс',shared?'↑ класс':'→ L2']]),
   b('L1',py(shared?a.concat(d):a)),!shared&&b('L2',py(d))];
 }
 const answer=shared?2:1,printed=`${answer} ${n} ${c}`;
 return s(`class Shelf:
    capacity = 40
    ${shared?'books = []':'def __init__(self): self.books = []'}
north, south = Shelf(), Shelf()
north.books.append('Атлас')
south.books.append('Словарь')
north.capacity = ${n}
Shelf.capacity = ${c}
print(len(north.books), north.capacity, south.capacity)`,'Сколько книг увидит north?',answer,'append меняет найденный список. Присваивание north.capacity создаёт собственное поле.',[
 f(4,'Сколько списков создано?',...view(0)),f(5,'Атлас добавлен в L1.',...view(1)),f(6,'Найди список для словаря.',...view(2)),f(7,'Собственное поле перекрывает общее.',...view(3)),f(8,'Новое значение класса видно через south.',...view(4)),f(9,'Число книг и две вместимости.',...view(4),out(printed))],[0,1,2],printed)
});
add(59,'storage','Бронирование мест','Условие хранения — от нуля до четырёх мест. Проверь, что останется после отказа.',
 [['Порядок','Проверить, записать','Записать, проверить'],num('Запрос',2,-1,5),['Серия','3, запрос, 1','Только запрос']],(order,count,mode)=>{
 const early=order.startsWith('Записать'),calls=mode==='Только запрос'?[count]:[3,count,1];
 let used=0;
 const view=()=>[t(Array.from({length:4},(_,i)=>i<used?'×':'·'),[],'Занято ×'),b('used',used,used<0||used>4)];
 const frames=[f(8,'Запас пока свободен.',...view())];
 calls.forEach((v,i)=>{
  const next=used+v,reason=v<=0?'Количество неположительно.':next>4?'Мест недостаточно.':'Запрос допустим.';
  frames.push(f(4,'Вычисляем возможное состояние.',...view(),b('candidate',used+' + '+v+' = '+next,true)));
  if(early){used=next;frames.push(f(5,'Запись уже произошла.',...view()))}
  const ok=v>0&&next<=4;
  frames.push(f(early?6:5,reason,...view(),b('Проверка',py(ok))));
  if(ok)used=next;
  frames.push(f(9+i,ok?'Места заняты.':early?'Отказ не отменил запись.':'Отказ сохранил прежнее состояние.',...view(),b('reserve('+v+')',py(ok))));
 });
 return s(`class Storage:
    def __init__(self, cap): self.capacity, self.used = cap, 0
    def reserve(self, count):
        candidate = self.used + count
        ${early?'self.used = candidate\n        ':''}if count <= 0 or candidate > self.capacity: return False
        ${early?'':'self.used = candidate\n        '}return True
store = Storage(4)
${calls.map(v=>'store.reserve('+v+')').join('\n')}
print(store.used)`,'Сколько мест в used после всей серии?',used,'Проверь, выполнялась ли запись до проверки. Возврат False сам по себе ничего не отменяет.',[...frames,f(9+calls.length,'Сравни остаток с допустимыми границами.',...view(),b('Сначала',early?'Запись':'Проверка'),out(used))])
});
add(60,'raise','Маршрут исключения','Сравни подходящий обработчик, неподходящий и отсутствие обработки. Проверь длину после отказа.',
 [num('Секунды',10,-1,12),['Обработчик',value,type,'Нет'],['Запись','После проверки','До проверки']],(n,handler,order)=>{
 const failed=n<0||n>8,early=order==='До проверки',caught=failed&&handler===value,stop=failed&&!caught;
 const length=failed&&!early?8:8-n,answer=stop?value:caught?'Перехвачено':'Успех',guard=handler!=='Нет';
 const check='if not 0 <= seconds <= old: raise ValueError',write='self.length -= seconds';
 const frames=[f(7,'Исходная длина.',b('Clip → O1',8)),f(guard?9:8,'Передаём секунды в метод.',flow(guard?'try':'вызов','trim('+n+')'),b('old',8))];
 if(early)frames.push(f(5,'Сначала изменили длину.',b('length',length,true)));
 frames.push(f(early?6:5,failed?'Возникло исключение. Дальнейшие команды метода пропущены.':'Проверка пройдена.',flow('trim',failed?'⚠ raise':'✓ дальше'),b('length',early?length:8)));
 if(failed)frames.push(f(guard?10:0,caught?'Обработчик подходит.':'Ошибка вышла за пределы вызова.',flow(value,guard?'except '+handler:'нет except',caught?'перехват':'стоп'),b('length',length)));
 return s(`class Clip:
    def __init__(self, n): self.length = n
    def trim(self, seconds):
        old = self.length
        ${early?write:check}
        ${early?check:write}
clip = Clip(8)
${guard?'try:\n    ':''}clip.trim(${n})${guard?'\nexcept '+handler+':\n    print("отказ")':''}
print(clip.length)`,'Как завершится вызов с учётом обработки?',answer,'Сверь тип ошибки с except. Исключение меняет ход выполнения и сохраняет уже сделанные записи.',[...frames,
 f(stop?0:guard?12:9,stop?'Последняя печать не выполнена.':'Программа продолжилась.',b('trim',n),b('length',length,true),out(stop?value:(caught?'отказ\n':'')+length))],['Успех','Перехвачено',value],stop?value:(caught?'отказ\n':'')+length)
});
add(61,'properties','Окно и лампа','end вычисляется при чтении. Запись level вызывает метод проверки. Сравни с прямой записью _level.',
 [['Опыт','Конец окна','Яркость','Light(13) через level','Light(13) напрямую'],num('Длина',9,0,12),num('Яркость',13,-1,15)],(mode,n,k)=>{
 if(mode==='Конец окна')return s(`class Window:
    def __init__(self, start, length):
        self.start, self.length = start, length
    @property
    def end(self): return self.start + self.length
w = Window(3, 5)
w.length = ${n}
print(w.end)`,'Сколько вернёт end?',3+n,'При каждом чтении складываются текущие поля.',[
 f(6,'Начальное состояние.',b('O1','start = 3 · length = 5')),f(5,'Для исходной длины конец был бы здесь.',axis([3,8,15],8)),f(7,'Меняем только длину.',b('O1','start = 3 · length = '+n)),f(5,'Метод заново вычисляет конец.',axis([...new Set([3,3+n,15])],3+n),out(3+n))]);
 const direct=mode.endsWith('напрямую'),init=mode!=='Яркость',bad=!direct&&(init||k<0||k>10);
 const answer=bad?value:init?13:k;
 return s(`class Light:
    def __init__(self, level): self.${direct?'_':''}level = level
    @property
    def level(self): return self._level
    @level.setter
    def level(self, x):
        if not 0 <= x <= 10: raise ValueError
        self._level = x
lamp = Light(${init?'13)':'4)\nlamp.level = 8\nlamp.level = '+k}
print(lamp.level)`,'Что увидим в конце?',answer,'Запись через level проверяет границы. Подчёркивание в _level — договорённость.',[
 f(2,'Выбран путь инициализации.',flow('O1',direct?'_level':'level')),
 ...(!init?[f(9,'Начальная яркость.',b('_level',4)),f(10,'Восемь входит в диапазон.',b('_level',8,true))]:[]),
 f(direct?2:7,direct?'Обход проверки.':'Допустимы значения от 0 до 10.',b('Вход',init?13:k)),
 f(bad?7:init?10:12,bad?'Запись отклонена.':'Читаем яркость.',b('_level',bad?init?'не задано':8:answer),out(answer))])
});
add(62,'ticket','Два экрана одного билета','Выбери способ показа. Добавь пробелы по краям названия и найди их в результате.',
 [['Операция','print(ticket)','print(repr(ticket))','print([ticket])'],text('Станция','Север'),num('Место',12,1,80),['__str__','return','Отключён','print']],(op,station,n,mode)=>{
 const str=op==='print(ticket)'&&mode!=='Отключён',bad=str&&mode==='print';
 const repr=`Ticket(${py(station)}, ${n})`,label=station+', место '+n,result=str?label:op.includes('[')?'['+repr+']':repr;
 const answer=bad?type:str?'__str__':'__repr__';
 return s(`class Ticket:
    def __init__(self, name, n): self.name, self.n = name, n
    def __repr__(self): return f"Ticket({quoted(self.name)}, {self.n})"
    ${mode==='Отключён'?'# без __str__':`def __str__(self): ${mode}(f"{self.name}, место {self.n}")`}
def quoted(x): return "'" + x.replace("\\\\", "\\\\\\\\").replace("'", "\\\\'") + "'"
ticket = Ticket(${py(station)}, ${n})
${op}`,'Какой метод даст строку или какая ошибка возникнет?',answer,'Для списка используется repr элемента. Если __str__ отсутствует, помогает __repr__. Печать возвращает None.',[
 f(6,'У билета одно состояние.',b('O1',py(station)+' · '+n)),f(7,'Запрос на представление.',flow(op,str?'__str__':'__repr__')),
 f(str?4:3,bad?'Внутри метода прошла печать. Возвращён None.':'Метод вернул строку.',b('Операция',op),b('Возврат',bad?'None':str?label:repr),out(bad?label+'\n'+type:result))],['__str__','__repr__',type],bad?type:result)
});
add(63,'seat','Сравнение мест','Сравни номера и идентичность. Для строки проверь разницу между == и прямым вызовом.',
 [['Операция','==','is','__eq__'],['Справа','second','alias','строка'],num('Вагон',2,1,9),num('Место',8,1,20)],(op,other,c,n)=>{
 const str=other==='строка',alias=other==='alias',same=alias||!str&&c===2&&n===8;
 const answer=str&&op==='__eq__'?'NotImplemented':py(op==='is'?alias:same);
 const view=[b('first, alias → O1','2, 8'),b('second → O2',c+', '+n),b('Справа',other)];
 return s(`class Seat:
    def __init__(self, car, number): self.car, self.number = car, number
    def __eq__(self, other):
        if not isinstance(other, Seat): return NotImplemented
        return self.car == other.car and self.number == other.number
first, second = Seat(2, 8), Seat(${c}, ${n})
alias = first
right = ${str?"'2,8'":other}
print(${op==='__eq__'?'first.__eq__(right)':'first '+op+' right'})`,'Что напечатает последняя строка?',answer,'is сверяет объекты. Для чужого типа метод отказывается сравнивать. Оператор == даёт второй стороне шанс.',[
 f(8,'Посмотри, с чем сравниваем.',...view),f(op==='is'?9:4,op==='is'?'Смотрим только на ссылки.':'Проверяем тип правого значения.',...view,b(op,str?'str':'Seat')),
 f(str||op==='is'?9:5,str&&op==='=='?'Обе стороны отказались. Ссылки разные.':'Проверка завершена.',...view,b('Операция',op),out(answer))],[...bool,'NotImplemented'])
});
add(64,'order','Корзина заказа','Найди ссылку на позицию заказа. Измени количество и проверь оба итога.',
 [['Показать','a','b'],num('Количество в первой строке',3,0,6),num('Цена',12,1,30),['Хранение','В каждом заказе','В классе']],(who,n,p,store)=>{
 const shared=store==='В классе',sum=p*n+18;
 const view=(stage,count=2)=>[T(['Заказ','Ссылки','Сумма'],['a','b'].map(id=>{
  const k=id==='a'||shared?stage:0;
  return [id,k===2?'L1, L2':k?'L1':'—',k?p*count+(k===2?18:0):0]}),who==='a'?0:1),
  stage&&b('L1',p+' × '+count),stage===2&&b('L2','18 × 1')];
 return s(`class Line:
    def __init__(self, p, n): self.price, self.count = p, n
    def total(self): return self.price * self.count
class Order:
    ${shared?'lines = []':'def __init__(self): self.lines = []'}
    def add(self, line): self.lines.append(line)
    def total(self): return sum(x.total() for x in self.lines)
a, b = Order(), Order()
line = Line(${p}, 2)
a.add(line)
a.add(Line(18, 1))
line.count = ${n}
print(${who}.total())`,'Какова сумма заказа '+who+'?',who==='a'||shared?sum:0,'При каждом подсчёте заказ запрашивает актуальные суммы строк. Проверь, кому принадлежит список.',[
 f(8,'Пока оба заказа пусты.',...view(0)),f(10,'Сохраняем ссылку на L1.',...view(1)),f(11,'Добавляем L2.',...view(2)),f(12,'Обновляем L1 через прежнюю ссылку.',...view(2,n)),f(7,'Складываем произведения для выбранного заказа.',...view(2,n),b('Выбран',who),out(who==='a'||shared?sum:0))])
});
add(65,'super','Лестница методов','Проследи, куда передаётся self. Выключи базовую инициализацию или укажи нулевую вместимость.',
 [['Конструктор','С super','Без super'],num('Маршрут',6,1,99),num('Мест',30,0,50),num('Заряд',80,0,100),['Чтение','label()','capacity']],(init,n,c,k,read)=>{
 const base=init==='С super',bad=base&&!c,field=read==='capacity',label='Маршрут '+n,answer=!base?attr:bad?value:field?c:label+' · заряд '+k+'%';
 const own=base?`number = ${n} · capacity = ${c}`:'нет number и capacity';
 const frames=[f(11,'Создан один экземпляр.',b('ElectricBus → O1','пусто')),f(8,base?'Продолжаем поиск метода в Bus.':'Пропуск базового конструктора.',flow('ElectricBus',base?'Bus':'battery'),b('self','→ O1'))];
 if(base)frames.push(f(3,bad?'Вместимость недопустима.':'Вместимость положительная.',b('capacity',c)));
 if(base&&c)frames.push(f(4,'Записаны поля того же O1.',b('O1',own)));
 if(!bad)frames.push(f(9,'Добавляем заряд.',b('O1',own+' · battery = '+k)));
 if(!bad&&!field)frames.push(f(5,'Базовый label читает number.',flow('O1','Bus.label',base?label:attr)));
 return s(`class Bus:
    def __init__(self, number, capacity):
        if capacity <= 0: raise ValueError
        self.number, self.capacity = number, capacity
    def label(self): return f'Маршрут {self.number}'
class ElectricBus(Bus):
    def __init__(self, number, capacity, battery):
        ${base?'super().__init__(number, capacity)':'pass'}
        self.battery = battery
    def label(self): return super().label() + f' · заряд {self.battery}%'
bus = ElectricBus(${n}, ${c}, ${k})
print(bus.${read})`,'Чем завершится программа?',!base?attr:bad?value:'Печать','super продолжает поиск метода с тем же self. Без записи базовых полей их чтение завершится ошибкой.',[...frames,f(bad?3:12,bad?'Создание прервано.':!base?'Поле отсутствует.':'Получен результат.',b('Вызов',init),out(answer))],['Печать',attr,value],answer)
});
add(66,'contract','Что нужно для preview?','Проверь, есть ли label, можно ли его вызвать и получится ли строка.',
 [['Объект','Photo','Clip','Document','Нет label','Строка','Число из метода']],kind=>{
 const val={Photo:'фото',Clip:'клип',Document:'документ'}[kind],name=val?kind:'Other',missing=kind==='Нет label',field=kind==='Строка';
 const result=val?'['+val+']':missing?attr:type;
 return s(`class ${name}:
    ${val?'def label(self): return '+py(val):missing?'pass':field?"label = 'текст'":'def label(self): return 5'}
def preview(item):
    return '[' + item.label() + ']'
print(preview(${name}()))`,'Что напечатает preview или какая ошибка возникнет?',result,'Важен вызываемый метод, который возвращает строку. Одинаковый базовый класс не требуется.',[
 f(5,'Объект поступил в функцию.',flow(kind,'preview')),f(4,missing?'Нет нужного атрибута.':field?'Строку нельзя вызвать.':'Метод найден.',b('item.label',missing?'нет':field?'str':'метод')),
 f(4,val?'Строка помещена в скобки.':missing||field?'Вызов невозможен.':'Число нельзя прибавить к строке.',b('Вход',kind),out(result))],['[фото]','[клип]','[документ]',attr,type])
});
add(67,'consumers','Развилка результата','Сравни вычисление и показ. В опыте со списком проверь, сохраняется ли оригинал.',
 [['Действие','return','print','Новый список','Изменить список'],num('Минуты',2,0,60)],(op,n)=>{
 if(!['return','print'].includes(op)){
  const mutate=op==='Изменить список',a=[' А ',' Б '],clean=['А','Б'];
  return s(`def clean(items):
    result = [x.strip() for x in items]
    ${mutate?'items[:] = result':'# оставляем вход как есть'}
    return result
a = ${py(a)}
print(a, clean(a))`,'Изменится ли исходный список?',mutate?'Да':'Нет','Запись в срез заменяет элементы исходного списка.',[
   f(5,'До вызова.',b('a',py(a))),f(2,'Получены новые строки.',b('a',py(a)),b('result',py(clean))),f(6,'Сравни два списка.',b('a',py(mutate?clean:a)),b('result',py(clean)))],['Да','Нет'],py(mutate?clean:a)+' '+py(clean))
 }
 const bad=op==='print',result=n*60;
 return s(`def seconds(minutes):
    ${op}(minutes * 60)
x = seconds(${n})
print(x)
print(2 * x)`,'Что даст умножение на два?',bad?type:result*2,'Печать отправляет данные в консоль. Без явного return функция возвращает None.',[
 f(3,'Один вход.',flow(n,'seconds')),f(2,'Вычисление завершено.',b('Секунды',result),bad&&out(result)),
 f(4,'Первый потребитель печатает x.',b('x',bad?'None':result),out(bad?result+'\nNone':result)),
 f(5,'Второму потребителю нужно число.',flow('x',bad?'None':result,'× 2'),out(bad?type:2*result))],[],bad?type:result+'\n'+2*result)
});
add(68,'imports','Карта загрузки модулей','Это исходные примеры из редактора. Для изменённых файлов используй «Запустить main.py». Каждый опыт начинает новый процесс.',
 [['Запуск','Повторный импорт','Первый импорт','Прямой запуск books.py']],mode=>{
 const direct=mode.startsWith('Прямой'),again=mode.startsWith('Повтор'),books=exampleFiles['books.py'];
 const main=direct?books:again?exampleFiles['main.py']:exampleFiles['main.py'].replace('import books\n','');
 const code=direct?books:books+'\n\n# main.py\n'+main,offset=books.split('\n').length+2;
 const cache=b('Кэш books',direct?'нет записи':'→ books'),name=direct?'__main__':'books';
 const printed='Загружен модуль '+name+'\n'+(direct?'Запущена проверка книги':'Книга «Остров сокровищ»\nЗапущен файл __main__');
 const frames=[f(direct?1:offset+1,'Запускаемый файл получает имя __main__.',b('__main__',direct?'books.py':'main.py'),b('Кэш books','пусто')),
 f(9,'Верхнеуровневая печать выполняется один раз.',flow('books.py',name),cache),
 f(10,'Условие проверяет имя файла в этом запуске.',b('Защитный блок',direct?'войти':'пропустить'),cache)];
 if(!direct)frames.push(f(offset+1,'from добавляет имя класса.',b('Имена в main','Book'),cache));
 if(again)frames.push(f(offset+2,'Повторный импорт берёт модуль из кэша.',b('Имена в main','Book, books'),cache));
 const names=direct?'Book':again?'Book, books, book':'Book, book';
 return {...s(code,'Сколько раз появится «Загружен модуль»?',1,'При повторном импорте в одном процессе Python использует кэш. Прямой запуск меняет __name__.',[...frames,f(code.split('\n').length,'Сопоставь имена и сообщения.',b('Доступные имена',names),cache,out(printed))],[0,1,2],printed),main,books:direct?undefined:books}
});
const clean=x=>x.replace(/^[\p{White_Space}\x1c-\x1f]+|[\p{White_Space}\x1c-\x1f]+$/gu,'');
add(69,'models','Сменные модели','Сервис очищает ввод и передаёт его одной модели. Сравни реализации без сетевых запросов.',
 [['Модель','EchoModel','LengthModel','TestDouble','Missing','WrongType'],text('Запрос','  привет  ')],(model,input)=>{
 const x=clean(input),missing=model==='Missing',wrong=model==='WrongType',test=model==='TestDouble';
 const result=missing?attr:wrong?type:test?'TEST':model==='EchoModel'?'Эхо: '+x:String([...x].length);
 const body=test?'self.calls.append(text); return "TEST"':wrong?'return 42':model==='EchoModel'?'return "Эхо: " + text':'return str(len(text))';
 return s(`class ${model}:
    def __init__(self): self.calls = []
    ${missing?'pass':'def predict(self, text): '+body}
class Service:
    def __init__(self, model): self.model = model
    def answer(self, text):
        result = self.model.predict(text.strip())
        if not isinstance(result, str): raise TypeError
        return result
service = Service(${model}())
print(service.answer(${py(input)}))`,'Какой результат получит вызывающий код?',result,'Проверь имя метода и тип результата. TestDouble записывает очищенный аргумент один раз.',[
 f(10,'Сохраняется ссылка на зависимость.',flow('Service',model)),f(7,'Убираем пробелы по краям.',flow(py(input),'strip',py(x))),
 f(missing?7:3,missing?'Метод отсутствует.':'Передан один аргумент.',b('Модель',model),b('Вызовы predict',missing?0:1),test&&b('calls',py([x]))),
 f(missing?7:wrong?8:11,wrong?'Получено число вместо строки.':'Путь запроса завершён.',b('Зависимость',model),test&&b('calls',py([x])),out(result))],[result,'None',type,attr,'TEST','0'].sort())
});
add(70,'threshold','Граничные тесты','Добавь случай на самом пороге. Сравни assert actual == expected с проверкой одного actual.',
 [['Набор','99 и 101','99, 100 и 101','Только 100'],['Условие','>','>='],['Проверка','actual == expected','actual, expected']],(mode,op,assertion)=>{
 const inputs=mode==='99 и 101'?[99,101]:mode==='Только 100'?[100]:[99,100,101],rows=[],frames=[f(0,'Бесплатная доставка начинается со 100.',axis([99,100,101],100))];
 let failed=false;
 for(const x of inputs){
  const actual=op==='>'?x>100:x>=100,expected=x>=100;
  failed=assertion.includes(',')?!actual:actual!==expected;
  rows.push([x,py(expected),py(actual),failed?'Сбой':'✓']);
  frames.push(f(4,failed?'Первый сбой прерывает запуск.':'Условие assert выполнено.',axis([99,100,101],x),T(['Вход','Ждём','Факт','Тест'],[...rows],rows.length-1)));
  if(failed)break;
 }
 return s(`def free_delivery(total): return total ${op} 100
for x, expected in ${py(inputs.map(x=>[x,x>=100]))}:
    actual = free_delivery(x)
    assert ${assertion}
print('OK')`,'Остановится ли программа на assert?',failed?'Да':'Нет','Различие > и >= видно на сотне. Запятая после actual добавляет сообщение к ошибке и не сравнивает значения.',frames,['Да','Нет'],failed?'AssertionError':'OK')
});
add(71,'pipeline','Конвейер сервиса','Сопоставь исходный и изменённый ответ. Проверь, что происходит с пустым вводом.',
 [text('Текст',' слово '),['Модель','DemoModel','TestDouble'],['Ключ','result','label'],['Связь','Через параметр','Всегда DemoModel']],(raw,m,key,binding)=>{
 const x=clean(raw),fixed=binding==='Всегда DemoModel',model=fixed?'DemoModel':m;
 const original=!x?'пусто':[...x].length>3?'длинный':'короткий',label=x&&model==='TestDouble'?'TEST':original;
 const response=(k,v)=>`{'${k}': '${v}'}`;
 return s(`class DemoModel:
    def predict(self, text): return 'длинный' if len(text) > 3 else 'короткий'
class TestDouble:
    def predict(self, text): return 'TEST'
def classify(text, model):
    x = text.strip()
    if not x: return 'пусто'
    return model.predict(x)
def handle(request, model):
    return {'${key}': classify(request['text'], ${fixed?'DemoModel()':'model'})}
print(handle({'text': ${py(raw)}}, ${m}()))`,'Сколько вызовов predict будет при этом запуске?',x?1:0,'При пустом вводе classify завершится раньше. При жёсткой привязке для замены модели приходится править и обработчик.',[
 f(11,'Обработчик получает словарь и модель.',flow(py(raw),m,'handle')),f(6,'Очистка на стороне classify.',flow('strip',py(x))),f(x?8:7,x?'Вызываем выбранную реализацию.':'Пропускаем модель.',flow('classify',x?model:'без вызова',label)),
 f(10,fixed?'Обработчик игнорирует переданную модель.':'Ключ задаёт обработчик.',b('После strip',py(x)),T(['Версия','Ответ'],[['Исходная',response('label',original)],['После правки',response(key,label)]],1),b('Вызовов',x?1:0))],[0,1,2],response(key,label))
});
// Project previews operate on reduced examples, independently of assessed submissions.
add('project.oop-p59-1','stock','Журнал библиотеки','Наблюдай за двумя изданиями. Шаг с отказом не должен попасть в журнал.',
 [num('Запас A',3,0,5),num('Выдать',3,1,6),num('Вернуть',2,1,6)],(stock,give,back)=>{
 let left=stock;
 const history=[],view=()=>[T(['Книга','Всего','Доступно','Выдано'],[['A',stock,left,stock-left],['Б',2,1,1]],0),b('Журнал A',history.join(' · ')||'—'),b('Журнал Б','−1')];
 const frames=[f(1,'Второе издание уже выдавали.',...view())];
 for(const d of [-give,back]){
  const ok=left+d>=0&&left+d<=stock;
  if(ok){left+=d;history.push(d>0?'+'+d:d)}
  frames.push(f(3,(d>0?'Возврат':'Выдача')+(ok?' записан в журнал.':' невозможны при этом остатке.'),...view()));
 }
 return s(`total = left = ${stock}
for change in [-${give}, ${back}]:
    if 0 <= left + change <= total: left += change
print(left)`,'Сколько экземпляров A останется доступно?',left,'Проверь, что остаток не выходит за пределы от нуля до запаса.',frames)
});
add('project.oop-p65-1','rooms','Бронирование переговорных','Комната A занята с 9 до 12. Правый край интервала свободен.',
 [num('С',12,-1,24),num('До',14,0,25),['Комната','A','Б'],['Оборудование','Экран','Доска']],(start,end,room,device)=>{
 const valid=0<=start&&start<end&&end<=24,overlap=room==='A'&&start<12&&9<end,ok=valid&&!overlap;
 const view=apply=>['A','Б'].map(name=>t(Array.from({length:24},(_,i)=>name==='A'&&i>=9&&i<12?'×':apply&&ok&&name===room&&i>=start&&i<end?'✓':'·'),!apply&&name===room?Array.from({length:24},(_,i)=>i).filter(i=>i>=start&&i<end):[],name+' · часы [0, 24)'));
 return s(`room, start, end = ${py(room)}, ${start}, ${end}
valid = 0 <= start < end <= 24
busy = room == 'A' and start < 12 and 9 < end
print(valid and not busy)`,'Можно ли подтвердить?',py(ok),'Проверь границы, затем комнату и часы. Соприкосновение в 12 не создаёт пересечения.',[
 f(1,'Выделены запрошенные часы. Крестик означает занято.',...view(false)),f(2,valid?'Границы верны.':'Проверь границы интервала.',b('Заявка',start+'–'+end)),
 f(4,!valid?'Недопустимый интервал.':overlap?'Есть пересечение.':'Бронь подтверждена.',...view(true),b(ok?'EquippedBooking → O1':'Запрос отклонён',`${room} · ${start}–${end} · ${device}`))],bool)
});
add('project.oop-p71-1','tickets','Маршрутизация заявок','Проверь приоритет слов и попробуй «ошибка?» со знаком вопроса.',
 [text('Текст',' Оплата ошибка '),['Поле text','Есть','Отсутствует'],['Зависимость','RuleModel','TestDouble'],['Ключ','label','result']],(raw,field,m,k)=>{
 const req=field==='Есть'?`{'text': ${py(raw)}}`:'{}',x=field==='Есть'?clean(raw).toLowerCase():'',words=x?x.split(/[\p{White_Space}\x1c-\x1f]+/u):[];
 const label=!x?'empty':m==='TestDouble'?'TEST':words.includes('ошибка')?'problem':words.includes('оплата')?'billing':'general';
 return s(`request = ${req}
x = request.get('text', '').strip().lower()
words = x.split()
label = 'empty'
if words:
    label = ${m==='TestDouble'?"'TEST'":"'problem' if 'ошибка' in words else 'billing' if 'оплата' in words else 'general'"}
print({${py(k)}: label})`,'Какая метка попадёт в ответ?',label,'Пустой запрос обходит модель. Сравниваются целые слова, знаки препинания сохраняются.',[
 f(1,'На входе словарь.',b('request',req)),f(3,'Проверяем слова после очистки.',b('Слова',py(words))),f(7,x?'Один вызов модели.':'Без вызова.',flow(py(x),x?m:'пропуск',label),b('Журнал',py(x?[x]:[])),out(`{'${k}': '${label}'}`))],['problem','billing','general','empty','TEST'],`{'${k}': '${label}'}`)
});
})();
