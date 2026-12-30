def _design_cases(names, rows):
    return ["\n".join(f"{name} = {value!r}" for name, value in zip(names.split(), row))
            for row in rows]


lesson(
    60,
    title="Исключения и обработка ошибок",
    goal="Сообщать о недопустимом значении через raise и обрабатывать ожидаемую ошибку через try и except.",
    head="Где закончить операцию и где ответить на ошибку",
    idea="Объект следит за своим состоянием. Код, который вызвал его метод, решает, как отреагировать на отказ.",
    intro="<code>raise ValueError(сообщение)</code> прерывает выполнение метода. <code>ValueError</code> подходит, когда тип аргумента верный, но его значение нарушает правило. В блоке <code>try</code> выполни операцию, а в <code>except ValueError:</code> опиши, что сделать при такой ошибке.",
    code='''class Clip:
    def __init__(self, seconds):
        self.seconds = seconds

    def trim(self, seconds):
        if seconds < 0 or seconds > self.seconds:
            raise ValueError("Недопустимая обрезка")
        self.seconds -= seconds


clip = Clip(8)
try:
    clip.trim(10)
except ValueError:
    print("Обрезка отклонена")
print(clip.seconds)''',
    sub="Сначала проверка, затем изменение",
    explain="После <code>raise</code> в методе ничего больше не выполняется. Поэтому проверка в начале <code>trim</code> оставляет длительность равной 8. Без подходящего <code>except</code> ошибка пойдёт дальше к вызывающему коду и может остановить программу.",
    more="Перехватывай конкретный тип ошибки и держи <code>try</code> коротким. Если нужен текст исключения, запиши <code>except ValueError as error:</code> и используй <code>str(error)</code>. Блок <code>else:</code> после <code>except</code> выполнится, когда код в <code>try</code> завершится обычным образом.",
    walk="Посмотри, как ValueError из int попадает в except внутри функции. При удачном преобразовании функция вернёт число прямо из try.",
    trace='''def parse_bars(text):
    try:
        return int(text)
    except ValueError:
        return 0


for value in ["4", "intro", "12"]:
    print(parse_bars(value))''',
    depth="Граница допустимых значений зависит от правил программы. Обрезка на 0 секунд допустима, а обрезка на 9 секунд при длительности 8 уже отклоняется.",
    trap="Если сначала вычесть секунды, потом вызвать raise, обработчик не отменит вычитание. Исключения сами по себе не восстанавливают состояние.",
    experiment="Измени clip.trim(10) на clip.trim(8). Проследи, куда передастся управление и какой станет длительность.",
    task='''class Seat:
    def __init__(self):
        self.free = 2

    def reserve(self, count):
        if count > self.free:
            raise ValueError("Мест мало")
        self.free -= count


seat = Seat()
try:
    seat.reserve(3)
    print("Готово")
except ValueError:
    print("Отказ")
print(seat.free)''',
    why="Метод прерывается на raise, поэтому ветка после вызова пропущена и печатается «Отказ». Свободных мест остаётся 2.",
    ask="Какие две строки после raise пропускает Python и почему число мест остаётся прежним?",
    model="Пропускаются self.free -= count в методе и print(\"Готово\") в try. Присваивание ещё не началось, когда управление перешло в except.",
    hints=["Сравни запрошенное число мест со свободным.", "Найди присваивание, которое оказалось после raise."],
    bridge="Загрузчик аудиоданных может выдать ValueError для пустого фрагмента. Подготовка пакета сможет пропустить именно этот фрагмент и отметить причину.",
    source=("Гарвард · CS50P · Exceptions", "https://cs50.harvard.edu/python/notes/3/#try",
            "Перехват конкретного исключения и область действия try."),
    review=[
        'try:\n    print(int("7"))\nexcept ValueError:\n    print(0)',
        'try:\n    print(int("7x"))\nexcept ValueError:\n    print(0)',
        'try:\n    raise ValueError("пусто")\nexcept ValueError as error:\n    print(str(error))',
        'def send(count):\n    if count <= 0:\n        raise ValueError("число")\n    return count * 2\n\ntry:\n    print(send(1))\nexcept ValueError:\n    print(-1)',
        'volume = 5\ntry:\n    level = int("abc")\n    volume = level\nexcept ValueError:\n    volume += 1\nprint(volume)',
        'def get():\n    raise ValueError("сбой")\n\ntry:\n    level = get()\n    print("готово")\nexcept ValueError:\n    print("перехват")',
    ],
    items=[
        task(
            "Темп проекта",
            "Определи функцию tempo(text). Преврати строку text в целое число через int. Если int выдаёт ValueError или результат меньше 40 либо больше 240, верни 120. Иначе верни число. Границы 40 и 240 включены.",
            '''def tempo(text):
    try:
        value = int(text)
    except ValueError:
        return 120
    if 40 <= value <= 240:
        return value
    return 120''',
            _design_cases("text", [("40",), ("240",), ("rumba",), (" 88 ",), ("39",), ("241",), ("",)]),
            "Преобразуй строку внутри try, затем проверь границы для числа.",
            "Начни с def tempo(text). Напиши try с value = int(text), затем except ValueError с запасным ответом.",
            suffix="print(tempo(text))", require="tempo",
        ),
        task(
            "Резерв батареи",
            "Определи класс Battery(charge) с атрибутом charge. Метод use(amount) вычитает целое количество единиц заряда. Если amount меньше 0 или больше остатка, выдай ValueError и сохрани прежний заряд. Начальный заряд всегда неотрицателен. Расход 0 допустим.",
            '''class Battery:
    def __init__(self, charge):
        self.charge = charge

    def use(self, amount):
        if amount < 0 or amount > self.charge:
            raise ValueError("Недопустимый расход")
        self.charge -= amount''',
            _design_cases("charge amounts", [(8, [3, 5]), (0, [0, 1]), (2, [3, 2]), (11, [-1, 0, 4]), (7, [1, 7, 6]), (9, [])]),
            "Сопоставляй amount с текущим остатком перед каждым списанием.",
            "В def use(self, amount) поставь if с raise ValueError перед изменением self.charge.",
            suffix='''battery = Battery(charge)
for amount in amounts:
    try:
        battery.use(amount)
        print("да", battery.charge)
    except ValueError:
        print("нет", battery.charge)
print(battery.charge)''',
            require="Battery",
        ),
        task(
            "Партия без битых записей",
            "Определи функцию positive_numbers(texts). Список texts содержит строки. Верни новый список положительных целых чисел из этих строк в исходном порядке. Если int выдаёт ValueError или число неположительное, пропусти эту запись. Для пустого списка верни [].",
            '''def positive_numbers(texts):
    result = []
    for text in texts:
        try:
            number = int(text)
        except ValueError:
            continue
        if number > 0:
            result.append(number)
    return result''',
            _design_cases("texts", [(["7", "?", "2", "-1", "3"],), ([],), (["0", "-2"],), (["xx", "12"],), (["1", " 6 ", "3.5"],), (["9", "9", "x"],)]),
            "Обрабатывай ошибку внутри цикла, чтобы продолжить со следующей строкой.",
            "Создай result = []. В for text in texts добавь try для int(text) и except ValueError с continue.",
            suffix="print(positive_numbers(texts))", require="positive_numbers",
        ),
        task(
            "Лимит экспорта",
            "Создай класс ExportQueue(limit) с атрибутом used, изначально равным 0. Неотрицательный целый limit задаёт вместимость. Метод add(size) принимает целый size, увеличивает used и возвращает остаток лимита. Если size меньше 1 или операция превысит лимит, выдай ValueError, сохранив used. Заполнение ровно до лимита допустимо.",
            '''class ExportQueue:
    def __init__(self, limit):
        self.limit = limit
        self.used = 0

    def add(self, size):
        if size < 1 or self.used + size > self.limit:
            raise ValueError("Экспорт не помещается")
        self.used += size
        return self.limit - self.used''',
            _design_cases("limit sizes", [(10, [2, 8, 1]), (0, [2, 0]), (5, [3, 3, 2]), (7, [-1, 7, 0]), (9, []), (4, [5, 1, 1])]),
            "Для каждой заявки вычисли, сколько места будет занято после её добавления.",
            "Начни метод add с проверки size < 1 или self.used + size > self.limit. Затем обнови used и верни остаток.",
            suffix='''queue = ExportQueue(limit)
for size in sizes:
    try:
        print(queue.add(size))
    except ValueError:
        print("отказ", queue.used)
print(queue.used, ExportQueue(limit).used)''', require="ExportQueue",
        ),
    ],
    debug=[
        task(
            "Изменение до проверки",
            "Исправь метод remove(amount) класса Stock(count). Он уменьшает count на целое amount. Если amount отрицательно или больше остатка, нужен ValueError и прежний count. Ноль допустим.",
            '''class Stock:
    def __init__(self, count):
        self.count = count

    def remove(self, amount):
        if amount < 0 or amount > self.count:
            raise ValueError("Недопустимое количество")
        self.count -= amount''',
            _design_cases("count amounts", [(3, [4, 3]), (5, [0, -1, 2]), (0, [0, 1]), (1, [1, 1]), (8, [5, 4, 3]), (4, [])]),
            "Проследи за count после первого отказа. Изменилось ли число до raise?",
            "Перенеси вычитание после if и сравни amount с ещё не изменённым self.count.",
            suffix='''stock = Stock(count)
for amount in amounts:
    try:
        stock.remove(amount)
    except ValueError:
        print("отказ")
    print(stock.count)
print(stock.count)''',
            starter='''class Stock:
    def __init__(self, count):
        self.count = count

    def remove(self, amount):
        self.count -= amount
        if amount < 0 or self.count < 0:
            raise ValueError("Недопустимое количество")''',
            require="Stock",
        ),
    ],
)


lesson(
    61,
    title="Свойства с @property",
    goal="Читать вычисляемые значения как атрибуты и проверять присваивания через сеттер.",
    head="За точкой может работать метод",
    idea="Свойство оставляет простой интерфейс. Ты пишешь объект.имя, а класс может вычислить значение или проверить обновление.",
    intro="Строка <code>@property</code> над <code>def</code> превращает метод в свойство. У этого метода есть имя, по которому к нему обращаются без скобок. Здесь <code>window.end</code> вычисляется при каждом чтении из текущих значений <code>start</code> и <code>length</code>.",
    code='''class Window:
    def __init__(self, start, length):
        self.start = start
        self.length = length

    @property
    def end(self):
        return self.start + self.length


window = Window(3, 5)
print(window.end)
window.length = 9
print(window.end)''',
    sub="Чтение и запись",
    explain="Чтобы поддержать присваивание, объяви второй метод с тем же именем и поставь над ним <code>@имя.setter</code>. Он получает <code>self</code> и новое значение. По соглашению внутреннее поле можно назвать с подчёркиванием, например <code>_level</code>.",
    more="Внутри сеттера запиши проверенное число в <code>self._level</code>. Запись в <code>self.level</code> вызовет тот же сеттер снова. Чтобы проверить и начальное значение, в <code>__init__</code> используй публичное свойство <code>self.level</code>.",
    walk="Начальный уровень и оба обновления проходят через один сеттер. Найди момент, когда проверка отклоняет 13 и сохраняет 8.",
    trace='''class Light:
    def __init__(self, level):
        self.level = level

    @property
    def level(self):
        return self._level

    @level.setter
    def level(self, value):
        if not 0 <= value <= 10:
            raise ValueError("Уровень вне диапазона")
        self._level = value


light = Light(4)
print(light.level)
light.level = 8
try:
    light.level = 13
except ValueError:
    print("Отказ")
print(light.level)''',
    depth="Вычисляемое свойство не нужно отдельно обновлять при изменении исходных полей. Свойство без сеттера можно читать, а попытка присвоить ему значение выдаёт AttributeError.",
    trap="Одно подчёркивание в _level — соглашение для читателя кода. Python всё ещё позволяет обратиться к этому полю напрямую.",
    experiment="Замени self.level = level в конструкторе Light на self._level = level. Запусти Light(13) в обоих вариантах и объясни разницу.",
    task='''class Frame:
    def __init__(self, width):
        self.width = width

    @property
    def width(self):
        return self._width

    @width.setter
    def width(self, value):
        if value < 1:
            raise ValueError("Ширина")
        self._width = value

    @property
    def double(self):
        return self.width * 2


frame = Frame(5)
print(frame.double)
try:
    frame.width = 0
except ValueError:
    frame.width = 3
print(frame.double)''',
    why="При первом чтении double ширина равна 5. Присваивание 0 отклонено, а обработчик записывает ширину 3. Второе чтение double пересчитывает значение.",
    ask="Что вызовет строка frame.width = 3? Почему frame.double даст новый результат?",
    model="Присваивание вызовет сеттер width, который запишет 3 в _width. Свойство double каждый раз читает текущую ширину и умножает её на два.",
    hints=["Вспомни, какой метод работает при присваивании width.", "В except есть ещё одно присваивание."],
    bridge="У набора примеров свойство size может вычисляться из текущего списка. Минимальный размер пакета можно проверять в сеттере конфигурации обучения.",
    source=("Гарвард · CS50P · Сеттеры", "https://cs50.harvard.edu/python/notes/8/#decorators",
            "Чтение и присваивание свойств, проверка значения в сеттере."),
    review=[
        '''class Pair:
    def __init__(self, a):
        self.a = a

    @property
    def twice(self):
        return self.a * 2


pair = Pair(5)
print(pair.twice)''',
        '''class End:
    def __init__(self, size):
        self.size = size

    @property
    def index(self):
        return self.size - 1


end = End(6)
end.size -= 3
print(end.index)''',
        '''class Gain:
    @property
    def level(self):
        return self._level

    @level.setter
    def level(self, value):
        self._level = min(value, 10)


gain = Gain()
gain.level = 14
print(gain.level)''',
        '''class Count:
    def __init__(self):
        self.items = []

    @property
    def size(self):
        return len(self.items)


count = Count()
count.items.append("a")
count.items.append("b")
print(count.size)''',
        '''class Clock:
    @property
    def tick(self):
        return 4


clock = Clock()
try:
    clock.tick = 8
except AttributeError:
    print(clock.tick)''',
        '''class Title:
    @property
    def text(self):
        return self._text

    @text.setter
    def text(self, value):
        self._text = value.strip()


title = Title()
title.text = "  Сцена  "
print(title.text)''',
    ],
    items=[
        task(
            "Конец отрывка",
            "Определи класс Segment(start, length). Сохрани start и length как обычные атрибуты. Свойство end должно возвращать их текущую сумму и допускать только чтение. Входные числа целые и неотрицательные.",
            '''class Segment:
    def __init__(self, start, length):
        self.start = start
        self.length = length

    @property
    def end(self):
        return self.start + self.length''',
            _design_cases("start length updated", [(2, 5, 9), (0, 0, 1), (12, 3, 0), (1, 1, 1), (19, 0, 30), (8, 2, 4)]),
            "Сохрани исходные данные в атрибутах. Вычисляй сумму при чтении end.",
            "Объяви @property и def end(self), затем верни self.start + self.length.",
            suffix='''segment = Segment(start, length)
print(segment.end)
segment.length = updated
print(segment.end)
try:
    segment.end = -1
except AttributeError:
    print("только чтение")''', require="Segment",
        ),
        task(
            "Доля готовности",
            "Определи класс Progress(total, done). total — положительное целое, done — целое от 0 до total. Они хранятся как обычные атрибуты. Свойство percent возвращает целое число процентов с округлением вниз, вычисленное по текущим значениям. Оно доступно только для чтения.",
            '''class Progress:
    def __init__(self, total, done):
        self.total = total
        self.done = done

    @property
    def percent(self):
        return self.done * 100 // self.total''',
            _design_cases("total done updated", [(3, 1, 2), (1, 1, 0), (10, 0, 10), (200, 1, 99), (14, 11, 12), (90, 45, 59)]),
            "Умножь число выполненных шагов на 100 перед целочисленным делением.",
            "В @property def percent(self) верни self.done * 100 // self.total.",
            suffix='''progress = Progress(total, done)
print(progress.percent)
progress.done = updated
print(progress.percent)
try:
    progress.percent = -1
except AttributeError:
    print("только чтение")''', require="Progress",
        ),
        task(
            "Название дорожки",
            "Определи класс Track(title). Свойство title при присваивании убирает пробелы по краям через strip. Если начальное название после strip пустое, конструктор выдаёт ValueError. Если пустым окажется новое название, присваивание выдаёт ValueError, а прежнее имя сохраняется. Все входные значения — строки.",
            '''class Track:
    def __init__(self, title):
        self.title = title

    @property
    def title(self):
        return self._title

    @title.setter
    def title(self, value):
        clean = value.strip()
        if not clean:
            raise ValueError("Пустое название")
        self._title = clean''',
            _design_cases("title names", [("  Бас ", ["  Бас 2 ", " "]), ("", ["Ударные"]), ("   ", []), ("А", ["Б", "В"]), ("Вокал", ["", "  Дубль 1 "]), ("\tТема", ["Тема 2\n"])]),
            "Проверяй строку после strip, затем сохраняй её во внутреннее поле.",
            "Геттер title возвращает self._title. Второй метод с @title.setter получает value. В __init__ присвой self.title = title.",
            suffix='''try:
    track = Track(title)
except ValueError:
    print("начальное имя отклонено")
else:
    print(track.title)
    for name in names:
        try:
            track.title = name
        except ValueError:
            print("имя отклонено")
        print(track.title)''', require="Track",
        ),
        task(
            "Скорость воспроизведения",
            "Создай класс Player(speed). Свойство speed принимает целые числа от 25 до 200 включительно, в процентах от обычной скорости. При попытке создать объект или обновить speed с числом вне диапазона выдай ValueError. После отклонённого обновления speed сохраняет последнее действительное число.",
            '''class Player:
    def __init__(self, speed):
        self.speed = speed

    @property
    def speed(self):
        return self._speed

    @speed.setter
    def speed(self, value):
        if not 25 <= value <= 200:
            raise ValueError("Скорость вне диапазона")
        self._speed = value''',
            _design_cases("speed speeds", [(100, [25, 201, 200]), (24, []), (201, [100]), (25, [24, 50]), (200, [-20, 200]), (150, [100, 75])]),
            "Направь запись начального значения через тот же сеттер, который проверяет обновления.",
            "Определи @property def speed(self) с полем _speed, затем @speed.setter def speed(self, value) с двумя границами.",
            suffix='''try:
    player = Player(speed)
except ValueError:
    print("объект не создан")
else:
    print(player.speed)
    for value in speeds:
        try:
            player.speed = value
        except ValueError:
            print("изменение отклонено")
        print(player.speed)''', require="Player",
        ),
    ],
    debug=[
        task(
            "Сеттер вызывает себя",
            "Исправь класс Meter(level): свойство level принимает целые числа от 0 до 10. Установка недопустимого уровня должна выдавать ValueError и оставлять прежнее значение. Допустимое присваивание должно завершаться без зацикливания.",
            '''class Meter:
    def __init__(self, level):
        self.level = level

    @property
    def level(self):
        return self._level

    @level.setter
    def level(self, value):
        if not 0 <= value <= 10:
            raise ValueError("Уровень")
        self._level = value''',
            _design_cases("level updates", [(5, [2, 12]), (0, [10, -1]), (11, []), (-1, [1]), (10, [0]), (1, [7, 11, 3])]),
            "Найди присваивание, которое снова запускает сеттер.",
            "В конце сеттера запиши value во внутренний атрибут, который читает геттер.",
            suffix='''try:
    meter = Meter(level)
except ValueError:
    print("начальный отказ")
else:
    print(meter.level)
    for value in updates:
        try:
            meter.level = value
        except ValueError:
            print("отказ")
        print(meter.level)''',
            starter='''class Meter:
    def __init__(self, level):
        self.level = level

    @property
    def level(self):
        return self._level

    @level.setter
    def level(self, value):
        if not 0 <= value <= 10:
            raise ValueError("Уровень")
        self.level = value''', require="Meter",
        ),
    ],
)


def _design_representations(name):
    return f'''print({name})
print(repr({name}))
print([{name}])'''


lesson(
    62,
    title="Строковые представления __str__ и __repr__",
    goal="Выбирать понятный текст для пользователя и точное описание объекта для отладки.",
    head="Один объект, две строки",
    idea="Билет можно показать пассажиру короткой строкой. Разработчику полезно видеть имя класса, исходные данные и границы строк.",
    intro="<code>print(объект)</code> использует <code>str(объект)</code>, которая вызывает метод <code>__str__</code>, если он определён. <code>repr(объект)</code> вызывает <code>__repr__</code>. Оба метода возвращают строку через <code>return</code>.",
    code='''class Ticket:
    def __init__(self, station, seat):
        self.station = station
        self.seat = seat

    def __str__(self):
        return f"{self.station}, место {self.seat}"

    def __repr__(self):
        return f"Ticket({self.station!r}, {self.seat})"


ticket = Ticket("Север", 12)
print(ticket)
print(repr(ticket))''',
    sub="Зачем видны кавычки",
    explain="<code>!r</code> внутри фигурных скобок f-строки означает «подставь <code>repr</code> значения». Для строки это даёт кавычки и видимые обозначения спецсимволов. При отладке видно, где заканчивается значение и начинается описание объекта.",
    more="Список показывает элементы через <code>repr</code>. Поэтому <code>print([ticket])</code> покажет билет внутри квадратных скобок, используя его <code>__repr__</code>. Если у собственного класса задан <code>__repr__</code>, а <code>__str__</code> отсутствует, при обычной печати используется это же представление.",
    walk="Сравни три вывода одного объекта. В третьем print получает список, а список обращается к __repr__ элемента.",
    trace='''class Lamp:
    def __init__(self, color):
        self.color = color

    def __str__(self):
        return f"Лампа · {self.color}"

    def __repr__(self):
        return f"Lamp({self.color!r})"


lamp = Lamp("белая")
print(lamp)
print(repr(lamp))
print([lamp])''',
    depth="Полезное repr помогает увидеть различия при отладке. Часто оно похоже на вызов конструктора с текущими полями. Восстанавливать объект из этой строки Python автоматически не будет.",
    trap="Если метод вместо return напечатает строку и завершится, он вернёт None. При str или repr это приведёт к TypeError.",
    experiment="Удали метод __str__ у Lamp и сравни первый вывод со вторым. Затем верни метод и задай цвет как строку с пробелами по краям.",
    task='''class Label:
    def __init__(self, text):
        self.text = text

    def __str__(self):
        return self.text

    def __repr__(self):
        return f"Label({self.text!r})"


label = Label("Склад")
print(label)
print([label])''',
    why="Первый print печатает текст, который вернул __str__. Во втором print список показывает тип и поле элемента через __repr__.",
    ask="Каждый print получает разные аргументы. Почему во второй строке появились имя класса, кавычки и квадратные скобки?",
    model="Во второй print передан список. Он добавляет квадратные скобки и берёт repr элемента. Метод __repr__ элемента добавляет имя класса, а !r показывает строку в кавычках.",
    hints=["В первой строке печатается объект, во второй — список.", "Во f-строке __repr__ обрати внимание на !r."],
    bridge="Объект с настройками модели можно показывать кратко в интерфейсе. В журнале repr поможет сравнить тип конфигурации и её параметры.",
    source=("Беркли · Composing Programs · String Conversion", "https://www.composingprograms.com/pages/27-object-abstraction.html#string-conversion",
            "Правила вызова str и repr для объектов."),
    review=[
        'class Note:\n    def __str__(self):\n        return "до"\n\nprint(Note())',
        'class Note:\n    def __repr__(self):\n        return "Note()"\n\nprint(Note())',
        'class Key:\n    def __repr__(self):\n        return "Key(4)"\n\nprint([Key(), Key()])',
        'class Tag:\n    def __str__(self):\n        return "метка"\n    def __repr__(self):\n        return "Tag()"\n\nprint(repr(Tag()))',
        'title = " A "\nprint(f"<{title!r}>")',
        'class Index:\n    def __init__(self, n):\n        self.n = n\n    def __str__(self):\n        return str(self.n + 1)\n\nindex = Index(5)\nindex.n -= 2\nprint(str(index))',
    ],
    items=[
        task(
            "Табличка на двери",
            "Определи класс Room(number, name) с атрибутами number и name. Метод __str__ возвращает строку «Помещение 7 · Читальная», если number равен 7, а name равен «Читальная». При print она выводится. Используй текущие значения полей при каждом чтении. Символ между пробелами — ·.",
            '''class Room:
    def __init__(self, number, name):
        self.number = number
        self.name = name

    def __str__(self):
        return f"Помещение {self.number} · {self.name}"''',
            _design_cases("number name next_name", [(7, "Читальная", "Архив"), (0, "Холл", "Стойка"), (18, "Мастерская", "Цех"), (52, "Зал A", "Зал B"), (2, "Холл", "Холл"), (13, "Зал · тихий", "Пункт")]),
            "Отформатируй строку из self.number и self.name, вернув её из __str__.",
            "Начни def __str__(self). Используй f-строку вида f\"Помещение {номер} · {название}\".",
            suffix='''room = Room(number, name)
print(room)
room.name = next_name
print(str(room))''', require="Room",
        ),
        task(
            "Запись в журнале",
            "Определи класс Tag(text). Храни исходный текст. repr объекта должен возвращать строку вида Tag('север'). Внутри скобок подставь repr(text), чтобы были видны кавычки, пробелы и обозначения спецсимволов.",
            '''class Tag:
    def __init__(self, text):
        self.text = text

    def __repr__(self):
        return f"Tag({self.text!r})"''',
            _design_cases("text", [("север",), ("",), ("'а'",), (" два ",), ("ряд\nБ",), ("центр",)]),
            "Используй !r при подстановке текста во f-строку.",
            "Объяви def __repr__(self). Верни f\"Tag({self.text!r})\".",
            suffix='''tag = Tag(text)
print(repr(tag))
print([tag])''', require="Tag",
        ),
        task(
            "Чек и отладка",
            "Определи класс Receipt(market, total), где market — строка с названием, а total — целая сумма. Для str верни строку вида «Маяк · 125 руб.». Для repr верни строку вида Receipt('Маяк', 125), используя repr названия. Оба метода работают с текущими полями.",
            '''class Receipt:
    def __init__(self, market, total):
        self.market = market
        self.total = total

    def __str__(self):
        return f"{self.market} · {self.total} руб."

    def __repr__(self):
        return f"Receipt({self.market!r}, {self.total})"''',
            _design_cases("market total", [("Маяк", 125), ("Киоск A", 0), ("Витрина", 5), ("Сеть 'Лист'", 170), (" Полка", 89), ('Зал "Б"', 9)]),
            "В пользовательском тексте добавь валюту, а в отладочном сохрани форму вызова конструктора.",
            "Напиши два отдельных метода с return. Во втором используй !r для поля market.",
            suffix=_design_representations("Receipt(market, total)"), require="Receipt",
        ),
        task(
            "Карточка выдачи",
            "Напиши класс Parcel(code, size). code — непустая строка, size — одна из строк small, medium, large. str объекта имеет вид «Посылка A-17 · средняя» для code A-17 и size medium. Подписи для small и large — «маленькая» и «большая». Формат repr — Parcel('A-17', 'medium') с repr обоих строковых полей.",
            '''class Parcel:
    def __init__(self, code, size):
        self.code = code
        self.size = size

    def __str__(self):
        labels = {"small": "маленькая", "medium": "средняя", "large": "большая"}
        return f"Посылка {self.code} · {labels[self.size]}"

    def __repr__(self):
        return f"Parcel({self.code!r}, {self.size!r})"''',
            _design_cases("code size updated", [("A-17", "medium", "small"), ("Б-34", "large", "medium"), ("C-0", "small", "large"), ("B '7'", "small", "small"), ("X0", "large", "large"), ("D-5", "medium", "large")]),
            "Создай словарь подписей для __str__. Для repr подставь исходные поля.",
            "В __str__ найди подпись по labels[self.size]. В __repr__ подставь self.code и self.size с !r.",
            suffix='''parcel = Parcel(code, size)
print(parcel)
print(repr(parcel))
parcel.size = updated
print(parcel)
print([parcel])''', require="Parcel",
        ),
    ],
    debug=[
        task(
            "Описание исчезло в печати",
            "Исправь класс Pass(code). str должен возвращать строку «Пропуск X» для кода X. repr должен возвращать Pass('X'), используя repr кода. Оба метода должны возвращать строки без побочного вывода.",
            '''class Pass:
    def __init__(self, code):
        self.code = code

    def __str__(self):
        return f"Пропуск {self.code}"

    def __repr__(self):
        return f"Pass({self.code!r})"''',
            _design_cases("code", [("X",), ("A '7'",), ("23",), ("0",), ("G 1",), ("Я-6",)]),
            "Вызовов print внутри __str__ и __repr__ быть не должно. Проверь, что получают вызывающие функции.",
            "В обоих методах замени print на return. Оставь !r для кода в repr.",
            suffix=_design_representations("Pass(code)"),
            starter='''class Pass:
    def __init__(self, code):
        self.code = code

    def __str__(self):
        print(f"Пропуск {self.code}")

    def __repr__(self):
        print(f"Pass({self.code!r})")''', require="Pass",
        ),
    ],
)


_design_equal_trailer = '''left = {class_name}(*first)
right = {class_name}(*second)
print(left == right, right == left)
print(left is right, left == left)
print(left == other, other == left)
print(left.__eq__(other) is NotImplemented)'''


lesson(
    63,
    title="Равенство объектов и __eq__",
    goal="Определять равенство по значимым полям и корректно обрабатывать сравнение с другим типом.",
    head="Два объекта могут описывать одно место",
    idea="Билеты с одинаковыми вагоном и местом могут быть разными объектами. При сравнении мест важны значения полей.",
    intro="<code>is</code> проверяет, один ли это объект. Оператор <code>==</code> использует специальный метод <code>__eq__(self, other)</code>, чтобы сравнить значения по правилам класса. В примере <code>type(other) is not type(self)</code> проверяет, совпадают ли типы обоих участников.",
    code='''class Seat:
    def __init__(self, car, number):
        self.car = car
        self.number = number

    def __eq__(self, other):
        if type(other) is not type(self):
            return NotImplemented
        return self.car == other.car and self.number == other.number


first = Seat(2, 8)
second = Seat(2, 8)
print(first == second)
print(first is second)''',
    sub="Другой тип может сравнить себя сам",
    explain="Если сравнение с типом <code>other</code> не описано, верни <code>NotImplemented</code>. Это специальное значение Python. Для равенства Python может попробовать метод другого участника. Если ни один метод не дал ответа, <code>==</code> проверяет идентичность, как <code>is</code>.",
    more="Для поддерживаемого типа верни логический результат сравнения полей. Например, <code>False</code> означает «сравнение выполнено, значения различаются». Имя <code>NotImplemented</code> используется без скобок и передаётся через <code>return</code>.",
    walk="Открой шаги для сравнения двух карточек, затем для сравнения карточки со строкой. Найди, где проверка типа предотвращает чтение несуществующего поля.",
    trace='''class Card:
    def __init__(self, code):
        self.code = code

    def __eq__(self, other):
        if type(other) is not type(self):
            return NotImplemented
        return self.code == other.code


card = Card("A")
print(card == Card("B"))
print(card == "A")
print(card.__eq__("A") is NotImplemented)''',
    depth="Сравнивай все поля, от которых зависит смысл равенства. Для места в поезде совпадения номера недостаточно, если вагоны различаются.",
    trap="Внутри __eq__ выражение self == other запускает тот же механизм и может уйти в рекурсию. Сравнивай отдельные поля.",
    experiment="В примере Seat измени номер вагона у second. Вывод is не меняется. Проверь, как изменился вывод ==.",
    task='''class Marker:
    def __init__(self, row, column):
        self.row = row
        self.column = column

    def __eq__(self, other):
        if type(other) is not type(self):
            return NotImplemented
        return (self.row, self.column) == (other.row, other.column)


first = Marker(2, 5)
second = Marker(2, 5)
third = Marker(5, 2)
print(first == second, first is second)
print(first == third, first == (2, 5))''',
    why="У first и second совпадают поля, хотя это два объекта. У third координаты переставлены. Кортеж имеет другой тип и не поддерживает равенство с Marker.",
    ask="Почему первый вывод содержит True и False про одну и ту же пару? Как проверка типа влияет на вторую строку?",
    model="== сравнивает координаты, а is проверяет, ссылаются ли имена на один объект. Для кортежа __eq__ возвращает NotImplemented. Кортеж тоже не поддерживает Marker, поэтому == даёт False для разных объектов.",
    hints=["Раздельно проверь поля и идентичность ссылки.", "Кортеж с координатами остаётся объектом другого типа."],
    bridge="При сравнении результатов поиска можно определить равенство по документу и диапазону фрагмента. Два запуска могут создать отдельные объекты, описывающие одно совпадение.",
    source=("Python · Модель данных · __eq__", "https://docs.python.org/3/reference/datamodel.html#object.__eq__",
            "Порядок сравнения и возвращаемое значение NotImplemented."),
    review=[
        'class Card:\n    pass\n\nfirst = Card()\nsecond = first\nprint(first is second)',
        'class Card:\n    pass\n\nprint(Card() == Card())',
        'class Point:\n    def __init__(self, x):\n        self.x = x\n    def __eq__(self, other):\n        return self.x == other.x\n\nprint(Point(4) == Point(4))',
        'class Key:\n    def __eq__(self, other):\n        return NotImplemented\n\nkey = Key()\nprint(key == key)',
        'class Key:\n    def __eq__(self, other):\n        return NotImplemented\n\nprint(Key() == Key())',
        'class Tag:\n    def __eq__(self, other):\n        return NotImplemented\n\nclass Label:\n    def __eq__(self, other):\n        return type(other) is Tag\n\nprint(Tag() == Label())',
    ],
    items=[
        task(
            "Одна координата",
            "Определи класс Position(row, column) с целыми полями row и column. Два экземпляра одинакового типа равны, когда совпадают обе координаты в том же порядке. Для другого типа __eq__ возвращает NotImplemented.",
            '''class Position:
    def __init__(self, row, column):
        self.row = row
        self.column = column

    def __eq__(self, other):
        if type(other) is not type(self):
            return NotImplemented
        return (self.row, self.column) == (other.row, other.column)''',
            _design_cases("first second other", [((2, 7), (2, 7), (2, 7)), ((0, 0), (0, 1), 0), ((6, 9), (9, 6), None), ((-1, 2), (-2, 2), "-1"), ((4, 4), (4, 4), [4, 4]), ((1, 1), (2, 2), {})]),
            "Нужно проверить не только совпадение полей, но и возможность их безопасно прочитать.",
            "В def __eq__(self, other) сначала сравни type(other) с type(self), затем верни сравнение пар координат.",
            suffix=_design_equal_trailer.format(class_name="Position"), require="Position",
        ),
        task(
            "Метку переименовали",
            "Создай класс Marker(code, title) со строковыми атрибутами code и title. Равенство экземпляров одного типа означает совпадение code. Заголовок можно менять независимо, поэтому он не участвует в сравнении. Для других типов верни NotImplemented.",
            '''class Marker:
    def __init__(self, code, title):
        self.code = code
        self.title = title

    def __eq__(self, other):
        if type(other) is not type(self):
            return NotImplemented
        return self.code == other.code''',
            _design_cases("first second other", [(("A", "Лес"), ("A", "Дуб"), "A"), (("R", "Мост"), ("S", "Мост"), None), (("A", ""), ("A", ""), []), (("A", "Река"), ("a", "Река"), 6), (("G1", "Зал"), ("G1", "Склад"), {}), (("B", "Тропа"), ("C", "Брод"), "Тропа")]),
            "Перечисли поля, от которых зависит идентичность метки по правилам задачи.",
            "Используй проверку одинакового типа. У совместимых объектов сравни self.code и other.code.",
            suffix=_design_equal_trailer.format(class_name="Marker"), require="Marker",
        ),
        task(
            "Поиск ключевого слова",
            "Определи класс Keyword(text) со строковым полем text. Для экземпляров одного типа сравнивай текст после strip и lower. Сохрани исходное поле, включая регистр и пробелы. Для другого типа __eq__ возвращает NotImplemented.",
            '''class Keyword:
    def __init__(self, text):
        self.text = text

    def __eq__(self, other):
        if type(other) is not type(self):
            return NotImplemented
        return self.text.strip().lower() == other.text.strip().lower()''',
            _design_cases("texts query", [(["Кот", "Пёс"], " КОТ "), ([], " "), ([" AI ", "cv"], "ai"), (["вода", "огонь"], "земля"), (["xx yy"], "xxyy"), (["", "русский"], "  ")]),
            "Обе сравниваемые строки должны пройти одинаковую обработку.",
            "В __eq__ сравни self.text.strip().lower() и other.text.strip().lower() после проверки типов.",
            suffix='''search = Keyword(query)
words = [Keyword(text) for text in texts]
print(search in words)
print(repr(search.text))
print(search.__eq__(query) is NotImplemented)''', require="Keyword",
        ),
        task(
            "Совпадение маршрута",
            "Определи класс Path(start, end). Поля start и end содержат строки. Два пути одного типа равны при совпадении начала и конца с учётом направления. Для другого типа __eq__ возвращает NotImplemented. Определи функцию duplicate_count(paths), которая принимает список объектов Path и возвращает число повторов: каждое вхождение после первого равно одному повтору. Для пустого списка верни 0.",
            '''class Path:
    def __init__(self, start, end):
        self.start = start
        self.end = end

    def __eq__(self, other):
        if type(other) is not type(self):
            return NotImplemented
        return (self.start, self.end) == (other.start, other.end)


def duplicate_count(paths):
    seen = []
    repeats = 0
    for path in paths:
        if path in seen:
            repeats += 1
        else:
            seen.append(path)
    return repeats''',
            _design_cases("pairs", [([("A", "B"), ("A", "B"), ("B", "A")],), ([],), ([("Z", "Z")],), ([("A", "B"), ("H", "D"), ("H", "D"), ("A", "B")],), ([("И", "Я"), ("Я", "И")],), ([("C", "D")] * 3,)]),
            "Проверка in для списка использует равенство. Храни в списке каждый путь, который видишь впервые.",
            "Начни duplicate_count с пустого seen и счётчика. В цикле увеличивай счётчик при path in seen, иначе добавляй объект.",
            suffix='''paths = [Path(start, end) for start, end in pairs]
print(duplicate_count(paths))
for path in paths:
    print(path == Path(path.start, path.end), path.__eq__(path.start) is NotImplemented)''', require="Path,duplicate_count",
        ),
    ],
    debug=[
        task(
            "Чужой объект без кода",
            "Исправь класс Pass(code). Два пропуска одного типа равны при одинаковом code. Метод __eq__ при сравнении с другим типом должен вернуть NotImplemented без попытки читать code у чужого объекта.",
            '''class Pass:
    def __init__(self, code):
        self.code = code

    def __eq__(self, other):
        if type(other) is not type(self):
            return NotImplemented
        return self.code == other.code''',
            _design_cases("first second other", [(("A",), ("A",), "A"), (("A",), ("B",), None), (("0",), ("0",), 0), (("A 1",), ("A 1",), []), (("a",), ("A",), {}), (("X",), ("Y",), ("X",))]),
            "Сравнение с чужим значением ломается на обращении к атрибуту.",
            "В начале __eq__ добавь проверку типов и return NotImplemented для несовпадения.",
            suffix=_design_equal_trailer.format(class_name="Pass"),
            starter='''class Pass:
    def __init__(self, code):
        self.code = code

    def __eq__(self, other):
        return self.code == other.code''', require="Pass",
        ),
    ],
)


lesson(
    64,
    title="Композиция объектов",
    goal="Собирать объект из других объектов и передавать частям работу через их методы.",
    head="Заказ состоит из позиций",
    idea="Если объект состоит из частей, сохрани части как атрибуты. Их методы могут брать на себя свою долю работы.",
    intro="<code>Line</code> считает сумму за одну позицию заказа. <code>Order</code> хранит список таких объектов. Метод заказа использует <code>line.total()</code>, чтобы сложить суммы. Такой способ построить целое из объектов-частей называют композицией.",
    code='''class Line:
    def __init__(self, price, count):
        self.price = price
        self.count = count

    def total(self):
        return self.price * self.count


class Order:
    def __init__(self):
        self._lines = []

    def add(self, line):
        self._lines.append(line)

    def total(self):
        return sum(line.total() for line in self._lines)


order = Order()
order.add(Line(12, 2))
order.add(Line(18, 1))
print(order.total())''',
    sub="Кто отвечает за результат",
    explain="<code>Line</code> знает цену и количество. <code>Order</code> знает, какие позиции входят в заказ. Поэтому заказ обращается к методу позиции. Формула <code>price * count</code> живёт в одном классе.",
    more="Код <code>sum(line.total() for line in self._lines)</code> вызывает <code>total()</code> у каждой позиции и складывает результаты. Для пустого списка <code>sum</code> вернёт 0. Список <code>self._lines</code> создаётся в <code>__init__</code> отдельно для каждого заказа.",
    walk="Курьер хранит объект адреса как атрибут. Найди вызов метода Address.label внутри метода Courier.label. Обрати внимание на self в обоих вызовах.",
    trace='''class Address:
    def __init__(self, street, number):
        self.street = street
        self.number = number

    def label(self):
        return f"{self.street}, {self.number}"


class Courier:
    def __init__(self, address):
        self.address = address

    def label(self):
        return f"Доставка: {self.address.label()}"


address = Address("Садовая", 4)
courier = Courier(address)
print(courier.label())
address.number = 8
print(courier.label())''',
    depth="Поле address хранит ссылку на переданный объект. Поэтому изменение address.number видно курьеру. Реши, где такое совместное использование нужно и какие поля должны оставаться стабильными.",
    trap="Если объявить общий список в теле класса Order, позиции одного заказа окажутся в другом. Создавай список каждого заказа в его конструкторе.",
    experiment="Добавь второй заказ в первый пример. Убедись, что он сначала пуст и не меняет сумму первого.",
    task='''class Page:
    def __init__(self, words):
        self.words = words

    def count(self):
        return len(self.words)


class Book:
    def __init__(self, page):
        self.page = page

    def count(self):
        return self.page.count()


page = Page(["лес", "поле"])
book = Book(page)
print(book.count())
page.words.append("река")
print(book.count())''',
    why="Метод Book.count каждый раз спрашивает количество слов у того же экземпляра Page. Добавление слова меняет его список с двух слов на три.",
    ask="Какие два объекта получают self при вызове book.count()? Почему второй вызов учитывает новое слово?",
    model="В Book.count self — это book, а в Page.count self — это page. Book хранит ссылку на существующую страницу и повторно читает длину её изменившегося списка.",
    hints=["Найди связь book.page и переменной page.", "Проверь, вычисляется ли длина при каждом вызове."],
    bridge="Конвейер поиска может хранить отдельные компоненты для разбиения текста и поиска фрагментов. Каждый компонент отвечает за свой шаг.",
    source=("Беркли · Composing Programs · Связи объектов", "https://www.composingprograms.com/pages/25-object-oriented-programming.html#inheritance",
            "Пример объекта, хранящего список других объектов, и связь «состоит из»."),
    review=[
        'class Seat:\n    def __init__(self, n):\n        self.number = n\n\nclass Ticket:\n    def __init__(self, seat):\n        self.seat = seat\n\nprint(Ticket(Seat(8)).seat.number)',
        'class Zone:\n    def name(self):\n        return "север"\n\nclass Map:\n    def __init__(self, zone):\n        self.zone = zone\n\nprint(Map(Zone()).zone.name())',
        'class Row:\n    def __init__(self, n):\n        self.n = n\n\nclass Grid:\n    def __init__(self, row):\n        self.row = row\n\nrow = Row(4)\ngrid = Grid(row)\nrow.n = 6\nprint(grid.row.n)',
        'class Box:\n    def __init__(self):\n        self.items = []\n\nfirst = Box()\nsecond = Box()\nfirst.items.append(second)\nprint(len(second.items))',
        'class Coin:\n    def __init__(self, n):\n        self.value = n\n\ncoins = [Coin(2), Coin(5)]\nprint(sum(coin.value for coin in coins))',
        'class Part:\n    def cost(self):\n        return 3\n\nclass Kit:\n    def __init__(self, parts):\n        self.parts = parts\n    def cost(self):\n        return sum(part.cost() for part in self.parts)\n\nprint(Kit([]).cost())',
    ],
    items=[
        task(
            "Афиша мероприятия",
            "Определи класс Venue(name) с методом label(), возвращающим текущее имя площадки, и класс Event(title, venue). Event хранит переданный объект Venue и возвращает из label() строку «Концерт · Зал A» при заголовке «Концерт» и имени «Зал A». Используй venue.label() и учитывай изменения площадки после создания Event.",
            '''class Venue:
    def __init__(self, name):
        self.name = name

    def label(self):
        return self.name


class Event:
    def __init__(self, title, venue):
        self.title = title
        self.venue = venue

    def label(self):
        return f"{self.title} · {self.venue.label()}"''',
            _design_cases("title name changed", [("Концерт", "Зал A", "Зал B"), ("Открытие", "Парк", "Музей"), ("Обмен", "Аудитория", "Склад"), ("Лекция", "Зал 2", "Зал 2"), ("Тур", "Точка 1", "Точка 2"), ("Клуб", "Спортзал", "Холл")]),
            "Храни ссылку на площадку и обращайся к её методу при каждом формировании подписи.",
            "В Event.__init__ присвой self.venue = venue. В Event.label() подставь в f-строку self.venue.label().",
            suffix='''venue = Venue(name)
event = Event(title, venue)
print(event.label())
venue.name = changed
print(event.label())''', require="Venue,Event",
        ),
        task(
            "Места в транспорте",
            "Определи класс Wagon(rows, seats_per_row) с методом seats(), который возвращает произведение текущих полей rows и seats_per_row. Класс Train() принимает вагоны через add(wagon). Его seats() складывает результаты wagon.seats() всех добавленных вагонов. У пустого поезда 0 мест. Входные размеры целые неотрицательные.",
            '''class Wagon:
    def __init__(self, rows, seats_per_row):
        self.rows = rows
        self.seats_per_row = seats_per_row

    def seats(self):
        return self.rows * self.seats_per_row


class Train:
    def __init__(self):
        self._wagons = []

    def add(self, wagon):
        self._wagons.append(wagon)

    def seats(self):
        return sum(wagon.seats() for wagon in self._wagons)''',
            _design_cases("wagons", [([(2, 4), (3, 5)],), ([],), ([(0, 3), (3, 0)],), ([(9, 2)],), ([(2, 5), (1, 0), (12, 2)],), ([(1, 1), (1, 1)],)]),
            "Wagon знает свою вместимость. Train хранит собственный список вагонов и складывает вместимости.",
            "Начни с Wagon.seats(), затем добавь Train с пустым списком и методом seats() по шаблону sum(выражение for wagon in список).",
            suffix='''train = Train()
for rows, per_row in wagons:
    wagon = Wagon(rows, per_row)
    print(wagon.seats())
    train.add(wagon)
print(train.seats(), Train().seats())''', require="Wagon,Train",
        ),
        task(
            "Раскладка рюкзака",
            "Определи класс Item(name, grams) с атрибутами name и grams. Класс Bag() принимает предметы через add(item), возвращает их названия в новом списке через names(), а суммарный текущий вес через weight(). Порядок добавления и повторы сохраняются. У пустого рюкзака вес 0.",
            '''class Item:
    def __init__(self, name, grams):
        self.name = name
        self.grams = grams


class Bag:
    def __init__(self):
        self._items = []

    def add(self, item):
        self._items.append(item)

    def names(self):
        return [item.name for item in self._items]

    def weight(self):
        return sum(item.grams for item in self._items)''',
            _design_cases("rows", [([("бутылка", 400), ("карта", 10)],), ([],), ([("лист", 0)],), ([("ключ", 5), ("ключ", 7)],), ([("еда", 500), ("книга", 210), ("шапка", 100)],), ([("карандаш", 2), ("карта", 0)],)]),
            "Сохраняй сами предметы, тогда новые списки названий можно собирать в момент вызова.",
            "В __init__ класса Bag создай self._items = []. Для names пройди по self._items, выбирая item.name.",
            suffix='''bag = Bag()
other = Bag()
for name, grams in rows:
    bag.add(Item(name, grams))
saved_names = bag.names()
saved_names.append("?")
print(bag.names(), bag.weight())
print(other.names(), other.weight())''', require="Item,Bag",
        ),
        task(
            "Свободный интервал",
            "Определи класс Interval(start, end) для целых границ start < end. Метод contains(hour) сообщает, принадлежит ли hour интервалу [start, end): начало входит, конец исключён. Schedule() хранит интервалы, которые добавляют через add(interval). Его метод is_free(hour) возвращает True, если ни один интервал не содержит hour. Пустое расписание всегда свободно.",
            '''class Interval:
    def __init__(self, start, end):
        self.start = start
        self.end = end

    def contains(self, hour):
        return self.start <= hour < self.end


class Schedule:
    def __init__(self):
        self._intervals = []

    def add(self, interval):
        self._intervals.append(interval)

    def is_free(self, hour):
        for interval in self._intervals:
            if interval.contains(hour):
                return False
        return True''',
            _design_cases("pairs hours", [([(8, 10), (10, 12)], [7, 8, 10, 12]), ([], [0, 15]), ([(6, 8)], [5, 6, 7, 8]), ([(1, 4), (3, 7)], [3, 5, 7]), ([(12, 16), (4, 9)], [4, 9, 11, 12]), ([(22, 24)], [22, 24])]),
            "Границы проверяет Interval. Schedule ищет хотя бы один занятый интервал, вызывая contains.",
            "В is_free перебери интервалы. Верни False на первом interval.contains(hour), иначе верни True после цикла.",
            suffix='''schedule = Schedule()
for start, end in pairs:
    interval = Interval(start, end)
    print(interval.contains(start), interval.contains(end))
    schedule.add(interval)
for hour in hours:
    print(hour, schedule.is_free(hour))
print(Schedule().is_free(0))''', require="Interval,Schedule",
        ),
    ],
    debug=[
        task(
            "Одна тележка на всех",
            "Исправь классы Item(price) и Cart(). Cart хранит собственные позиции. Метод add(item) добавляет объект Item, а total() суммирует его цену с остальными. Добавление позиции в одну тележку не должно влиять на другую.",
            '''class Item:
    def __init__(self, price):
        self.price = price


class Cart:
    def __init__(self):
        self._items = []

    def add(self, item):
        self._items.append(item)

    def total(self):
        return sum(item.price for item in self._items)''',
            _design_cases("left right", [([9, 5], [2]), ([], [4]), ([7], []), ([0], [1, 1]), ([8], [8, 9]), ([], [])]),
            "Проследи, где создан список, которым пользуется каждая тележка.",
            "Создай self._items = [] в методе __init__ тележки. Удали список из тела класса.",
            suffix='''first = Cart()
second = Cart()
for price in left:
    first.add(Item(price))
for price in right:
    second.add(Item(price))
print(first.total(), second.total(), Cart().total())''',
            starter='''class Item:
    def __init__(self, price):
        self.price = price


class Cart:
    _items = []

    def add(self, item):
        self._items.append(item)

    def total(self):
        return sum(item.price for item in self._items)''', require="Item,Cart",
        ),
    ],
)


lesson(
    65,
    title="Наследование и вызов super",
    goal="Создавать частный вид базового класса и дополнять его поведение с помощью super.",
    head="Электроавтобус — это автобус",
    idea="Частный вид объекта можно объявить подклассом. Он сохраняет подходящие операции базового класса и может уточнять правила.",
    intro="<code>class ElectricBus(Bus):</code> объявляет <code>ElectricBus</code> подклассом <code>Bus</code>. Когда метод не определён в подклассе, Python ищет его в базовом классе. Если подкласс объявил свой <code>__init__</code>, Python вызывает только его. Чтобы выполнить инициализацию базового класса, добавь в него вызов <code>super().__init__(...)</code>.",
    code='''class Bus:
    def __init__(self, number, capacity):
        if capacity < 1:
            raise ValueError("Вместимость")
        self.number = number
        self.capacity = capacity

    def label(self):
        return f"Маршрут {self.number}"


class ElectricBus(Bus):
    def __init__(self, number, capacity, battery):
        super().__init__(number, capacity)
        self.battery = battery

    def label(self):
        return f"{super().label()} · заряд {self.battery}%"


bus = ElectricBus(6, 30, 80)
print(bus.label())
print(bus.capacity)''',
    sub="Уточняй, сохраняя общее правило",
    explain="<code>super().__init__(number, capacity)</code> запускает инициализацию в классе <code>Bus</code>. Его метод сохраняет поля и проверяет вместимость. <code>super().label()</code> берёт базовый текст, а подкласс добавляет заряд.",
    more="Переопределение — это метод подкласса с тем же именем. При простом наследовании <code>super().method()</code> продолжает поиск в базовом классе и запускает найденный метод для того же объекта. <code>isinstance(bus, Bus)</code> вернёт <code>True</code> и для автобуса, и для объекта подкласса.",
    walk="Подкласс WeekendTicket сохраняет базовый конструктор и переопределяет только cost. Проследи, как базовый cost получает экземпляр подкласса.",
    trace='''class Ticket:
    def __init__(self, price):
        self.price = price

    def cost(self):
        return self.price


class WeekendTicket(Ticket):
    def cost(self):
        return super().cost() + 10


tickets = [Ticket(55), WeekendTicket(55)]
for ticket in tickets:
    print(ticket.cost())''',
    depth="Проверь, подходит ли подкласс там, где код ожидает базовый объект. Электроавтобус может сообщить номер маршрута, как любой автобус. Депо лишь содержит автобусы, поэтому ему подойдёт композиция.",
    trap="Внутри ElectricBus.label вызов self.label() снова запустит ElectricBus.label. Вызов super().label() передаст работу реализации выше.",
    experiment="Удали вызов super().__init__ в ElectricBus, а затем запусти пример. Найди, какие поля базовой части отсутствуют.",
    task='''class Pass:
    def __init__(self, owner):
        self.owner = owner

    def label(self):
        return f"Пропуск {self.owner}"


class GuestPass(Pass):
    def __init__(self, owner, day):
        super().__init__(owner)
        self.day = day

    def label(self):
        return f"{super().label()} · {self.day}"


print(Pass("Ли").label())
print(GuestPass("Ли", "ср").label())''',
    why="Обычный пропуск даёт базовую подпись. Гостевой пропуск берёт её через super().label() и добавляет день.",
    ask="Как у GuestPass появляется owner? Какой метод выполнится при super().label() и какой объект он получит?",
    model="super().__init__(owner) запускает Pass.__init__ для гостевого объекта и записывает owner. В вызове super().label() работает метод Pass.label, а self остаётся экземпляром GuestPass.",
    hints=["Найди в GuestPass.__init__ вызов базового конструктора.", "Отдели результат super().label() от добавленного дня."],
    bridge="Общий класс локального источника данных может задавать загрузку и общую проверку. Частный источник дополняет их разбором своего формата.",
    source=("Гарвард · CS50P · Inheritance", "https://cs50.harvard.edu/python/notes/8/#inheritance",
            "Подкласс и повторное использование конструктора через super."),
    review=[
        'class Room:\n    def name(self):\n        return "зал"\n\nclass Office(Room):\n    pass\n\nprint(Office().name())',
        'class Lamp:\n    def color(self):\n        return "белый"\n\nclass Signal(Lamp):\n    def color(self):\n        return "синий"\n\nprint(Signal().color())',
        'class A:\n    def size(self):\n        return 4\n\nclass B(A):\n    def size(self):\n        return super().size() * 2\n\nprint(B().size())',
        'class A:\n    def __init__(self, value):\n        self.value = value\n\nclass B(A):\n    def __init__(self, value):\n        super().__init__(value + 1)\n\nprint(B(9).value)',
        'class A:\n    def __init__(self, value):\n        if value < 0:\n            raise ValueError("число")\n\nclass B(A):\n    pass\n\ntry:\n    B(-1)\nexcept ValueError:\n    print("отказ")',
        'class A:\n    def value(self):\n        return 3\n\nclass B(A):\n    def value(self):\n        return super().value() + 2\n\nprint(sum(x.value() for x in [A(), B()]))',
    ],
    items=[
        task(
            "Студенческий билет",
            "Определи класс Ticket(fare) с полем fare и методом cost(), возвращающим fare. Определи подкласс StudentTicket. Он принимает fare как базовый билет. В его cost() возьми цену через super и верни половину с округлением вниз. fare — неотрицательное целое.",
            '''class Ticket:
    def __init__(self, fare):
        self.fare = fare

    def cost(self):
        return self.fare


class StudentTicket(Ticket):
    def cost(self):
        return super().cost() // 2''',
            _design_cases("fare updated", [(99, 33), (9, 0), (42, 17), (0, 1), (1, 2), (200, 300)]),
            "Конструктор подходит обоим классам. Подклассу нужно переопределить только cost.",
            "Напиши class StudentTicket(Ticket) и в его cost верни super().cost() // 2.",
            suffix='''student = StudentTicket(fare)
print(Ticket(fare).cost(), student.cost(), isinstance(student, Ticket))
student.fare = updated
print(student.cost())''', require="Ticket,StudentTicket",
        ),
        task(
            "Курьер добавляет этаж",
            "Определи класс Address(street, number) с полями street и number. Метод label() возвращает строку «Садовая, 6» для улицы Садовая и дома 6. Подкласс DeliveryAddress(street, number, floor) вызывает базовый конструктор, хранит floor и дополняет подпись строкой « · этаж 3» для этажа 3. Все числа целые.",
            '''class Address:
    def __init__(self, street, number):
        self.street = street
        self.number = number

    def label(self):
        return f"{self.street}, {self.number}"


class DeliveryAddress(Address):
    def __init__(self, street, number, floor):
        super().__init__(street, number)
        self.floor = floor

    def label(self):
        return f"{super().label()} · этаж {self.floor}"''',
            _design_cases("street number floor", [("Садовая", 6, 3), ("Парк", 1, 0), ("Северная", 11, 10), ("Новая", 7, 2), ("Лесная", 21, 21), ("3-я", 2, 1)]),
            "Сначала позволь базовому конструктору сохранить улицу и номер дома.",
            "В конструкторе подкласса вызови super().__init__(street, number). В label начни строку с super().label().",
            suffix='''address = Address(street, number)
delivery = DeliveryAddress(street, number, floor)
print(address.label())
print(delivery.label())
print(isinstance(delivery, Address))''', require="Address,DeliveryAddress",
        ),
        task(
            "Гарантия на устройство",
            "Определи класс Device(name, months). Его конструктор сохраняет поля name и months и выдаёт ValueError при months < 0. Метод warranty() возвращает months. Подкласс ExtendedDevice(name, months, extra) вызывает базовый конструктор, допускает неотрицательное целое extra и прибавляет extra к базовой гарантии. Если extra < 0, выдай ValueError. Оба срока заданы целыми числами.",
            '''class Device:
    def __init__(self, name, months):
        if months < 0:
            raise ValueError("Отрицательный срок")
        self.name = name
        self.months = months

    def warranty(self):
        return self.months


class ExtendedDevice(Device):
    def __init__(self, name, months, extra):
        super().__init__(name, months)
        if extra < 0:
            raise ValueError("Отрицательная надбавка")
        self.extra = extra

    def warranty(self):
        return super().warranty() + self.extra''',
            _design_cases("name months extra", [("Сканер", 12, 6), ("Лампа", -1, 6), ("Радио", 12, -3), ("Клавиатура", 0, 0), ("Часы", 18, 0), ("Плеер", 0, 3)]),
            "Базовый конструктор уже проверяет months. Добавь отдельную проверку extra.",
            "В ExtendedDevice.__init__ начни с super().__init__(name, months), затем сохрани проверенное extra. Используй super().warranty() в расчёте.",
            suffix='''try:
    device = Device(name, months)
except ValueError:
    print("базовая гарантия отклонена")
else:
    print(device.warranty())
try:
    device = ExtendedDevice(name, months, extra)
except ValueError:
    print("расширенная гарантия отклонена")
else:
    print(device.name, device.warranty(), isinstance(device, Device))''', require="Device,ExtendedDevice",
        ),
        task(
            "Касса и билет в выходной",
            "Создай класс Fare(base) с методом cost(), возвращающим base, и подкласс WeekendFare(base, fee), чей cost() увеличивает базовую стоимость на fee. Используй super и сохрани base и fee как поля. Напиши функцию total_cost(fares) для списка объектов обоих видов. Она суммирует результаты cost() и возвращает 0 для пустого списка. Все суммы целые неотрицательные.",
            '''class Fare:
    def __init__(self, base):
        self.base = base

    def cost(self):
        return self.base


class WeekendFare(Fare):
    def __init__(self, base, fee):
        super().__init__(base)
        self.fee = fee

    def cost(self):
        return super().cost() + self.fee


def total_cost(fares):
    return sum(fare.cost() for fare in fares)''',
            _design_cases("ordinary weekends", [([20, 45], [(10, 4), (20, 7)]), ([], []), ([], [(0, 4)]), ([6, 0, 8], []), ([9], [(7, 0)]), ([0], [(0, 0), (7, 8)])]),
            "Функции нужна цена каждого объекта. Пусть каждый класс сам выбирает реализацию cost.",
            "Сделай WeekendFare подклассом Fare и верни super().cost() + self.fee. В total_cost используй sum по результатам fare.cost().",
            suffix='''fares = [Fare(base) for base in ordinary]
for base, fee in weekends:
    weekend = WeekendFare(base, fee)
    print(weekend.cost(), isinstance(weekend, Fare))
    fares.append(weekend)
print(total_cost(fares))''', require="Fare,WeekendFare,total_cost",
        ),
    ],
    debug=[
        task(
            "Пропущен вызов конструктора",
            "Исправь GuestPass(owner, hours) так, чтобы label() возвращал «Пропуск: Ли, 3 ч» для owner Ли и hours 3. Подкласс должен использовать конструктор и label базового класса Pass. Pass(owner) отклоняет пустую строку через ValueError.",
            '''class Pass:
    def __init__(self, owner):
        if not owner:
            raise ValueError("Нужно имя")
        self.owner = owner

    def label(self):
        return f"Пропуск: {self.owner}"


class GuestPass(Pass):
    def __init__(self, owner, hours):
        super().__init__(owner)
        self.hours = hours

    def label(self):
        return f"{super().label()}, {self.hours} ч"''',
            _design_cases("owner hours", [("Ли", 3), ("", 1), ("Амир", 0), ("Мира", 24), ("Лу", 6), ("Джейн", 8)]),
            "Проверь, откуда базовый label берёт owner и был ли этот атрибут установлен для гостя.",
            "Добавь super().__init__(owner) в GuestPass.__init__, чтобы вызвать проверку и создать поле owner.",
            suffix='''try:
    guest = GuestPass(owner, hours)
    print(guest.label())
    print(isinstance(guest, Pass))
except ValueError:
    print("имя отклонено")''',
            starter='''class Pass:
    def __init__(self, owner):
        if not owner:
            raise ValueError("Нужно имя")
        self.owner = owner

    def label(self):
        return f"Пропуск: {self.owner}"


class GuestPass(Pass):
    def __init__(self, owner, hours):
        self.hours = hours

    def label(self):
        return f"{super().label()}, {self.hours} ч"''', require="Pass,GuestPass",
        ),
    ],
)


_booking = '''class Booking:
    def __init__(self, room, start, end):
        if not 0 <= start < end <= 24:
            raise ValueError("Недопустимый интервал")
        self.room = room
        self.start = start
        self.end = end

    @property
    def duration(self):
        return self.end - self.start

    def __str__(self):
        return f"{self.room}: {self.start}–{self.end}"'''


_calendar = _booking + '''


class Calendar:
    def __init__(self):
        self._bookings = []

    def add(self, booking):
        for saved in self._bookings:
            same_room = saved.room == booking.room
            overlap = saved.start < booking.end and booking.start < saved.end
            if same_room and overlap:
                return False
        self._bookings.append(booking)
        return True

    def schedule(self, room):
        return [str(booking) for booking in self._bookings if booking.room == room]'''


project(
    65,
    task(
        "Бронирование переговорных",
        "Этап 1 из 3. Определи класс Booking(room, start, end) с полями room, start, end. room — непустая строка с именем переговорной. start и end — часы в виде целых чисел. Допустимо 0 ≤ start < end ≤ 24, иначе конструктор выдаёт ValueError. Свойство duration возвращает длительность в часах и доступно только для чтения. Для str используй формат «Север: 9–12» со знаком – между часами.",
        _booking,
        _design_cases("room start end", [("Север", 9, 12), ("Парк", 0, 24), ("Склад", 16, 16), ("Север", 23, 24), ("Восток", 12, 25), ("Маяк", -1, 4), ("Зал 2", 12, 4)]),
        "Проверь границы до присваиваний. Отдельно продумай вычисляемую длительность и формат текста.",
        "Начни с __init__, затем добавь @property над duration и метод __str__, возвращающий f-строку.",
        suffix='''try:
    booking = Booking(room, start, end)
except ValueError:
    print("отклонено")
else:
    print(str(booking))
    print(booking.duration)
    try:
        booking.duration = -1
    except AttributeError:
        print("только чтение")''', require="Booking",
    ),
    task(
        "Расписание и пересечения",
        "Этап 2 из 3. Возьми класс Booking из первого этапа и добавь Calendar(). Его add(booking) возвращает True и сохраняет объект, если переговорная свободна в этот интервал. Если две брони относятся к одной переговорной и пересекаются по времени, add возвращает False и не меняет расписание. Конец одной брони может совпадать с началом другой. schedule(room) возвращает новый список строковых представлений броней комнаты в порядке добавления. Для комнаты без броней верни [].",
        _calendar,
        _design_cases("requests room", [
            ([("Север", 9, 12), ("Север", 11, 13), ("Север", 12, 13)], "Север"),
            ([("Север", 0, 24), ("Север", 0, 24), ("Парк", 0, 24)], "Парк"),
            ([], "Парк"),
            ([("Север", 16, 19), ("Север", 8, 10), ("Север", 9, 18)], "Север"),
            ([("Маяк", 12, 14), ("Маяк", 10, 12), ("Маяк", 11, 12)], "Маяк"),
            ([("Парк", 2, 9), ("Парк", 4, 5), ("Север", 4, 5)], "Юг"),
        ]),
        "Время конфликтует, если начало каждого интервала строго раньше конца другого. В другой комнате брони независимы.",
        "Создай self._bookings = []. В add сначала перебери принятые брони, затем сохрани новую только после проверок.",
        suffix='''calendar = Calendar()
for name, start, end in requests:
    booking = Booking(name, start, end)
    print(calendar.add(booking))
print(calendar.schedule(room))
print(Calendar().schedule(room))''', require="Booking,Calendar",
    ),
    task(
        "Бронь с оборудованием",
        "Этап 3 из 3. Дополни код предыдущего этапа подклассом EquippedBooking(room, start, end, equipment). equipment — непустая строка с названием оборудования. Вызови базовый конструктор и сохрани equipment. Добавь к базовому строковому описанию « · проектор» для оборудования «проектор». Длительность и правила пересечения для обеих разновидностей брони одинаковы. Calendar должен принимать оба вида объектов и показывать их подписи. Записи с недопустимым интервалом по-прежнему вызывают ValueError.",
        _calendar + '''


class EquippedBooking(Booking):
    def __init__(self, room, start, end, equipment):
        super().__init__(room, start, end)
        self.equipment = equipment

    def __str__(self):
        return f"{super().__str__()} · {self.equipment}"''',
        _design_cases("requests room", [
            ([("Север", 9, 12, ""), ("Север", 11, 13, "проектор"), ("Север", 12, 13, "экран")], "Север"),
            ([("Парк", 0, 24, "доска"), ("Север", 0, 24, ""), ("Парк", 7, 8, "")], "Парк"),
            ([("Маяк", 12, 16, "доска"), ("Маяк", 8, 12, ""), ("Маяк", 6, 9, "камера")], "Маяк"),
            ([("Север", -1, 4, "экран"), ("Север", 0, 4, ""), ("Север", 4, 24, "камера")], "Север"),
            ([("Зал 1", 22, 24, ""), ("Зал 1", 24, 24, "стойка")], "Зал 2"),
            ([], "Парк"),
        ]),
        "Подклассу достаточно дополнить конструктор и __str__. Общее расписание уже работает с полями базового класса.",
        "Начни с class EquippedBooking(Booking). В __init__ вызови super().__init__(room, start, end), а в __str__ используй super().__str__().",
        suffix='''calendar = Calendar()
for name, start, end, equipment in requests:
    try:
        if equipment:
            booking = EquippedBooking(name, start, end, equipment)
        else:
            booking = Booking(name, start, end)
    except ValueError:
        print("плохой интервал")
    else:
        print(isinstance(booking, Booking), booking.duration, calendar.add(booking))
print(calendar.schedule(room))
print(Calendar().schedule(room))''', require="Booking,Calendar,EquippedBooking",
    ),
)


exam(
    65,
    "Контрольная 6 · Свойства и связи объектов",
    [
        task(
            "Температура шкафа",
            "Создай класс Cabinet(temperature). Свойство temperature принимает целые числа от 2 до 8 включительно, в градусах. При недопустимом начальном числе или обновлении нужно ValueError. После отказа при обновлении прежняя температура сохраняется. str объекта возвращает строку «4 °C» для температуры 4.",
            '''class Cabinet:
    def __init__(self, temperature):
        self.temperature = temperature

    @property
    def temperature(self):
        return self._temperature

    @temperature.setter
    def temperature(self, value):
        if not 2 <= value <= 8:
            raise ValueError("Температура вне диапазона")
        self._temperature = value

    def __str__(self):
        return f"{self.temperature} °C"''',
            _design_cases("initial changes", [(4, [8, 9, 2]), (1, [4]), (8, [8, 0, 3]), (2, [1, 2]), (9, []), (3, [0, -4, 7])]),
            "Начальное значение и обновления удобно проверять в одном месте.",
            "Используй свойство temperature с сеттером, который проверяет диапазон до записи во внутреннее поле. Добавь __str__.",
            suffix='''try:
    cabinet = Cabinet(initial)
except ValueError:
    print("не создан")
else:
    print(cabinet.temperature, str(cabinet))
    for value in changes:
        try:
            cabinet.temperature = value
        except ValueError:
            print("отказ")
        print(cabinet.temperature, str(cabinet))''', require="Cabinet",
        ),
        task(
            "Номер места на парковке",
            "Создай класс Spot(level, number, note) с полями level, number, note. level и number — целые числа, note — строка. Два объекта одного типа равны, если совпадают level и number. Заметка не влияет на равенство. Для другого типа верни NotImplemented. repr должен иметь формат Spot(1, 12, 'у входа'), используя repr заметки.",
            '''class Spot:
    def __init__(self, level, number, note):
        self.level = level
        self.number = number
        self.note = note

    def __eq__(self, other):
        if type(other) is not type(self):
            return NotImplemented
        return (self.level, self.number) == (other.level, other.number)

    def __repr__(self):
        return f"Spot({self.level}, {self.number}, {self.note!r})"''',
            _design_cases("first second other", [
                ((1, 12, "у входа"), (1, 12, "слева"), (1, 12)),
                ((1, 2, ""), (2, 1, ""), None),
                ((0, 4, "ряд 'A'"), (0, 4, "ряд B"), 4),
                ((-1, 4, "угол"), (1, 4, "угол"), "4"),
                ((1, 4, "до 9\n"), (1, 5, "  "), []),
                ((3, 5, "  "), (3, 5, ""), {}),
            ]),
            "Перечисли поля для сравнения и поля для отладки. Правила различаются.",
            "Проверь тип в __eq__ перед сравнением пары целых полей. В __repr__ добавь !r для заметки.",
            suffix=_design_equal_trailer.format(class_name="Spot") + "\nprint(repr(left))\nprint(repr(right))",
            require="Spot",
        ),
        task(
            "Календарь занятий",
            "Создай класс Lesson(title, minutes) с атрибутами title и minutes, а также класс StudyPlan(). План принимает занятия через add(lesson), метод total_minutes() возвращает текущую сумму длительностей, метод titles() — новый список названий в порядке добавления. Каждый план хранит собственный список. minutes — неотрицательное целое.",
            '''class Lesson:
    def __init__(self, title, minutes):
        self.title = title
        self.minutes = minutes


class StudyPlan:
    def __init__(self):
        self._lessons = []

    def add(self, lesson):
        self._lessons.append(lesson)

    def total_minutes(self):
        return sum(lesson.minutes for lesson in self._lessons)

    def titles(self):
        return [lesson.title for lesson in self._lessons]''',
            _design_cases("rows", [
                ([("Теория", 30), ("Практика", 45)],), ([],), ([("Вводная", 0)],),
                ([("Английский", 20), ("Английский", 15)],),
                ([("История", 50), ("Математика", 45), ("Биология", 15)],), ([("Проект", 5)],),
            ]),
            "Длительности и названия нужны при чтении плана. Храни сами объекты занятий.",
            "Создай self._lessons = [] у каждого StudyPlan. В total_minutes складывай minutes занятий, а в titles верни список title.",
            suffix='''plan = StudyPlan()
for title, minutes in rows:
    last = Lesson(title, minutes)
    plan.add(last)
print(plan.titles(), plan.total_minutes())
if rows:
    last.minutes += 10
    last.title += " +"
    names = plan.titles()
    names.clear()
    print(plan.titles(), plan.total_minutes())
print(StudyPlan().total_minutes())''', require="Lesson,StudyPlan",
        ),
        task(
            "Доставка с подъёмом",
            "Определи класс Delivery(distance) с полем distance. При отрицательном расстоянии он выдаёт ValueError, а cost() возвращает distance * 10. Подкласс FloorDelivery(distance, floors) вызывает базовый конструктор, сохраняет floors и прибавляет к базовой стоимости floors * 25. При floors < 0 выдай ValueError. Входные числа целые. Расстояние и число этажей могут быть равны нулю.",
            '''class Delivery:
    def __init__(self, distance):
        if distance < 0:
            raise ValueError("Расстояние")
        self.distance = distance

    def cost(self):
        return self.distance * 10


class FloorDelivery(Delivery):
    def __init__(self, distance, floors):
        super().__init__(distance)
        if floors < 0:
            raise ValueError("Этажи")
        self.floors = floors

    def cost(self):
        return super().cost() + self.floors * 25''',
            _design_cases("distance floors", [(4, 2), (-1, 4), (5, -2), (0, 0), (0, 4), (1, 0)]),
            "Проверь общее ограничение в Delivery и частное в FloorDelivery.",
            "В подклассе вызови super().__init__(distance) и используй super().cost() как часть суммы.",
            suffix='''try:
    delivery = Delivery(distance)
except ValueError:
    print("плохое расстояние")
else:
    print(delivery.cost())
try:
    floor_delivery = FloorDelivery(distance, floors)
except ValueError:
    print("подъём отклонён")
else:
    print(floor_delivery.cost(), isinstance(floor_delivery, Delivery))''', require="Delivery,FloorDelivery",
        ),
    ],
)
