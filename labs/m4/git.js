(() => {
  "use strict";

  function loadGit() {
    if (globalThis.git) return globalThis.git;
    if (typeof importScripts === "function") {
      if (!globalThis.Buffer) importScripts("git-vendor/buffer-worker.js" + globalThis.location.search);
      importScripts("git-vendor/index.umd.min.js" + globalThis.location.search);
      return globalThis.git;
    }
    const hadSelf = "self" in globalThis;
    if (!hadSelf) globalThis.self = globalThis;
    try {
      return require("./git-vendor/index.umd.min.js");
    } finally {
      if (!hadSelf) delete globalThis.self;
    }
  }

  const git = loadGit();
  if (!git) throw new Error("Не удалось загрузить isomorphic-git.");
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  const assert = (value, message) => {
    if (!value) throw new Error(message);
    return value;
  };

  function normalize(path) {
    const parts = [];
    for (const part of String(path).split("/")) {
      if (part === "..") parts.pop();
      else if (part && part !== ".") parts.push(part);
    }
    return "/" + parts.join("/");
  }

  function dirname(path) {
    const parent = normalize(path).split("/").slice(0, -1).join("/");
    return parent || "/";
  }

  function fsError(code, path) {
    return Object.assign(new Error(code + ": " + path), {code});
  }

  class MemoryTree {
    constructor() {
      this.files = new Map();
      this.folders = new Set(["/"]);
      this.clock = 1;
      this.promises = this;
    }
    async readFile(path, options) {
      path = normalize(path);
      if (this.folders.has(path)) throw fsError("EISDIR", path);
      const entry = this.files.get(path);
      if (!entry) throw fsError("ENOENT", path);
      return options === "utf8" || options?.encoding === "utf8"
        ? decoder.decode(entry.bytes)
        : entry.bytes.slice();
    }
    async writeFile(path, data) {
      path = normalize(path);
      if (!this.folders.has(dirname(path))) throw fsError("ENOENT", path);
      if (this.folders.has(path)) throw fsError("EISDIR", path);
      const bytes = typeof data === "string" ? encoder.encode(data) : new Uint8Array(data);
      this.files.set(path, {bytes, tick: this.clock++});
    }
    async mkdir(path) {
      path = normalize(path);
      if (this.folders.has(path) || this.files.has(path)) throw fsError("EEXIST", path);
      if (!this.folders.has(dirname(path))) throw fsError("ENOENT", path);
      this.folders.add(path);
    }
    async rmdir(path) {
      path = normalize(path);
      if (!this.folders.has(path)) throw fsError("ENOENT", path);
      if ((await this.readdir(path)).length) throw fsError("ENOTEMPTY", path);
      this.folders.delete(path);
    }
    async unlink(path) {
      if (!this.files.delete(normalize(path))) throw fsError("ENOENT", path);
    }
    async stat(path) {
      path = normalize(path);
      const file = this.files.get(path);
      const folder = this.folders.has(path);
      if (!file && !folder) throw fsError("ENOENT", path);
      const time = (file?.tick || 1) * 1000;
      return {
        isFile: () => Boolean(file), isDirectory: () => folder, isSymbolicLink: () => false,
        size: file?.bytes.length ?? 0, mtimeMs: time, ctimeMs: time,
        mtime: new Date(time), ctime: new Date(time),
        dev: 1, ino: file?.tick || 1, uid: 0, gid: 0, mode: folder ? 0o40755 : 0o100644
      };
    }
    async lstat(path) { return this.stat(path); }
    async readdir(path) {
      path = normalize(path);
      if (!this.folders.has(path)) throw fsError("ENOENT", path);
      return [...this.folders, ...this.files.keys()]
        .filter(child => child !== path && dirname(child) === path)
        .map(child => child.split("/").at(-1)).sort();
    }
    async readlink(path) { throw fsError("EINVAL", path); }
    async symlink(_value, path) { throw fsError("EPERM", path); }
    async makeDirectory(path) {
      path = normalize(path);
      if (this.folders.has(path)) return;
      await this.makeDirectory(dirname(path));
      await this.mkdir(path);
    }
    async put(path, data) {
      await this.makeDirectory(dirname(path));
      await this.writeFile(path, data);
    }
  }

  function tokenize(line) {
    const tokens = [];
    let value = "";
    let quote = "";
    let started = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === "\\" && quote !== "'") {
        assert(i + 1 < line.length, "После \\ нужен символ.");
        value += line[++i];
      } else if (quote) {
        if (c === quote) quote = "";
        else value += c;
      } else if (c === "'" || c === '"') {
        quote = c;
      } else if (/\s/.test(c)) {
        if (started) tokens.push(value);
        started = false;
        value = "";
        continue;
      } else if (c === "#" && !started) break;
      else value += c;
      started = true;
    }
    assert(!quote, "Закрой кавычку в этой строке.");
    if (started) tokens.push(value);
    return tokens;
  }

  const contents = text => String(text).replaceAll("\r\n", "\n");
  const short = oid => oid?.slice(0, 7) || "∅";
  const firstLine = text => text.trim().split("\n")[0];
  const repoName = name => assert(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,30}$/.test(name) && name !== "origin",
    "Используй простое имя рабочей копии без косых черт.");
  const localBranch = name => assert(typeof name === "string" && /^[a-zA-Z0-9][a-zA-Z0-9_./-]{0,60}$/.test(name) &&
    name !== "HEAD" && !name.endsWith("/") && !name.includes("//") && !name.includes(".."),
    "Укажи корректное имя ветки или тега, например feature/docs или v1.0.0.");
  const filePath = path => assert(typeof path === "string" &&
    /^[\p{L}\p{N}_. -]+(?:\/[\p{L}\p{N}_. -]+)*$/u.test(path) && !path.split("/").some(
      part => part === "." || part === ".." || part.toLowerCase() === ".git"),
    "Укажи относительный путь к файлу внутри рабочей копии.");

  class Lab {
    constructor(fixture) {
      this.fixture = fixture;
      this.fs = new MemoryTree();
      this.repo = "work";
      this.repos = new Set();
      this.pending = new Map();
      this.audit = new Map();
      this.prs = [];
      this.transports = new Map();
      this.checked = new Map();
      this.reflogs = new Map();
      this.release = null;
      this.clock = 1;
    }
    args(repo = this.repo) { return {fs: this.fs, dir: "/" + repo}; }
    async init(repo, bare = false) {
      await this.fs.makeDirectory("/" + repo);
      await git.init({...this.args(repo), bare: false, defaultBranch: "main"});
      if (!bare) this.repos.add(repo);
    }
    async setup() {
      const f = this.fixture;
      await this.init("work");
      await this.writeFiles(f.base || {"README.md": "# Учебный репозиторий\n"}, true);
      const base = await this.commit("Начальный снимок");
      for (const [name, timeline] of Object.entries(f.branches || {})) {
        if (name !== "main") {
          await git.writeRef({...this.args(), ref: "refs/heads/" + name, value: base});
          await git.checkout({...this.args(), ref: name});
        } else await git.checkout({...this.args(), ref: "main"});
        for (const {message, files} of timeline) {
          await this.writeFiles(files, true);
          await this.commit(message);
        }
      }
      await git.checkout({...this.args(), ref: f.active || "main"});
      if (f.remote) {
        await this.init("origin", true);
        await this.copyObjects("work", "origin");
        for (const branch of await git.listBranches(this.args("work"))) {
          await this.ref("origin", "refs/heads/" + branch, await this.resolve(branch, "work"));
        }
        await this.configureRemote("work");
        await this.fetch("work");
        for (const clone of f.clones || []) await this.clone(clone);
      }
      await this.writeFiles(f.staged || {}, true);
      await this.writeFiles(f.dirty || {}, false);
      if (f.conflict) await this.merge(f.conflict);
      for (const repo of this.repos) {
        this.reflogs.set(repo, [(await this.resolve("HEAD", repo)) + " Начальный снимок"]);
      }
      this.repo = f.start || "work";
    }
    async writeFiles(files, stage) {
      for (const [file, text] of Object.entries(files)) {
        const path = "/" + this.repo + "/" + file;
        if (text === null) {
          if (this.fs.files.has(path)) await this.fs.unlink(path);
          if (stage) await git.remove({...this.args(), filepath: file});
        } else {
          await this.fs.put(path, text);
          if (stage) await git.add({...this.args(), filepath: file});
        }
      }
    }
    async resolve(ref = "HEAD", repo = this.repo) {
      const reflog = ref.match(/^HEAD@\{(\d+)\}$/);
      if (reflog) return assert(this.reflogs.get(repo)?.[+reflog[1]], "Такой записи нет в reflog.").split(" ")[0];
      const parent = ref.match(/^(.+?)(?:~(\d+)|\^(\d*)?)$/);
      if (parent) {
        let oid = await this.resolve(parent[1], repo);
        const n = Math.min(20, parent[2] === undefined ? 1 : Number(parent[2]));
        for (let i = 0; i < n; i++) {
          const entry = await git.readCommit({...this.args(repo), oid});
          oid = assert(entry.commit.parent[parent[2] === undefined ? +(parent[3] || 1) - 1 : 0],
            "У коммита нет такого родителя.");
        }
        return oid;
      }
      if (/^[a-f0-9]{7,39}$/.test(ref)) return git.expandOid({...this.args(repo), oid: ref});
      return git.resolveRef({...this.args(repo), ref});
    }
    async maybeResolve(ref, repo) {
      try { return await this.resolve(ref, repo); }
      catch (error) {
        if (error.code === "NotFoundError") return null;
        throw error;
      }
    }
    ref(repo, ref, value, symbolic = false) {
      return git.writeRef({...this.args(repo), ref, value, force: true, symbolic});
    }
    author() {
      return {name: "PyLab", email: "student@pylab.invalid", timestamp: 1760000000 + this.clock++, timezoneOffset: 0};
    }
    async commit(message) {
      const pending = this.pending.get(this.repo);
      if (pending) {
        for (const file of pending.paths) {
          const index = await this.index(file);
          assert(index !== null && !/^(?:<<<<<<[<=]|======[=>]|>>>>>>>)/m.test(index),
            "Сначала отредактируй конфликтующие файлы и добавь их через git add.");
        }
      }
      const oid = await git.commit({...this.args(), message, author: this.author(),
        ...(pending ? {parent: [await this.resolve(), pending.oid]} : {})});
      this.pending.delete(this.repo);
      this.reflogs.get(this.repo)?.unshift(oid + " commit: " + firstLine(message));
      return oid;
    }
    async index(file, repo = this.repo) {
      const [oid] = await git.walk({...this.args(repo), trees: [git.STAGE()],
        map: async (path, [entry]) => path === file && entry ? entry.oid() : undefined});
      if (!oid) return null;
      const result = await git.readObject({...this.args(repo), oid, format: "content"});
      return decoder.decode(result.object);
    }
    async blob(ref, file, repo = this.repo) {
      try {
        return decoder.decode((await git.readBlob({...this.args(repo), oid: await this.resolve(ref, repo), filepath: file})).blob);
      } catch (error) {
        if (error.code === "NotFoundError") return null;
        throw error;
      }
    }
    async working(file, repo = this.repo) {
      const entry = this.fs.files.get("/" + repo + "/" + file);
      return entry ? decoder.decode(entry.bytes) : null;
    }
    async applyWorking(file, content, repo = this.repo) {
      const workPath = "/" + repo + "/" + file;
      if (content !== null) await this.fs.put(workPath, content);
      else if (this.fs.files.has(workPath)) await this.fs.unlink(workPath);
    }
    async merge(ref, fastForwardOnly = false) {
      assert(!this.pending.has(this.repo), "Сначала закончи текущее слияние или введи git merge --abort.");
      const prior = await this.resolve();
      const matrix = await git.statusMatrix(this.args());
      assert(matrix.every(([, head, work, stage]) => head === work && head === stage),
        "Перед слиянием сохрани или убери изменения рабочего дерева и индекса.");
      const oid = await this.resolve(ref);
      try {
        const result = await git.merge({...this.args(), theirs: ref, abortOnConflict: false,
          fastForwardOnly, author: this.author()});
        if (!result.alreadyMerged) {
          const branch = await git.currentBranch(this.args());
          await git.checkout({...this.args(), ref: branch, force: true});
          this.reflogs.get(this.repo)?.unshift(result.oid + " merge: " + ref);
        }
        return result.alreadyMerged ? "Уже включено в текущую ветку."
          : result.fastForward ? short(prior) + " → " + short(result.oid) + " · fast-forward"
          : short(result.oid) + " · коммит слияния";
      } catch (error) {
        if (error.code !== "MergeConflictError") throw error;
        const paths = error.data.filepaths;
        const autoAdded = [];
        this.pending.set(this.repo, {oid, paths, autoAdded});
        // isomorphic-git writes conflict-free paths to workdir during an incomplete
        // merge. Stage them alongside the conflict entries, as the Git CLI does.
        for (const [file, head, work, index] of await git.statusMatrix(this.args())) {
          if (paths.includes(file) || work === index) continue;
          if (work) {
            await git.add({...this.args(), filepath:file});
            if (!head) autoAdded.push(file);
          }
          else await git.remove({...this.args(), filepath:file});
        }
        return "Конфликт: " + paths.join(", ") + ". Исправь файлы и подготовь их через git add.";
      }
    }
    async copyObjects(from, to) {
      const prefix = "/" + from + "/.git/objects/";
      for (const [path, {bytes}] of this.fs.files) {
        if (path.startsWith(prefix)) await this.fs.put("/" + to + path.slice(from.length + 1), bytes);
      }
    }
    async configureRemote(repo) {
      await git.addRemote({...this.args(repo), remote: "origin", url: "origin", force: true});
    }
    async clone(name) {
      repoName(name);
      assert(this.fixture.remote, "В этом задании нет учебного origin.");
      assert(!this.repos.has(name), "Рабочая копия " + name + " уже существует.");
      await this.init(name);
      await this.configureRemote(name);
      await this.fetch(name);
      await this.ref(name, "refs/heads/main", await this.resolve("origin/main", name));
      await git.checkout({...this.args(name), ref: "main", force: true});
      this.reflogs.set(name, [(await this.resolve("HEAD", name)) + " clone: origin"]);
    }
    async fetch(repo = this.repo) {
      assert(this.fixture.remote && (await git.listRemotes(this.args(repo))).some(x => x.remote === "origin"),
        "Нет связанного учебного origin.");
      await this.copyObjects("origin", repo);
      for (const branch of await git.listBranches(this.args("origin"))) {
        await this.ref(repo, "refs/remotes/origin/" + branch, await this.resolve(branch, "origin"));
      }
      for (const tag of await git.listTags(this.args("origin"))) {
        await this.ref(repo, "refs/tags/" + tag, await this.resolve("refs/tags/" + tag, "origin"));
      }
    }
    async push(branch) {
      assert(this.fixture.remote, "В этом задании нет origin.");
      const oid = await this.resolve("refs/heads/" + branch);
      const prior = await this.maybeResolve("refs/heads/" + branch, "origin");
      if (prior === oid) return "origin уже содержит этот коммит.";
      if (prior) {
        await this.copyObjects("origin", this.repo);
        assert(await git.isDescendent({...this.args(), oid, ancestor: prior}),
          "Отказ non-fast-forward. Получи изменения через git fetch и объедини истории.");
      }
      await this.copyObjects(this.repo, "origin");
      await this.ref("origin", "refs/heads/" + branch, oid);
      await this.ref(this.repo, "refs/remotes/origin/" + branch, oid);
      return "origin/" + branch + " → " + short(oid);
    }
    async reset(mode, ref) {
      assert(this.fixture.disposable, "Reset доступен только в одноразовом репозитории этого упражнения.");
      assert(!this.pending.has(this.repo), "Закончи слияние перед reset.");
      const branch = assert(await git.currentBranch(this.args()), "HEAD должен указывать на ветку.");
      const prior = await this.resolve();
      const oid = await this.resolve(ref);
      if (mode === "--hard") await git.checkout({...this.args(), ref: oid, force: true});
      await this.ref(this.repo, "refs/heads/" + branch, oid);
      await this.ref(this.repo, "HEAD", "refs/heads/" + branch, true);
      this.reflogs.get(this.repo).unshift(oid + " reset: " + ref, prior + " сохранённая позиция");
      return "HEAD → " + short(oid);
    }
    async revert(ref) {
      const records = await git.statusMatrix(this.args());
      assert(records.every(([, head, work, stage]) => head === work && head === stage), "Для revert нужен чистый репозиторий.");
      const oid = await this.resolve(ref);
      const {commit} = await git.readCommit({...this.args(), oid});
      assert(commit.parent.length === 1, "В тренажёре revert работает для обычного коммита с одним родителем.");
      const parent = commit.parent[0];
      const list = async ref => git.listFiles({...this.args(), ref});
      const files = new Set([...(await list(oid)), ...(await list(parent))]);
      const patch = {};
      for (const file of files) {
        const before = await this.blob(parent, file);
        const after = await this.blob(oid, file);
        if (before === after) continue;
        assert(after === await this.working(file), "Revert в тренажёре доступен, пока изменённые строки совпадают с отменяемым снимком.");
        patch[file] = before;
      }
      await this.writeFiles(patch, true);
      return short(await this.commit('Revert "' + firstLine(commit.message) + '"'));
    }
    async differences(from, to, only) {
      const paths = only ? [only] : [...new Set([
        ...(await git.statusMatrix(this.args())).map(([file]) => file),
        ...(from !== "INDEX" ? await git.listFiles({...this.args(), ref: from}) : []),
        ...(!["WORK", "INDEX"].includes(to) ? await git.listFiles({...this.args(), ref: to}) : [])
      ])].sort();
      const read = (base, file) => base === "INDEX" ? this.index(file)
        : base === "WORK" ? this.working(file) : this.blob(base, file);
      const diff = [];
      for (const file of paths) {
        const head = await read(from, file);
        const next = await read(to, file);
        if (head === next) continue;
        const lines = text => text === null ? [] : text.replace(/\n$/, "").split("\n");
        diff.push("--- " + (head === null ? "/dev/null" : "a/" + file),
          "+++ " + (next === null ? "/dev/null" : "b/" + file),
          ...lines(head).map(line => "-" + line), ...lines(next).map(line => "+" + line));
      }
      return diff.join("\n") || "(нет различий)";
    }
    see(kind) {
      if (!this.audit.has(this.repo)) this.audit.set(this.repo, new Set());
      this.audit.get(this.repo).add(kind);
    }
  }

  Lab.prototype.status = async function (repo = this.repo) {
    const branch = await git.currentBranch(this.args(repo));
    const head = await this.resolve("HEAD", repo);
    const pending = this.pending.get(repo);
    const items = await git.statusMatrix(this.args(repo));
    const changes = items.map(([file, h, w, i]) => {
      if (pending?.paths.includes(file) && i === 0 && h) return "конфликт · " + file;
      if (h === w && h === i) return null;
      const tags = [];
      if (h !== i) tags.push(i ? "в индексе" : "удаление в индексе");
      if (w !== i) tags.push(w ? (h || i ? "изменён" : "новый") : "удалён");
      return tags.join(" + ") + " · " + file;
    }).filter(Boolean);
    return [repo + " · HEAD → " + (branch || short(head)),
      ...(pending ? ["Слияние: " + pending.paths.join(", ")] : []),
      ...(changes.length ? changes : ["Рабочее дерево чистое."])].join("\n");
  };

  Lab.prototype.gitCommand = async function (command, args) {
    const options = this.args();
    const [a, b, c] = args;
    switch (command) {
      case "status":
        assert(!args.length, "Используй git status без параметров.");
        this.see("status");
        return this.status();
      case "add":
      case "rm": {
        assert(a && args.length <= 30, "Укажи путь хотя бы к одному файлу.");
        let paths = args[0] === "--" ? args.slice(1) : args;
        if (command === "add" && (a === "." || a === "-A")) {
          assert(args.length === 1, "Пример: git add .");
          paths = (await git.statusMatrix(options)).map(([file]) => file);
        }
        for (const file of paths) {
          filePath(file);
          const live = await this.working(file);
          if (command === "rm" || live === null) {
            assert(live !== null || await this.index(file) !== null || await this.blob("HEAD", file) !== null,
              "Файл не найден: " + file);
            await git.remove({...options, filepath: file});
            if (command === "rm") await this.applyWorking(file, null);
          } else await git.add({...options, filepath: file});
          const pending=this.pending.get(this.repo);
          if(this.visualMode && pending?.paths.includes(file)){
            (pending.prepared??=new Set()).add(file);
          }
        }
        return "Индекс обновлён.";
      }
      case "diff": {
        const staged = a === "--staged" || a === "--cached";
        const paths = (staged ? args.slice(1) : args).filter(x => x !== "--");
        assert(paths.length <= 1, "Используй git diff [--staged] [файл].");
        this.see(staged ? "staged-diff" : "diff");
        return this.differences(staged ? "HEAD" : "INDEX", staged ? "INDEX" : "WORK", paths[0] && (filePath(paths[0]), paths[0]));
      }
      case "commit": {
        assert(a === "-m" && args.length === 2 && b.trim() && b.length <= 200,
          'Укажи сообщение, например git commit -m "Обновить инструкцию".');
        const matrix = await git.statusMatrix(options);
        assert(this.pending.has(this.repo) || matrix.some(([, h, , i]) => h !== i),
          "Индекс совпадает с HEAD. Сначала добавь изменения через git add.");
        return short(await this.commit(b)) + " " + firstLine(b);
      }
      case "log": {
        assert(args.every(x => ["--oneline", "--graph", "--all"].includes(x)),
          "В лаборатории git log принимает --oneline, --graph, --all.");
        this.see("log");
        const branches = args.includes("--all") ? await git.listBranches(options) : ["HEAD"];
        const seen = new Set();
        const lines = [];
        for (const ref of branches) {
          for (const {oid, commit} of await git.log({...options, ref, depth: 25})) {
            if (seen.has(oid)) continue;
            seen.add(oid);
            lines.push(short(oid) + " " + firstLine(commit.message)
              + (args.includes("--graph") ? "  ← " + commit.parent.map(short).join(" ") : ""));
          }
        }
        return lines.join("\n");
      }
      case "show": {
        assert(args.length <= 1, "Укажи одну ссылку, например git show HEAD.");
        const ref = a || "HEAD";
        const position = ref.indexOf(":");
        this.see("show");
        if (position >= 0) {
          const file = ref.slice(position + 1);
          filePath(file);
          const text = await this.blob(ref.slice(0, position), file);
          return assert(text !== null, "Файл отсутствует в снимке.") && text;
        }
        const {oid, commit} = await git.readCommit({...options, oid: await this.resolve(ref)});
        const diff = commit.parent.length ? "\n" + await this.differences(commit.parent[0], oid) : "";
        return short(oid) + " " + firstLine(commit.message) + diff;
      }
      case "branch": {
        if (a === "-a" && args.length === 1) {
          this.see("refs");
          return [...await git.listBranches(options), ...(await git.listBranches({...options, remote: "origin"}))
            .map(name => "origin/" + name)].join("\n");
        }
        if (!args.length) {
          const current = await git.currentBranch(options);
          this.see("refs");
          return (await git.listBranches(options)).map(name => (name === current ? "* " : "  ") + name).join("\n");
        }
        assert(args.length <= 2, "Используй git branch [имя [ссылка]].");
        localBranch(a);
        await git.writeRef({...options, ref: "refs/heads/" + a, value: await this.resolve(b || "HEAD")});
        return "Создана ветка " + a + ".";
      }
      case "switch":
      case "checkout": {
        assert(!this.pending.has(this.repo), "Сначала закончи слияние или введи git merge --abort.");
        const create = a === "-c" || a === "-b";
        assert(create ? [2,3].includes(args.length) : args.length === 1, "Используй git switch [-c] имя_ветки.");
        const branch = create ? b : a;
        localBranch(branch);
        if (create) await git.writeRef({...options, ref: "refs/heads/" + branch, value: await this.resolve(c || "HEAD")});
        await git.checkout({...options, ref: branch});
        this.reflogs.get(this.repo).unshift(await this.resolve() + " switch: " + branch);
        return "HEAD → " + branch;
      }
      case "merge":
        if (a === "--abort" && args.length === 1) {
          const pending = assert(this.pending.get(this.repo), "Слияние не начато.");
          await git.abortMerge(options);
          for (const file of pending.autoAdded) {
            await git.remove({...options, filepath:file});
            await this.applyWorking(file, null);
          }
          this.pending.delete(this.repo);
          return "Слияние отменено.";
        }
        assert(args.length === 1 || (a === "--ff-only" && args.length === 2), "Используй git merge [--ff-only] ссылка.");
        return this.merge(b || a, a === "--ff-only");
      case "restore": {
        const staged = a === "--staged";
        const paths = (staged ? args.slice(1) : args).filter(x => x !== "--");
        assert(paths.length === 1, "Используй git restore [--staged] файл.");
        const [file] = paths;
        filePath(file);
        if (staged) {
          const blob = await this.blob("HEAD", file);
          if (blob === null) await git.remove({...options, filepath: file});
          else await git.resetIndex({...options, filepath: file});
        } else {
          const blob = await this.index(file);
          assert(blob !== null, "В индексе нет этого файла.");
          await this.applyWorking(file, blob);
        }
        return staged ? "Индекс восстановлен из HEAD." : "Рабочий файл восстановлен из индекса.";
      }
      case "revert":
        assert((args.length === 1) || (a === "--no-edit" && args.length === 2), "Используй git revert [--no-edit] ссылка.");
        return this.revert(b || a);
      case "reset":
        assert(args.length === 2 && ["--soft", "--hard"].includes(a), "Используй git reset --soft|--hard ссылка.");
        return this.reset(a, b);
      case "reflog":
        assert(!args.length, "Используй git reflog без аргументов.");
        this.see("reflog");
        return this.reflogs.get(this.repo).map((text, i) => "HEAD@{" + i + "} " + text.replace(/^[a-f0-9]{40}/, short(text))).join("\n");
      case "remote":
        assert(!a || (a === "-v" && args.length === 1), "Используй git remote -v.");
        this.see("remote");
        return (await git.listRemotes(options)).map(item => item.remote + (a ? "\t" + item.url + " (локальный учебный сервер)" : "")).join("\n");
      case "clone":
        assert(a === "origin" && args.length === 2, "Используй git clone origin имя_копии.");
        await this.clone(b);
        return "Репозиторий склонирован в /" + b + ".";
      case "fetch":
        assert(!a || (a === "origin" && args.length === 1), "Используй git fetch origin.");
        await this.fetch();
        return "Ссылки origin/* обновлены. HEAD не менялся.";
      case "pull": {
        const flags = args.filter(x => x.startsWith("--"));
        const plain = args.filter(x => !x.startsWith("--"));
        assert(flags.every(x => x === "--ff-only") && ["origin", undefined].includes(plain[0]) && plain.length <= 2,
          "Используй git pull [--ff-only] origin ветка.");
        const branch = plain[1] || await git.currentBranch(options);
        await this.fetch();
        return this.merge("origin/" + branch, flags.includes("--ff-only"));
      }
      case "push": {
        assert(a === "origin" && args.length === 2, "Используй git push origin ветка или git push origin refs/tags/тег.");
        if (b.startsWith("refs/tags/")) {
          assert(this.fixture.remote, "В задании нет origin.");
          localBranch(b.slice(10));
          const oid = await this.resolve(b);
          const previous = await this.maybeResolve(b, "origin");
          assert(!previous || previous === oid, "Такой тег уже опубликован с другим адресом.");
          await this.copyObjects(this.repo, "origin");
          await this.ref("origin", b, oid);
          return "Тег опубликован.";
        }
        localBranch(b);
        return this.push(b);
      }
      case "tag":
        if (!args.length) {
          this.see("tags");
          return (await git.listTags(options)).join("\n") || "(нет тегов)";
        }
        if (a === "-a") {
          assert(args.length === 4 && c === "-m" && args[3].trim(), "Используй git tag -a ТЕГ -m 'Описание'.");
          localBranch(b);
          await git.annotatedTag({...options, ref: b, message: args[3], tagger: this.author()});
          return "Создан аннотированный тег " + b + ".";
        }
        assert(args.length <= 2, "Используй git tag ИМЯ [ссылка].");
        localBranch(a);
        await git.tag({...options, ref: a, object: await this.resolve(b || "HEAD")});
        return "Создан тег " + a + ".";
      default: throw new Error("Эта лаборатория не поддерживает git " + (command || "без подкоманды") + ".");
    }
  };

  Lab.prototype.evaluate = async function () {
    if(this.visualMode && this.fixture.exampleConfig) {
      // Fixed demo rule: prefer a local setting and fall back to a tracked default.
      const current=await this.working('local.cfg') || await this.working('default.cfg');
      const passed=current==='demo\n';
      this.checked.set(this.repo,passed);
      return passed?'OK · demo':'Нет настройки';
    }
    const tests = this.fixture.tests || {};
    const outcomes = [];
    for (const [file, want] of Object.entries(tests)) {
      const current = await this.working(file);
      outcomes.push(current === want ? "OK " + file : "Ошибка сценария " + file);
    }
    const passed = Object.keys(tests).length > 0 && outcomes.every(item => item.startsWith("OK "));
    this.checked.set(this.repo, passed);
    this.see("test");
    return outcomes.join("\n") || "Для задания нет сценария проверки.";
  };

  Lab.prototype.labCommand = async function (command, args) {
    const [a, b, c] = args;
    switch (command) {
      case "test":
        assert(!args.length, "Используй pylab test для проверки учебного сценария.");
        return this.evaluate();
      case "issue":
        assert(!args.length && this.fixture.issue, "В этом задании нет учебной заявки.");
        this.see("issue");
        return "[Симуляция] " + this.fixture.issue;
      case "host":
        assert(!args.length && this.fixture.transport, "В этом задании нет сценария подключения.");
        this.see("host");
        return "[Симуляция] git.example.test · опубликованный отпечаток: " + this.fixture.transport.trusted
          + " · предъявлен: " + this.fixture.transport.presented;
      case "connect": {
        const transport = assert(this.fixture.transport, "В задании нет сценария транспорта.");
        assert((a === "ssh" && args.length === 2) || (a === "https" && args.length === 1),
          "Используй pylab connect ssh ОТПЕЧАТОК или pylab connect https.");
        if (a === "ssh") assert(b === transport.trusted && b === transport.presented,
          "Соединение отклонено: отпечаток не совпадает. Сверь pylab host.");
        this.transports.set(this.repo, a);
        return "[Симуляция] Проверка учебного соединения успешна: " + a;
      }
      case "reject":
        assert(a === "ssh" && args.length === 1 && this.fixture.transport
          && this.fixture.transport.trusted !== this.fixture.transport.presented,
          "Используй pylab reject ssh при несовпадении отпечатков.");
        this.transports.set(this.repo, "rejected-ssh");
        return "[Симуляция] SSH отклонён, данные не отправлены.";
      case "review": {
        assert(a && b && args.length === 2, "Используй pylab review БАЗА ВЕТКА.");
        const base = await this.resolve(a);
        const feature = await this.resolve(b);
        assert(base !== feature, "Ветка не содержит отдельного снимка для проверки.");
        this.see("review");
        return "[Симуляция] Обзор " + a + " → " + b + "\n" + await this.differences(a, b);
      }
      case "pr": {
        assert(this.fixture.issue && this.fixture.remote && args.length === 3 && c.trim(), "Используй pylab pr БАЗА ВЕТКА 'Краткое описание'.");
        localBranch(a);
        localBranch(b);
        assert(a !== b, "Укажи разные базовую и рабочую ветки.");
        const base = await this.resolve(a, "origin");
        const head = await this.resolve(b, "origin");
        assert(base !== head, "На сервере нет отдельного коммита для запроса.");
        this.prs.push({base: a, branch: b, head, title: c});
        return "[Симуляция] Открыт запрос " + b + " → " + a + ": " + c;
      }
      case "release": {
        assert(this.fixture.remote && args.length === 2 && b.trim(), "Используй pylab release ТЕГ 'Описание'.");
        localBranch(a);
        const tag = await this.resolve("refs/tags/" + a, "origin");
        this.release = {tag: a, oid: tag, notes: b};
        return "[Симуляция] Опубликована карточка выпуска " + a + ".";
      }
      default: throw new Error("Неизвестная учебная команда pylab.");
    }
  };

  Lab.prototype.command = async function (name, args) {
    const [a, b, c] = args;
    if (name === "git") return this.gitCommand(a, args.slice(1));
    if (name === "pylab") return this.labCommand(a, args.slice(1));
    switch (name) {
      case "pwd":
        assert(!args.length, "Используй pwd без аргументов.");
        return "/" + this.repo;
      case "cd":
        assert(args.length === 1, "Укажи имя рабочего клона.");
        assert(this.repos.has(a.replace(/^\//, "")), "Нет такой рабочей копии. Посмотри список через ls /.");
        this.repo = a.replace(/^\//, "");
        return "/" + this.repo;
      case "ls":
        assert(!args.length || (args.length === 1 && a === "/"), "Используй ls или ls /.");
        return (a ? [...this.repos] : (await this.fs.readdir("/" + this.repo)).filter(name => name !== ".git")).join("  ");
      case "cat":
        assert(a && args.length === 1, "Укажи один файл после cat.");
        filePath(a);
        return assert(await this.working(a) !== null, "Нет такого файла: " + a) && await this.working(a);
      case "write":
      case "append": {
        assert(args.length === 2, "Используй " + name + " файл 'текст'.");
        filePath(a);
        const text = contents(b).replaceAll("\\n", "\n");
        const newText = text.endsWith("\n") ? text : text + "\n";
        const prior = name === "append" ? await this.working(a) || "" : "";
        await this.applyWorking(a, prior + newText);
        return "Запись: " + a;
      }
      case "echo":
        if ([">", ">>"].includes(b) && args.length === 3) return this.command(b === ">" ? "write" : "append", [c,a]);
        if (args.length === 1) return a;
        throw new Error("Используй echo 'текст' > файл или команду write.");
      case "rm":
        assert(args.length === 1, "Укажи один файл после rm.");
        filePath(a);
        assert(await this.working(a) !== null, "Нет такого файла: " + a);
        await this.applyWorking(a, null);
        return "Удалён: " + a;
      default: throw new Error("Неизвестная команда «" + name + "». Доступные команды перечислены над редактором.");
    }
  };

  function readable(value) {
    return value === null ? "файл отсутствует" : JSON.stringify(value);
  }

  Lab.prototype.criterion = async function ({kind, repo = this.repo, file, value, ref, from, other, count, annotated, text}) {
    switch (kind) {
      case "work":
      case "index":
      case "file": {
        const got = kind === "work" ? await this.working(file, repo)
          : kind === "index" ? await this.index(file, repo)
          : await this.blob(ref || "HEAD", file, repo);
        return [got === value, "Проверь " + repo + "/" + file + ": " + readable(got) + "."];
      }
      case "branch": {
        const current = await git.currentBranch(this.args(repo));
        return [current === value, "Активная ветка " + repo + ": " + current + "."];
      }
      case "clean": {
        const matrix = await git.statusMatrix(this.args(repo));
        const ok = !this.pending.has(repo) && matrix.every(([,h,w,i]) => h === w && h === i);
        return [ok, "После операции проверь git status в /" + repo + "."];
      }
      case "count": {
        const n = (await git.log({...this.args(repo), ref: ref || "HEAD"})).length;
        return [n === count, "В истории " + n + " коммитов. Проверь git log --graph."];
      }
      case "parents": {
        const {commit} = await git.readCommit({...this.args(repo), oid: await this.resolve(ref || "HEAD", repo)});
        return [commit.parent.length === count, "У вершины " + commit.parent.length + " родительских коммитов."];
      }
      case "message": {
        const {commit} = await git.readCommit({...this.args(repo), oid: await this.resolve(ref || "HEAD", repo)});
        const line = firstLine(commit.message);
        return [value ? line === value : line.length >= (count || 8), "Тема последнего коммита: " + line + "."];
      }
      case "exists":
      case "same":
      case "contains": {
        const oid = await this.maybeResolve(ref, repo);
        if (kind === "exists") return [Boolean(oid), "Не найдена ссылка " + ref + " в /" + repo + "."];
        const expected = await this.maybeResolve(from, other || repo);
        if (!oid || !expected) return [false, "Проверь наличие обеих ссылок: " + ref + " и " + from + "."];
        const ok = oid === expected || kind === "contains"
          && await git.isDescendent({...this.args(repo), oid, ancestor: expected});
        return [ok, ref + " → " + short(oid) + ", " + from + " → " + short(expected) + "."];
      }
      case "seen":
        return [this.audit.get(repo)?.has(value), "Покажи соответствующее состояние в выводе лаборатории."];
      case "repo":
        return [this.repos.has(value), "Нет рабочей копии /" + value + "."];
      case "tested":
        return [this.checked.get(repo) && (await Promise.all(
          Object.entries(this.fixture.tests || {}).map(async ([path, want]) =>
            await this.working(path, repo) === want))).every(Boolean), "Запусти pylab test после исправления."];
      case "transport":
        return [this.transports.get(repo) === value, "Проверь отпечаток и выбери требуемое действие через pylab."];
      case "pr": {
        const found = this.prs.find(pr => pr.base === (ref || "main") && pr.branch === value);
        return [found && found.head === await this.resolve(value, "origin"),
          "Опубликуй ветку в origin и затем открой запрос к целевой ветке."];
      }
      case "tag": {
        const oid = await this.maybeResolve("refs/tags/" + value, repo);
        if (!oid) return [false, "Создай тег " + value + " в /" + repo + "."];
        const actual = await git.readObject({...this.args(repo), oid, format: "parsed"});
        if (annotated && actual.type !== "tag") return [false, "Создай аннотированный тег с сообщением."];
        const object = actual.type === "tag" ? actual.object.object : oid;
        const wanted = await this.maybeResolve(ref || "HEAD", repo);
        return [wanted !== null && object === wanted, "Проверь, на какой коммит указывает тег."];
      }
      case "release":
        return [this.release?.tag === value, "После отправки тега создай карточку выпуска через pylab release."];
      case "missing":
        return [(await this.maybeResolve(ref, repo)) === null, "Ссылка " + ref + " всё ещё существует."];
      default:
        throw new Error("Неизвестное условие упражнения: " + kind + (text || ""));
    }
  };

  Lab.prototype.snapshot = async function () {
    const lines = [await this.status()];
    for (const repo of [...this.repos, ...(this.fixture.remote ? ["origin"] : [])]) {
      const refs = await git.listBranches(this.args(repo));
      const tags = await git.listTags(this.args(repo));
      const remote = repo !== "origin" ? await git.listBranches({...this.args(repo), remote: "origin"}) : [];
      lines.push("\n/" + repo, ...(await Promise.all(refs.map(async ref => "  " + ref + " → " + short(await this.resolve(ref, repo))))),
        ...(await Promise.all(remote.map(async ref => "  origin/" + ref + " → " + short(await this.resolve("origin/" + ref, repo))))),
        ...tags.map(tag => "  тег " + tag));
    }
    lines.push("\nКоммит ← родители");
    for (const {oid, commit} of await git.log({...this.args(), depth: 10})) {
      lines.push(short(oid) + " ← " + (commit.parent.map(short).join(" ") || "∅") + " · " + firstLine(commit.message));
    }
    return lines.join("\n");
  };

  // Read only from this worker's Lab. No display strings are parsed.
  Lab.prototype.visualState = async function () {
    const repos=[];
    for (const repo of [...this.repos,...(this.fixture.remote?['origin']:[])]) {
      const args=this.args(repo),remote=repo==='origin';
      const symbolicRef=await git.currentBranch(args),oid=await this.resolve('HEAD',repo);
      const names=await git.listBranches(args);
      if(!remote)for(const branch of await git.listBranches({...args,remote:'origin'}))names.push('origin/'+branch);
      const refs=[],commits=new Map();
      for(const name of names){
        const tip=await this.resolve(name,repo);
        refs.push({name,oid:tip});
        for(const row of await git.log({...args,ref:tip,depth:12}))
          commits.set(row.oid,{oid:row.oid,parents:row.commit.parent,message:firstLine(row.commit.message)});
      }
      const tags=[];
      for(const name of await git.listTags(args)){
        const id=await this.resolve('refs/tags/'+name,repo);
        const object=await git.readObject({...args,oid:id});
        tags.push({name,oid:object.type==='tag'?object.object.object:id});
      }
      const files=[];
      const matrix=remote?[]:await git.statusMatrix(args);
      const paths=new Set(matrix.map(row=>row[0]));
      // Include ignored files only when requested by the teaching fixture.
      if(!remote)for(const path of this.fixture.inspect||[])paths.add(path);
      for(const path of paths){
        const pending=this.pending.get(repo);
        const unresolved=!!pending?.paths.includes(path)&&!pending.prepared?.has(path);
        files.push({path,unresolved,ignored:this.fixture.inspect?await git.isIgnored({...args,filepath:path}):false,head:await this.blob('HEAD',path,repo),index:await this.index(path,repo),worktree:await this.working(path,repo)});
      }
      repos.push({repo,head:{symbolicRef,oid},refs,commits:[...commits.values()],tags,files,
        conflict:this.pending.get(repo)?.paths||[],reflog:this.reflogs.get(repo)||[]});
    }
    return structuredClone({repos,active:this.repo,checked:Object.fromEntries(this.checked),prs:this.prs,release:this.release,transports:[...this.transports]});
  };

  async function runGit(task, text) {
    const lab = new Lab(task.fixture || {});
    lab.visualMode=task.visualMode;
    await lab.setup();
    const visualFrames=task.visualMode?[{command:'',state:await lab.visualState()}]:null;
    const lines = [];
    const errors = [];
    let source = String(text || "");
    if (source.length > 16000) {
      errors.push("Сценарий должен содержать не более 16000 символов.");
      source = "";
    }
    let executed = 0;
    for (const line of source.split(/\r?\n/)) {
      if (!line.trim() || line.trim().startsWith("#")) continue;
      if (++executed > 75) {
        errors.push("Слишком много строк с командами (предел 75).");
        break;
      }
      lines.push("$ " + line);
      const mark=lines.length, prior=errors.length;
      try {
        const [name, ...args] = tokenize(line.trim());
        const response = await lab.command(name, args);
        if (response) lines.push(response.trimEnd());
      } catch (error) {
        errors.push(error.message);
        lines.push("Ошибка: " + error.message);
      }
      if(visualFrames)visualFrames.push({command:line,state:await lab.visualState(),
        output:lines.slice(mark).join('\n'),exitCode:Number(errors.length>prior)});
    }
    const cases = [];
    for (const check of task.checks || []) {
      try {
        const [passed, diagnostic] = await lab.criterion(check);
        cases.push({name: check.name, passed: Boolean(passed), diagnostic: passed ? "" : diagnostic});
      } catch (error) {
        cases.push({name: check.name, passed: false, diagnostic: "Проверь состояние репозитория. " + error.message});
      }
    }
    if (errors.length || !executed) {
      cases.push({name: "Сценарий выполнен", passed: false, diagnostic: errors[0] || "Введи и выполни команды."});
    }
    return {...(visualFrames?{visualFrames}:{}),output: lines.join("\n").slice(0, 32000), snapshot: await lab.snapshot(), exitCode: errors.length ? 1 : 0, cases};
  }
  globalThis.runGit = runGit;
  if (typeof module !== "undefined" && module.exports) module.exports = {runGit};
})();
