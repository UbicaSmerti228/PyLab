import builtins, ast, io, json, linecache, reprlib, sys, traceback, contextlib, types, math, weakref


@contextlib.contextmanager
def _lesson_module(text, namespace):
    """Provide one real importable module for the two-file lab, local to this run."""
    if text is None:
        yield
        return
    import tempfile, os, importlib.util, importlib.machinery
    with tempfile.TemporaryDirectory() as folder:
        with open(os.path.join(folder, 'books.py'), 'w', encoding='utf-8') as f:
            f.write(text)
        # Use the same course import policy in both student files.
        class BooksLoader(importlib.machinery.SourceFileLoader):
            def find_spec(self, fullname, path, target=None):
                if fullname == self.name:
                    return importlib.util.spec_from_loader(fullname, self)

            def exec_module(self, module):
                module.__builtins__ = namespace['__builtins__']
                super().exec_module(module)

        loader = BooksLoader('books', f.name)
        sys.meta_path.insert(0, loader)
        try:
            yield
        finally:
            sys.modules.pop('books', None)
            sys.meta_path.remove(loader)


def _skill_hint(tree, skill):
    """Report a missing construct separately from an incorrect program result."""
    nodes = list(ast.walk(tree))
    if skill == 'assert':
        if not any(isinstance(n, ast.Assert) for n in nodes):
            return 'Запиши проверку через assert внутри тестовой функции.'
    elif skill == 'super':
        if not any(isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == 'super' for n in nodes):
            return 'Вызови метод базового класса через super().'
    else:
        modules = {(a.name, a.asname) for n in nodes if isinstance(n, ast.Import) for a in n.names}
        names = {(n.module, a.name, a.asname) for n in nodes if isinstance(n, ast.ImportFrom) for a in n.names}
        if skill == 'math' and not any(m == 'math' for m, _ in modules):
            return 'Подключи модуль math через import.'
        if skill == 'bounds' and not {'floor', 'ceil'} <= {name for mod, name, _ in names if mod == 'math'}:
            return 'Подключи обе функции с помощью from math import.'
        if skill == 'median' and ('statistics', 'median', None) not in names:
            return 'Получай median через from statistics import.'
        if skill in ('math_alias', 'aliases') and ('math', 'm') not in modules:
            return 'Задай модулю math короткое имя m с помощью as.'
        if skill == 'aliases' and ('statistics', 'median', 'middle') not in names:
            return 'Импортируй median из statistics под именем middle.'
    return ''


def _execute(source, stdin="", trace=False, lesson=-1, initial=None, definitions=None, books=None, skill=None):
    filename = "main.py"
    linecache.cache[filename] = (len(source), None, source.splitlines(True), filename)
    ns = {"__name__":"__main__", "__file__":filename}
    blocked={"js","pyodide","pyodide_js","_pyodide","_pyodide_core","micropip","socket","subprocess","multiprocessing","ctypes","webbrowser","urllib","http","requests"}
    def course_import(name,*args,**kwargs):
        if name.split(".")[0] in blocked:
            raise ImportError("В учебной среде отключён доступ к "+name)
        return builtins.__import__(name,*args,**kwargs)
    ns["__builtins__"] = dict(vars(builtins),__import__=course_import)
    steps = []
    error = ""
    hint = ""
    limit = 65536
    class Buffer(io.StringIO):
        def write(self, text):
            if self.tell()+len(text)>limit:
                raise RuntimeError("Вывод больше 65 536 символов. Уменьши число строк.")
            return super().write(text)
    output = Buffer()
    pending = {}
    # Keep object labels stable across frames without keeping discarded instances alive.
    labels = {}
    def describe(value, objects, depth=0):
        cls = type(value)
        if isinstance(value, property):
            return '@property'
        if isinstance(value, (types.MethodType, types.BuiltinFunctionType)):
            return value.__name__ + '()'
        if cls in (list, tuple) and depth < 3 and any(type(v).__module__ == '__main__' for v in value[:6]):
            left, right = ('[', ']') if cls is list else ('(', ')')
            parts = [describe(v, objects, depth+1) for v in value[:6]]
            if len(value) > 6:
                parts.append('…')
            return left + ', '.join(parts) + (',' if cls is tuple and len(value)==1 else '') + right
        if cls.__module__ != '__main__' or not hasattr(value, '__dict__'):
            return reprlib.repr(value)[:160]
        identity = id(value)
        if identity not in labels or labels[identity][0]() is not value:
            if len(labels) >= 500:
                return cls.__name__
            labels[identity] = (weakref.ref(value), f'{cls.__name__} №{len(labels)+1}')
        label = labels[identity][1]
        if label not in objects and depth < 3 and len(objects) < 8:
            fields = objects[label] = {}
            for key, child in vars(value).items():
                if len(fields) == 10:
                    break
                fields[str(key)[:60]] = describe(child, objects, depth+1)
        return label

    def capture(frame, event, arg):
        if frame.f_code.co_filename != filename:
            return None
        if len(steps) >= 500:
            sys.settrace(None)
            return None
        if event in ("line", "return"):
            prev = pending.pop(id(frame), None)
            if prev:
                scope = frame.f_locals
                variables = {}
                objects = {}
                for name, value in scope.items():
                    if name.startswith("__") or isinstance(value, (types.ModuleType, types.FunctionType, type)):
                        continue
                    if len(variables) == 20:
                        break
                    try:
                        variables[name[:80]] = describe(value, objects)
                    except Exception:
                        variables[name[:80]] = "…"
                stack=[]
                parent=frame
                while parent and parent.f_code.co_filename==filename and len(stack)<12:
                    stack.append(parent.f_code.co_name)
                    parent=parent.f_back
                steps.append(dict(line=prev, vars=variables, offset=output.tell(), scope=frame.f_code.co_name,stack=stack[::-1]))
                if objects:
                    steps[-1]['objects'] = objects
            if event=="line":
                pending[id(frame)] = frame.f_lineno
        return capture
    seen_dict=False
    def watch(frame,event,arg):
        nonlocal seen_dict
        if frame.f_code.co_filename!=filename or seen_dict:
            return None
        if event in ("return","line"):
            for name,obj in frame.f_locals.items():
                if not name.startswith("__") and isinstance(obj,dict) and obj==freqs:
                    seen_dict=True
                    break
        return watch
    if lesson==9:
        freqs = {x:initial.count(x) for x in set(initial)}
    previous=sys.stdin
    sys.stdin = io.StringIO(stdin)
    try:
        if len(source)+len(books or '')>64000 or len(stdin)>16000:
            raise ValueError("Сократи программу до 64 000 символов, а ввод до 16 000.")
        tree=ast.parse(source, filename)
        if definitions:
            for name, kind in definitions.items():
                expected = ast.ClassDef if kind == 'class' else ast.FunctionDef
                if not any(isinstance(n, expected) and n.name == name for n in tree.body):
                    label = 'класс' if kind == 'class' else 'функцию'
                    return dict(text='', error='', hint=f'Определи {label} {name} на верхнем уровне программы.', steps=[])
        if skill:
            missing = _skill_hint(tree, skill)
            if missing:
                return dict(text='', error='', hint=missing, steps=[])
        code=compile(tree, filename, "exec")
        with contextlib.redirect_stdout(output), contextlib.redirect_stderr(output), _lesson_module(books, ns):
            if lesson==9 and not trace:
                sys.settrace(watch)
            elif trace:
                sys.settrace(capture)
            try:
                exec(code, ns)
            finally:
                sys.settrace(None)
        nodes=list(ast.walk(tree))
        if lesson==27 and not any(isinstance(fn,ast.FunctionDef) and any(isinstance(node,ast.Call) and isinstance(node.func,ast.Name) and node.func.id==fn.name for node in ast.walk(fn)) for fn in nodes):
            hint="Добавь рекурсивный вызов функции с меньшим аргументом."
        if lesson==0 and (ns.get("original")!=initial or ns.get("volume")!=initial+5):
            hint="Проверь, остались ли в original и volume исходное и новое значения."
        if lesson==5 and not any(isinstance(n,(ast.If,ast.IfExp)) and n.orelse for n in nodes):
            hint="Примени if и else."
        if lesson in (7,8,9) and not any(isinstance(n,(ast.For,ast.comprehension)) for n in nodes):
            hint="Попробуй решить задачу с помощью цикла for."
        if lesson==9 and not trace and not seen_dict:
            hint="Собери частоты всех слогов в словаре, включая слоги, отличные от «ла»."
        if lesson in (10,11) and not any(isinstance(n,ast.While) for n in nodes):
            hint="Используй цикл while."
    except SystemExit as exc:
        if exc.code: error = "SystemExit: "+str(exc.code)
        elif lesson!=-1: hint="Не завершай проверку через exit()."
    except BaseException as exc:
        tb=exc.__traceback__
        while tb and tb.tb_frame.f_code.co_filename!=filename:
            tb=tb.tb_next
        error="".join(traceback.format_exception(type(exc), exc, tb,limit=-8))[-4000:]
    finally:
        sys.stdin=previous
    return dict(text=output.getvalue(), error=error, hint=hint, steps=steps)

def _batch(request):
    return json.dumps([_execute(**job) for job in json.loads(request)], ensure_ascii=True)

