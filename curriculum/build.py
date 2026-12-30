"""Compile the authored module to static data and exercise it with PyLab's runner."""
import argparse
import module4
import ast
import hashlib
import json
import re
from pathlib import Path
import runpy
import sys
import textwrap

ROOT = Path(__file__).resolve().parents[1]
execute = runpy.run_path(str(ROOT / 'runtime/execute.py'))['_execute']
BLOCKS = ('basics', 'design', 'architecture')
# Course and lesson indexes in courses.js, in syllabus order.
AI = [(0, 5), (1, 5), (0, 12), (2, 12), (1, 6), (2, 3),
      (0, 4), (0, 4), (1, 13), (1, 7), (1, 14), (0, 4),
      (0, 5), (1, 5), (1, 13), (1, 1), (2, 5), (2, 2)]
PRIOR = [[15, 17], [54, 40], [55, 41], [56, 17], [57, 16], [58, 14],
         [59], [60, 56], [61, 9], [62, 57], [63, 56], [64],
         [65, 19], [66, 41], [67, 37], [68, 64], [69, 60], [70, 67]]
MIT = 'https://web.mit.edu/6.102/www/sp25/classes/'
FURTHER = {
    59: ('MIT 6.102 · Инварианты', MIT + '07-abstraction-functions-rep-invariants/#how_to_establish_invariants',
         'Проверь два момента. Правило выполняется сразу после создания объекта? Сохраняет ли его каждое изменение?'),
    63: ('MIT 6.102 · Равенство и идентичность', MIT + '10-equality/#equality_in_python_and_typescriptjavascript',
         'Сравни две ссылки на один список и два разных списка с одинаковыми элементами. Какой результат дадут is и ==?'),
    70: ('MIT 6.102 · Границы в тестах', MIT + '02-testing/#include_boundaries_in_the_partition',
         'Раздели входы на группы по ожидаемому поведению. Подбери примеры на границе групп и по обе стороны от неё.'),
}
# Only check syntax when the exercise explicitly asks to practise it.
SKILLS = {
    '65.0': 'super', '65.3': 'super',
    '68.0': 'math', '68.1': 'bounds', '68.2': 'median', '68.3': 'aliases', '68.0b': 'math_alias',
    **{f'70.{key}': 'assert' for key in ('0', '1', '2', '3', '0b')},
}
data = dict(lessons=[], projects=[], assessments=[], predictionKeys=[])
bank = {}
references = {}
jobs = []


def clean(s):
    return textwrap.dedent(s).strip('\n')


def run(source, **options):
    r = execute(source, **options)
    if r['error'] or r['hint']:
        raise ValueError(f"{source}\n{r['error']} {r['hint']}")
    return r


def output(source, lines):
    text = run(source)['text'].removesuffix('\n')
    parts = text.split('\n')
    assert len(parts) == lines and all(s and s == s.strip() and len(s) <= 50 for s in parts), (source, text)
    jobs.append((dict(source=source), text))
    return parts


def task(name, desc, solution, cases, hint, scaffold, suffix='', starter='', require=''):
    return dict(name=name, desc=desc, solution=clean(solution), cases=list(map(clean, cases)),
                hint=hint, scaffold=scaffold, suffix=clean(suffix), starter=clean(starter), require=require)


def compile_task(i, key, spec):
    a = spec.copy()
    solution, cases = a.pop('solution'), a.pop('cases')
    hint, scaffold = a.pop('hint'), a.pop('scaffold')
    required = [n.strip() for n in a.pop('require').split(',') if n.strip()]
    declarations = {n.name: 'class' if isinstance(n, ast.ClassDef) else 'def'
                    for n in ast.parse(solution).body if isinstance(n, (ast.ClassDef, ast.FunctionDef))}
    defs = {n: declarations[n] for n in required}
    assert key not in bank and len(set(cases)) >= 5, (key, cases)
    if key in SKILLS:
        a['skill'] = SKILLS[key]
    references[key] = solution
    tests = []
    broken = False
    for given in cases:
        def make_job(src):
            return dict(source='\n'.join(filter(None, (given, src, a['suffix']))), lesson=-3, definitions=defs, skill=a.get('skill'))
        job = make_job(solution)
        want = run(**job)['text'].removesuffix('\n')
        assert want, (key, given, 'empty output')
        tests.append(dict(given=given, stdin='', want=want))
        jobs.append((job, want))
        if a['starter']:
            r = execute(**make_job(a['starter']))
            broken |= bool(r['error'] or r['hint'] or r['text'].removesuffix('\n') != want)
    if a['starter']:
        assert broken, (key, 'starter passed every test')
    else:
        del a['starter']
    if not a['suffix']:
        del a['suffix']
    if defs:
        a['definitions'] = defs
    second = f"Выполни вручную на втором примере.\n{cases[1]}\nОжидаемый вывод\n{tests[1]['want']}"
    a.update(id=key, lesson=i, rule=-3, tip=hint, hints=[hint, second, scaffold], tests=tests[:2], total=len(tests))
    bank[key] = tests[2:]
    return a


def lesson(i, **l):
    k = i - 54
    assert 0 <= k < len(AI) and i == first + len(data['lessons']), i
    for field in ('title goal head idea intro code sub explain more walk trace depth trap experiment '
                  'task why ask model hints bridge source review items debug').split():
        assert l[field], (i, field)
    assert l['source'][1].startswith('https://') and len(l['source']) == 3
    assert len(l['review']) >= 6 and len(l['items']) == 4 and len(l['debug']) == 1
    assert l['debug'][0]['starter']
    l['min'] = [30, 35, 40][k // 6]
    if i in FURTHER:
        l['further'] = FURTHER[i]
    l['req'] = PRIOR[k]
    l['future'] = [j + 54 for j, req in enumerate(PRIOR) if i in req]
    l['bridge'] = [*AI[k], l['bridge']]
    l['question'] = 'Что напечатает программа? Введи каждую строку отдельно.'
    for f in ('code', 'trace', 'task'):
        l[f] = clean(l[f])
    assert l['trace'] != l['code']
    for f in ('code', 'trace'):
        r = run(l[f], trace=f == 'trace')
        assert r['text'], (i, f)
        jobs.append((dict(source=l[f], trace=f == 'trace'), r['text'].removesuffix('\n')))
    assert 0 < len(r['steps']) < 500
    for step in r['steps']:
        step['out'] = r['text'][:step.pop('offset')].removesuffix('\n')
    l['frames'] = r['steps']
    data['predictionKeys'].append(output(l['task'], 2))
    l['review'] = [[clean(q), *output(clean(q), 1)] for q in l['review']]
    assert len(set(q for q, _ in l['review'])) == len(l['review'])
    l['items'] = [compile_task(i, f'{i}.{j}', t) for j, t in enumerate(l['items'])]
    l['debug'] = [compile_task(i, f'{i}.0b', l['debug'][0])]
    l['must'] = [l['items'][0]['id'], l['items'][-1]['id'], l['debug'][0]['id']]
    data['lessons'].append(l)


def project(i, *steps):
    assert len(steps) == 3
    p, *extra = [compile_task(i, f'oop-p{i}-{n}', t) for n, t in enumerate(steps, 1)]
    # Earlier stages form either a single evolving class or independent components.
    extra[0]['seed'] = [] if i == 71 else [p['id']]
    extra[1]['seed'] = ([p['id']] if i == 71 else []) + [extra[0]['id']]
    data['projects'].append(dict(p, extra=extra, module=2))


def exam(i, title, items):
    assert len(items) == (5 if i == 71 else 4)
    data['assessments'].append(dict(title=title, end=i, items=[
        compile_task(i, f'oop-e{i}-{n}', t) for n, t in enumerate(items, 1)]))


def encode(v):
    return json.dumps(v, ensure_ascii=False, separators=(',', ':'))


def update_asset_urls(check):
    # GitHub Pages caches unversioned assets for 10 minutes. Keep one release
    # identifier across the page, its deferred scripts, checks and Python worker.
    index = ROOT / 'index.html'
    html = index.read_text(encoding='utf-8')
    resource = re.compile(r'((?:src|href)="([\w./-]+\.(?:js|css)))(?:\?v=[a-f0-9]+)?"')
    files = [m[2] for m in resource.finditer(html)]
    files += module4.ASSETS
    files += ['checks.json', 'module3-checks.json', 'python-worker.js', 'runtime/execute.py']
    digest = hashlib.sha256()
    for path in files:
        digest.update(path.encode())
        digest.update((ROOT / path).read_bytes().replace(b'\r\n', b'\n'))
    version = digest.hexdigest()[:12]
    updated = resource.sub(lambda m: f'{m[1]}?v={version}"', html)
    if updated != html:
        if check:
            sys.exit('Stale asset URLs. Run python curriculum/build.py')
        index.write_text(updated, encoding='utf-8')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='fail on stale generated files')
    parser.add_argument('--block', choices=BLOCKS, help='validate only one author file')
    parser.add_argument('--jobs', type=Path, help='export expected outputs for browser tests outside the distribution')
    args = parser.parse_args()
    first = 54 + (6 * BLOCKS.index(args.block) if args.block else 0)
    blocks = [args.block] if args.block else BLOCKS
    for name in blocks:
        runpy.run_path(str(ROOT / 'curriculum' / (name + '.py')), init_globals=dict(
            lesson=lesson, task=task, project=project, exam=exam))
    assert len(data['lessons']) == len(blocks) * 6
    assert len(data['projects']) == len(data['assessments']) == len(blocks)
    print(f"{len(data['lessons'])} lessons, {len(bank)} tasks, {sum(len(v)+2 for v in bank.values())} cases, "
          f"{sum(len(l['review']) for l in data['lessons'])} cards, {len(jobs)} executions")
    if args.jobs:
        args.jobs.write_text(encode(dict(jobs=jobs, solutions=references)), encoding='utf-8')
    if not args.block:
        for path, content in [('module3.js', '// Generated by curriculum/build.py\nconst oopModule=' + encode(data) + ';\n'),
                              ('module3-checks.json', encode(bank) + '\n')]:
            if args.check:
                if (ROOT / path).read_text(encoding='utf-8') != content:
                    sys.exit(f'{path} is stale. Run python curriculum/build.py')
            else:
                (ROOT / path).write_text(content, encoding='utf-8')
        module4.build(args.check)
        update_asset_urls(args.check)
