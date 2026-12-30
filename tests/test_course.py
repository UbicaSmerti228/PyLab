"""Regression and negative tests for the shipped course, independent of the builder."""
import json
from pathlib import Path
import runpy
import subprocess
import unittest

ROOT = Path(__file__).resolve().parents[1]
run = runpy.run_path(str(ROOT / 'runtime/execute.py'))['_execute']
data = json.loads(subprocess.check_output(['node', '-e', """
const fs=require('fs');
eval(['module3.js','course.js'].map(x=>fs.readFileSync(x,'utf8')).join('\\n')+
  ';console.log(JSON.stringify({lessons,projects,assessments,order,predictionKeys}))')
"""], cwd=ROOT))
lessons = data['lessons']


class CourseTests(unittest.TestCase):
    def test_curriculum(self):
        ordered = sum(data['order'], [])
        self.assertEqual(sorted(ordered), list(range(len(lessons))))
        tasks = []
        for i in ordered:
            l = lessons[i]
            rows = l['items'] + l['debug']
            tasks.extend(rows)
            self.assertEqual(len(l['must']), 3)
            self.assertTrue(set(l['must']) <= {r['id'] for r in rows})
            if i >= 54:
                self.assertEqual(len(l['items']), 4)
                self.assertEqual(len(l['debug']), 1)
                self.assertTrue(all(ordered.index(n)<ordered.index(i) for n in l['req']))
                self.assertEqual(len([t for t in l['items'] if t['id'] in l['must']]), 2)
                self.assertTrue(all(len(t['hints']) == 3 for t in rows))
        for p in data['projects']:
            self.assertEqual(len(p['extra']), 2)
            tasks.extend([p,*p['extra']])
        for exam in data['assessments']:
            tasks.extend(exam['items'])
        checks = {}
        for file in ('checks.json', 'module3-checks.json'):
            checks.update(json.loads((ROOT / file).read_text(encoding='utf-8')))
        self.assertEqual(len(tasks), len(checks))
        self.assertEqual({a['id'] for a in tasks}, set(checks))
        for a in tasks:
            self.assertEqual(a['total'], len(a['tests'])+len(checks[a['id']]))
            if a['lesson']>=54:
                self.assertEqual(len(a['tests']),2)
                self.assertGreaterEqual(a['total'],5)
                for case in a['tests']+checks[a['id']]:
                    self.assertTrue(case['given'] and case['want'])

    def test_all_examples(self):
        for i,l in enumerate(lessons):
            with self.subTest(lesson=i):
                for code,expected in l['review']+[[l['task'],'\n'.join(data['predictionKeys'][i])]]:
                    result = run(code)
                    self.assertFalse(result['error'], result['error'])
                    self.assertEqual(result['text'].removesuffix('\n'), expected)
                self.assertFalse(run(l['code'], stdin=l.get('demo',''))['error'])
                trace=run(l['trace'], stdin=l.get('traceInput',''),trace=True)
                self.assertFalse(trace['error'])
                self.assertEqual(trace['text'].rstrip(),l['frames'][-1]['out'].rstrip())
                if i>=54:
                    self.assertEqual([s['line'] for s in trace['steps']], [s['line'] for s in l['frames']])

    def test_missing_skills(self):
        # Correct numbers alone should not satisfy an explicit instruction to import math.
        self.assertTrue(run('def lockers(n, k): return (n+k-1)//k\nprint(lockers(9,4))',skill='math')['hint'])
        self.assertTrue(run('def test_admit(f): return f(18)',skill='assert')['hint'])
        self.assertTrue(run('def pay(self): return self.fare//2',skill='super')['hint'])
        self.assertTrue(run('def Route(): pass', definitions={'Route':'class'})['hint'])
        self.assertTrue(run('from math import ceil',skill='bounds')['hint'])
        self.assertFalse(run('from math import floor\nfrom math import ceil',skill='bounds')['hint'])

    def test_aliases_and_independent_instances(self):
        trace=run('class X: pass\na=X()\nb=a\nc=X()\nb.n=5\nc.n=7',trace=True)['steps']
        step=trace[-1]
        a,b,c=(step['vars'][name] for name in 'abc')
        self.assertEqual(a,b)
        self.assertNotEqual(b,c)
        self.assertEqual(step['objects'][a]['n'],'5')
        self.assertEqual(step['objects'][c]['n'],'7')
        self.assertNotIn('n',trace[4]['objects'][a])

    def test_files_are_isolated(self):
        for v in ('one','two'):
            result = run('import books\nfrom books import name\nprint(name)',books=f'print(__name__)\nname={v!r}')
            self.assertEqual(result['text'],f'books\n{v}\n')
        self.assertIn('ImportError', run('import books',books='import js')['error'])


if __name__ == '__main__':
    unittest.main()
