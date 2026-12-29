import builtins, ast, io, json, linecache, reprlib, sys, traceback, contextlib, types, math

def _execute(source, stdin="", trace=False, lesson=-1, initial=None):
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
                for name, value in scope.items():
                    if name.startswith("__") or isinstance(value, (types.ModuleType, types.FunctionType, type)):
                        continue
                    if len(variables) == 20:
                        break
                    try:
                        variables[name[:80]] = reprlib.repr(value)[:160]
                    except Exception:
                        variables[name[:80]] = "…"
                stack=[]
                parent=frame
                while parent and parent.f_code.co_filename==filename and len(stack)<12:
                    stack.append(parent.f_code.co_name)
                    parent=parent.f_back
                steps.append(dict(line=prev, vars=variables, offset=output.tell(), scope=frame.f_code.co_name,stack=stack[::-1]))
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
        if len(source)>64000 or len(stdin)>16000:
            raise ValueError("Сократи программу до 64 000 символов, а ввод до 16 000.")
        tree=ast.parse(source, filename)
        code=compile(tree, filename, "exec")
        with contextlib.redirect_stdout(output), contextlib.redirect_stderr(output):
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

