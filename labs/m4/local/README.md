# PyLab · Модуль 4 · Локальный практикум

Ты работаешь в своём терминале с настоящими файлами, Python и Git. Комплект содержит синтетические данные. Выполняй команды из распакованного каталога. Путь может содержать пробелы.

## Подготовка

- **Windows.** Открой PowerShell и установи Ubuntu в WSL2 командой `wsl --install -d Ubuntu`. После установки и перезапуска, если он потребуется, открой Ubuntu. Сохрани комплект в домашний каталог Linux, например `~/pylab-m4`. Инструкция Microsoft помогает проверить версию WSL. [Установка WSL](https://learn.microsoft.com/windows/wsl/install)
- **Ubuntu / Debian и WSL Ubuntu.** Если инструментов ещё нет, выполни `sudo apt update`, затем `sudo apt install python3 python3-venv git bash`. Для остальных дистрибутивов установи эти пакеты штатным менеджером. Нужен Python 3.11 или новее.
- **macOS.** Открой Terminal. Установи Git из инструментов разработчика командой `xcode-select --install`, если он отсутствует. Для Python используй установщик Python.org. [Python для macOS](https://www.python.org/downloads/macos/)

Проверь инструменты и рабочую папку. Все команды с префиксом `bash` запускаются одинаково из Bash или Zsh.

```bash
pwd
python3 --version
git --version
bash --version
```

Нужен Git 2.28 или новее. Для обязательных задач достаточно стандартной библиотеки Python. Версия дополнительного инструмента Ruff закреплена в `booking/requirements-dev.lock`, его установка необязательна.

## A · Отчёт из журнала

В `logs/fixtures/service events.log` каждая непустая строка содержит дату, уровень и имя компонента, разделённые пробельными символами. Запусти ознакомительные команды и посмотри, почему путь к журналу заключён в кавычки.

```bash
head -n 3 "logs/fixtures/service events.log"
wc -l "logs/fixtures/service events.log"
```

1. Дополни `logs/report.sh`. Он принимает путь к одному файлу журнала. Учитывай только записи с уровнем `ERROR` во втором поле и группируй их по третьему полю. Выведи по строке `число компонент` с одним пробелом. Сначала идут большие счётчики, при равенстве — имена компонентов по алфавиту в порядке `LC_ALL=C`. Комплект использует имена ASCII. Пустой результат ничего не печатает и завершает работу с кодом 0.
2. Проверь отсутствующий путь и сгенерируй файл отчёта. Неверный путь должен дать код 2 и сообщение в stderr. Исходный журнал сохрани. На исходном журнале ожидаются строки `2 calendar` и `1 rooms`.
3. Объясни своими словами, чем перенаправление `>` отличается от конвейера `|`. Как проверить, что вторая команда конвейера получила только подходящие записи?

```bash
bash logs/report.sh "logs/fixtures/service events.log" > logs/summary.txt
cat logs/summary.txt
bash logs/report.sh "logs/fixtures/absent.log"
printf 'Код выхода: %s\n' "$?"
```

Подсказки. `awk` умеет выбрать строки по полю и вести счётчик. Для ручной проверки создай копию учебного журнала с одинаковыми счётчиками. Раздели обработку на выбор и подсчёт записей, затем сортировку по двум ключам через конвейер.

## B · Booking CLI и воспроизводимый запуск

1. Создай виртуальную среду и локальный репозиторий.

```bash
cd booking
python3 -m venv .venv
. .venv/bin/activate
python -m pip install --no-index -r requirements.lock
git init -b main
git config user.name "PyLab Student"
git config user.email "student@example.invalid"
mkdir -p data
python booking.py --db data/schedule.json list
```

2. Доработай функцию `reserve(bookings, room, start, end)` в `booking.py`. Пустые имена комнат и строки, состоящие только из пробельных символов, должны вызвать `ValueError`. Допустимый интервал удовлетворяет `0 <= start < end <= 1440`. У каждой брони полуоткрытый интервал `[start, end)`. Брони одной комнаты могут состыковываться, но не пересекаться. Брони разных комнат независимы. Добавляй словарь с полями `room`, `start` и `end` в список только после проверок. Используй готовую функцию `overlaps`.
3. Проверь несколько отдельных запусков. `list` выводит JSON-список, даже когда файла ещё нет. Успешный `add` сохраняет список и выводит его. Некорректный `add` сообщает об ошибке через stderr, возвращает код 2 и оставляет файл в прежнем состоянии.

```bash
python booking.py --db data/schedule.json add "Зал A" 60 90
python booking.py --db data/schedule.json add "Зал A" 90 120
python booking.py --db data/schedule.json add "Зал A" 70 100
python booking.py --db data/schedule.json list
```

Подсказки. Сравни комнаты до проверки пересечения. Попробуй повторить существующий интервал и забронировать те же минуты в другой комнате. После условий добавь запись методом `append`.

Для проверки IDE открой каталог `booking`, выбери интерпретатор `.venv/bin/python`, выставь текущую папку `booking` и аргументы `--db data/schedule.json list` для `booking.py`. При желании установи закреплённый Ruff в виртуальную среду командой `python -m pip install -r requirements-dev.lock`. Эта установка требует доступа к источнику пакетов. Запуск проверки стиля — `python -m ruff check booking.py`.

Проверь состав коммита, добавляя файлы по именам. В `README.md` укажи команду запуска и поведение при отказе. Запусти команды из каталога `booking`.

```bash
git add .gitignore README.md booking.py pyproject.toml requirements.lock requirements-dev.lock
git diff --cached
git commit -m "Добавить бронирование помещений"
git status
deactivate
cd ..
```

## C · Командный релиз через два клона

Из корня комплекта создай одноразовые лаборатории. `origin.git` — локальный bare-репозиторий, то есть репозиторий без рабочей папки. `alpha` и `beta` — настоящие независимые клоны, у каждого свой индекс и история ссылок.

```bash
python3 make-labs.py
git -C work/collab/alpha remote -v
git -C work/collab/beta status
```

1. В `work/collab/alpha/RELEASE.md` замени строку про проверки на `Проверка CLI: соседние бронирования допустимы.`. Сделай коммит и отправь `main`.

```bash
git -C work/collab/alpha add RELEASE.md
git -C work/collab/alpha commit -m "Описать проверку CLI"
git -C work/collab/alpha push origin main
```

2. В нетронутом клоне Beta замени ту же исходную строку на `Проверка Git: оба клона видят релиз.`. Сделай коммит. Спрогнозируй результат попытки push, затем проверь его.

```bash
git -C work/collab/beta add RELEASE.md
git -C work/collab/beta commit -m "Описать проверку Git"
git -C work/collab/beta push origin main
git -C work/collab/beta fetch origin
git -C work/collab/beta log --oneline --graph --all
git -C work/collab/beta merge origin/main
```

3. При конфликте открой `work/collab/beta/RELEASE.md`. Оставь заголовок и обе новые строки без маркеров. Добавь исправленный файл в индекс, заверши слияние, поставь тег `v0.1.0` на коммит слияния и отправь изменения. В Alpha обнови `main` и получи тег.

```bash
git -C work/collab/beta status
git -C work/collab/beta add RELEASE.md
git -C work/collab/beta commit -m "Объединить проверки выпуска"
git -C work/collab/beta tag -a v0.1.0 -m "Учебный выпуск 0.1.0"
git -C work/collab/beta push origin main v0.1.0
git -C work/collab/alpha pull --ff-only origin main
git -C work/collab/alpha fetch --tags origin
git -C work/collab/alpha show v0.1.0:RELEASE.md
```

Для самооценки найди обоих родителей коммита слияния. Объясни, почему исходная попытка push из Beta была отклонена и что добавили fetch и merge по отдельности. `make-labs.py` сохраняет уже созданные каталоги. Чтобы начать заново, распакуй отдельный комплект.

## Экзамен · Исправление из чистого клона

`work/exam/candidate` создан с нуля из отдельного учебного origin. Если ещё не создавал лаборатории, запусти из корня `python3 make-labs.py`. Пользователь сообщает, что не может занять комнату сразу после окончания предыдущей брони. До исправления воспроизведи сбой в чистой среде.

```bash
cd work/exam/candidate
git status --short
git switch -c fix/adjacent
python3 -m venv .venv
. .venv/bin/activate
python -m pip install --no-index -r requirements.lock
mkdir -p data
python booking.py --db data/exam.json add "Зал A" 60 90
python booking.py --db data/exam.json add "Зал A" 90 120
python -m pdb booking.py --db data/exam.json add "Зал A" 90 120
```

В отладчике `list` показывает исходник, `break booking.py:НОМЕР_СТРОКИ` ставит точку останова, `continue` запускает выполнение до неё, `p` печатает значение выражения, `step` заходит в функцию, `next` переходит к следующей строке, `quit` завершает сеанс. Поставь точку останова там, где определяется пересечение. Сравни границы перед принятием решения. Можно выполнить те же шаги в IDE с аргументами выше.

Исправь причину, а затем покажи оба результата. Соседние брони должны приниматься, действительно пересекающиеся — отклоняться. Проверь случай, когда новая бронь заканчивается в начале уже существующей. Посмотри diff, создай небольшой коммит и отправь ветку в учебный origin.

```bash
git diff
git add booking.py
git commit -m "Разрешить соседние интервалы"
git push -u origin fix/adjacent
git request-pull main ../origin.git fix/adjacent
deactivate
cd ../../..
```

Заполни текст для ревью, опираясь на вывод `git request-pull`. Укажи симптомы, команду воспроизведения, результат отладки, краткий смысл diff и два проверенных случая. Локальная команда готовит запрос на слияние для ревью. Если у тебя есть учебная площадка для совместной работы, можешь открыть PR там отдельно. Объяснение и шаги отладки оцениваются самостоятельно или на ручном ревью.

## Отчёт PyLab

Проверка запускает твои `report.sh` и `booking.py` с учебными входами, смотрит состояние локальных Git-репозиториев и проверяет опубликованную экзаменационную версию. Ей не нужны аккаунт, сетевой сервис, токен или ключ. Комплект и проверяемые учебные файлы должны находиться внутри распакованной папки. Команда выполняется только по твоей инициативе.

Из корня комплекта выполни:

```bash
python3 pylab-check > report.json
cat report.json
```

Можно также использовать `./pylab-check`, если архив сохранил право запуска. Даже если какая-то проверка не прошла и команда вернула код 1, JSON показывает результат и краткую диагностику каждой из четырёх работ. Выбери `report.json` в локальном практикуме модуля 4. Это добровольная локальная самопроверка. Импорт фиксирует результаты в браузере и не подтверждает личность автора.

Для добровольного пробного прохождения и проверки переноса навыка через неделю используй [инструкцию пилота](PILOT.md).
