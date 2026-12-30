"""Use only exact prior experimental splits and existing measured baselines."""
from pathlib import Path
import json,hashlib
src=Path('../word-press-prepared/results.json')
assert hashlib.sha256(src.read_bytes()).hexdigest()=='1395eca45479f6acedb972755e856e178a381132eba27ac5ff03993fe259788b'
d=json.loads(src.read_text())
out=[{k:r[k] for k in ('mode','seed','train','held')}|{'baseline':[{k:t[k] for k in ('order','nll','counts','unique_held')} for t in r['rows'] if t['order'] in (2,6)]} for r in d['runs']]
Path('splits.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
