BERKELEY = "https://www.composingprograms.com/pages/25-object-oriented-programming.html"
HARVARD = "https://cs50.harvard.edu/python/notes/8/"
MIT_OOP = (
    "https://ocw.mit.edu/courses/"
    "6-0001-introduction-to-computer-science-and-programming-in-python-fall-2016/"
    "resources/lecture-8-object-oriented-programming/"
)


def cases(names, rows):
    return ["\n".join(f"{name} = {value!r}" for name, value in zip(names.split(), row)) for row in rows]


lesson(
    54,
    title="Класс, объект и атрибуты",
    goal="Создать два объекта одного класса, записать и прочитать их собственные атрибуты через точку.",
    head="Один класс, разные экземпляры",
    idea="Имя класса обозначает тип, имя экземпляра — конкретный объект.",
    intro="Почта обрабатывает несколько посылок. У каждой свой номер. <code>class Parcel:</code> объявляет новый тип Parcel. После двоеточия идёт блок с отступом. Пока внутри только <code>pass</code> — команда, которая ничего не делает и позволяет оставить блок пустым.",
    code="""class Parcel:
    pass

first = Parcel()
second = Parcel()
first.number = "A17"
second.number = "B24"
print(first.number, second.number)""",
    sub="Запись и чтение через точку",
    explain="<code>Parcel()</code> здесь создаёт новый объект типа Parcel. Его ещё называют экземпляром класса. <code>first.number = 'A17'</code> записывает атрибут number в объект, на который ссылается first. Выражение <code>first.number</code> читает сохранённое значение.",
    more="Уже знакомый список — тоже объект. <code>items.append(5)</code> выбирает операцию append конкретного списка. Пока мы добавляем к своим объектам только данные. Имена классов обычно пишут как <code>LibraryBook</code>, имена экземпляров — как <code>first_book</code>.",
    walk="Проследи за двумя настройками Scanner. Они сначала совпадают, а затем изменится только одна.",
    trace="""class Scanner:
    pass

quick = Scanner()
careful = Scanner()
quick.dpi = 150
careful.dpi = 150
careful.dpi = 300
print(quick.dpi, careful.dpi)""",
    depth="Каждый вызов Scanner() создал новый экземпляр. У обоих есть атрибут dpi, но значение хранится отдельно у каждого.",
    trap="Если прочитать атрибут, которого у этого объекта и его класса ещё нет, Python сообщит об AttributeError. Проверяй, что атрибут присвоен именно нужному экземпляру.",
    experiment="Измени только quick.dpi перед print. Какие из двух чисел изменятся?",
    task="""class Marker:
    pass

start = Marker()
finish = Marker()
start.frame = 2
finish.frame = 12
finish.frame = 18
print(start.frame)
print(finish.frame)""",
    why="Первый экземпляр по-прежнему хранит 2. Запись finish.frame = 18 заменила 12 только во втором экземпляре.",
    ask="Что происходит при каждом вызове Marker()? Почему последняя запись меняет только одну строку вывода?",
    model="Каждый вызов создаёт отдельный объект. Имя finish указывает на второй объект, поэтому запись через finish меняет только его frame.",
    hints=["Подчеркни строки с вызовами Marker(). Сколько экземпляров получилось?", "В последней записи слева стоит finish.frame. Найди последнее значение start.frame."],
    bridge="При распознавании изображений у каждого снимка есть имя файла, высота и ширина. Эти данные удобно хранить вместе в объекте Image.",
    source=("MIT 6.0001 · лекция 8", MIT_OOP, "Сопоставление нового типа, конкретного экземпляра и его атрибутов."),
    review=[
        "class Flag:\n    pass\n\nf = Flag()\nf.on = True\nprint(f.on)",
        "class Mark:\n    pass\n\na = Mark()\na.x = 2\na.x = 4\nprint(a.x)",
        "class Light:\n    pass\n\na = Light()\nb = Light()\na.level = 3\nb.level = 8\nprint(a.level)",
        "class Film:\n    pass\n\nf = Film()\nf.first = 3\nf.last = 17\nprint(f.last - f.first)",
        "class Note:\n    pass\n\na = Note()\nb = Note()\na.text = 'до'\nb.text = a.text\na.text = 'ля'\nprint(b.text)",
        "class Meter:\n    pass\n\nm = Meter()\nm.reading = 0\nm.reading += 6\nprint(m.reading)",
    ],
    items=[
        task(
            "Карточка маршрута",
            "Даны строка label и целое minutes. Объяви пустой класс Route, создай экземпляр route. Запиши label и minutes в одноимённые атрибуты route. Проверка прочитает их. Пустое название и нулевая длительность допустимы.",
            """class Route:
    pass

route = Route()
route.label = label
route.minutes = minutes""",
            cases("label minutes", [("В парк", 9), ("", 0), ("C-12", 700), ("На рынок", 1), ("Домой", 32)]),
            "Объяви класс и вызови Route(), чтобы получить экземпляр.",
            "После class Route: и pass создай route = Route(). Заполни два атрибута через точку.",
            suffix="print(route.label, route.minutes)", require="Route",
        ),
        task(
            "Два термометра",
            "Даны целые inside и outside. Объяви пустой класс Thermometer, создай объекты room и street. Запиши inside в room.temp, outside в street.temp, затем увеличь только street.temp на 1. Проверка прочитает оба значения.",
            """class Thermometer:
    pass

room = Thermometer()
street = Thermometer()
room.temp = inside
street.temp = outside
street.temp += 1""",
            cases("inside outside", [(2, 4), (0, 0), (-3, -1), (12, 12), (0, 51)]),
            "Для каждого термометра отдельно вызови Thermometer().",
            "После создания и заполнения измени одну запись через street.temp += 1.",
            suffix="print(room.temp, street.temp)", require="Thermometer",
        ),
        task(
            "Длина отрезка",
            "Даны целые start и stop, где start ≤ stop. Создай объект span пустого класса Span и сохрани обе границы в span.start и span.stop. Напечатай длину отрезка, вычитая атрибуты. При равных границах длина равна нулю.",
            """class Span:
    pass

span = Span()
span.start = start
span.stop = stop
print(span.stop - span.start)""",
            cases("start stop", [(2, 8), (0, 0), (-9, -6), (-4, 3), (12, 13)]),
            "Сначала запиши обе границы в объект.",
            "В print используй span.stop и span.start вместо исходных переменных.",
            suffix="print(span.start, span.stop)", require="Span",
        ),
        task(
            "До и после сокращения",
            "Даны name, duration и cut. duration и cut — целые минуты, 0 ≤ cut ≤ duration. Создай объекты before и after пустого класса Meeting. Название обеих встреч в атрибуте name совпадает с name. В атрибуте duration у before оставь исходную длительность, а у after сохрани длительность после сокращения.",
            """class Meeting:
    pass

before = Meeting()
before.name = name
before.duration = duration
after = Meeting()
after.name = before.name
after.duration = before.duration - cut""",
            cases("name duration cut", [("Обед", 13, 3), ("Собрание", 4, 4), ("Прогулка", 19, 0), ("", 0, 0), ("Пауза", 200, 1)]),
            "До и после — два вызова Meeting().",
            "Сначала заполни before. Из его duration вычти cut при записи в after.duration.",
            suffix="print(before.name, before.duration, after.name, after.duration)", require="Meeting",
        ),
    ],
    debug=[
        task(
            "Показания с двух датчиков",
            "Даны значения inside и outside. Исправь присваивания так, чтобы проверка прочитала inside из room.value, outside из yard.value. Имена room и yard сохрани.",
            """class Sensor:
    pass

room = Sensor()
yard = Sensor()
room.value = inside
yard.value = outside""",
            cases("inside outside", [(19, 7), (0, -2), (25, 30), (13, 13), (-1, 0)]),
            "Проследи, в какой объект попадает outside.",
            "Слева в последнем присваивании должен стоять атрибут объекта yard.",
            suffix="print(room.value, yard.value)",
            starter="""class Sensor:
    pass

room = Sensor()
yard = Sensor()
room.value = inside
room.value = outside""",
            require="Sensor",
        ),
    ],
)


lesson(
    55,
    title="Начальное состояние и __init__",
    goal="Задать начальные атрибуты экземпляра в __init__ и проверить, что они заполнены сразу после создания.",
    head="Объект готов к работе с первого вызова",
    idea="Параметры приходят в __init__, а нужные данные остаются в атрибутах.",
    intro="Каждому библиотечному читателю нужны имя и номер билета. При ручных присваиваниях легко пропустить одно поле. Python вызывает специальный метод <code>__init__</code> при создании экземпляра такого класса. В его имени по два подчёркивания с каждой стороны.",
    code="""class Reader:
    def __init__(self, name, card):
        self.name = name
        self.card = card

first = Reader("Ирина", 75)
second = Reader("Михаил", 40)
print(first.name, first.card)
print(second.name, second.card)""",
    sub="Куда попадают аргументы",
    explain="Запись <code>def __init__(self, name, card):</code> стоит внутри блока класса. Python передаёт новый экземпляр первым аргументом. Этот параметр принято называть <code>self</code>. В вызове <code>Reader('Ирина', 75)</code> ты пишешь только аргументы для name и card.",
    more="В <code>self.card = card</code> справа читается параметр текущего вызова, слева записывается атрибут конкретного экземпляра. Локальное имя параметра перестанет быть доступно при выходе из метода, а значение атрибута останется. Из <code>__init__</code> не возвращают значение через return с выражением.",
    walk="Сравни два способа задать начальные значения. Номер стола берётся из аргумента, а признак бронирования сначала равен False для каждого стола.",
    trace="""class Table:
    def __init__(self, number):
        self.number = number
        self.reserved = False

window = Table(2)
window.reserved = True
corner = Table(5)
print(window.number, window.reserved)
print(corner.number, corner.reserved)""",
    depth="Атрибут можно заполнить аргументом, постоянным значением или результатом вычисления. Реши, что знает вызывающий код, а что класс может вычислить сам.",
    trap="Строка reserved = False внутри __init__ создаст локальную переменную. После вызова её нельзя будет прочитать как window.reserved.",
    experiment="Сделай reserved вторым аргументом после number. Убери присваивание window.reserved = True и передай разные флаги двум экземплярам. Что покажут две строки вывода?",
    task="""class Parcel:
    def __init__(self, base, extra):
        self.cost = base + extra
        self.sent = False

one = Parcel(8, 2)
two = Parcel(8, 0)
one.sent = True
print(one.cost)
print(two.sent)""",
    why="Первый экземпляр сохраняет сумму 8 + 2. Второй получает False при создании и его флаг никто дальше не меняет.",
    ask="Когда вычисляется base + extra и почему изменение one.sent не затрагивает two.sent?",
    model="Сумма вычисляется при каждом вызове __init__ с его локальными аргументами. Флаг существует в каждом экземпляре отдельно, а one.sent записывает атрибут только первого.",
    hints=["Для one подставь в base и extra числа из его вызова.", "Сравни self.sent при втором вызове и имя слева у последнего присваивания."],
    bridge="При создании объекта, который обращается к языковой модели, можно задать имя модели и ограничение длины ответа. Тогда у каждого запроса будут начальные настройки.",
    source=("Harvard CS50P · Classes", HARVARD + "#classes", "Класс, создание экземпляров и запись начальных атрибутов в __init__."),
    review=[
        "class Label:\n    def __init__(self, label):\n        self.label = label\n\nprint(Label('A5').label)",
        "class Label:\n    def __init__(self, label):\n        self.label = label\n        self.saved = False\n\nprint(Label('A5').saved)",
        "class Block:\n    def __init__(self, width, height):\n        self.area = width * height\n\nprint(Block(3, 5).area)",
        "class Lamp:\n    def __init__(self, level):\n        self.level = level\n\nx = Lamp(8)\ny = Lamp(2)\nx.level = 0\nprint(y.level)",
        "class Seat:\n    def __init__(self, number=1):\n        self.number = number\n\nprint(Seat().number, Seat(4).number)",
        "class Parcel:\n    def __init__(self, text):\n        self.text = text.strip()\n\nprint(Parcel('  склад  ').text)",
    ],
    items=[
        task(
            "Заказ на доставку",
            "Определи класс Order. Вызов Order(label, boxes) должен сохранять строку label и целое boxes в одноимённых атрибутах. Проверка создаст два экземпляра. Пустая подпись и нулевое число коробок допустимы.",
            """class Order:
    def __init__(self, label, boxes):
        self.label = label
        self.boxes = boxes""",
            cases("labels quantities", [(("Склад", "Почта"), (7, 42)), (("", ""), (0, 0)), (("а", "б"), (0, 1)), (("Дом", "Офис"), (12, 0)), (("Склад", "Склад"), (3, 98))]),
            "Поставь self первым параметром __init__, затем два пользовательских параметра.",
            "Внутри __init__ запиши self.label = label и аналогично сохрани boxes.",
            suffix="for label, boxes in zip(labels, quantities):\n    order = Order(label, boxes)\n    print(order.label, order.boxes)",
            require="Order",
        ),
        task(
            "Пустая очередь задач",
            "Определи класс QueueState. Вызов QueueState(name) сохраняет name в одноимённом атрибуте, а count и paused в новом объекте должны быть равны 0 и False. Проверка создаст два экземпляра, затем запишет другое число задач в первый.",
            """class QueueState:
    def __init__(self, name):
        self.name = name
        self.count = 0
        self.paused = False""",
            cases("names new_count", [(("Вход", "Выход"), 6), (("", "A"), 1), (("A", "B"), 0), (("Печать", "Печать"), 8), (("Левый", "Правый"), 100)]),
            "В __init__ достаточно self и одного параметра name.",
            "Запиши три отдельных атрибута, два из них получат постоянные значения.",
            suffix="a = QueueState(names[0])\nb = QueueState(names[1])\na.count = new_count\nprint(a.name, a.count, a.paused)\nprint(b.name, b.count, b.paused)",
            require="QueueState",
        ),
        task(
            "Номер места в зале",
            "Определи класс Seat. Вызов Seat(row, seat, width) принимает целые числа: номер ряда row ≥ 0, место в ряду 0 ≤ seat < width и число мест в каждом ряду width > 0. Сохрани в атрибут index сквозной номер места, считая с нуля. Например, в зале с 5 местами в ряду место 2 ряда 3 имеет индекс 17.",
            """class Seat:
    def __init__(self, row, seat, width):
        self.index = row * width + seat""",
            cases("row seat width", [(3, 2, 5), (0, 0, 30), (0, 5, 25), (7, 0, 1), (20, 17, 28)]),
            "Посчитай, сколько мест в рядах до текущего.",
            "Присвой self.index результат выражения row * width + seat.",
            suffix="print(Seat(row, seat, width).index)",
            require="Seat",
        ),
        task(
            "Билет посетителя",
            "Сделай класс Ticket. Вызов Ticket(label, people=1) сохраняет в label подпись без пробелов по краям, а в people — число посетителей. Если второй аргумент пропущен, билет рассчитан на одного человека. Проверка создаст экземпляры обоими способами.",
            """class Ticket:
    def __init__(self, label, people=1):
        self.label = label.strip()
        self.people = people""",
            cases("label people", [(" Семья ", 2), ("", 1), ("  группа  ", 8), ("гость", 1), (" два слова ", 6)]),
            "Задай people=1 в заголовке метода как у обычной функции с параметром по умолчанию.",
            "Сохрани label.strip() в self.label, а people — в self.people.",
            suffix="standard = Ticket(label)\ncustom = Ticket(label, people)\nprint(\"[\" + standard.label + \"]\", standard.people)\nprint(\"[\" + custom.label + \"]\", custom.people)",
            require="Ticket",
        ),
    ],
    debug=[
        task(
            "Потерянный этаж",
            "Исправь FloorButton. Вызов FloorButton(level) должен сохранять переданный целый номер этажа в атрибуте level. Сейчас чтение button.level завершается ошибкой.",
            """class FloorButton:
    def __init__(self, level):
        self.level = level""",
            cases("level", [(0,), (11,), (-1,), (1,), (45,)]),
            "Где сохраняется level после выхода из __init__?",
            "Запиши параметр в атрибут self.level.",
            suffix="button = FloorButton(level)\nprint(button.level)",
            starter="""class FloorButton:
    def __init__(self, level):
        level = level""",
            require="FloorButton",
        ),
    ],
)


lesson(
    56,
    title="Методы и self",
    goal="Определить метод, который читает или меняет атрибуты того экземпляра, у которого его вызвали.",
    head="Метод получает свой экземпляр",
    idea="В вызове через точку объект слева передаётся в self.",
    intro="Состояние счётчика хранится в атрибуте, а изменение можно описать один раз внутри класса. Функция, определённая внутри класса и вызываемая у экземпляра, служит его методом. В вызове <code>counter.add(3)</code> Python подставит counter в параметр self, а 3 — в параметр amount.",
    code="""class Counter:
    def __init__(self):
        self.total = 0

    def add(self, amount):
        self.total += amount

    def read(self):
        return self.total

counter = Counter()
counter.add(3)
counter.add(5)
print(counter.read())""",
    sub="Изменить состояние или вычислить результат",
    explain="<code>add</code> записывает новое состояние в <code>self.total</code>. <code>read</code> возвращает текущее значение через return, и его можно использовать в выражении. Методы располагают на том же уровне отступа, что и __init__.",
    more="Имя <code>self</code> действует внутри вызова метода. Выражение <code>counter.add(3)</code> для нашего класса равносильно <code>Counter.add(counter, 3)</code>. При вызове через точку экземпляр писать второй раз не надо.",
    walk="Нажми «По шагам». Сравни self в вызовах move для двух объектов. У одного меняется position, у другого остаётся начальное значение до его собственного вызова.",
    trace="""class Cursor:
    def __init__(self, position):
        self.position = position

    def move(self, distance):
        self.position += distance
        return self.position

a = Cursor(4)
b = Cursor(4)
print(a.move(3))
print(b.move(-1))""",
    depth="Один метод может и изменить состояние, и вернуть значение. Уточняй это в договоре метода: что меняется и что получает вызывающий код.",
    trap="Если написать position = self.position + distance, обновится только локальная переменная position. Чтобы сохранить новое состояние, присваивай self.position.",
    experiment="Добавь print(a.move(0)) после вызова b.move(-1). Объясни, от какого сохранённого значения начинается расчёт.",
    task="""class Timer:
    def __init__(self, seconds):
        self.seconds = seconds

    def tick(self, amount):
        self.seconds -= amount
        return self.seconds

demo = Timer(9)
main = Timer(9)
print(demo.tick(2))
print(main.tick(3))""",
    why="При первом tick в self попадает demo, при втором — main. Поэтому оба вычисления начинаются с 9.",
    ask="Как Python выбирает объект для self? Почему второй вызов начинает отсчёт с 9?",
    model="Это объект слева от точки в выражении вызова. demo и main созданы отдельно, и изменение demo.seconds не обновляет main.seconds.",
    hints=["Подпиши self объектом слева от точки в каждом вызове.", "Оба экземпляра получают 9 независимо. Вычти разные amount."],
    bridge="Объект для подготовки текста хранит настройки очистки. Метод transform(text) применяет их к каждой новой строке перед передачей модели.",
    source=("UC Berkeley CS 61A · вызов метода", BERKELEY + "#message-passing-and-dot-expressions", "Как точка связывает метод с тем объектом, у которого его выбирают."),
    review=[
        "class Tally:\n    def __init__(self):\n        self.n = 0\n    def bump(self):\n        self.n += 1\n\nt = Tally()\nt.bump()\nprint(t.n)",
        "class Tally:\n    def __init__(self):\n        self.n = 0\n    def bump(self):\n        self.n += 1\n\nt = Tally()\nprint(t.bump())",
        "class Offset:\n    def __init__(self, n):\n        self.n = n\n    def shifted(self, x):\n        return self.n + x\n\no = Offset(4)\nprint(o.shifted(3), o.n)",
        "class Dial:\n    def __init__(self):\n        self.n = 2\n    def move(self, d):\n        self.n += d\n\na = Dial()\nb = Dial()\na.move(-1)\nprint(b.n)",
        "class Patch:\n    def __init__(self):\n        self.name = 'old'\n    def rename(self, name):\n        self.name = name\n\np = Patch()\np.rename('new')\nprint(p.name)",
        "class Pitch:\n    def __init__(self, note):\n        self.note = note\n    def read(self):\n        return self.note\n\np = Pitch('ми')\nprint(Pitch.read(p))",
    ],
    items=[
        task(
            "Накопитель кадров",
            "Определи FrameCounter(start) с атрибутом count, начальное значение start. Метод add(amount) прибавляет переданное целое amount к count и возвращает новое значение. Отрицательные и нулевые изменения допустимы.",
            """class FrameCounter:
    def __init__(self, start):
        self.count = start

    def add(self, amount):
        self.count += amount
        return self.count""",
            cases("start steps", [(0, [2, 5]), (8, [-1, -7]), (3, [0, 0]), (1, [1, 1, 1]), (-1, [0, 20])]),
            "Храни счётчик в атрибуте, чтобы следующее прибавление начиналось с нового значения.",
            "В add сначала измени self.count, потом верни self.count.",
            suffix="a = FrameCounter(start)\nb = FrameCounter(start)\nprint([a.add(amount) for amount in steps])\nprint(a.count, b.count)",
            require="FrameCounter",
        ),
        task(
            "Сухой сигнал",
            "Определи усилитель Gain(factor), где factor — целый коэффициент. Метод apply(sample) возвращает произведение коэффициента на целый sample. Каждый вызов использует тот же factor данного экземпляра. Поддержи ноль и отрицательные числа.",
            """class Gain:
    def __init__(self, factor):
        self.factor = factor

    def apply(self, sample):
        return self.factor * sample""",
            cases("factor samples", [(2, [1, -1, 0]), (0, [9]), (-3, [-3, 5]), (1, []), (7, [1, 2])]),
            "В __init__ сохрани factor для всех следующих вызовов apply.",
            "В apply верни self.factor * sample, ничего не присваивая.",
            suffix="gain = Gain(factor)\nprint([gain.apply(sample) for sample in samples])\nprint(gain.apply(2))",
            require="Gain",
        ),
        task(
            "Назвать и подтвердить",
            "Определи Marker(label) с атрибутами label и confirmed. Начальное значение confirmed — False. Метод rename(label) меняет имя и сбрасывает confirmed в False. Метод confirm() выставляет True. Считай, что имена — строки, включая пустую.",
            """class Marker:
    def __init__(self, label):
        self.label = label
        self.confirmed = False

    def rename(self, label):
        self.label = label
        self.confirmed = False

    def confirm(self):
        self.confirmed = True""",
            cases("first second", [("вступление", "финал"), ("", "метка"), ("1", ""), ("x", "x"), ("соло", "СОЛО")]),
            "Проверь, что у смены имени есть два эффекта: новое имя и сброс флага.",
            "В rename сделай два присваивания атрибутам. В confirm измени только confirmed.",
            suffix="m = Marker(first)\nprint(repr(m.label), m.confirmed)\nm.confirm()\nprint(m.confirmed)\nm.rename(second)\nprint(repr(m.label), m.confirmed)",
            require="Marker",
        ),
        task(
            "Сдвиг фрагмента",
            "Определи Segment(start, end) с целыми границами start ≤ end. Метод move(delta) сдвигает обе границы на целое delta. Метод length() возвращает текущую длину. Сохрани границы в атрибутах start и end. Сдвиг может быть отрицательным.",
            """class Segment:
    def __init__(self, start, end):
        self.start = start
        self.end = end

    def move(self, delta):
        self.start += delta
        self.end += delta

    def length(self):
        return self.end - self.start""",
            cases("start end shifts", [(2, 5, [3, -1]), (0, 0, [4, 0]), (7, 9, [-10]), (-9, -1, [0]), (20, 100, [1, 1, -2])]),
            "Длина останется прежней, если обе границы сдвинутся на одну величину.",
            "В move два присваивания с +=, а в length два атрибута в выражении после return.",
            suffix="part = Segment(start, end)\nprint(part.start, part.end, part.length())\nfor delta in shifts:\n    part.move(delta)\n    print(part.start, part.end, part.length())",
            require="Segment",
        ),
    ],
    debug=[
        task(
            "Затухание",
            "Исправь метод fade(amount). При вызове он должен уменьшить целое level экземпляра на целое amount и вернуть обновлённый уровень. Отрицательный итог допустим.",
            """class Channel:
    def __init__(self, level):
        self.level = level

    def fade(self, amount):
        self.level -= amount
        return self.level""",
            cases("level amount", [(7, 2), (0, 0), (3, 4), (5, 5), (14, 1)]),
            "Проверка вызывает метод дважды и затем читает атрибут.",
            "Замени локальную запись level на присваивание self.level и верни новое значение.",
            suffix="channel = Channel(level)\nprint(channel.fade(amount), channel.fade(amount), channel.level)",
            starter="""class Channel:
    def __init__(self, level):
        self.level = level

    def fade(self, amount):
        level = self.level - amount
        return level""",
            require="Channel",
        ),
    ],
)


lesson(
    57,
    title="Ссылки, псевдонимы и is",
    goal="Различить общий объект под двумя именами и два самостоятельных экземпляра с одинаковыми данными.",
    head="Два имени могут вести к одному объекту",
    idea="Присваивание нового имени не копирует экземпляр.",
    intro="Проект можно открыть из списка недавних файлов и из панели редактора. Если обе панели держат ссылку на один объект, изменение из одной видно в другой. Имя становится псевдонимом объекта, когда ему присваивают уже существующую ссылку.",
    code="""class Preset:
    def __init__(self, level):
        self.level = level

editor = Preset(7)
preview = editor
spare = Preset(7)
preview.level = 9
print(editor.level, spare.level)
print(preview is editor, spare is editor)""",
    sub="Идентичность и совпадение данных",
    explain="Оператор <code>is</code> даёт True, если слева и справа один и тот же объект. Выражение <code>spare.level == editor.level</code> сравнивает значения уровней. До присваивания 9 уровни совпадали, хотя объекты уже были разными.",
    more="В <code>preview = editor</code> одна ссылка получает второе имя. В <code>preview.level = 9</code> меняется атрибут объекта. Если позже выполнить <code>preview = Preset(2)</code>, это перенаправит имя preview к другому экземпляру, оставив editor связанным с прежним.",
    walk="Проследи за ссылками red и selected. Сначала они ведут к одному объекту, а потом selected перенаправляется к blue.",
    trace="""class Card:
    def __init__(self, label):
        self.label = label

red = Card("А")
blue = Card("Б")
selected = red
selected.label = "А1"
selected = blue
selected.label = "Б1"
print(red.label, blue.label)
print(red is selected)""",
    depth="Запиши текущий объект каждого имени после присваивания. Запись через точку меняет объект, обычное присваивание имени меняет эту схему связей.",
    trap="Используй is для проверки самого объекта. Для строк, чисел и остальных значений, когда важны данные, обычно нужно ==: одинаковые данные могут находиться в разных объектах.",
    experiment="Перед последним изменением label замени selected = blue на selected = red. Предскажи, у каких имён совпадут и ссылка, и данные.",
    task="""class Tag:
    def __init__(self, text):
        self.text = text

first = Tag("куплет")
second = Tag("куплет")
active = first
active.text = "припев"
active = second
print(first.text)
print(active is first)""",
    why="Пока active ссылался на первый объект, его текст стал «припев». Затем active получил ссылку на второй объект. Теперь active is first даёт False.",
    ask="Какая строка меняет объект, а какая меняет только ссылку имени active?",
    model="Строка active.text = 'припев' обновляет объект first. Строка active = second переназначает active, оставляя прежний объект со всеми изменениями.",
    hints=["Запиши, куда указывает active в момент присваивания active.text.", "После active = second сравни по is два отдельных результата Tag(...)."],
    bridge="Если несколько компонентов используют один словарь кэша через общий объект, запись результата одним компонентом сразу видна остальным. Для независимых кэшей создай отдельные экземпляры.",
    source=("UC Berkeley CS 61A · идентичность экземпляров", BERKELEY + "#defining-classes", "Класс создаёт независимые экземпляры, а присваивание имени существующему объекту сохраняет его идентичность."),
    review=[
        "class Note:\n    pass\n\na = Note()\nb = a\nprint(a is b)",
        "class Note:\n    pass\n\na = Note()\nb = Note()\nprint(a is b)",
        "class Cell:\n    pass\n\na = Cell()\nb = a\na.x = 2\nb.x = 7\nprint(a.x)",
        "class Cell:\n    pass\n\na = Cell()\na.x = 2\nb = a\nb = Cell()\nb.x = 7\nprint(a.x, b.x)",
        "class Tag:\n    def __init__(self, n):\n        self.n = n\n\na = Tag(4)\nb = Tag(4)\nprint(a.n == b.n, a is b)",
        "class Link:\n    pass\n\na = Link()\nb = Link()\na.next = b\nhead = a\nprint(head.next is b)",
    ],
    items=[
        task(
            "Одна панель, две ссылки",
            "Даны числа initial и changed. Определи Panel(level) с атрибутом level. Создай main = Panel(initial), а preview сделай вторым именем того же объекта. Измени level на changed через preview. Проверка прочитает оба значения и сравнит ссылки.",
            """class Panel:
    def __init__(self, level):
        self.level = level

main = Panel(initial)
preview = main
preview.level = changed""",
            cases("initial changed", [(2, 5), (0, 0), (-1, 0), (8, 8), (3, 130)]),
            "Вызови Panel(initial) только для main.",
            "Присвой preview = main, затем запиши preview.level = changed.",
            suffix="print(main is preview, main.level, preview.level)", require="Panel",
        ),
        task(
            "Независимый черновик",
            "Даны строки original_text и edited_text. Определи Label(text) с атрибутом text и создай original с original_text. Создай отдельный экземпляр draft с тем же начальным текстом, затем измени только draft.text на edited_text.",
            """class Label:
    def __init__(self, text):
        self.text = text

original = Label(original_text)
draft = Label(original.text)
draft.text = edited_text""",
            cases("original_text edited_text", [("куплет", "припев"), ("", ""), ("x", "x"), ("темп", ""), ("A", "B")]),
            "Чтобы черновик был отдельным объектом, понадобится второй вызов Label.",
            "Второй экземпляр можно создать как Label(original.text).",
            suffix="print(original is draft, repr(original.text), repr(draft.text))", require="Label",
        ),
        task(
            "Какой выбран дубль",
            "Даны две строки left и right и флаг select_right. Создай два отдельных экземпляра Take(name) с одноимённым атрибутом name, сохрани их в first и second. Имя selected должно ссылаться на second при True и на first при False. Совпадающие имена дублей допустимы.",
            """class Take:
    def __init__(self, name):
        self.name = name

first = Take(left)
second = Take(right)
if select_right:
    selected = second
else:
    selected = first""",
            cases("left right select_right", [("A", "B", True), ("A", "B", False), ("A", "A", True), ("B", "B", False), ("", "ритм", False)]),
            "Сделай выбор только после двух вызовов Take.",
            "В ветках if и else присваивай first или second напрямую переменной selected.",
            suffix="print(selected is first, selected is second, repr(selected.name))",
            require="Take",
        ),
        task(
            "Убрать выбранную метку",
            "Напиши функцию exclude(marks, selected). marks — список объектов, selected — объект. Верни новый список, из которого удалены все ссылки на выбранный объект. Сохрани порядок и повторения остальных объектов. Исходный список не меняй. Если selected не встречается, верни новый список со всеми элементами.",
            """def exclude(marks, selected):
    result = []
    for mark in marks:
        if mark is not selected:
            result.append(mark)
    return result""",
            cases("order selection", [([0, 1, 2, 0], 0), ([0, 1, 1], 2), ([], 2), ([2, 2], 2), ([2, 1, 0, 1], 1)]),
            "Нужно проверить идентичность, иначе можешь удалить другие метки с тем же текстом.",
            "В цикле добавь mark в новый список, только если mark is not selected.",
            suffix="""class SampleMark:
    def __init__(self, label):
        self.label = label

a, b, c = SampleMark("A"), SampleMark("A"), SampleMark("B")
pool = [a, b, c]
source = [pool[i] for i in order]
result = exclude(source, pool[selection])
print(isinstance(result, list), result is source)
print([[mark is original for original in pool] for mark in result])
print([[mark is original for original in pool] for mark in source])""",
            require="exclude",
        ),
    ],
    debug=[
        task(
            "Кнопка показывает устаревший статус",
            "В строке name имя задачи. Исправь код: badge должен ссылаться на объект job, чтобы при установке badge.done в True статус job.done также менялся. Сохрани вызов job = Job(name).",
            """class Job:
    def __init__(self, name):
        self.name = name
        self.done = False

job = Job(name)
badge = job
badge.done = True""",
            cases("name", [("Экспорт",), ("Печать",), ("",), ("Рендер",), ("Резервная копия",)]),
            "Найди второй вызов Job: он создаёт независимый экземпляр.",
            "Получи badge простым присваиванием уже созданного job.",
            suffix="print(badge is job, job.name, job.done, badge.done)",
            starter="""class Job:
    def __init__(self, name):
        self.name = name
        self.done = False

job = Job(name)
badge = Job(name)
badge.done = True""",
            require="Job",
        ),
    ],
)


lesson(
    58,
    title="Атрибуты класса и экземпляра",
    goal="Выбрать, какие данные общие для класса, а какие должны создаваться отдельно у каждого объекта.",
    head="Общие настройки, отдельные списки",
    idea="Список в теле класса может случайно стать общим для всех экземпляров.",
    intro="У всех библиотечных полок один предел вместимости, но свои списки книг. Предел можно задать в теле класса, а пустой список — внутри <code>__init__</code>, чтобы каждый вызов создавал новый список.",
    code="""class Shelf:
    capacity = 40

    def __init__(self):
        self.books = []

north = Shelf()
south = Shelf()
north.books.append("Атлас")
print(Shelf.capacity, south.capacity)
print(north.books, south.books)""",
    sub="Где Python ищет значение",
    explain="Запись <code>capacity = 40</code> в блоке класса создаёт атрибут класса <code>Shelf.capacity</code>. Если у обычного экземпляра нет собственного capacity, чтение через точку находит значение в классе. Присваивание <code>north.capacity = 20</code> создаст у north одноимённый атрибут. При дальнейшем чтении у north он закроет значение класса.",
    more="Если вынести <code>books = []</code> из __init__ в тело Shelf, при чтении <code>north.books</code> и <code>south.books</code> сначала обнаружится один общий список. Вызов append изменит этот список. Это отличается от присваивания <code>north.books = []</code>, которое создаёт атрибут экземпляра.",
    walk="Здесь размещение списка в теле класса приводит к утечке заметки из одной папки в другую. Проверь, из какого списка берётся результат.",
    trace="""class Folder:
    notes = []

today = Folder()
archive = Folder()
today.notes.append("оплатить")
print(today.notes is archive.notes)
print(archive.notes)""",
    depth="Общий список допустим, когда он сознательно представляет данные всего класса. Для данных одного объекта создай список в __init__. Если список передаёт вызывающий код, присваивание self.items = items сохраняет ссылку. Для отдельной копии списка используй list(items).",
    trap="Параметр со значением по умолчанию items=[] тоже создаёт один список при определении функции. В этом уроке создавай пустой список прямо в теле __init__ для каждого экземпляра.",
    experiment="Перенеси notes в __init__ и присвой там self.notes = []. Предскажи обе строки вывода и сравни с первым запуском.",
    task="""class Box:
    label = "общий"
    tags = []

a = Box()
b = Box()
a.label = "левый"
a.tags.append("хрупкое")
print(b.label)
print(len(b.tags))""",
    why="У b нет своего label, поэтому получается «общий». Вызов append изменил общий список Box.tags, у которого теперь один элемент.",
    ask="Почему строка a.label = ... не меняет чтение b.label, а a.tags.append(...) влияет на b.tags?",
    model="Присваивание создаёт атрибут label только у a. Чтение a.tags находит общий список в классе, и метод append изменяет найденный объект.",
    hints=["Подумай, на каком объекте появляется label после присваивания.", "Найди, сколько раз выполнено выражение tags = [] и сколько элементов в этом списке после append."],
    bridge="Версию схемы событий можно хранить как общую настройку класса. Список обработанных сообщений обычно принадлежит конкретному агенту или сеансу.",
    source=("UC Berkeley CS 61A · атрибуты класса", BERKELEY + "#class-attributes", "Поиск значения через экземпляр и отдельное присваивание атрибуту экземпляра."),
    review=[
        "class Bag:\n    limit = 5\n\na = Bag()\nprint(a.limit)",
        "class Bag:\n    limit = 5\n\na = Bag()\na.limit = 3\nprint(Bag.limit, a.limit)",
        "class Bag:\n    limit = 5\n\na = Bag()\nBag.limit = 9\nprint(a.limit)",
        "class Shelf:\n    items = []\n\na = Shelf()\nb = Shelf()\na.items.append(7)\nprint(b.items)",
        "class Shelf:\n    def __init__(self):\n        self.items = []\n\na = Shelf()\nb = Shelf()\na.items.append(7)\nprint(b.items)",
        "class Shelf:\n    items = []\n\na = Shelf()\na.items = ['A']\nprint(Shelf.items, a.items)",
    ],
    items=[
        task(
            "Личный список дел",
            "Определи TodoList() с атрибутом items — собственным пустым списком. Метод add(text) добавляет строку в конец. Проверка заполнит первый список дел и проверит, что второй остаётся пустым. Пустые и повторные строки разрешены.",
            """class TodoList:
    def __init__(self):
        self.items = []

    def add(self, text):
        self.items.append(text)""",
            cases("texts", [(["купить хлеб", "позвонить"],), ([],), ([""],), (["a", "a"],), (["сдать книгу"],)]),
            "Создай список там, где код выполняется отдельно для каждого экземпляра.",
            "В __init__ присвой self.items = [], а в add вызови self.items.append(text).",
            suffix="a = TodoList()\nb = TodoList()\nfor text in texts:\n    a.add(text)\nprint(a.items, b.items, a.items is b.items)",
            require="TodoList",
        ),
        task(
            "Категория помещения",
            "Определи класс Room с атрибутом класса category = 'учебная'. Вызов Room(number) сохраняет в экземпляре только номер number. Проверка присвоит новую общую категорию классу после создания первой комнаты. Оба экземпляра должны её увидеть.",
            """class Room:
    category = "учебная"

    def __init__(self, number):
        self.number = number""",
            cases("number category", [(2, "мастерская"), (0, "учебная"), (11, "лаборатория"), (404, "склад"), (3, "читальный зал")]),
            "category находится на уровне отступа def, но снаружи методов.",
            "В __init__ заполни только self.number. Так category будет читаться из Room.",
            suffix="a = Room(number)\nprint(a.category)\nRoom.category = category\nb = Room(number + 1)\nprint(a.number, b.number, a.category, b.category)",
            require="Room",
        ),
        task(
            "Список покупок по шаблону",
            "Определи класс ShoppingList(items). В экземпляре должен храниться свой список items с теми же строками, включая повторы. Метод add(text) добавляет строку в конец. Изменения объекта не должны менять переданный список или другой объект из того же шаблона.",
            """class ShoppingList:
    def __init__(self, items):
        self.items = list(items)

    def add(self, text):
        self.items.append(text)""",
            cases("base extra", [(["чай", "рис"], "сыр"), ([], "соль"), (["x", "x"], "x"), (["яблоки"], ""), ([""], "груши")]),
            "Оба конструктора получат ссылку на один входной список. Для независимого списка сделай копию.",
            "В __init__ храни list(items), в add вызывай append у self.items.",
            suffix="a = ShoppingList(base)\nb = ShoppingList(base)\na.add(extra)\nprint(a.items)\nprint(b.items)\nprint(base)",
            require="ShoppingList",
        ),
        task(
            "Общий тариф и разовый договор",
            "Определи Storage с общим атрибутом rate = 4. Вызов Storage(days) сохраняет целое число дней days ≥ 0. Метод cost() возвращает дни, умноженные на текущий тариф. Проверка переопределит тариф одного экземпляра через special.rate и затем поменяет общий Storage.rate. Остальные экземпляры должны пользоваться актуальным общим тарифом.",
            """class Storage:
    rate = 4

    def __init__(self, days):
        self.days = days

    def cost(self):
        return self.days * self.rate""",
            cases("days discount_rate common_rate", [(5, 2, 8), (0, 0, 6), (1, 0, 0), (12, 4, 4), (7, 9, 3)]),
            "Метод читает rate через экземпляр. Если у него нет собственного rate, сработает общее значение класса.",
            "Определи rate в теле Storage и умножь self.days на self.rate в cost.",
            suffix="regular = Storage(days)\nspecial = Storage(days + 1)\nprint(regular.cost(), special.cost())\nspecial.rate = discount_rate\nStorage.rate = common_rate\nprint(regular.cost(), special.cost(), Storage.rate)",
            require="Storage",
        ),
    ],
    debug=[
        task(
            "Чужой номер в отправлениях",
            "Исправь класс ShipmentLog. У каждого экземпляра должен быть собственный пустой список numbers. Метод register(number) добавляет номер только в список своего экземпляра.",
            """class ShipmentLog:
    def __init__(self):
        self.numbers = []

    def register(self, number):
        self.numbers.append(number)""",
            cases("left right", [("A", "B"), ("A", "A"), ("", "B"), ("42", "2"), ("NL-5", "")]),
            "Когда создаётся список numbers в исходном классе?",
            "Удали numbers из тела класса и создай self.numbers = [] в __init__.",
            suffix="a = ShipmentLog()\nb = ShipmentLog()\na.register(left)\nb.register(right)\nprint(a.numbers, b.numbers, a.numbers is b.numbers)",
            starter="""class ShipmentLog:
    numbers = []

    def register(self, number):
        self.numbers.append(number)""",
            require="ShipmentLog",
        ),
    ],
)


lesson(
    59,
    title="Инварианты и проверка изменений",
    goal="Задать правило допустимого состояния, проверять обновления до записи и сохранять состояние при отказе.",
    head="Сначала проверка, потом изменение",
    idea="Каждая операция либо сохраняет правило, либо завершает работу до записи.",
    intro="Объект места на складе должен помнить число занятых ячеек от 0 до вместимости. Правило, которое должно выполняться после создания объекта и после его операций, называют инвариантом. Опишем метод, изменяющий состояние только после проверки.",
    code="""class Storage:
    def __init__(self, capacity):
        self.capacity = capacity
        self.used = 0

    def reserve(self, count):
        candidate = self.used + count
        if count <= 0 or candidate > self.capacity:
            return False
        self.used = candidate
        return True

space = Storage(4)
print(space.reserve(3), space.used)
print(space.reserve(2), space.used)""",
    sub="Результат отказа и состояние",
    explain="В примере <code>capacity</code> заранее задано как неотрицательное целое число. При создании <code>used = 0</code> допустимо. Метод reserve рассчитывает возможное новое значение в локальной переменной candidate. При недопустимом запросе <code>return False</code> сразу завершает метод, оставляя прежнее состояние.",
    more="Договор метода описывает допустимые параметры, эффект и результат. В этом уроке при отказе методы возвращают False, при успехе — True. Не меняй поля напрямую снаружи, если их должен проверять метод: Python допускает такую запись, и она может нарушить правило.",
    walk="Для Light яркость находится от 0 до 100 включительно. Проследи, где метод выходит при слишком большом значении и какая яркость остаётся.",
    trace="""class Light:
    def __init__(self):
        self.level = 0

    def set_level(self, value):
        if not 0 <= value <= 100:
            return False
        self.level = value
        return True

lamp = Light()
print(lamp.set_level(45), lamp.level)
print(lamp.set_level(101), lamp.level)
print(lamp.set_level(100), lamp.level)""",
    depth="Проверяй границы, включая точное попадание, и последовательность вызовов. Удачный вызов после отказа должен начинать расчёт от последнего допустимого состояния.",
    trap="Если сначала изменить атрибут и потом вернуть False, отказ оставит испорченное состояние. Проверь все условия до присваиваний.",
    experiment="Во втором вызове set_level замени 101 на -1, затем на 0. Сравни статус и состояние.",
    task="""class Desk:
    def __init__(self):
        self.booked = 0

    def book(self, seats):
        if seats <= 0 or self.booked + seats > 3:
            return False
        self.booked += seats
        return True

desk = Desk()
desk.book(2)
print(desk.book(2))
print(desk.booked)""",
    why="Первый вызов занимает два места. Во втором 2 + 2 превышает вместимость, поэтому метод возвращает False до записи и остаются занятыми два места.",
    ask="Какое правило проверяет book? Что вывелось бы, если сначала увеличить booked, а затем проверять вместимость?",
    model="book принимает положительное число мест, если сумма не превосходит 3. При ранней записи отказ вернул бы False, но оставил booked равным 4.",
    hints=["После первого вызова запиши текущее booked.", "При втором вызове найди первое выполненное return: присваивание ниже может не произойти."],
    bridge="В агенте с лимитом вызовов метод резервирования может проверить остаток до списания. Когда лимит исчерпан, следующий запрос не должен портить счётчик.",
    source=("Harvard CS50P · проверки при создании объекта", HARVARD + "#raise", "Зачем проверять начальные данные объекта. В CS50P ошибка обозначается исключением, которое PyLab вводит в следующем уроке."),
    review=[
        "class Limit:\n    def __init__(self):\n        self.n = 0\n    def set(self, n):\n        if n < 0:\n            return False\n        self.n = n\n        return True\n\nx = Limit()\nprint(x.set(-1), x.n)",
        "class Limit:\n    def __init__(self):\n        self.n = 0\n    def set(self, n):\n        if n < 0:\n            return False\n        self.n = n\n        return True\n\nx = Limit()\nprint(x.set(0), x.n)",
        "class Dial:\n    def __init__(self):\n        self.n = 7\n    def set(self, n):\n        if 0 <= n <= 10:\n            self.n = n\n            return True\n        return False\n\nx = Dial()\nprint(x.set(10), x.n)",
        "class Dial:\n    def __init__(self):\n        self.n = 7\n    def set(self, n):\n        if 0 <= n <= 10:\n            self.n = n\n            return True\n        return False\n\nx = Dial()\nx.set(4)\nx.set(12)\nprint(x.n)",
        "class Budget:\n    def __init__(self):\n        self.left = 4\n    def spend(self, x):\n        if not 0 < x <= self.left:\n            return False\n        self.left -= x\n        return True\n\nb = Budget()\nprint(b.spend(4), b.spend(1), b.left)",
        "class Budget:\n    def __init__(self):\n        self.left = 4\n    def spend(self, x):\n        if not 0 < x <= self.left:\n            return False\n        self.left -= x\n        return True\n\nb = Budget()\nprint(b.spend(-1), b.spend(2), b.left)",
    ],
    items=[
        task(
            "Места на встрече",
            "Определи Meeting(capacity), где capacity — неотрицательное целое число. Сохрани capacity, а booked установи в 0. Метод book(count) принимает целое count. Если count положительно и итог не выше capacity, увеличь booked и верни True. Иначе верни False, сохранив прежнее число мест.",
            """class Meeting:
    def __init__(self, capacity):
        self.capacity = capacity
        self.booked = 0

    def book(self, count):
        if count <= 0 or self.booked + count > self.capacity:
            return False
        self.booked += count
        return True""",
            cases("capacity requests", [(5, [3, 3, 2]), (0, [1, 0]), (2, [0, -1, 2]), (3, [3, 1]), (7, [1, 5, 0, 1])]),
            "Отрицательная бронь и нулевой запрос недопустимы даже при свободных местах.",
            "Если count <= 0 или итог выше self.capacity, сразу верни False. После проверки обнови booked.",
            suffix="meeting = Meeting(capacity)\nprint(meeting.booked)\nfor count in requests:\n    print(meeting.book(count), meeting.booked)",
            require="Meeting",
        ),
        task(
            "Переименование группы",
            "Определи Group() с начальным атрибутом name = 'Группа'. Метод rename(text) получает строку. Убери пробелы по краям. Если длина после очистки от 1 до 12 включительно, сохрани очищенное имя и верни True. Иначе верни False и сохрани прежнее имя.",
            """class Group:
    def __init__(self):
        self.name = "Группа"

    def rename(self, text):
        candidate = text.strip()
        if not 1 <= len(candidate) <= 12:
            return False
        self.name = candidate
        return True""",
            cases("names", [(["   ", "  Читатели  "],), (["x", "абвгдеёжзийкл"],), (["123456789012", ""],), (["  a b  ", "соседи"],), (["", "?", "?"],)]),
            "Длину проверяй у очищенной строки.",
            "Сохрани text.strip() в candidate. Записывай self.name только после проверки len(candidate).",
            suffix="group = Group()\nprint(repr(group.name))\nfor text in names:\n    print(group.rename(text), repr(group.name))",
            require="Group",
        ),
        task(
            "Лимит принтера",
            "Определи Printer(quota), где quota — неотрицательное целое число. Храни в remaining число оставшихся страниц, изначально равное quota. Метод print_pages(count) уменьшает remaining и возвращает True, если целое count положительно и не больше remaining. Иначе верни False, оставив remaining прежним.",
            """class Printer:
    def __init__(self, quota):
        self.remaining = quota

    def print_pages(self, count):
        if not 0 < count <= self.remaining:
            return False
        self.remaining -= count
        return True""",
            cases("quota counts", [(7, [4, 4, 3]), (5, [0, -5, 1]), (0, [1]), (1, [1, 1]), (10, [2, 3, 5])]),
            "Разреши ровно remaining, но запрети 0.",
            "Проверь 0 < count <= self.remaining до вычитания.",
            suffix="printer = Printer(quota)\nprint(printer.remaining)\nfor count in counts:\n    print(printer.print_pages(count), printer.remaining)",
            require="Printer",
        ),
        task(
            "Показания в диапазоне",
            "Определи Window(maximum) с начальным состоянием low = high = 0, где maximum — неотрицательное целое. Метод change(low, high) с целыми значениями меняет оба атрибута и возвращает True только при 0 ≤ low ≤ high ≤ maximum. При отказе верни False, сохранив оба прежних значения.",
            """class Window:
    def __init__(self, maximum):
        self.maximum = maximum
        self.low = 0
        self.high = 0

    def change(self, low, high):
        if not 0 <= low <= high <= self.maximum:
            return False
        self.low = low
        self.high = high
        return True""",
            cases("maximum pairs", [(10, [(2, 8), (1, 11), (0, 10)]), (0, [(0, 0), (1, 1)]), (7, [(5, 4), (3, 3)]), (5, [(-1, 3), (2, 5)]), (9, [(1, 1), (10, 9), (0, 0)])]),
            "Две границы нужно менять как пару. Сначала проверь обе и их порядок.",
            "Сделай один ранний return False перед self.low = low и self.high = high.",
            suffix="window = Window(maximum)\nprint(window.low, window.high)\nfor low, high in pairs:\n    print(window.change(low, high), window.low, window.high)",
            require="Window",
        ),
    ],
    debug=[
        task(
            "Остаток изменился после отказа",
            "Исправь Pantry(stock), чтобы метод take(amount) возвращал True и уменьшал запас только при 0 < amount ≤ stock. При любом другом amount метод должен возвращать False, оставляя stock прежним. Все числа целые, начальный stock ≥ 0.",
            """class Pantry:
    def __init__(self, stock):
        self.stock = stock

    def take(self, amount):
        if not 0 < amount <= self.stock:
            return False
        self.stock -= amount
        return True""",
            cases("stock amounts", [(5, [6, 2]), (4, [-1, 4]), (0, [1, 0]), (7, [3, 4, 1]), (3, [0, 1, 2])]),
            "Пройди отказ вручную: что уже произошло со stock до return False?",
            "Перенеси вычитание после полного условия допустимости, включая проверку знака.",
            suffix="pantry = Pantry(stock)\nfor amount in amounts:\n    print(pantry.take(amount), pantry.stock)",
            starter="""class Pantry:
    def __init__(self, stock):
        self.stock = stock

    def take(self, amount):
        self.stock -= amount
        if amount <= 0 or self.stock < 0:
            return False
        return True""",
            require="Pantry",
        ),
    ],
)


BOOK_STOCK_SETUP = """class BookStock:
    def __init__(self, title, total):
        self.title = title
        self.total = total
        self.available = total

    def borrowed(self):
        return self.total - self.available"""


BOOK_STOCK_OPERATIONS = BOOK_STOCK_SETUP + """

    def checkout(self, count):
        if not 0 < count <= self.available:
            return False
        self.available -= count
        return True

    def return_copies(self, count):
        if not 0 < count <= self.borrowed():
            return False
        self.available += count
        return True"""


project(
    59,
    task(
        "Библиотечная выдача",
        "Этап 1. Определи класс BookStock(title, total) для запаса экземпляров одного издания. Сохрани название title и общее количество total в одноимённых атрибутах. Начальный остаток available равен total, где total — неотрицательное целое число. Метод borrowed() возвращает число уже выданных экземпляров, вычисляя его из текущего остатка. Для этого этапа проверка может менять available напрямую.",
        BOOK_STOCK_SETUP,
        cases("titles totals current", [(("Атлас", "Словарь"), (5, 2), 3), (("Драма", "Поэзия"), (0, 0), 0), (("Карта", "Глобус"), (1, 9), 0), (("Часть I", "Часть II"), (7, 7), 7), (("Сборник", "Обзор"), (100, 5), 1)]),
        "Всего в фонде и доступно сейчас — два отдельных атрибута.",
        "В __init__ сохрани total в оба атрибута. В borrowed вычисли self.total - self.available.",
        suffix="a = BookStock(titles[0], totals[0])\nb = BookStock(titles[1], totals[1])\nprint(a.title, a.total, a.available, a.borrowed())\na.available = current\nprint(a.available, a.borrowed())\nprint(b.title, b.total, b.available, b.borrowed())",
        require="BookStock",
    ),
    task(
        "Выдать и принять книги",
        "Этап 2. Продолжи класс BookStock(title, total) и сохрани атрибуты title, total, available и метод borrowed(). Добавь методы checkout(count) и return_copies(count). Они принимают целое count и возвращают True при успешной операции. Выдавать можно от 1 до available экземпляров включительно, возвращать — от 1 до borrowed() включительно. Успех меняет available, отказ возвращает False и оставляет все атрибуты прежними.",
        BOOK_STOCK_OPERATIONS,
        cases("title total events", [
            ("Словарь", 5, [("out", 3), ("out", 3), ("in", 1), ("in", 3), ("out", 3)]),
            ("Атлас", 0, [("out", 1), ("in", 1), ("out", 0)]),
            ("География", 2, [("out", 2), ("in", 0), ("in", 2)]),
            ("Химия", 4, [("in", 1), ("out", -1), ("out", 1), ("in", -1)]),
            ("История", 3, [("out", 1), ("out", 2), ("in", 3), ("in", 1)]),
        ]),
        "В обоих методах сначала проверь знак и допустимый предел count.",
        "У выданных и доступных экземпляров общая сумма total. На успехе выдача уменьшает available, возврат увеличивает.",
        suffix="""stock = BookStock(title, total)
print(stock.title, stock.total, stock.available)
for action, count in events:
    if action == "out":
        ok = stock.checkout(count)
    else:
        ok = stock.return_copies(count)
    print(ok, stock.available, stock.borrowed())""",
        require="BookStock",
    ),
    task(
        "Журнал выдачи и возврата",
        "Этап 3. Сохрани весь интерфейс BookStock из этапа 2. Добавь отдельный пустой список history каждого экземпляра. Успешная выдача count экземпляров добавляет в конец кортеж ('out', count), успешный возврат — ('in', count). При отказе остаток и история должны сохраниться. Проверка проведёт операции с двумя изданиями и прочитает их журналы.",
        """class BookStock:
    def __init__(self, title, total):
        self.title = title
        self.total = total
        self.available = total
        self.history = []

    def borrowed(self):
        return self.total - self.available

    def checkout(self, count):
        if not 0 < count <= self.available:
            return False
        self.available -= count
        self.history.append(("out", count))
        return True

    def return_copies(self, count):
        if not 0 < count <= self.borrowed():
            return False
        self.available += count
        self.history.append(("in", count))
        return True""",
        cases("totals events", [
            ((5, 2), [(0, "out", 3), (1, "out", 1), (0, "in", 2), (1, "in", 2)]),
            ((0, 1), [(0, "out", 1), (1, "in", 1)]),
            ((4, 4), [(0, "out", 4), (0, "in", 4), (0, "out", 4)]),
            ((3, 5), [(1, "out", 0), (1, "out", 5), (0, "out", 2), (1, "in", 5)]),
            ((2, 1), []),
        ]),
        "Создавай history в __init__. Спроси себя, в какой момент запрос уже прошёл проверку.",
        "После обновления остатка, ровно перед return True, добавь один соответствующий кортеж в history.",
        suffix="""books = [BookStock("Атлас", totals[0]), BookStock("Словарь", totals[1])]
for index, action, count in events:
    book = books[index]
    if action == "out":
        ok = book.checkout(count)
    else:
        ok = book.return_copies(count)
    print(ok, book.available, book.borrowed())
for book in books:
    print(book.title, book.total, book.available, book.history)
print(books[0].history is books[1].history)""",
        require="BookStock",
    ),
)


exam(
    59,
    "Контрольная 5 · Состояние объектов",
    [
        task(
            "Остаток энергии в батарее",
            "Определи Reading(percent, max_wh). Сохрани в экземпляре целый процент percent от 0 до 100 и неотрицательную целую ёмкость max_wh в одноимённых атрибутах. Метод energy() возвращает оценку остатка энергии в целых ватт-часах, округляя результат вниз.",
            """class Reading:
    def __init__(self, percent, max_wh):
        self.percent = percent
        self.max_wh = max_wh

    def energy(self):
        return self.percent * self.max_wh // 100""",
            cases("readings", [([(55, 37), (25, 100)],), ([(0, 100), (100, 0)],), ([(100, 57)],), ([(1, 99), (1, 101)],), ([(65, 900), (40, 350)],)]),
            "Умножь до округления, иначе дробная доля потеряется раньше времени.",
            "В методе energy прочитай два атрибута и выполни целочисленное деление на 100.",
            suffix="for percent, max_wh in readings:\n    reading = Reading(percent, max_wh)\n    print(reading.percent, reading.max_wh, reading.energy())",
            require="Reading",
        ),
        task(
            "Выбранный заказ",
            "Определи Order(number) с целым атрибутом number и атрибутом packed со значением False. Напиши отдельную функцию pack(orders, index), которая выставляет packed = True у объекта по индексу index и возвращает этот самый объект. orders — непустой список заказов, index допустим. Заказы с одним номером могут быть разными объектами. Один объект может встречаться в orders несколько раз.",
            """class Order:
    def __init__(self, number):
        self.number = number
        self.packed = False


def pack(orders, index):
    order = orders[index]
    order.packed = True
    return order""",
            cases("numbers order_ids index", [([5, 5], [0, 1, 0], 0), ([7, 8], [1, 0, 0], 2), ([0], [0], 0), ([8, 8], [0, 1, 1], 1), ([0, 1, 2], [1, 2, 0], 1)]),
            "Выбирай объект по индексу, а флаг меняй у выбранного объекта.",
            "Сохрани orders[index] в локальную переменную, измени её атрибут и верни ту же ссылку.",
            suffix="pool = [Order(number) for number in numbers]\norders = [pool[i] for i in order_ids]\nselected = pack(orders, index)\nprint(selected is orders[index])\nprint([(order.number, order.packed) for order in orders])",
            require="Order,pack",
        ),
        task(
            "Дневник температуры",
            "Определи класс Diary с общим атрибутом unit = 'C'. Вызов Diary() создаёт отдельный пустой список values. Метод add(value) добавляет целое показание в этот список, метод count() возвращает число записей. Дубликаты и отрицательные показания допустимы.",
            """class Diary:
    unit = "C"

    def __init__(self):
        self.values = []

    def add(self, value):
        self.values.append(value)

    def count(self):
        return len(self.values)""",
            cases("readings last", [([19, 21], 7), ([], 0), ([-6, -6], -4), ([33, 24, 21], 33), ([0], 0)]),
            "Раздели общее обозначение единицы измерения и собственные записи объекта.",
            "Запиши unit в тело класса, а self.values = [] в __init__. Вычисли count из списка.",
            suffix="morning = Diary()\nevening = Diary()\nfor value in readings:\n    morning.add(value)\nevening.add(last)\nprint(Diary.unit, morning.unit, evening.unit)\nprint(morning.count(), morning.values)\nprint(evening.count(), evening.values)",
            require="Diary",
        ),
        task(
            "Перевод минут между тарифами",
            "Определи Plan(minutes), где minutes — неотрицательное целое число. Сохрани минуты в одноимённом атрибуте. Метод transfer_to(other, amount) переводит целое amount минут из текущего плана в другой Plan. При amount > 0, достаточном остатке и другом экземпляре измени оба остатка и верни True. При любом другом запросе верни False, не меняя ни один объект.",
            """class Plan:
    def __init__(self, minutes):
        self.minutes = minutes

    def transfer_to(self, other, amount):
        if self is other or not 0 < amount <= self.minutes:
            return False
        self.minutes -= amount
        other.minutes += amount
        return True""",
            cases("start other amounts", [(8, 2, [3, 6, 5]), (0, 0, [1]), (7, 0, [0, -3, 7]), (3, 4, [3, 1]), (60, 10, [2, 1])]),
            "Проверь, что оба имени указывают на разные объекты, и запаса хватает до списания.",
            "Сделай единый отказ до двух присваиваний. После проверки используй -= на self и += на other.",
            suffix="a = Plan(start)\nb = Plan(other)\nprint(a.transfer_to(a, 1), a.minutes, b.minutes)\nfor amount in amounts:\n    print(a.transfer_to(b, amount), a.minutes, b.minutes)",
            require="Plan",
        ),
    ],
)
