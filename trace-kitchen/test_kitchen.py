from kitchen import *
import ast,random,unittest,tempfile,subprocess
from pathlib import Path
def own_generated(recipe):
    """Only this module's validated generator output, never a source file or user code."""
    source=emit(recipe)
    tree=ast.parse(source)
    assert sum(isinstance(x,ast.FunctionDef) for x in tree.body)==3
    local={};exec(compile(tree,'<own generated recipe>','exec'),local)
    return local['process'],source
class TestKitchen(unittest.TestCase):
    def test_examples(self):
        expected=[[6,-11,8],[],[-2,-6,-16]]
        # First arrival [8,-3,5,2] -> rotate [2,8,-3,5] -> shift
        # [4,10,-1,7] -> [6,-11,8]. Running totals [1,5,3,6,8].
        for e,ans in zip(EXAMPLES,expected):
            r=interpret(e['values'],e['recipe'])
            self.assertEqual(r['values'],ans);self.assertEqual(own_generated(e['recipe'])[0](e['values']),r)
        r=interpret(EXAMPLES[0]['values'],EXAMPLES[0]['recipe'])
        self.assertEqual(r['checkpoints']['arrival']['values'],[8,-3,5,2])
        self.assertEqual(r['checkpoints']['after_shift']['values'],[4,10,-1,7])
    def test_differential(self):
        rng=random.Random(2763)
        for i in range(800):
            values=[rng.randint(-100,100) for _ in range(rng.randint(0,32))]
            recipe=[]
            for j in range(rng.randrange(13)):
                op=rng.choice(list(OPS));s={'op':op}
                for key,bounds in OPS[op].items():
                    s[key]=f'mark{j}' if bounds is None else rng.randint(*bounds)
                if op=='keep_every':s['phase']%=s['step']
                recipe.append(s)
            f,source=own_generated(recipe)
            try:r=interpret(values,recipe)
            except ValueError:
                with self.assertRaises(ValueError):f(values)
            else:
                self.assertEqual(f(values),r)
                self.assertEqual(set(r),{'values','summary','checkpoints'})
                for name,checkpoint in r['checkpoints'].items():
                    self.assertEqual(checkpoint['summary']['total'],sum(checkpoint['values']))
                    self.assertIsNot(checkpoint['values'],r['values'])
            self.assertEqual(emit(recipe),source)
    def test_exhaustive_small(self):
        from itertools import product
        for size in range(5):
            for vals in product([-1,0,1],repeat=size):
                for k in range(-5,6):
                    r=[{'op':'rotate','by':k},{'op':'checkpoint','name':'turn'},{'op':'differences'},{'op':'prefix_totals'}]
                    self.assertEqual(interpret(list(vals),r),own_generated(r)[0](list(vals)))
    def test_reject(self):
        bad=[None,{},[{'op':'shift'}],[{'op':'scale','by':True}],[{'op':'shift','by':1,'extra':0}],[{'op':'checkpoint','name':'x);evil()'}],[{'op':'checkpoint','name':'x'},{'op':'checkpoint','name':'x'}],
             [{'op':'keep_every','step':2,'phase':2}],[{'op':'shift','by':100}], [{'op':'prefix_totals'}]*13]
        for r in bad:
            for f in (emit,lambda r:interpret([],r)):
                with self.assertRaises(ValueError):f(r)
        for vs in ([True],[VMAX+1],[0]*33,5,['1']):
            for f in (lambda x:interpret(x,[]),own_generated([])[0]):
                with self.assertRaises(ValueError):f(vs)
        r=[{'op':'scale','by':4}]
        for f in (lambda x:interpret(x,r),own_generated(r)[0]):
            with self.assertRaises(ValueError):f([VMAX])
    def test_cli_entrypoint(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d);e=EXAMPLES[0]
            (p/'v.json').write_text(json.dumps(e['values']));(p/'r.json').write_text(json.dumps(e['recipe']))
            script=str(Path(__file__).with_name('kitchen.py'))
            actual=subprocess.check_output([sys.executable,script,'run',str(p/'v.json'),str(p/'r.json')])
            self.assertEqual(json.loads(actual),interpret(e['values'],e['recipe']))
            code=subprocess.check_output([sys.executable,script,'emit',str(p/'r.json')],text=True)
            self.assertEqual(code,emit(e['recipe']))
            (p/'r.json').write_text('[{"op":"invalid"}]')
            r=subprocess.run([sys.executable,script,'emit',str(p/'r.json')],capture_output=True,text=True)
            self.assertEqual(r.returncode,2);self.assertFalse(r.stdout);self.assertIn('Recipe rejected',r.stderr)
if __name__=='__main__':unittest.main()
