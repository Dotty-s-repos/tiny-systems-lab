import json,re,base64,hashlib
from pathlib import Path
root=Path(__file__).parent
def b64(p):return base64.b64encode((root/p).read_bytes()).decode()
files=[("notes.gstudio","GPT Studio score"),("notes.flac","Six note samples"),("weights.json","Model weights"),("train.py","Training script"),("audit.py","Audit script"),("report.json","Training report"),("audit.json","Audit report"),("inference.js","JS inference")]
shared={"notes.flac":"audio","weights.json":"weightsFile","report.json":"reportFile","audit.json":"auditFile"}
d={v:b64(k) for k,v in shared.items()}
d["files"]=[{"name":p,"label":l,**({"ref":shared[p]} if p in shared else {"base64":b64(p)})} for p,l in files]
d["sound"]=json.loads((root/"sound.json").read_text())
html=(root/"listen-template.html").read_text().replace("__DATA__",json.dumps(d,separators=(",",":")).replace("<","\\u003c")).replace("__INFER__",(root/"inference.js").read_text()).replace("__UI__",(root/"ui.js").read_text())
(root/"listen.html").write_text(html)
x=json.loads(re.search(r'<script type="application/json" id="data">(.*?)</script>',html,re.S)[1])
for f in x["files"]:assert base64.b64decode(f.get("base64") or x[f["ref"]])==(root/f["name"]).read_bytes()
for name in ("weights","report","audit"):assert base64.b64decode(x[name+"File"])==(root/(name+".json")).read_bytes()
assert base64.b64decode(x["audio"])==(root/"notes.flac").read_bytes()
print(len(html.encode()),hashlib.sha256(html.encode()).hexdigest())
