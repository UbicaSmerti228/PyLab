def assignments(name, values):
    return [f"{name} = {value!r}" for value in values]


def test_pairs(*pairs):
    return [f"first, second = {pair!r}" for pair in pairs]


def text_providers(*pairs):
    return [
        f'''class Local:
    def read(self):
        return {first!r}

class Preview:
    def read(self):
        return {second!r}

sources = [Local(), Preview()]'''
        for first, second in pairs
    ]


def sinks(values):
    return [
        f'''class Inbox:
    def __init__(self):
        self.items = []

    def send(self, message):
        self.items.append(message)

target = Inbox()
{texts}'''
        for texts in assignments("texts", values)
    ]


lesson(
    66,
    title="Утиная типизация",
    goal="Передавай разные объекты в одну функцию, если они выполняют один контракт",
    head="Какие действия ожидает вызывающий код?",
    idea="Видеоредактор показывает превью и для фотографии, и для клипа. Оба объекта умеют вернуть подпись. Редактору достаточно договориться с ними об имени метода, аргументах и результате.",
    intro="Классы <code>Photo</code> и <code>Clip</code> поддерживают один контракт. Их метод <code>label()</code> вызывается без явных аргументов и возвращает строку. Функция <code>preview()</code> пользуется этим контрактом.",
    code='''class Photo:
    def label(self):
        return "фото"


class Clip:
    def label(self):
        return "клип"


def preview(item):
    return "[" + item.label() + "]"


print(preview(Photo()))
print(preview(Clip()))''',
    sub="Один вызов, разные реализации",
    explain="При вызове <code>item.label()</code> Python ищет метод у того объекта, на который сейчас указывает <code>item</code>. Общий базовый класс для этого не требуется. Такой подход называют утиной типизацией.",
    more="Контракт описывает поведение. Методу <code>label()</code> мало иметь правильное имя. Если он вернёт число, функция <code>preview()</code> не сможет склеить его со строками.",
    walk="В первом проходе цикла source — объект Camera, поэтому read возвращает 8. Во втором проходе это объект Sample, и тот же вызов возвращает 0. Оба результата подходят для сравнения с 0.",
    trace='''class Camera:
    def read(self):
        return 8


class Sample:
    def read(self):
        return 0


for source in [Camera(), Sample()]:
    value = source.read()
    print(value > 0)''',
    depth="Если у объекта отсутствует атрибут с нужным именем, Python поднимет AttributeError при обращении. Если метод требует другой набор аргументов, вызов может поднять TypeError. Тестами проверяй и сигнатуру вызова, и полезный результат.",
    trap="Проверка type(item) == Photo отсекает Clip и любой будущий класс с тем же поведением. Когда функцию интересует одно действие, опиши его явно и проверяй это действие в тестах.",
    experiment="Добавь класс Mic с методом read, который возвращает −5. Вставь Mic() третьим в список. Предскажи третью строку вывода.",
    task='''class Light:
    def state(self):
        return "ON"


class OldRadio:
    def state(self):
        return "OFF"


def mark(device):
    return device.state() == "ON"


print(mark(OldRadio()))
print(mark(Light()))''',
    why="Первый объект возвращает OFF, поэтому сравнение с ON даёт False. У второго объекта тот же вызов возвращает ON, и сравнение даёт True.",
    ask="Каким двум условиям должен удовлетворять объект, чтобы mark определила, включён ли он?",
    model="У объекта должен быть метод state, вызываемый без явных аргументов и возвращающий строку ON для включённого состояния. Для выключенного состояния по этому контракту он должен вернуть OFF.",
    hints=["В каждом вызове mark своё значение device.", "Возьми результат state у текущего объекта и сравни с ON."],
    bridge="Один обработчик может читать кадры с камеры и из тестовой записи через общий метод read. Модель получает кадры в одном формате.",
    source=("UC Berkeley CS 61A · Общие операции объектов", "https://www.composingprograms.com/pages/27-object-abstraction.html#generic-functions", "Как одна функция работает с объектами разных типов, когда они поддерживают общий интерфейс."),
    review=[
        *(f'''class Number:
    def value(self):
        return {n}

def double(item):
    return item.value() * 2

print(double(Number()))''' for n in (3, 0, -4)),
        *(f'''class A:
    def label(self):
        return "a"

class B:
    def label(self):
        return "b"

parts = [{first}(), {second}()]
print(parts[0].label() + parts[1].label())''' for first, second in (("A", "B"), ("B", "A"), ("B", "B"))),
        '''class Counter:
    def __init__(self):
        self.n = 0

    def read(self):
        self.n += 1
        return self.n

counter = Counter()
print(counter.read() + counter.read())''',
    ],
    items=[
        task(
            "Подпись для любой карточки",
            "Напиши describe(card). Объект card предоставляет метод label() и возвращает строку, иногда пустую. Верни эту строку в круглых скобках. Проверка вызовет функцию для двух разных классов, оба используют label().",
            '''def describe(card):
    return "(" + card.label() + ")"''',
            [
                f'''class Badge:
    def label(self):
        return {first!r}

class Card:
    def label(self):
        return {second!r}

cards = [Badge(), Card()]'''
                for first, second in (("NEW", "A"), ("", "b"), ("x y", ""), ("Кадр", "Звук"), ("a)", "(b"))
            ],
            "Внутри функции вызови один и тот же метод у переданного объекта.",
            "def describe(card):\n    label = card.label()\n    return …",
            suffix="for card in cards:\n    print(describe(card))",
            require="describe",
        ),
        task(
            "Первый текст из источников",
            "Напиши first_text(sources). Каждый объект списка предоставляет read(), возвращающий строку. Верни первую непустую строку по порядку, без изменений, или пустую строку при отсутствии текста. Источники после первого непустого результата читать не нужно. Проверка покажет результат в скобках.",
            '''def first_text(sources):
    for source in sources:
        text = source.read()
        if text:
            return text
    return ""''',
            text_providers(("alpha", "beta"), ("", "preview"), ("", ""), (" ", "x"), ("кадр", "")) + [
                "sources = []",
                '''class Live:
    def read(self):
        return "готово"

class Unavailable:
    def read(self):
        raise RuntimeError("Источник недоступен")

sources = [Live(), Unavailable()]''',
            ],
            "Проверь значение, которое вернул read(), внутри цикла.",
            "def first_text(sources):\n    for source in sources:\n        text = …\n        if …:\n            return …\n    return …",
            suffix='print("(" + first_text(sources) + ")")',
            require="first_text",
        ),
        task(
            "Доставь два сообщения",
            "Определи send_all(target, texts). По порядку передай каждую строку из списка texts в target.send(text). Передавай пустые строки и повторы тоже. Проверка выведет список доставленных сообщений.",
            '''def send_all(target, texts):
    for text in texts:
        target.send(text)''',
            sinks([["A", "B"], [], [""], ["да", "да"], ["3", "2", "1"]]),
            "Контракт объекта-получателя описывает метод send. Вызови его внутри цикла.",
            "def send_all(target, texts):\n    for text in texts:\n        …",
            suffix="send_all(target, texts)\nprint(target.items)",
            require="send_all",
        ),
        task(
            "Свой источник текста",
            "Определи класс TaggedText(text, tag). Его read() возвращает строку в формате «tag: text» с одним пробелом после двоеточия. Исходные строки сохраняются без изменений, даже если они пустые. Проверка прочитает объекты твоего класса и другого класса одной функцией.",
            '''class TaggedText:
    def __init__(self, text, tag):
        self.text = text
        self.tag = tag

    def read(self):
        return self.tag + ": " + self.text''',
            [f"text, tag = {pair!r}" for pair in (("hello", "demo"), ("", "raw"), ("сцена", ""), ("a:b", "clip"), ("  a", " v"))],
            "Вызывающий код уже ожидает read() без явных аргументов. Данные нужны объекту с момента создания.",
            "class TaggedText:\n    def __init__(self, text, tag):\n        …\n\n    def read(self):\n        return …",
            suffix='''class Plain:
    def read(self):
        return "обычный текст"

items = [TaggedText(text, tag), Plain(), TaggedText("b", "other")]
print([item.read() for item in items])''',
            require="TaggedText",
        ),
    ],
    debug=[
        task(
            "Отладка · Исчезнувшее превью",
            "Исправь read_all(sources). Для каждого объекта из sources вызови read() и верни список строк в исходном порядке. Сами классы может определять другой программист. Пустая строка и её позиция должны сохраниться.",
            '''def read_all(sources):
    return [source.read() for source in sources]''',
            text_providers(("a", "t"), ("", "v"), ("note", ""), ("v", "v"), ("ввод", "вывод")) + ["sources = []"],
            "Сравни список sources со списком results. Какое ограничение убирает один из объектов?",
            "def read_all(sources):\n    results = []\n    for source in sources:\n        results.append(…)\n    return results",
            suffix="print(read_all(sources))",
            starter='''def read_all(sources):
    results = []
    for source in sources:
        if type(source).__name__ == "Local":
            results.append(source.read())
    return results''',
            require="read_all",
        ),
    ],
)


lesson(
    67,
    title="Логика и ввод-вывод",
    goal="Отдели вычисление результата от получения данных и их отправки",
    head="Зачем возвращать результат?",
    idea="Приложение может показать число в терминале, поместить его в ответ сервера или передать дальше для расчёта. Одно вычисление подходит для всех этих случаев.",
    intro="Функция <code>seconds()</code> получает минуты и возвращает секунды. В примере <code>print()</code> вызывается снаружи. Поэтому тот же результат можно вывести и использовать в выражении.",
    code='''def seconds(minutes):
    return minutes * 60


duration = seconds(2)
print(duration)
print(duration * 2)''',
    sub="Чистая функция и побочные эффекты",
    explain="Печать на экран, запись файла, отправка запроса и изменение списка, переданного вызывающим кодом, — побочные эффекты. Чистая функция избегает таких эффектов и при одинаковых входных данных даёт одинаковый результат.",
    more="Вычисление может построить и вернуть новый список. Метод <code>append()</code> меняет список, но если этот список создан внутри функции и ещё никому не доступен, внешние данные остаются прежними.",
    walk="Список parts передаётся в cleaned. Каждый strip возвращает строку без крайних пробелов. В cleaned создаётся новый список. Печать обоих списков показывает, что parts не пришлось обновлять.",
    trace='''def cleaned(lines):
    result = []
    for line in lines:
        result.append(line.strip())
    return result


parts = [" a ", " b"]
ready = cleaned(parts)
print(ready)
print(parts)''',
    depth="Независимую функцию удобно проверять сравнением возвращённого значения с ожидаемым. На границе программы отдельно проверяют, например, сколько сообщений отправлено или как результат отображается.",
    trap="Если вместо return вызвать print внутри вычисления, вызывающий код получит None. Напечатанную строку он не увидит как возвращённое значение.",
    experiment="В cleaned замени код цикла на lines[0] = lines[0].strip(), затем верни lines. Сравни вывод ready и parts. Где стало видно изменение?",
    task='''def total(price, count):
    return price * count


def summary(price, count):
    return "Итого: " + str(total(price, count))


print(summary(7, 3))
print(total(7, 3) + 1)''',
    why="total(7, 3) возвращает 21. В summary число превращается в текст. Второй вызов использует возвращённое число для прибавления единицы.",
    ask="Какая часть примера должна измениться, если новый интерфейс ожидает сумму в виде числа?",
    model="Можно вызвать total напрямую и передать его результат новому интерфейсу. Старый текстовый формат сосредоточен в summary.",
    hints=["Сначала вычисли число из total(7, 3).", "В summary число соединяется с подписью, а во второй строке к числу прибавляется 1."],
    bridge="Обработку текста перед передачей модели можно тестировать на строках в памяти. Чтение HTTP-запроса и сериализация ответа выполняются в других частях приложения.",
    source=("MIT 6.031 · Возвращай результаты вычислений", "https://web.mit.edu/6.031/www/sp21/classes/04-code-review/#methods_should_return_results_not_print_them", "Как разделение вычисления и вывода помогает повторно использовать код."),
    review=[
        *(f'''def count_chars(text):
    return len(text.strip())

print(count_chars({s!r}))''' for s in (" abc ", "", " a b  ")),
        *(f'''def copied(xs):
    return xs + [0]

values = {items!r}
new_values = copied(values)
print(len(new_values) - len(values))''' for items in ([], [0], [1, 2])),
        '''def scale(n):
    n = n * 2

print(scale(3) is None)''',
    ],
    items=[
        task(
            "Расчёт для разных интерфейсов",
            "Напиши remaining(limit, used). Верни остаток лимита как целое число, минимум 0. Оба аргумента — неотрицательные целые. Функция ничего не печатает. Проверка сама выводит результат.",
            '''def remaining(limit, used):
    return max(0, limit - used)''',
            test_pairs((12, 3), (3, 3), (2, 5), (0, 0), (100, 0)),
            "Вычти использованное количество, затем учти минимальный остаток.",
            "def remaining(limit, used):\n    left = …\n    return …",
            suffix="print(remaining(first, second))",
            require="remaining",
        ),
        task(
            "Строка для уведомления",
            "Напиши caption(name, count). Верни строку вида «Барабаны: 3», где name — название без изменений, count — целое число, после двоеточия один пробел. Функция ничего не печатает. Проверка добавит вокруг результата скобки.",
            '''def caption(name, count):
    return f"{name}: {count}"''',
            test_pairs(("Барабаны", 3), ("", 0), ("раунд", -1), ("A B", 10), (" x ", 100)),
            "Собери строку и передай её вызывающему коду через return.",
            'def caption(name, count):\n    return f"…"',
            suffix='print("(" + caption(first, second) + ")")',
            require="caption",
        ),
        task(
            "Очистка без правки оригинала",
            "Напиши prepare(lines). Верни новый список строк, удалив у каждой крайние пробельные символы. Удали строки, которые стали пустыми. Сохрани порядок и повторы. Проверка выведет результат и исходный список.",
            '''def prepare(lines):
    result = []
    for line in lines:
        cleaned = line.strip()
        if cleaned:
            result.append(cleaned)
    return result''',
            assignments("lines", [["  a", " ", "b  "], [], ["\t"], [" ab ", "ab"], [" a  b", "\nс\t"]]),
            "В исходный список ничего записывать не нужно. Собери элементы в новом.",
            "def prepare(lines):\n    result = []\n    for line in lines:\n        cleaned = …\n        if …:\n            result.append(…)\n    return result",
            suffix="print(prepare(lines))\nprint(lines)",
            require="prepare",
        ),
        task(
            "Чистая сводка и доставка",
            "Напиши stats(values) и report(values, target). stats возвращает строку вида «count=2; sum=5», где count — длина списка целых, sum — сумма. У пустого списка оба числа равны 0. report получает строку из stats и один раз передаёт её в target.send. Данные в списке сохраняются, вывода на экран внутри функций нет.",
            '''def stats(values):
    return f"count={len(values)}; sum={sum(values)}"


def report(values, target):
    target.send(stats(values))''',
            [f'''class Inbox:
    def __init__(self):
        self.messages = []

    def send(self, message):
        self.messages.append(message)

target = Inbox()
{values}''' for values in assignments("values", [[2, 3], [], [-2, 2], [4], [-1, -3, 7]])],
            "Первая функция форматирует данные, вторая отправляет результат.",
            "def stats(values):\n    return …\n\ndef report(values, target):\n    target.send(…)",
            suffix="print(stats(values))\nreport(values, target)\nprint(target.messages)\nprint(values)",
            require="stats,report",
        ),
    ],
    debug=[
        task(
            "Отладка · Куда делась сумма?",
            "Исправь calc_score(wins, draws) и show_score(wins, draws). Первая функция возвращает целое число, начисляя по 3 очка за победу и по 1 за ничью. Вторая печатает одну строку «Очки: N», используя результат первой. Оба входных числа неотрицательны.",
            '''def calc_score(wins, draws):
    return wins * 3 + draws


def show_score(wins, draws):
    print(f"Очки: {calc_score(wins, draws)}")''',
            test_pairs((3, 1), (0, 0), (0, 7), (15, 2), (1, 0)),
            "Проследи за значением result и отдели возврат от печати.",
            "def calc_score(wins, draws):\n    return …\n\ndef show_score(wins, draws):\n    result = …\n    print(f\"Очки: {result}\")",
            suffix="show_score(first, second)\nprint(calc_score(first, second) + 1)",
            starter='''def calc_score(wins, draws):
    print(wins * 3 + draws)


def show_score(wins, draws):
    result = calc_score(wins, draws)
    print(f"Очки: {result}")''',
            require="calc_score,show_score",
        ),
    ],
)


lesson(
    68,
    title="Модули и импорты",
    goal="Подключай готовые функции и разделяй исходный код на модули",
    head="Где лежит функция?",
    idea="Если несколько программ собирают книги в коробки, все они могут пользоваться одной функцией округления. Python хранит такие готовые инструменты в модулях.",
    intro="<code>import math</code> связывает имя <code>math</code> с модулем стандартной библиотеки. Вызов <code>math.ceil()</code> округляет число вверх до ближайшего целого.",
    code='''import math


def boxes(books, capacity):
    return math.ceil(books / capacity)


print(boxes(7, 3))
print(boxes(6, 3))''',
    sub="Имя модуля и имя объекта",
    explain="<code>from math import floor</code> даёт доступ к функции как <code>floor()</code>. Форма <code>import math as m</code> связывает модуль с именем <code>m</code>. Для отдельной функции тоже можно выбрать имя через <code>from math import ceil as up</code>. В длинном файле запись <code>math.floor()</code> сразу подсказывает, откуда взялась функция.",
    more="Свой модуль тоже можно импортировать. Если рядом с <code>main.py</code> лежит <code>books.py</code> с функцией <code>boxes()</code>, то в <code>main.py</code> можно написать <code>from books import boxes</code>. Расширение <code>.py</code> в импорте опускают.",
    walk="Импорт даёт имя floor отдельно от math. Оба вычисления получают число 2.4. floor возвращает 2, а ceil — 3.",
    trace='''import math
from math import floor

weight = 2.4
lower = floor(weight)
upper = math.ceil(weight)
print(lower)
print(upper)''',
    depth="При первом импорте Python выполняет верхнеуровневый код модуля. Поэтому примеры с печатью обычно помещают под if __name__ == '__main__':. У файла, запущенного напрямую, специальное имя __name__ равно '__main__'. У импортированного файла оно обычно совпадает с именем модуля.",
    trap="Назвав свой файл math.py, ты рискуешь подключить его вместо стандартного модуля. Выбирай имена, которые описывают задачу программы, например packing.py.",
    experiment="Замени import math на import math as numbers. Обнови обращение к ceil. Проверь, изменятся ли результаты.",
    task='''import math as m
from math import floor

pages = 19
print(m.ceil(pages / 5))
print(floor(pages / 5))''',
    why="19 / 5 даёт 3.8. ceil округляет вверх до 4, floor округляет вниз до 3.",
    ask="Какие два имени создали строки импорта и к каким объектам они дают доступ?",
    model="Имя m даёт доступ к модулю math, а floor сразу указывает на функцию из этого модуля. Поэтому первый вызов начинается с m., а второй — с floor.",
    hints=["Вычисли pages / 5 один раз для обеих строк.", "В первом вызове округление вверх, во втором — вниз."],
    bridge="Код подготовки данных может импортировать одну и ту же функцию и для обучения, и для запуска модели. Формат вычислений задаётся в одном месте.",
    source=("Harvard CS50P · Собственные модули", "https://cs50.harvard.edu/python/notes/4/#making-your-own-libraries", "Как импортировать функции из соседнего файла и выделить код, выполняемый при прямом запуске."),
    review=[
        *(f"import math\nprint(math.ceil({n} / 4))" for n in (9, 8, 0)),
        *(f"from math import floor\nprint(floor({n} / 2))" for n in (-3, 5)),
        "import math as m\nprint(m.ceil(-0.2))",
        "from math import ceil as up\nprint(up(2.0))",
    ],
    items=[
        task(
            "Шкафчики",
            "Импортируй модуль math. Напиши lockers(items, capacity), которая через math.ceil возвращает число шкафчиков для items предметов. В один шкафчик входит capacity предметов. Для 0 предметов верни 0. Все входы целые от 0 до 1000, capacity больше 0.",
            '''import math


def lockers(items, capacity):
    return math.ceil(items / capacity)''',
            test_pairs((9, 4), (8, 4), (1, 10), (0, 3), (1000, 1)),
            "Сначала найди частное. Каждый непустой остаток требует ещё одного шкафчика.",
            "import math\n\ndef lockers(items, capacity):\n    return math.ceil(…)",
            suffix="print(lockers(first, second))",
            require="lockers",
        ),
        task(
            "Границы температуры",
            "Импортируй floor и ceil из math через from. Напиши bounds(value), которая возвращает округлённые вниз и вверх числа в виде кортежа. value — конечное целое или дробное число. Для целого значения обе границы совпадают.",
            '''from math import floor, ceil


def bounds(value):
    return floor(value), ceil(value)''',
            assignments("value", [2.4, -2.4, 0, 8, -0.5, 0.5]),
            "floor округляет к меньшему целому, в том числе для отрицательных значений.",
            "from math import …\n\ndef bounds(value):\n    return …, …",
            suffix="print(bounds(value))",
            require="bounds",
        ),
        task(
            "Медиана времени",
            "Из модуля statistics импортируй median через from и напиши typical(times). Для непустого списка целых времён верни statistics.median(times), вызвав её по импортированному имени median. Центральный элемент берётся из отсортированных данных, при двух центральных берётся среднее. Для пустого списка верни None.",
            '''from statistics import median


def typical(times):
    if not times:
        return None
    return median(times)''',
            assignments("times", [[30, 2, 10], [10, 5], [], [0], [100, 1, 1, 3]]),
            "median не принимает пустую выборку. Обработай этот случай до вызова.",
            "from statistics import …\n\ndef typical(times):\n    if not times:\n        return …\n    return …",
            suffix="print(typical(times))",
            require="typical",
        ),
        task(
            "Два инструмента из библиотеки",
            "Импортируй math под именем m, а median из statistics под именем middle. Определи rounded_typical(times). Для непустого списка целых верни медиану, округлённую вверх до целого методом m.ceil. Для пустого списка верни None.",
            '''import math as m
from statistics import median as middle


def rounded_typical(times):
    if not times:
        return None
    return m.ceil(middle(times))''',
            assignments("times", [[3, 1, 6, 2], [-3, -4], [], [8], [0, 0, 8], [-1, 0]]),
            "В выражении сначала вычисли медиану, а затем передай её функции округления.",
            "import math as m\nfrom statistics import median as middle\n\ndef rounded_typical(times):\n    if not times:\n        return None\n    return m.ceil(…)",
            suffix="print(rounded_typical(times))",
            require="rounded_typical",
        ),
    ],
    debug=[
        task(
            "Отладка · Имя потерялось после импорта",
            "Исправь функцию up_all(values), которая округляет каждое число вверх и возвращает список в прежнем порядке. Сохрани выбранную форму импорта. Для пустого списка верни пустой список.",
            '''import math as m


def up_all(values):
    return [m.ceil(value) for value in values]''',
            assignments("values", [[1.1, 1], [], [-1.1, -2], [0, 0.25], [5.9, -5.9, 4.1]]),
            "Прочитай имя справа от as. Именно оно появилось в программе.",
            "import math as m\n\ndef up_all(values):\n    return [… for value in values]",
            suffix="print(up_all(values))",
            starter='''import math as m


def up_all(values):
    return [math.ceil(value) for value in values]''',
            require="up_all",
        ),
    ],
)


lesson(
    69,
    title="Внедрение зависимостей",
    goal="Передавай модели, хранилища и другие зависимости снаружи, чтобы их было легко заменить",
    head="Кто выбирает модель?",
    idea="Часть приложения отвечает на запрос пользователя. Чтобы получить прогноз, ей нужна модель. Эту модель можно выбрать в коде сборки и передать при создании обработчика.",
    intro="Класс <code>Service</code> получает модель в <code>__init__()</code>. Для работы ему нужен её метод <code>predict()</code>. Код сборки передаёт объект <code>EchoModel()</code>.",
    code='''class Service:
    def __init__(self, model):
        self.model = model

    def answer(self, text):
        return self.model.predict(text.strip())


class EchoModel:
    def predict(self, text):
        return "Эхо: " + text


service = Service(EchoModel())
print(service.answer("  привет  "))''',
    sub="Зависимость становится явной",
    explain="Если бы <code>Service</code> сам создавал <code>EchoModel()</code> внутри конструктора, выбрать другую модель пришлось бы через изменение сервиса. С параметром <code>model</code> выбор происходит при сборке.",
    more="Такой способ передачи называют внедрением зависимостей. Зависимостью может быть объект или функция. Чтобы передать функцию, напиши её имя без скобок, например <code>Reporter(print)</code>. Скобки означали бы вызов прямо сейчас.",
    walk="В первом Reporter сохранена функция print, поэтому report печатает 3. Во втором сохранён метод messages.append, и report добавляет 2 в список. Ни один Reporter не решает сам, куда отправить результат.",
    trace='''class Reporter:
    def __init__(self, write):
        self.write = write

    def report(self, text):
        self.write(len(text))


messages = []
Reporter(print).report("abc")
Reporter(messages.append).report("hi")
print(messages)''',
    depth="Тестовая замена может вернуть предсказуемый результат или сохранить историю вызовов. Она должна соблюдать тот же контракт, который сервис ожидает от настоящей зависимости.",
    trap="Две зависимости с одинаковым методом могут ожидать разные входы. Зафиксируй договорённость, например predict(text) принимает очищенную строку и возвращает метку.",
    experiment="В примере Service создай класс LengthModel с predict, возвращающим str(len(text)). Собери второй сервис и передай ему ту же строку. Сравни ответы.",
    task='''class Counter:
    def read(self):
        return 2


class Demo:
    def read(self):
        return 12


class Meter:
    def __init__(self, source):
        self.source = source

    def value(self):
        return self.source.read() + 1


print(Meter(Counter()).value())
print(Meter(Demo()).value())''',
    why="Первый Meter читает 2 из Counter и прибавляет 1. Второй читает 12 из Demo и тоже прибавляет 1.",
    ask="Где выбирается реализация read() для двух экземпляров Meter?",
    model="В строках с вызовами Meter(Counter()) и Meter(Demo()). Конструктор сохраняет полученный объект, а value вызывает read у этого объекта.",
    hints=["Следи, какой source сохранил каждый Meter.", "В обоих вызовах value прибавляет 1 к результату read."],
    bridge="Сервис можно проверить с моделью-заглушкой, а при развёртывании передать настоящий клиент API. Проверка очистки текста при этом работает в памяти.",
    source=("MIT 6.102 · Интерфейсы и реализации", "https://web.mit.edu/6.102/www/sp25/classes/08-interfaces-subtyping/#summary", "Почему вызывающему коду полезно зависеть от контракта операций и как это позволяет менять реализацию."),
    review=[
        *(f'''class Source:
    def read(self):
        return {n}

class Reader:
    def __init__(self, source):
        self.source = source

    def read(self):
        return self.source.read() + 2

print(Reader(Source()).read())''' for n in (5, 0, -2)),
        *(f'''def send(write, text):
    write(len(text))

messages = []
send(messages.append, {s!r})
print(messages)''' for s in ("hi", "", "a b")),
        '''class Echo:
    def predict(self, text):
        return text + text

def run(model):
    return model.predict("a")

print(run(Echo()))''',
    ],
    items=[
        task(
            "Сервис с переданной моделью",
            "Создай класс Predictor. Конструктор принимает объект model. Метод predict_line(line) возвращает результат model.predict(line.strip()). Если после strip строка пустая, всё равно вызови модель. Проверка создаст два экземпляра Predictor с разными моделями.",
            '''class Predictor:
    def __init__(self, model):
        self.model = model

    def predict_line(self, line):
        return self.model.predict(line.strip())''',
            assignments("line", ["  ab ", " test", "", "\t\n", "  а б  "]),
            "Сохрани model на экземпляре, чтобы метод мог обратиться к ней позже.",
            "class Predictor:\n    def __init__(self, model):\n        self.model = …\n\n    def predict_line(self, line):\n        return …",
            suffix='''class Count:
    def predict(self, text):
        return len(text)

class Echo:
    def predict(self, text):
        return "(" + text + ")"

first = Predictor(Count())
second = Predictor(Echo())
print(first.predict_line(line))
print(second.predict_line(line))''',
            require="Predictor",
        ),
        task(
            "Журнал для уведомлений",
            "Напиши класс Announcer(target). Метод announce(text) отправляет в target.send очищенную по краям строку, если она непустая. Повторы отправляются. Проверка создаст два получателя с методом send и вызовет announce для каждого.",
            '''class Announcer:
    def __init__(self, target):
        self.target = target

    def announce(self, text):
        cleaned = text.strip()
        if cleaned:
            self.target.send(cleaned)''',
            assignments("texts", [[" a", " b "], [], [" ", "x", " "], ["a", "a"], ["\t", "да\n"]]),
            "Сначала очисти строку, затем проверь результат.",
            "class Announcer:\n    def __init__(self, target):\n        …\n\n    def announce(self, text):\n        cleaned = …\n        if …:\n            self.target.send(…)",
            suffix='''class Inbox:
    def __init__(self):
        self.messages = []

    def send(self, message):
        self.messages.append(message)

first, second = Inbox(), Inbox()
main, single = Announcer(first), Announcer(second)
for text in texts:
    main.announce(text)
single.announce(" demo ")
print(first.messages)
print(second.messages)''',
            require="Announcer",
        ),
        task(
            "Передай функцию обработки",
            "Напиши преобразователь transform_all(values, transform). Он возвращает новый список, вызвав переданную функцию transform для каждого элемента. Исходный список не меняется. Для пустого списка вызовов нет. Проверка передаст две разные функции.",
            '''def transform_all(values, transform):
    return [transform(value) for value in values]''',
            assignments("values", [[1, 3], [], [-2, 0, 2], [100], [3, 3, 3]]),
            "Внутри transform_all имя transform указывает на функцию, переданную вызывающим кодом.",
            "def transform_all(values, transform):\n    result = []\n    for value in values:\n        result.append(…)\n    return result",
            suffix='''def plus_two(n):
    return n + 2

print(transform_all(values, plus_two))
print(transform_all(values, str))
print(values)''',
            require="transform_all",
        ),
        task(
            "Модель и отправка результата",
            "Определи класс LabelJob(model, target). Метод run(text) вызывает model.predict(text) один раз и передаёт результат в target.send, после чего возвращает тот же результат. Сохрани text без изменений. Модель может вернуть любую строку, в том числе пустую.",
            '''class LabelJob:
    def __init__(self, model, target):
        self.model = model
        self.target = target

    def run(self, text):
        label = self.model.predict(text)
        self.target.send(label)
        return label''',
            [f"texts, labels = {pair!r}" for pair in (
                (["hi", "bye"], ["hello", "goodbye"]),
                ([" x "], [" tag "]),
                (["", ""], ["one", "two"]),
                (["сигнал"], [""]),
                (["повтор", "повтор", "повтор"], ["A", "B", "A"]),
            )],
            "Одна зависимость вычисляет метку, вторая получает готовую метку.",
            "class LabelJob:\n    def __init__(self, model, target):\n        …\n\n    def run(self, text):\n        label = …\n        self.target.send(…)\n        return …",
            suffix='''class Scripted:
    def __init__(self, labels):
        self.labels = labels
        self.calls = []

    def predict(self, text):
        self.calls.append(text)
        return self.labels[len(self.calls) - 1]

class Inbox:
    def __init__(self):
        self.items = []

    def send(self, label):
        self.items.append(label)

model, target = Scripted(labels), Inbox()
job = LabelJob(model, target)
print([job.run(text) for text in texts])
print(target.items)
print(model.calls)''',
            require="LabelJob",
        ),
    ],
    debug=[
        task(
            "Отладка · Подмену проигнорировали",
            "Исправь TextService(model). Метод run(text) должен вернуть результат predict(text) того объекта model, который передали в конструктор. Класс Demo и сам параметр model уже есть.",
            '''class Demo:
    def predict(self, text):
        return "demo"


class TextService:
    def __init__(self, model):
        self.model = model

    def run(self, text):
        return self.model.predict(text)''',
            assignments("text", ["hello", "", "a b", " А ", "0"]),
            "Посмотри, какой объект попадает в self.model.",
            "class TextService:\n    def __init__(self, model):\n        self.model = …\n    …",
            suffix='''class Exact:
    def predict(self, text):
        return "[" + text + "]"

print(TextService(Exact()).run(text))
print(TextService(Demo()).run(text))''',
            starter='''class Demo:
    def predict(self, text):
        return "demo"


class TextService:
    def __init__(self, model):
        self.model = Demo()

    def run(self, text):
        return self.model.predict(text)''',
            require="TextService,Demo",
        ),
    ],
)


def run_assertion(call):
    return f'''try:
    {call}
except AssertionError:
    print("FAIL")
else:
    print("OK")'''


lesson(
    70,
    title="Тесты и assert",
    goal="Проверяй обычные и граничные случаи автоматически",
    head="Как убедиться, что тест обнаруживает сбой?",
    idea="Если скидка действует при сумме от 100 включительно, случай 120 не отличит >= от >. Для проверки границы нужны 99, 100 и 101.",
    intro="<code>assert условие</code> проверяет, что условие истинно. При ложном условии Python поднимает <code>AssertionError</code>. Если все проверки прошли, выполнение продолжается.",
    code='''def free_delivery(total):
    return total >= 100


assert free_delivery(99) is False
assert free_delivery(100) is True
assert free_delivery(101) is True
print("Тесты прошли")''',
    sub="Сначала ожидаемый результат",
    explain="Начни с правила в задании. Из него определи ожидаемый ответ, вызови функцию и сравни фактический результат с ожидаемым. В записи <code>assert actual == expected, 'проверка границы'</code> текст после запятой появится в сообщении об ошибке.",
    more="Юнит-тест проверяет отдельную часть, например функцию или класс с тестовым источником данных. Проверь обычный вход, границы условий и пустой набор, если он предусмотрен контрактом.",
    walk="Тест запускает broken с граничным значением 100. broken возвращает False, а assert требует True. Обработчик except печатает FAIL, если возникла AssertionError. Ветка else выполнится, если блок try завершился без исключений.",
    trace='''def broken(total):
    return total > 100


def test_boundary(implementation):
    assert implementation(100) is True


try:
    test_boundary(broken)
except AssertionError:
    print("FAIL")
else:
    print("OK")''',
    depth="В режиме оптимизации Python пропускает assert. Для проверки пользовательского ввода пиши явное условие и поднимай подходящее исключение, например ValueError. В тестах assert удобно сравнивает ожидаемое поведение с фактическим.",
    trap="Запись assert actual, expected проверяет только истинность actual. Запятая задаёт сообщение на случай ошибки, поэтому сравнение actual == expected нужно написать явно.",
    experiment="Измени в broken знак > на >= и повтори запуск. Потом верни >, но проверь 101 вместо 100. В каком из запусков тест пропустил ошибку?",
    task='''def limit(n):
    return min(n, 5)


for value, expected in [(4, 4), (7, 7)]:
    try:
        assert limit(value) == expected
    except AssertionError:
        print("FAIL")
    else:
        print("OK")''',
    why="Для 4 функция возвращает 4. Для 7 функция возвращает 5, хотя тестовый случай ожидал 7. Условие второго assert ложно.",
    ask="Контракт требует ограничивать числа сверху числом 5. Исправить нужно функцию или один из ожидаемых результатов?",
    model="Ожидаемый результат для входа 7 должен быть 5. Он выводится из контракта, а функция уже возвращает 5.",
    hints=["Вычисли min(value, 5) для каждой пары.", "OK печатается, когда вычисленное число совпало со вторым числом пары."],
    bridge="Тесты приложения могут проверить обработку пустого запроса, формат ответа и передачу текста подставной модели. Для этого не нужно получать живой ответ модели.",
    source=("Harvard CS50P · Проверки assert", "https://cs50.harvard.edu/python/notes/5/#assert", "Как перейти от ручного сравнения к проверкам assert и увидеть, какая проверка упала."),
    review=[
        *(f'''try:
    assert {actual} == {expected}
except AssertionError:
    print("FAIL")
else:
    print("OK")''' for actual, expected in ((2, 2), (0, 0), (3, 5))),
        *(f'''def included(value):
    return value >= 3

try:
    assert included({value}) == {expected}
except AssertionError:
    print("FAIL")
else:
    print("OK")''' for value, expected in ((2, False), (3, True), (2, True))),
        '''try:
    assert "abc", "xyz"
except AssertionError:
    print("FAIL")
else:
    print("OK")''',
    ],
    items=[
        task(
            "Найди ошибку у порога",
            "Напиши test_admit(admit) с assert. По контракту функция admit(age) возвращает True для целого возраста от 18 включительно, иначе False. Проверь возраста 17, 18 и 19. Проверка передаст разные реализации и сама выведет OK или FAIL. Тест не печатает.",
            '''def test_admit(admit):
    assert admit(17) is False
    assert admit(18) is True
    assert admit(19) is True''',
            [f"def candidate(age):\n    return {expr}" for expr in ("age >= 18", "age > 18", "age > 16", "age == 18", "False", "18 <= age")],
            "Выведи ожидаемый ответ для каждого возраста из контракта, затем сравни с вызовом admit.",
            "def test_admit(admit):\n    assert admit(17) is …\n    assert admit(18) is …\n    assert admit(19) is …",
            suffix=run_assertion("test_admit(candidate)"),
            require="test_admit",
        ),
        task(
            "Сбалансированная проверка очистки",
            "Напиши test_clean(clean). clean(text) должна удалить пробельные символы только по краям. Через assert проверь пустую строку и строки ' ', ' abc ' и 'a b'. Тест не печатает.",
            '''def test_clean(clean):
    assert clean("") == ""
    assert clean(" ") == ""
    assert clean(" abc ") == "abc"
    assert clean("a b") == "a b"''',
            [f"def candidate(text):\n    return {expr}" for expr in (
                "text.strip()", "text.lstrip()", "text.replace(' ', '')", "'empty' if not text else text.strip()", "'space' if text == ' ' else text.strip()", "text.rstrip()",
            )],
            "Строка, которая содержит пробел между буквами, проверяет сохранение середины.",
            'def test_clean(clean):\n    assert clean("") == …\n    assert clean(" ") == …\n    assert clean(" abc ") == …\n    assert clean("a b") == …',
            suffix=run_assertion("test_clean(candidate)"),
            require="test_clean",
        ),
        task(
            "Проверь, что функция сообщает об ошибке",
            "Напиши test_invalid(parse). По контракту parse должна поднять ValueError для пустой строки. Вызови её с пустой строкой и перехвати ValueError. Если функция вернула любое значение, подними AssertionError с помощью assert False. Тестовая среда передаст несколько реализаций.",
            '''def test_invalid(parse):
    try:
        parse("")
    except ValueError:
        return
    assert False, "Пустая строка должна вызвать ValueError"''',
            [f"def candidate(text):\n    {body}" for body in (
                "return int(text)", "return int(text or '0')", "return None",
                "if text == '':\n        raise ValueError('нет текста')\n    return int(text)",
                "return 7 if text == '' else int(text)",
            )],
            "Если ValueError перехвачен, тест успешен и можно выйти из функции. Обычный возврат parse — повод провалить тест.",
            'def test_invalid(parse):\n    try:\n        parse(…)\n    except ValueError:\n        return\n    assert …',
            suffix=run_assertion("test_invalid(candidate)"),
            require="test_invalid",
        ),
        task(
            "Тест класса с зависимостью",
            "Напиши test_service(Service). Класс передаётся параметром. Его конструктор принимает модель с методом predict(text), а run(text) должен удалить крайние пробелы, один раз вызвать predict и вернуть её результат. В тесте передай модель Recorder. Её метод predict добавляет переданный текст в список calls и возвращает 'TEST'. Вызови run(' hi '). Через assert проверь, что модель получила ровно ['hi'] и сервис вернул 'TEST'. Функция ничего не печатает.",
            '''def test_service(Service):
    class Recorder:
        def __init__(self):
            self.calls = []

        def predict(self, text):
            self.calls.append(text)
            return "TEST"

    model = Recorder()
    service = Service(model)
    result = service.run(" hi ")
    assert model.calls == ["hi"]
    assert result == "TEST"''',
            [f'''class Candidate:
    def __init__(self, model):
        self.model = model

    def run(self, text):
        {body}'''
             for body in (
                 "return self.model.predict(text.strip())",
                 "return self.model.predict(text)",
                 "self.model.predict(text.strip())\n        return None",
                 "self.model.predict(text.strip())\n        return self.model.predict(text.strip())",
                 "return 'TEST'",
                 "cleaned = text.strip()\n        return self.model.predict(cleaned)",
             )],
            "Тестовый объект должен хранить вызовы и возвращать оговорённую заглушку, даже если получит неправильный текст.",
            "def test_service(Service):\n    class Recorder:\n        …\n    model = Recorder()\n    result = Service(model).run(…)\n    assert model.calls == …\n    assert result == …",
            suffix=run_assertion("test_service(Candidate)"),
            require="test_service",
        ),
    ],
    debug=[
        task(
            "Отладка · Проверка пропускает ошибку",
            "Исправь test_discount(discount). Правильная функция возвращает скидку 10 для суммы 100 и скидку 0 для суммы 99. Тест должен требовать оба результата через assert. Проверка передаст корректные и ошибочные реализации.",
            '''def test_discount(discount):
    assert discount(100) == 10
    assert discount(99) == 0''',
            [f"def candidate(total):\n    return {expr}" for expr in (
                "10 if total >= 100 else 0", "11 if total >= 100 else 0",
                "10 if total >= 99 else 0", "10 if total > 100 else 0", "10 if total == 100 else 0",
            )],
            "В первом assert часть после запятой стала сообщением, а не ожидаемым значением.",
            "def test_discount(discount):\n    assert discount(100) == …\n    assert discount(99) == …",
            suffix=run_assertion("test_discount(candidate)"),
            starter='''def test_discount(discount):
    assert discount(100), 10
    assert discount(99) == 0''',
            require="test_discount",
        ),
    ],
)


lesson(
    71,
    title="Рефакторинг и архитектура",
    goal="Раздели программу на части с понятными обязанностями и проверь прежнее поведение",
    head="Как изменить устройство программы безопасно?",
    idea="Рефакторинг меняет внутреннее устройство кода при сохранении его наблюдаемого поведения. Начни с одного изменения и проверь его тестами, прежде чем продолжать.",
    intro="Сервис назначает категорию заявке. Функция <code>category()</code> выбирает категорию, а <code>display()</code> отвечает за текст для человека. Вычисленную категорию потом можно взять для другого интерфейса.",
    code='''def category(text):
    if "ошибка" in text.lower():
        return "сбой"
    return "общее"


def display(text):
    return "Категория: " + category(text)


print(display("Ошибка при входе"))
print(category("График работы"))''',
    sub="Слои и направление вызовов",
    explain="На границе обработчик <code>handle(request, model)</code> извлекает текст из словаря и собирает ответ. Логика <code>classify(text, model)</code> выбирает, использовать ли модель. Модель вычисляет метку для одной строки и не знает о словарях запросов.",
    more="Начни с проверки существующего результата, затем выдели функцию вычисления и вызови её из прежней точки входа. Прогони те же проверки, включая пустой запрос. Разделить функции можно в одном файле, а когда группы функций выросли — вынести в модули.",
    walk="handle берёт поле text и передаёт его в classify. В первом вызове classify очищает строку и вызывает модель. Во втором после очистки строка пуста, и classify возвращает метку «пусто» сама.",
    trace='''class DemoModel:
    def predict(self, text):
        return "длинный" if len(text) > 3 else "короткий"


def classify(text, model):
    cleaned = text.strip()
    if not cleaned:
        return "пусто"
    return model.predict(cleaned)


def handle(request, model):
    return {"label": classify(request["text"], model)}


model = DemoModel()
print(handle({"text": " слово "}, model))
print(handle({"text": " "}, model))''',
    depth="Разделение полезно, когда части меняются по разным причинам. Новый формат ответа затрагивает handle, новое правило обработки пустого текста — classify, новый способ прогноза — реализацию predict.",
    trap="Если логика классификации импортирует обработчик, а обработчик импортирует логику, модули могут захотеть загрузить друг друга одновременно. Пусть обработчик вызывает логику, а логика использует модель через переданный ей объект.",
    experiment="Поменяй формат handle на {'result': …}. Проверь, что вывод обработчика меняется, а classify('слово', model) возвращает ту же метку.",
    task='''def kind(text):
    if not text.strip():
        return "empty"
    return "text"


def view(text):
    return "kind=" + kind(text)


print(kind("  "))
print(view("  hi "))''',
    why="Пробельная строка после strip пуста, поэтому kind возвращает empty. Для непустой строки kind возвращает text, и view добавляет префикс kind=.",
    ask="Как сохранить правила kind и одновременно начать отдавать словарь для интерфейса?",
    model="Вызвать kind из функции сборки ответа и положить результат в словарь. Правила определения категории останутся в kind.",
    hints=["В обоих вызовах сначала определяется категория.", "Только view добавляет текст kind=."],
    bridge="В сервисе машинного обучения отдельные части могут проверять запрос, вызывать модель и собирать ответ. В проекте ты проверишь эту схему с моделью на словарных правилах.",
    source=("MIT 6.813 · Модель и интерфейс", "https://web.mit.edu/6.813/www/sp18/classes/05-ui-sw-arch/#model-view", "Почему полезно держать данные и правила отдельно от интерфейса, который их показывает."),
    review=[
        *(f'''def level(score):
    return "high" if score > 5 else "low"

def render(score):
    return "level=" + level(score)

print(render({score}))''' for score in (0, 5, 6)),
        *(f'''def clean(text):
    return text.strip()

def handle(request):
    return {{"size": len(clean(request["text"]))}}

print(handle({{"text": {s!r}}})["size"])''' for s in (" abc ", "", " a b  ")),
        '''class Demo:
    def predict(self, text):
        return "A"

def handle(text, model):
    return model.predict(text) if text else "empty"

print(handle("", Demo()))''',
    ],
    items=[
        task(
            "Два способа взять сумму",
            "Раздели расчёт и форматирование. Определи subtotal(prices), возвращающую сумму целых цен, и receipt(prices), возвращающую строку «Итого: N». receipt вызывает subtotal. Для пустого списка сумма 0. Обе функции оставляют список прежним и ничего не печатают.",
            '''def subtotal(prices):
    return sum(prices)


def receipt(prices):
    return f"Итого: {subtotal(prices)}"''',
            assignments("prices", [[10, 5], [], [0], [1, 8, 2], [1000, 1000]]),
            "Сначала реализуй вычисление числа, затем используй число при форматировании.",
            "def subtotal(prices):\n    return …\n\ndef receipt(prices):\n    return f\"Итого: {…}\"",
            suffix="print(subtotal(prices))\nprint(receipt(prices))\nprint(prices)",
            require="subtotal,receipt",
        ),
        task(
            "Сборка интерфейса для среднего",
            "Определи average(scores), возвращающую среднее арифметическое непустого списка целых. Для пустого списка верни None. Определи summary(request), принимающую словарь с полем scores и возвращающую новый словарь только с ключом average, где значение — результат average. Входные данные не изменяй.",
            '''def average(scores):
    if not scores:
        return None
    return sum(scores) / len(scores)


def summary(request):
    return {"average": average(request["scores"])}''',
            assignments("request", [
                {"scores": [2, 7]}, {"scores": []}, {"scores": [0]},
                {"scores": [-2, 2], "source": "demo"}, {"scores": [10, 20, 40, 50]},
            ]),
            "Математическое правило не требует словаря запроса. Используй словарь только при сборке.",
            'def average(scores):\n    …\n\ndef summary(request):\n    return {"average": …}',
            suffix='print(average(request["scores"]))\nprint(summary(request))\nprint(request)',
            require="average,summary",
        ),
        task(
            "Пустой текст и модель",
            "Напиши classify(text, model). Сними пробельные символы по краям. Для пустого результата верни строку empty без вызова модели, иначе верни результат model.predict(cleaned). Проверка покажет метку и аргументы всех вызовов.",
            '''def classify(text, model):
    cleaned = text.strip()
    if not cleaned:
        return "empty"
    return model.predict(cleaned)''',
            assignments("text", ["свет", "", "  ab ", "\t\n", "а б"]),
            "Сделай ранний возврат после очистки, если данных для модели нет.",
            'def classify(text, model):\n    cleaned = …\n    if …:\n        return "empty"\n    return …',
            suffix='''class Recorder:
    def __init__(self):
        self.calls = []

    def predict(self, text):
        self.calls.append(text)
        return "label:" + text

model = Recorder()
print(classify(text, model))
print(model.calls)''',
            require="classify",
        ),
        task(
            "Новая граница сервиса",
            "Определи headline(text, model) и handle_request(request, model). headline очищает текст через strip, для пустого возвращает «Без заголовка» без обращения к модели, иначе возвращает model.predict. Обработчик берёт строку из поля text (по умолчанию пустую, если поля нет), вызывает headline и возвращает словарь с единственным ключом title. Входной словарь не меняется.",
            '''def headline(text, model):
    cleaned = text.strip()
    if not cleaned:
        return "Без заголовка"
    return model.predict(cleaned)


def handle_request(request, model):
    text = request.get("text", "")
    return {"title": headline(text, model)}''',
            assignments("request", [{}, {"text": " "}, {"text": " news "}, {"text": "текст", "id": 8}, {"text": "x y"}]),
            "Значение поля по умолчанию берётся в обработчике. Сборку заголовка передай отдельной функции.",
            'def headline(text, model):\n    …\n\ndef handle_request(request, model):\n    text = request.get(…)\n    return {"title": …}',
            suffix='''class Demo:
    def __init__(self):
        self.calls = []

    def predict(self, text):
        self.calls.append(text)
        return text.upper()

model = Demo()
print(handle_request(request, model))
print(model.calls)
print(headline(" проба ", model))
print(request)''',
            require="headline,handle_request",
        ),
    ],
    debug=[
        task(
            "Отладка · После переноса сломался формат",
            "В старом коде render(frames, seconds) возвращала строку «N fps», где N — целое частное frames // seconds. После рефакторинга render должна сохранить этот формат, а fps(frames, seconds) — возвращать число. frames — неотрицательное целое, seconds — положительное целое. Исправь перепутанные обязанности.",
            '''def fps(frames, seconds):
    return frames // seconds


def render(frames, seconds):
    return f"{fps(frames, seconds)} fps"''',
            test_pairs((100, 4), (0, 5), (3, 5), (29, 2), (48, 1)),
            "Проследи, где число превращается в строку. Вызов fps используют и для вычислений.",
            'def fps(frames, seconds):\n    return …\n\ndef render(frames, seconds):\n    return f"{…} fps"',
            suffix="print(fps(first, second) * 2)\nprint(render(first, second))",
            starter='''def fps(frames, seconds):
    return f"{frames // seconds} fps"


def render(frames, seconds):
    return f"{fps(frames, seconds)} fps"''',
            require="fps,render",
        ),
    ],
)


rule_model = '''class RuleModel:
    def predict(self, text):
        words = text.split()
        if "ошибка" in words:
            return "problem"
        if "оплата" in words:
            return "billing"
        return "general"'''

text_service = '''class TicketService:
    def __init__(self, model):
        self.model = model

    def classify(self, text):
        cleaned = text.strip().lower()
        if not cleaned:
            return "empty"
        return self.model.predict(cleaned)'''

model_recorder = '''class Recorder:
    def __init__(self):
        self.calls = []

    def predict(self, text):
        self.calls.append(text)
        return "demo:" + text'''

project(
    71,
    task(
        "Сервис распределения заявок",
        "Этап 1 · Напиши простую модель-заглушку. Класс RuleModel без параметров конструктора имеет метод predict(text). На вход подаётся строка в нижнем регистре. Раздели её на слова методом split(). Если есть слово «ошибка», верни problem. Иначе, если есть «оплата», верни billing. Для всех остальных строк, включая пустую, верни general. Знаки препинания остаются частью слова. Проверка вызовет predict несколько раз.",
        rule_model,
        assignments("texts", [
            ["ошибка входа", "вопрос об оплате", "оплата"], ["подскажите график", ""],
            ["оплата ошибка", "ошибка оплата"], ["оплата\tкартой", "ошибка?"],
            ["безошибочный", " ошибка ", "оплаты"], ["оплата оплата", "всё хорошо"],
        ]),
        "Разбей текст на слова и проверь через in, есть ли нужное слово в списке.",
        'class RuleModel:\n    def predict(self, text):\n        words = text.split()\n        if "ошибка" in words:\n            return …\n        if …:\n            return …\n        return …',
        suffix="model = RuleModel()\nprint([model.predict(text) for text in texts])",
        require="RuleModel",
    ),
    task(
        "Контракт · Обработчик текста",
        "Этап 2 · Определи TicketService(model) с методом classify(text). Убери крайние пробельные символы и переведи текст в нижний регистр. Если очищенный текст пуст, верни empty и пропусти вызов модели. Иначе один раз вызови model.predict с очищенным текстом и верни метку. Проверка передаст тестовую модель и покажет, какие строки она получила.",
        text_service,
        assignments("texts", [
            [" Ошибка ", "ОПЛАТА"], [""], [" \t\n", " Да "],
            ["График  работы", "График  работы"], ["", "  ", "\n"], ["А Б", "a B", ""],
        ]),
        "Передавай в predict результат очистки. Метод получает модель из self.",
        'class TicketService:\n    def __init__(self, model):\n        self.model = …\n\n    def classify(self, text):\n        cleaned = …\n        if …:\n            return "empty"\n        return …',
        suffix=model_recorder + "\nmodel = Recorder()\nservice = TicketService(model)\nprint([service.classify(text) for text in texts])\nprint(model.calls)",
        require="TicketService",
    ),
    task(
        "Сборка · Ответ для приложения",
        "Этап 3 · Сохрани класс TicketService из второго этапа и добавь к нему RuleModel из первого. Напиши handle(request, service). В request поле text — строка. Если поля нет, возьми пустую строку. Получи метку через service.classify и верни новый словарь с единственным ключом label и этой меткой. Проверка соберёт сервис с RuleModel и с тестовой заменой и вызовет handle для обоих вариантов. Входной словарь не меняй.",
        rule_model + "\n\n\n" + text_service + '''


def handle(request, service):
    return {"label": service.classify(request.get("text", ""))}''',
        assignments("requests", [
            [{"text": " Оплата "}, {"text": "Ошибка оплаты"}],
            [{"text": "Здравствуйте"}, {}],
            [{"text": " \t"}, {"text": "ОПЛАТА ошИБка", "id": 2}],
            [{"text": "ошибка!"}, {"text": ""}],
            [{"text": "оплата\tкартой"}, {"text": "Безошибочный"}],
            [{}, {"text": "  A  B  "}, {"text": "a"}],
        ]),
        "Передавай сервису строку из request. Выбор конкретной модели происходит до вызова handle.",
        'class RuleModel:\n    …\n\nclass TicketService:\n    …\n\ndef handle(request, service):\n    text = request.get(…)\n    return {"label": …}',
        suffix=model_recorder + '''
demo = Recorder()
rules = TicketService(RuleModel())
probe = TicketService(demo)
print([handle(request, rules) for request in requests])
print([handle(request, probe) for request in requests])
print(demo.calls)
print(requests)''',
        require="RuleModel,TicketService,handle",
    ),
)


exam(
    71,
    "Экзамен · ООП и архитектура",
    [
        task(
            "Независимые копилки",
            "Определи MoneyBox(total). Конструктор принимает неотрицательное целое и записывает его в атрибут total. Метод deposit(amount) увеличивает total, если amount — положительное целое, а при нуле или отрицательном числе поднимает ValueError, сохраняя прежний total. Все входные значения имеют тип int. Проверка попытается изменить две независимые копилки.",
            '''class MoneyBox:
    def __init__(self, total):
        self.total = total

    def deposit(self, amount):
        if amount <= 0:
            raise ValueError("Сумма должна быть положительной")
        self.total += amount''',
            [f"starts, changes = {case!r}" for case in (
                ((0, 7), (8, 3)), ((4, 3), (0, 8)), ((11, 0), (12, -1)),
                ((10, 4), (0, 0)), ((0, 0), (-9, 1)),
            )],
            "Проверь сумму до изменения состояния.",
            "class MoneyBox:\n    def __init__(self, total):\n        …\n\n    def deposit(self, amount):\n        if …:\n            raise ValueError(…)\n        self.total += …",
            suffix='''boxes = [MoneyBox(start) for start in starts]
for box, amount in zip(boxes, changes):
    try:
        box.deposit(amount)
    except ValueError:
        print("ERROR")
print([box.total for box in boxes])''',
            require="MoneyBox",
        ),
        task(
            "Равные пропуска",
            "Определи Pass(zone, number). Два пропуска равны, если у них совпадают строка zone и целое number. Метод __eq__ должен вернуть NotImplemented, если тип другого объекта отличается от типа текущего. Проверка сравнит объекты оператором == и напрямую проверит вызов __eq__ с числом.",
            '''class Pass:
    def __init__(self, zone, number):
        self.zone = zone
        self.number = number

    def __eq__(self, other):
        if type(other) is not type(self):
            return NotImplemented
        return self.zone == other.zone and self.number == other.number''',
            test_pairs((("A", 1), ("A", 1)), (("A", 1), ("B", 1)), (("B", 2), ("B", 1)), (("", 0), ("", 0)), (("а", -3), ("а", -2))),
            "Проверь, можно ли обращаться к полям other.",
            "class Pass:\n    def __init__(self, zone, number):\n        …\n\n    def __eq__(self, other):\n        if type(other) is not type(self):\n            return …\n        return …",
            suffix="a, b = Pass(*first), Pass(*second)\nprint(a == b)\nprint(a.__eq__(7) is NotImplemented)",
            require="Pass",
        ),
        task(
            "Бронирование с переданным тарифом",
            "Создай Booking(tariff). Тариф — объект с методом cost(hours), возвращающим стоимость в целых единицах. Метод quote(hours) принимает целое число, при отрицательном поднимает ValueError без вызова тарифа, иначе возвращает результат переданного тарифу запроса. Для нуля тоже делается ровно один вызов. Проверка использует разные тарифы.",
            '''class Booking:
    def __init__(self, tariff):
        self.tariff = tariff

    def quote(self, hours):
        if hours < 0:
            raise ValueError("Часы не могут быть отрицательными")
        return self.tariff.cost(hours)''',
            assignments("hours", [1, 0, -1, 10, 50]),
            "Храни тариф на экземпляре. Проверь вход до вызова cost.",
            "class Booking:\n    def __init__(self, tariff):\n        …\n\n    def quote(self, hours):\n        if …:\n            raise ValueError(…)\n        return …",
            suffix='''class Fixed:
    def __init__(self):
        self.calls = []

    def cost(self, hours):
        self.calls.append(hours)
        return 12

class Linear(Fixed):
    def cost(self, hours):
        self.calls.append(hours)
        return hours * 6

for tariff in [Fixed(), Linear()]:
    booking = Booking(tariff)
    try:
        print(booking.quote(hours))
    except ValueError:
        print("ERROR")
    print(tariff.calls)''',
            require="Booking",
        ),
        task(
            "Тест порога и пустых данных",
            "Определи test_select(select). Кандидат select(scores) получает список целых и должен вернуть список значений от 5 включительно в прежнем порядке, сохраняя повторы. Исходный список нельзя менять. Через assert проверь пустой список и вход [6, 5, 4, 6, 5], сравнивая возвращённый список с ожидаемым. После второго вызова проверь и сохранность исходного списка.",
            '''def test_select(select):
    assert select([]) == []
    scores = [6, 5, 4, 6, 5]
    assert select(scores) == [6, 5, 6, 5]
    assert scores == [6, 5, 4, 6, 5]''',
            [f"def candidate(scores):\n    {body}" for body in (
                "return [score for score in scores if score >= 5]",
                "return [score for score in scores if score > 5]",
                "return sorted(score for score in scores if score >= 5)",
                "return list(dict.fromkeys(score for score in scores if score >= 5))",
                "scores[:] = [score for score in scores if score >= 5]\n    return scores",
                "return [score for score in scores if score >= 5] if scores else None",
            )],
            "В смешанном списке важны граница, порядок и повторы. Проверка исходного списка требует отдельного assert.",
            "def test_select(select):\n    assert select([]) == …\n    scores = [6, 5, 4, 6, 5]\n    assert select(scores) == …\n    assert scores == …",
            suffix=run_assertion("test_select(candidate)"),
            require="test_select",
        ),
        task(
            "Интерфейс проверки адреса",
            "Определи check_address(text, validator) и check_request(request, validator). Первый принимает строку и объект с методом accepts(text), который возвращает bool. Сними крайние пробельные символы. Для пустой строки верни False без вызова accepts, для непустой верни результат одного вызова accepts. Вторая функция принимает словарь с полем address (строка, при отсутствии поля используй пустую строку). Она возвращает словарь с единственным ключом accepted и результатом check_address. Запрос не меняй.",
            '''def check_address(text, validator):
    cleaned = text.strip()
    if not cleaned:
        return False
    return validator.accepts(cleaned)


def check_request(request, validator):
    return {"accepted": check_address(request.get("address", ""), validator)}''',
            assignments("request", [
                {"address": "  a@example.org "}, {"address": " local "}, {"address": ""},
                {}, {"address": "\t", "name": "A"}, {"address": "Почта@example.org"},
            ]),
            "Вызов проверяющего объекта относится к обработке одного адреса, а чтение словаря и формат ответа — к обработке запроса.",
            'def check_address(text, validator):\n    …\n\ndef check_request(request, validator):\n    return {"accepted": …}',
            suffix='''class Check:
    def __init__(self):
        self.calls = []

    def accepts(self, text):
        self.calls.append(text)
        return "@" in text

validator = Check()
print(check_request(request, validator))
print(validator.calls)
print(check_address(" a@b ", validator))
print(request)''',
            require="check_address,check_request",
        ),
    ],
)
