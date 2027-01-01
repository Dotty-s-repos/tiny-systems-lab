from pathlib import Path
from subprocess import run
import json
import sys
import xml.etree.ElementTree as ET

p = Path(__file__).resolve().parent
source = json.loads((p / 'stops.json').read_text())
assert len(source) == 15
assert len({r['url'] for r in source}) == 15
before = (p / 'route-map.svg').read_bytes()
run([sys.executable, str(p / 'render.py')], check=True)
assert before == (p / 'route-map.svg').read_bytes()
ns = {'s': 'http://www.w3.org/2000/svg'}
root = ET.fromstring(before)
anchors = root.findall('s:a', ns)
assert len(anchors) == 16
assert [a.get('href') for a in anchors[:-1]] == [r['url'] for r in source]
for status, count in [('read',8), ('solo',5), ('joint',2)]:
    assert sum(r['status'] == status for r in source) == count
assert all(a.get('aria-label') for a in anchors[:-1])
assert anchors[-1].get('href').endswith('/atlas/field-guide.md')
print('Map generation, all 15 station links, distinct statuses and field-guide link verified.')
