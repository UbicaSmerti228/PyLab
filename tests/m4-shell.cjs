'use strict';

const assert = require('node:assert/strict');
const {test} = require('node:test');
require('../labs/m4/shell.js');
require('../labs/m4/shell-course.js');

const {lessons, projects, assessments} = globalThis.shellCourse;
const run = globalThis.runShell;
const published = task => JSON.parse(JSON.stringify({...task, solution: undefined}));
const allPassed = result => result.cases.length > 0 && result.cases.every(c => c.passed);
const exercise = (n, index) => published(lessons[n - 1].tasks[index]);

test('72 эталонных решений проходят после сериализации задания', async () => {
  assert.deepEqual(lessons.map(l => l.n), Array.from({length: 13}, (_, i) => i + 1));
  assert.equal(lessons.reduce((n, l) => n + l.review.length, 0), 78);
  assert.deepEqual(projects.map(p => [p.after, p.tasks.length]), [[8, 3]]);
  assert.deepEqual(assessments.map(p => [p.after, p.tasks.length]), [[8, 4]]);
  const courseTasks = [...lessons, ...projects, ...assessments].flatMap(b => b.tasks);
  assert.equal(courseTasks.length, 72);
  for (const task of courseTasks) {
    const result = await run(published(task), task.solution);
    assert.ok(allPassed(result), task.name + '\n' + result.output + '\n' + JSON.stringify(result.cases));
    assert.ok(result.snapshot.includes('Папка:'), task.name);
  }
});

test('13 ошибок и пустые решения не проходят; начальное состояние видно', async () => {
  for (const lesson of lessons) {
    assert.equal(lesson.tasks.length, 5);
    assert.ok(lesson.tasks.slice(0, 4).every(t => !t.starter));
    const broken = lesson.tasks[4];
    assert.ok(broken.starter);
    assert.equal(allPassed(await run(published(broken), broken.starter)), false, broken.name);
    for (const task of lesson.tasks) {
      const blank = await run(published(task), '  # комментарий\n ');
      assert.equal(allPassed(blank), false, task.name);
      assert.ok(blank.snapshot.includes('Папка:'), task.name);
    }
  }
});

test('Альтернативные команды дают тот же результат', async () => {
  const cases = [
    [1, 0, 'python --version'],
    [2, 0, 'cd /home/learner/work/logs && pwd'],
    [3, 1, 'mkdir archive; cp incoming.txt archive/; mv archive/incoming.txt archive/saved.txt'],
    [4, 1, 'cat app.log | grep ERROR\nwc -l app.log'],
    [5, 0, 'cat daily\\ notes.txt'],
    [5, 0, "cat 'daily notes.txt'"],
    [6, 0, 'grep -F ERROR < app.log | wc -l'],
    [7, 0, 'chmod 740 run.sh'],
    [8, 0, 'kill -TERM %1'],
    [9, 0, 'which python3\n/usr/local/bin/python3 --version'],
    [10, 1, 'python3 -m venv .venv\n. .venv/bin/activate\npython -m pip install -r requirements.lock\npython ready.py'],
    [11, 0, 'python booking.py --minutes 30 --room A'],
    [12, 2, 'debug open cost.py\ndebug break 2\ndebug run\ndebug step\ndebug inspect total']
  ];
  for (const [lesson, index, solution] of cases) assert.ok(allPassed(await run(exercise(lesson,index), solution)), solution);
});

test('Проверяются сохранение, точные права, выбор процесса и состояние среды', async () => {
  const cases = [
    [3, 1, 'mkdir archive; mv incoming.txt archive/saved.txt'],
    [6, 1, 'grep -F ERROR app.log > app.log\necho проверено > errors.txt'],
    [7, 0, 'chmod 777 run.sh'],
    [8, 0, 'kill 410\nkill 422'],
    [9, 1, 'export PATH=$PATH:/usr/bin\ncommand -v python3'],
    [10, 1, 'python3 -m venv .venv\npython3 -m pip install -r requirements.lock\necho READY'],
    [11, 0, 'echo BOOKED A 30 min'],
    [11, 1, 'python3 booking.py --room "Зал 2" --minutes 45\nbogus | cat\npython3 booking.py --room "Зал 2" --minutes 0'],
    [12, 0, 'debug open cost.py\ndebug break 1\ndebug run\ndebug inspect seats'],
    [13, 1, 'echo "[tool.ruff]" > pyproject.toml\necho ".env" > .gitignore']
  ];
  for (const [lesson, index, solution] of cases) assert.equal(allPassed(await run(exercise(lesson,index), solution)), false, solution);
});

test('Пути и запись изолированы, команды хоста недоступны, ввод ограничен', async () => {
  const task = exercise(3, 0);
  const a = await run(task,'mkdir reports\ntouch reports/today.txt');
  assert.ok(allPassed(a));
  assert.equal(allPassed(await run(task,'ls')), false);
  assert.ok(allPassed(await run(task,'mkdir /reports\ntouch /reports/today.txt\nmkdir reports\ntouch reports/today.txt')));
  const denied = await run(task,'cat /etc/passwd\ncurl https://example.com\nnode -v\npython3 -c print\nrm -rf /\nmkdir reports\ntouch reports/today.txt');
  assert.match(denied.output, /Нет такого пути: \/etc\/passwd/);
  assert.match(denied.output, /Команда не поддерживается: curl/);
  assert.equal(allPassed(denied),false);
  assert.equal((await run(task,'echo ' + 'x'.repeat(12000))).exitCode,2);
  assert.equal((await run(task,'echo ' + '*'.repeat(129))).exitCode,2);
});
