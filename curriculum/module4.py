"""Compile the two author files, check stable IDs and produce a reproducible local kit."""
import io
import json
from pathlib import Path
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[1]
LAB = ROOT / 'labs/m4'
ASSETS = ['labs/m4/' + name for name in ('worker.js','shell.js','git.js','git-vendor/index.umd.min.js','git-vendor/buffer-worker.js','booking.zip')]


def kit():
    directory = LAB / 'local'
    out = io.BytesIO()
    with zipfile.ZipFile(out, 'w') as archive:
        for path in sorted(directory.rglob('*')):
            rel = path.relative_to(directory)
            if set(rel.parts) & {'.git','__pycache__','.venv','work','.ruff_cache'} or not path.is_file():
                continue
            assert not path.is_symlink() and path.suffix not in {'.pyc','.json'}
            entry = zipfile.ZipInfo('pylab-m4/' + rel.as_posix())
            entry.create_system = 3
            entry.external_attr = (0o100755 if path.name in {'pylab-check','report.sh'} else 0o100644) << 16
            archive.writestr(entry, path.read_bytes().replace(b'\r\n',b'\n'))
    return out.getvalue()


def compile_course():
    sources = json.loads((LAB/'sources.json').read_text(encoding='utf8'))
    catalog = dict(lessons=[], projects=[], assessments=[], guides={}, sources=sources)
    answers = {}
    for runtime in ['shell','git']:
        raw = subprocess.check_output(['node','-e',
            f'require("./{runtime}-course.js");process.stdout.write(JSON.stringify(globalThis.{runtime}Course))'], cwd=LAB)
        block = json.loads(raw)
        catalog['guides'][runtime] = block['guide']
        assert isinstance(block['guide'],str) and block['guide']
        for kind in ['lessons','projects','assessments']:
            for unit in block[kind]:
                number = unit.get('n') if kind=='lessons' else unit['after']
                prefix = f'm4.{kind[0]}{number:02}'
                assert unit['title']
                if kind=='lessons':
                    assert all(unit.get(k) for k in ('goal','theory','trap','product','local','level'))
                    assert len(unit['review'])==6 and len({q for q,a in unit['review']})==6
                    assert all(q and a and '\n' not in a for q,a in unit['review'])
                    assert len(unit['examples'])>=2 and all(e['code'] and e['explain'] for e in unit['examples'])
                    assert all(unit['predict'][k] for k in ('question','answer','why'))
                    assert unit['decision']['question'] and unit['decision']['model']
                    extra={1:'wsl',10:'venv',12:'vscode',13:'ruff',20:'ssh',21:'pr'}.get(number)
                    if extra and extra not in unit['sourceRefs']:
                        unit['sourceRefs'].append(extra)
                    assert unit['sourceRefs'] and set(unit['sourceRefs']) <= sources.keys()
                    assert len(unit['tasks'])==5 and unit['tasks'][-1]['starter']
                else:
                    assert unit['desc'] and len(unit['tasks'])==(3 if kind=='projects' else 5 if number==24 else 4)
                unit['runtime']=runtime
                for j,t in enumerate(unit['tasks'],1):
                    key=f'{prefix}.{j}'
                    assert key not in answers and len(t['hints'])==3 and all(t['hints']) and t['desc'] and t['name']
                    answers[key]=t.pop('solution')
                    assert answers[key].strip()
                    t.update(id=key,taskId=key,runtime=runtime,fixtureVersion=1,
                             lessonId=f'm4.l{number:02}',kind='debug' if kind=='lessons' and j==5 else kind)
                catalog[kind].append(unit)
    assert [u['n'] for u in catalog['lessons']]==list(range(1,25))
    for k in ['projects','assessments']:
        assert [u['after'] for u in catalog[k]]==[8,16,24]
    return catalog,answers


def build(check):
    data, answers = compile_course()
    js = 'const systemsModule=' + json.dumps(data,ensure_ascii=False,separators=(',',':')) + ';\n'
    for name,payload in [('data.js',js.encode()),('booking.zip',kit())]:
        path=LAB/name
        if check:
            if not path.exists() or path.read_bytes()!=payload:
                raise SystemExit(f'Stale {name}. Run python curriculum/build.py')
        else:
            path.write_bytes(payload)
    print(f'M4: {len(data["lessons"])} lessons, {len(answers)} graded exercises, 144 review cards')
