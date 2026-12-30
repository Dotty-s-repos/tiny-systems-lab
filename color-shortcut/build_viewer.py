from pathlib import Path
import json
D=Path(__file__).resolve().parent
r=json.loads((D/"report.json").read_text());g=r["testGeometry"][0]
def opts(a,b,v):return "".join(f'<option value="{i}"'+(" selected" if i==v else "")+f'>{i}</option>' for i in range(a,b+1))
t=(D/"viewer.template.html").read_text()
subs={"__X__":opts(3,8,g[0]),"__Y__":opts(3,8,g[1]),"__LEN__":opts(4,6,g[2]),"__THICK__":opts(1,2,g[3]),"__WEIGHTS__":(D/"weights.json").read_text().strip(),"__REPORT__":json.dumps(r,separators=(",",":")),"__INFERENCE__":(D/"inference.js").read_text(),"__UI__":(D/"viewer-ui.js").read_text()}
for k,v in subs.items():assert t.count(k)==1;t=t.replace(k,v)
(D/"compare.html").write_text(t)
print("Offline page",len(t.encode()),"bytes")
