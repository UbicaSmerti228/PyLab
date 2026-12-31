/* A bounded teaching model. No host files, processes, network, or code execution. */
(() => {
  'use strict';
  const HOME = '/home/learner';
  const MAX_FILE = 32000;
  const MAX_NODES = 180;
  const MAX_OUTPUT = 28000;
  const SORT = (a, b) => a < b ? -1 : a > b ? 1 : 0;
  const base = path => path.split('/').pop();
  const lines = text => text ? text.replace(/\n$/, '').split('\n') : [];
  const plain = rows => rows.length ? rows.join('\n') + '\n' : '';
  const ok = (out = '', code = 0) => ({out, err: '', code});
  const bad = (err, code = 1) => ({out: '', err: err + '\n', code});
  class ShellError extends Error {
    constructor(message, code = 1) {
      super(message);
      this.code = code;
    }
  }
  const fail = (message, code) => { throw new ShellError(message, code); };

  function tokenize(line) {
    const tokens = [];
    let parts = [], chunk = '', quote = '', started = false, literal = false, quoted = false;
    function flush() {
      if (chunk) parts.push({text: chunk, expand: !literal});
      chunk = '';
    }
    function word() {
      flush();
      if (started) tokens.push({parts, quoted});
      parts = [];
      started = quoted = literal = false;
    }
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (!quote && c === '#' && !started) break;
      if (c === '\\' && quote !== "'") {
        if (i + 1 >= line.length) fail('После обратной косой черты нужен символ.', 2);
        flush();
        parts.push({text: line[++i], expand: false});
        quoted = started = true;
        continue;
      }
      if ((!quote && (c === '"' || c === "'")) || c === quote) {
        flush();
        quote = quote ? '' : c;
        literal = quote === "'";
        quoted = started = true;
        continue;
      }
      if (!quote && /\s/.test(c)) {
        word();
        continue;
      }
      if (!quote && ('|<>&;'.includes(c) || (c === '2' && !started && line[i+1] === '>'))) {
        word();
        const match = /^(2>|>>|&&|\|\||[|<>&;])/.exec(line.slice(i))[0];
        tokens.push({operator: match});
        i += match.length - 1;
        continue;
      }
      chunk += c;
      started = true;
    }
    if (quote) fail('Не закрыта кавычка.', 2);
    word();
    return tokens;
  }

  function pathAt(cwd, path) {
    if (path === '~' || path.startsWith('~/')) path = HOME + path.slice(1);
    const stack = [];
    for (const part of (path.startsWith('/') ? path : cwd + '/' + path).split('/')) {
      if (part === '..') stack.pop();
      else if (part !== '.' && part !== '') stack.push(part);
    }
    if (stack.length > 25) fail('Слишком много уровней каталогов.');
    return '/' + stack.join('/');
  }
  const parent = path => pathAt(path, '..');
  const inside = (path, dir) => dir === '/' ? path.startsWith('/') : path.startsWith(dir + '/');
  function matchGlob(pattern, text) {
    if (pattern.length > 128) fail('Шаблон имени слишком длинный.', 2);
    const chars = Array.from(text);
    let matches = new Uint8Array(chars.length + 1);
    matches[0] = 1;
    for (const token of pattern) {
      const next = new Uint8Array(chars.length + 1);
      if (token === '*') next[0] = matches[0];
      for (let i = 0; i < chars.length; i++) {
        if (token === '*') next[i+1] = matches[i+1] || next[i];
        else if (token === '?' || token === chars[i]) next[i+1] = matches[i];
      }
      matches = next;
    }
    return !!matches[chars.length];
  }
  const globSegment = (pattern, text) => (!text.startsWith('.') || pattern.startsWith('.')) && matchGlob(pattern, text);
  const globPath = (pattern, path) => {
    const a = pattern.split('/'), b = path.split('/');
    return a.length === b.length && a.every((segment, i) => globSegment(segment, b[i]));
  };

  function model(fixture, taskUsageError, visualMode) {
    const segments = visualMode ? [] : null;
    const locals = () => [['seats','6'],['total','30']].slice(0, Math.max(0,debug.line-1));
    const files = new Map([['/', {dir: true, mode: 0o755}]]);
    const env = new Map(Object.entries({
      HOME, PATH: '/usr/local/bin:/usr/bin', BOOKING_ROOM: 'A', ...fixture.env
    }));
    const procs = new Map((fixture.procs || []).map(p => [p.pid, {...p}]));
    const venvs = new Set(), packages = new Map(), observed = new Set(), outputs = [];
    let cwd = '/home/learner/work', lastCode = 0, activeVenv = '', pid = 2000;
    let debug = {open: false, line: 0, point: 0};
    const originalPath = env.get('PATH');
    const full = path => pathAt(cwd, path);
    const dir = path => {
      if (files.get(path)?.dir) return;
      if (files.has(path)) fail('Путь занят файлом: ' + path);
      if (path !== '/') dir(parent(path));
      if (files.size >= MAX_NODES) fail('Достигнут предел размера учебного дерева.');
      files.set(path, {dir: true, mode: 0o755});
    };
    const get = path => {
      const item = files.get(path);
      if (!item) fail('Нет такого пути: ' + path);
      return item;
    };
    const read = path => {
      const file = get(path);
      if (file.dir) fail('Для чтения нужен файл: ' + path);
      if (!(file.mode & 0o400)) fail('Нет права чтения владельца: ' + path);
      return file.text;
    };
    const write = (path, text, mode = 0o644) => {
      if (path === '/' || !files.get(parent(path))?.dir) fail('Нет каталога для записи: ' + path);
      const old = files.get(path);
      if (old?.dir) fail('Это каталог: ' + path);
      if (old && !(old.mode & 0o200)) fail('Нет права записи владельца: ' + path);
      if (!old && files.size >= MAX_NODES) fail('Достигнут предел размера учебного дерева.');
      if (text.length > MAX_FILE) fail('Файл превышает лимит тренажёра.');
      files.set(path, {text, mode: old?.mode ?? mode});
    };
    dir(cwd);
    for (const path of fixture.dirs || []) dir(full(path));
    for (const [path, content] of Object.entries(fixture.files || {})) {
      dir(parent(full(path)));
      write(full(path), typeof content === 'string' ? content : content.text, content.mode);
    }
    if (fixture.cwd) {
      cwd = full(fixture.cwd);
      dir(cwd);
    }
    const original = new Map(Array.from(files, ([path, node]) => [path, {...node}]));
    const origin = cwd;
    const requireArgs = (name, args, lo, hi = lo) => {
      if (args.length < lo || args.length > hi) fail('Проверь аргументы ' + name + '.', 2);
    };
    function expand(token, glob = true) {
      const value = token.parts.map(({text, expand}) => expand ? text.replace(
        /\$(\?|[A-Za-z_][A-Za-z_0-9]*|\{[A-Za-z_][A-Za-z_0-9]*\})/g,
        (_, key) => key === '?' ? String(lastCode) : (env.get(key.replace(/[{}]/g, '')) || '')
      ) : text).join('');
      if (!glob || token.quoted || !/[*?]/.test(value)) return [value];
      if (value.split('/').some(segment => segment.length > 128)) fail('Шаблон имени слишком длинный.', 2);
      const hits = Array.from(files.keys()).filter(path => globPath(full(value), path)).sort(SORT);
      return hits.length ? hits.map(path => value.startsWith('/') ? path : path.startsWith(cwd + '/') ? path.slice(cwd.length + 1) : path) : [value];
    }
    const collect = (args, input) => args.length ? args.map(path => path === '-' ? input : read(full(path))).join('') : input;
    const changeCwd = path => {
      if (!get(path).dir) fail('cd: нужен каталог.');
      cwd = path;
    };
    const builtInInterpreters = new Set(['/usr/local/bin/python','/usr/local/bin/python3','/usr/bin/python3']);
    const canRun = path => (files.get(path)?.mode & 0o100) || builtInInterpreters.has(path);
    const executable = word => {
      if (word.includes('/')) {
        const path = full(word);
        return canRun(path) ? path : '';
      }
      for (const folder of env.get('PATH').split(':')) {
        const path = pathAt(cwd, (folder || '.') + '/' + word);
        if (canRun(path)) return path;
      }
      return '';
    };
    const pythonVersion = path => path.startsWith('/usr/bin/') ? '3.11.9' : '3.12.7';
    function python(path, args) {
      if (args.length === 1 && args[0] === '--version') {
        observed.add('python-version');
        return ok('Python ' + pythonVersion(path) + '\n');
      }
      if (args[0] === '-m' && args[1] === 'venv' && args.length === 3) {
        const root = full(args[2]);
        if (root === '/') fail('Выбери отдельную папку для venv.');
        dir(root + '/bin');
        write(root + '/bin/activate', '# Учебная активация\n');
        write(root + '/bin/python', '# Учебный интерпретатор\n', 0o755);
        write(root + '/bin/python3', '# Учебный интерпретатор\n', 0o755);
        venvs.add(root);
        return ok();
      }
      if (args[0] === '-m' && args[1] === 'pip') {
        if (args.length === 3 && args[2] === '--version') return ok('pip 24.3.1 (' + path + ')\n');
        if (args.length !== 5 || args[2] !== 'install' || args[3] !== '-r') fail('Поддерживается python -m pip install -r ФАЙЛ.', 2);
        const root = parent(parent(path));
        if (!venvs.has(root)) fail('Для установки активируй окружение или укажи его интерпретатор.');
        const wanted = lines(read(full(args[4]))).filter(line => line && !line.startsWith('#'));
        if (wanted.some(line => !/^(?:pylab-demo==1\.0\.0|sample-utils==2\.1\.0)$/.test(line))) {
          fail('Пакет или версия отсутствуют в учебном наборе.');
        }
        packages.set(root, new Set([...(packages.get(root) || []), ...wanted]));
        return ok(plain(wanted.map(line => 'Установлено (модель): ' + line)));
      }
      if (args.length && base(args[0]) === 'booking.py') {
        read(full(args[0]));
        const cli = args.slice(1);
        if (cli.length === 1 && cli[0] === '--help') return ok('usage: booking.py --room ROOM --minutes N\n');
        const options = new Map();
        for (let i = 0; i < cli.length; i += 2) {
          if (!['--room', '--minutes'].includes(cli[i]) || cli[i+1] === undefined || options.has(cli[i])) {
            return bad('booking: нужны --room ROOM и --minutes N', 2);
          }
          options.set(cli[i], cli[i+1]);
        }
        const room = options.get('--room');
        const minutes = options.get('--minutes');
        if (!room?.trim() || !/^\d+$/.test(minutes || '') || Number(minutes) < 1 || Number(minutes) > 180) {
          return bad('booking: помещение обязательно, длительность от 1 до 180 минут', 2);
        }
        observed.add('booking:' + room + ':' + Number(minutes));
        return ok('BOOKED ' + room + ' ' + Number(minutes) + ' min\n');
      }
      if (args.length === 1 && base(args[0]) === 'ready.py') {
        read(full(args[0]));
        if (!packages.get(parent(parent(path)))?.has('pylab-demo==1.0.0')) return bad('ready: отсутствует pylab-demo');
        observed.add('ready');
        return ok('READY\n');
      }
      fail('Этот режим Python не поддерживается моделью.', 2);
    }

    function runCommand(command, args, input, background) {
      if (background && command !== 'sleep') fail('В фоне поддерживается только учебный sleep.', 2);
      switch (command) {
        case 'pwd':
          requireArgs(command, args, 0);
          return ok(cwd + '\n');
        case 'cd':
          requireArgs(command, args, 0, 1);
          changeCwd(full(args[0] || HOME));
          return ok();
        case 'ls': {
          const all = args[0] === '-a';
          const targets = (all ? args.slice(1) : args);
          const paths = targets.length ? targets : ['.'];
          const rows = paths.flatMap(name => {
            const path = full(name);
            if (!get(path).dir) return [name];
            return Array.from(files.keys()).filter(p => p !== '/' && parent(p) === path)
              .map(base).filter(name => all || !name.startsWith('.')).sort(SORT);
          });
          return ok(plain(rows));
        }
        case 'mkdir': {
          const recursive = args[0] === '-p';
          const targets = recursive ? args.slice(1) : args;
          requireArgs(command, targets, 1, 25);
          for (const name of targets) {
            const target = full(name);
            if (!recursive && files.has(target)) fail('Путь уже существует: ' + target);
            if (!recursive && !get(parent(target)).dir) fail('Нет родительского каталога.');
            dir(target);
          }
          return ok();
        }
        case 'touch':
          requireArgs(command, args, 1, 25);
          for (const name of args) if (!files.has(full(name))) write(full(name), '');
          return ok();
        case 'rm':
          requireArgs(command, args, 1, 25);
          for (const name of args) {
            const path = full(name);
            if (get(path).dir) fail('В тренажёре rm удаляет только файлы.');
            files.delete(path);
          }
          return ok();
        case 'cp':
        case 'mv': {
          requireArgs(command, args, 2, 25);
          const target = full(args.at(-1)), sources = args.slice(0, -1), targetDir = files.get(target)?.dir;
          if (!targetDir && sources.length > 1) fail('Для нескольких источников укажи каталог назначения.');
          for (const name of sources) {
            const from = full(name), to = targetDir ? pathAt(target, base(from)) : target;
            if (from === to) fail('Источник и назначение совпадают.');
            write(to, read(from), get(from).mode);
            if (command === 'mv') files.delete(from);
          }
          return ok();
        }
        case 'echo':
          return ok(args.join(' ') + '\n');
        case 'cat':
          return ok(collect(args, input));
        case 'head':
        case 'tail': {
          const flag = args[0] === '-n';
          const count = flag ? Number(args[1]) : 10;
          if (!Number.isInteger(count) || count < 0 || count > 10000) fail('Укажи число строк от 0 до 10000.', 2);
          const rows = lines(collect(flag ? args.slice(2) : args, input));
          return ok(plain(command === 'head' ? rows.slice(0, count) : rows.slice(Math.max(rows.length - count, 0))));
        }
        case 'wc': {
          if (!['-l', '-w'].includes(args[0])) fail('В тренажёре доступны wc -l и wc -w.', 2);
          const paths = args.slice(1);
          const count = text => args[0] === '-l' ? text.split('\n').length - 1 : text.trim().split(/\s+/).filter(Boolean).length;
          return ok(paths.length ? plain(paths.map(path => count(collect([path], input)) + ' ' + path)) : count(input) + '\n');
        }
        case 'grep': {
          const flag = args[0] === '-F';
          const pattern = args[flag ? 1 : 0];
          if (pattern === undefined) fail('Укажи текст поиска в grep -F.', 2);
          if (!flag && /[.*+?^${}()|[\]\\]/.test(pattern)) fail('Для буквального поиска используй grep -F.', 2);
          const result = lines(collect(args.slice(flag ? 2 : 1), input)).filter(line => line.includes(pattern));
          return ok(plain(result), result.length ? 0 : 1);
        }
        case 'sort':
          return ok(plain(lines(collect(args, input)).sort(SORT)));
        case 'uniq': {
          const count = args[0] === '-c';
          const rows = [];
          for (const line of lines(collect(count ? args.slice(1) : args, input))) {
            if (rows.at(-1)?.line === line) rows.at(-1).n++;
            else rows.push({line, n: 1});
          }
          return ok(plain(rows.map(({line, n}) => count ? String(n).padStart(7) + ' ' + line : line)));
        }
        case 'find': {
          requireArgs(command, args, 3, 5);
          const root = full(args[0]);
          if (args[1] !== '-name' || (args.length !== 3 && !(args[3] === '-type' && args[4] === 'f'))) fail('Формат: find ПУТЬ -name ШАБЛОН [-type f].', 2);
          get(root);
          return ok(plain(Array.from(files).filter(([path, node]) =>
            (path === root || inside(path, root)) && matchGlob(args[2], base(path)) &&
              (args.length === 3 || !node.dir)
          ).map(([path]) => args[0].startsWith('/') ? path : args[0].replace(/\/$/, '') + path.slice(root.length)).sort(SORT)));
        }
        case 'stat':
          if (args[0] !== '-c' || args[1] !== '%a') fail('В тренажёре доступна форма stat -c %a ПУТЬ.', 2);
          requireArgs(command, args, 3);
          return ok(get(full(args[2])).mode.toString(8) + '\n');
        case 'chmod': {
          requireArgs(command, args, 2);
          const node = get(full(args[1]));
          const symbolic = /^([ugo]+)([+-=])([rwx]+)$/.exec(args[0]);
          if (/^[0-7]{3}$/.test(args[0])) node.mode = parseInt(args[0], 8);
          else if (symbolic) {
            const [, group, operator, perms] = symbolic;
            const bits = ['x', 'w', 'r'].reduce((mode, permission, index) => mode | (perms.includes(permission) ? 1 << index : 0), 0);
            for (const g of new Set(group)) {
              const shift = {u: 6, g: 3, o: 0}[g];
              if (operator === '=') node.mode = (node.mode & ~(7 << shift)) | bits << shift;
              else if (operator === '+') node.mode |= bits << shift;
              else node.mode &= ~(bits << shift);
            }
          } else fail('Укажи режим вида u+x, o-r или 640.', 2);
          return ok();
        }
        case 'ps':
          requireArgs(command, args, 0);
          return ok(plain(['PID COMMAND', ...Array.from(procs.values(), p => p.pid + ' ' + p.name)]));
        case 'jobs':
          requireArgs(command, args, 0);
          return ok(plain(Array.from(procs.values()).filter(p => p.job).map(p => '[' + p.job + '] ' + p.pid + ' ' + p.name)));
        case 'ss':
          if (args.join(' ') !== '-ltn') fail('В тренажёре: ss -ltn.', 2);
          return ok(plain(['STATE PORT PID', ...Array.from(procs.values()).filter(p => p.port)
            .map(p => 'LISTEN :' + p.port + ' ' + p.pid)]));
        case 'sleep': {
          if (!background || args.length !== 1 || !/^\d+$/.test(args[0])) fail('Учебный режим: sleep ЧИСЛО &.', 2);
          if (procs.size >= 20) fail('Достигнут предел учебных процессов.');
          const next = ++pid;
          const job = 1 + Math.max(0, ...Array.from(procs.values(), p => p.job || 0));
          procs.set(next, {pid: next, name: 'sleep ' + args[0], job});
          return ok('[' + job + '] ' + next + '\n');
        }
        case 'kill': {
          const targets = args[0] === '-TERM' ? args.slice(1) : args;
          requireArgs(command, targets, 1);
          if (!/^(?:%\d+|\d+)$/.test(targets[0])) fail('Укажи PID или %номер задания.', 2);
          const target = targets[0].startsWith('%') ?
            Array.from(procs.values()).find(p => p.job === Number(targets[0].slice(1))) : procs.get(Number(targets[0]));
          if (!target) fail('Учебный процесс не найден.');
          procs.delete(target.pid);
          return ok();
        }
        case 'export': {
          requireArgs(command, args, 1);
          const match = /^([A-Za-z_][A-Za-z_0-9]*)=(.*)$/s.exec(args[0]);
          if (!match) fail('Используй export ИМЯ=значение.', 2);
          env.set(match[1], match[2]);
          return ok();
        }
        case 'printenv':
          requireArgs(command, args, 1);
          return env.has(args[0]) ? ok(env.get(args[0]) + '\n') : ok('', 1);
        case 'which':
        case 'command': {
          const name = command === 'command' && args[0] === '-v' && args[1];
          if (name) requireArgs(command, args, 2);
          else if (command === 'which') requireArgs(command, args, 1);
          else fail('В тренажёре: command -v ИМЯ.', 2);
          const path = executable(name || args[0]);
          if (path) observed.add('path:' + path);
          return path ? ok(path + '\n') : ok('', 1);
        }
        case '.':
        case 'source': {
          requireArgs(command, args, 1);
          const path = full(args[0]), root = parent(parent(path));
          if (!venvs.has(root) || path !== root + '/bin/activate') fail('Тренажёр активирует только созданное здесь venv.');
          get(path);
          activeVenv = root;
          env.set('VIRTUAL_ENV', root);
          env.set('PATH', root + '/bin:' + originalPath);
          return ok();
        }
        case 'deactivate':
          requireArgs(command, args, 0);
          if (!activeVenv) fail('Окружение не активировано.');
          activeVenv = '';
          env.delete('VIRTUAL_ENV');
          env.set('PATH', originalPath);
          return ok();
        case 'true':
        case 'false':
          requireArgs(command, args, 0);
          return ok('', command === 'true' ? 0 : 1);
        case 'debug':
          return debuggerModel(args);
        case 'ruff':
          return ruff(args);
        default: {
          const path = executable(command);
          if (path && ['python', 'python3'].includes(base(path))) return python(path, args);
          if (command.includes('/') && path && base(path) === 'run.sh') {
            requireArgs(command, args, 0);
            const script = lines(read(path)).map(line => tokenize(line)).filter(tokens => tokens.length);
            if (script.length !== 1 || script[0].some(token => token.operator)) {
              fail('Учебный run.sh должен содержать один вызов Python.', 2);
            }
            const [program, ...cli] = script[0].flatMap(token => expand(token));
            const interp = executable(program);
            if (!interp || !['python', 'python3'].includes(base(interp))) fail('Укажи интерпретатор Python.');
            const result = python(interp, cli);
            if (result.code === 0) observed.add('script:' + path);
            return result;
          }
          return bad('Команда не поддерживается: ' + command, 127);
        }
      }
    }

    function debuggerModel(args) {
      const [action, value] = args;
      if (action === 'open' && args.length === 2) {
        if (base(value) !== 'cost.py') fail('Модель отладки поддерживает только cost.py.');
        read(full(value));
        debug = {open: true, line: 0, point: 0};
        return ok('cost.py открыт\n');
      }
      if (!debug.open) fail('Сначала выполни debug open cost.py.');
      if (action === 'break' && args.length === 2 && ['1', '2', '3'].includes(value)) {
        debug.point = Number(value);
        return ok('Точка останова: ' + debug.point + '\n');
      }
      if (action === 'run' && args.length === 1) {
        debug.line = debug.point;
        return debug.line ? ok('Пауза перед строкой ' + debug.line + '\n') : ok('30\n');
      }
      if (action === 'step' && args.length === 1 && debug.line) {
        debug.line = debug.line < 3 ? debug.line + 1 : 0;
        return ok(debug.line ? 'Пауза перед строкой ' + debug.line + '\n' : '30\n');
      }
      if (action === 'inspect' && args.length === 2 && debug.line) {
        const visible = locals();
        if (!visible.some(([name]) => name === value)) fail('Переменная пока не вычислена: ' + value);
        const answer = visible.find(([name]) => name === value).join('=');
        observed.add('inspect:' + answer);
        return ok(answer + '\n');
      }
      fail('Команда недоступна на текущем шаге учебной отладки.', 2);
    }

    function ruff(args) {
      const action = args[0];
      const fix = args[1] === '--fix';
      const checkFormat = args[1] === '--check';
      requireArgs('ruff', args, fix || checkFormat ? 3 : 2);
      if (action !== 'check' && action !== 'format' || action === 'check' && checkFormat || action === 'format' && fix) {
        fail('Учебный Ruff: check [--fix] ФАЙЛ или format [--check] ФАЙЛ.', 2);
      }
      const path = full(args.at(-1));
      if (base(path) !== 'booking.py') fail('Учебный Ruff поддерживает только booking.py.', 2);
      const text = read(path);
      // The exercise fixture deliberately contains this exact unused import.
      const unused = text.startsWith('import os\n') && !text.slice(10).includes('os.');
      const formatted = text.replace(/[ \t]+$/gm, '').replace(/\n*$/, '\n');
      if (action === 'check' && unused) {
        if (!fix) return bad('F401: import os не используется');
        write(path, text.slice(10));
      } else if (action === 'format' && formatted !== text) {
        if (checkFormat) return bad('Файл требует форматирования.');
        write(path, formatted);
      }
      if (action === 'format' && checkFormat) observed.add('ruff:format-check');
      return ok('Проверено (модель)\n');
    }

    function evaluate(tokens) {
      if (!tokens.length) return [];
      const results = [];
      let connector = '', chain = [];
      function pipeline() {
        if (!chain.length) fail('Пустая команда.', 2);
        if ((connector === '&&' && lastCode !== 0) || (connector === '||' && lastCode === 0)) { chain = []; return; }
        let input = '', stage = [], stderr = '', invalidPipeline = false;
        function segment(last) {
          let argv = [], readFrom, outTo, errTo, append = false, background = false;
          for (let i = 0; i < stage.length; i++) {
            const token = stage[i];
            if (token.operator === '&' && last && i === stage.length - 1) background = true;
            else if (token.operator) {
              const type = token.operator, next = stage[++i];
              if (!['<', '>', '>>', '2>'].includes(type) || !next || next.operator) fail('Перенаправлению нужен файл.', 2);
              const target = expand(next);
              if (target.length !== 1) fail('Перенаправление должно указывать на один файл.', 2);
              if (type === '<') readFrom = full(target[0]);
              else if (type === '2>') errTo = full(target[0]);
              else { outTo = full(target[0]); append = type === '>>'; }
            } else argv = argv.concat(expand(token));
          }
          if (!argv.length || !argv[0]) fail('Отсутствует имя команды.', 2);
          let result;
          try {
            if (readFrom) input = read(readFrom);
            if (outTo && !append) write(outTo, '');
            if (errTo) write(errTo, '');
            result = runCommand(argv[0], argv.slice(1), input, background);
            if (outTo) write(outTo, (append ? files.get(outTo)?.text || '' : '') + result.out);
            if (errTo) write(errTo, result.err);
          } catch (error) {
            if (!(error instanceof ShellError)) throw error;
            result = bad(error.message, error.code);
            if (errTo && files.has(errTo) && !files.get(errTo).dir && (files.get(errTo).mode & 0o200)) write(errTo, result.err);
          }
          invalidPipeline ||= result.code === 127 || (result.code === 2 && !(taskUsageError && result.err.startsWith('booking:')));
          const emitted = outTo ? '' : result.out;
          if (!errTo) stderr += result.err;
          if (last && emitted) outputs.push(emitted);
          if (segments) segments.push({argv, input, outTo, errTo, append, ...result});
          input = emitted;
          return result.code;
        }
        for (const token of chain) {
          if (token.operator === '|') {
            segment(false);
            stage = [];
          } else stage.push(token);
        }
        lastCode = segment(true);
        results.push({out: input, err: stderr, code: lastCode, invalid: invalidPipeline});
        chain = [];
      }
      for (const token of tokens) {
        if ([';', '&&', '||'].includes(token.operator)) {
          pipeline();
          connector = token.operator;
        } else chain.push(token);
      }
      if (chain.length) pipeline();
      else if (connector !== ';') fail('После оператора нужна команда.', 2);
      return results;
    }

    function assess(check, ran, invalid) {
      const path = check.path === undefined ? undefined : pathAt(origin, check.path);
      const node = files.get(path);
      let value;
      switch (check.kind) {
        case 'version': value = observed.has('python-version'); break;
        case 'observed': value = observed.has(check.value); break;
        case 'cwd': value = cwd === path; break;
        case 'dir': value = !!node?.dir; break;
        case 'file': value = node && !node.dir; break;
        case 'text': value = node?.text === check.value; break;
        case 'entries': value = JSON.stringify(Array.from(files.keys()).filter(p => p !== '/' && parent(p) === path).map(base).sort(SORT)) === JSON.stringify(check.value.slice().sort(SORT)); break;
        case 'missing': value = !node; break;
        case 'unchanged': value = node?.text === original.get(path)?.text && node?.mode === original.get(path)?.mode && !!node; break;
        case 'mode': value = node?.mode === check.value; break;
        case 'output': value = outputs.some(text => text.trimEnd() === check.value); break;
        case 'exit': value = lastCode === check.value; break;
        case 'alive': value = procs.has(check.pid); break;
        case 'stopped': value = !procs.has(check.pid); break;
        case 'job': value = Array.from(procs.values()).some(p => p.job && p.name === check.value); break;
        case 'noJobs': value = !Array.from(procs.values()).some(p => p.job); break;
        case 'env': value = env.get(check.key) === check.value; break;
        case 'interpreter': value = executable(check.key || 'python3') === path; break;
        case 'venv': value = venvs.has(path); break;
        case 'installed': value = !!packages.get(path)?.has(check.value); break;
        case 'active': value = activeVenv === (path || ''); break;
        case 'debug': value = debug.line === check.value; break;
        default: throw new Error('Unknown shell grading criterion: ' + check.kind);
      }
      const passed = !!value && ran && !invalid;
      return {name: check.name, passed, diagnostic: passed ? '' : !ran ? 'Сначала выполни команды.' :
        invalid ? 'Исправь неподдерживаемые команды или синтаксис.' : check.diagnostic};
    }

    return {
      executeLine(line) {
        try {
          return evaluate(tokenize(line));
        } catch (error) {
          if (!(error instanceof ShellError)) throw error;
          lastCode = error.code;
          return [{...bad(error.message, error.code), invalid: true}];
        }
      },
      assess,
      visualState() {
        return structuredClone({cwd, env:Object.fromEntries(env), activeVenv,
          python:executable('python3'), packages:[...venvs].map(root=>[root,[...(packages.get(root)||[])]]),
          files:Array.from(files, ([path,node])=>({path,...node})), procs:[...procs.values()],
          debug:{...debug,locals:locals()}, segments:segments.splice(0)});
      },
      status: () => lastCode,
      snapshot() {
        const rows = ['Папка: ' + cwd, 'Код выхода: ' + lastCode, ''];
        for (const [path, node] of Array.from(files).sort(([a],[b]) => SORT(a,b))) {
          if (path === '/' || path === '/home') continue;
          if (node.dir) rows.push(path + '/');
          else {
            const preview = node.text.replace(/\n/g, ' ↵ ').slice(0, 95);
            rows.push(path + '  [' + node.mode.toString(8) + '] ' + preview);
          }
        }
        if (activeVenv) rows.push('', 'Окружение: ' + activeVenv);
        if (procs.size) rows.push('', 'Процессы:', ...Array.from(procs.values(), p => p.pid + ' ' + p.name + (p.port ? ' :' + p.port : '')));
        if (debug.open) rows.push('', 'Отладка: ' + (debug.line ? 'пауза перед строкой ' + debug.line : 'без паузы'));
        return rows.join('\n');
      }
    };
  }

  globalThis.runShell = async function runShell(task, text) {
    const shell = model(task.fixture || {}, task.allowUsageError, task.visualMode);
    const visualFrames=task.visualMode?[{command:'',state:shell.visualState()}]:null;
    const feed = String(text || '').replace(/\r\n?/g, '\n');
    let transcript = '', ran = false, invalid = false;
    if (feed.length > 12000 || feed.split('\n').length > 120) {
      return {output: 'Лимит тренажёра: 120 строк, 12000 символов.', snapshot: shell.snapshot(), exitCode: 2,
        cases: [{name: 'Размер команды', passed: false, diagnostic: 'Сократи число строк или длину текста.'}]};
    }
    for (const line of feed.split('\n')) {
      if (!line.trim() || line.trimStart().startsWith('#')) continue;
      const outputs = shell.executeLine(line);
      if (!outputs.length) continue;
      if(visualFrames) visualFrames.push({command:line,state:shell.visualState(),
        output:outputs.map(r=>r.out+(r.err?'stderr · '+r.err:'')).join(''),exitCode:shell.status()});
      ran = true;
      transcript += '$ ' + line + '\n';
      for (const {out, err, code, invalid: malformed} of outputs) {
        transcript += out + (err ? '[stderr] ' + err : '') + (code ? '[код ' + code + ']\n' : '');
        // A task may intentionally demonstrate application error status (e.g. argparse).
        invalid ||= malformed;
      }
      if (transcript.length > MAX_OUTPUT) {
        transcript = transcript.slice(0, MAX_OUTPUT) + '\n[Вывод ограничен]\n';
        break;
      }
    }
    return {
      ...(visualFrames?{visualFrames}:{}),
      output: transcript.trimEnd(),
      snapshot: shell.snapshot(),
      exitCode: shell.status(),
      cases: (task.checks || []).map(check => shell.assess(check, ran, invalid))
    };
  };
})();
