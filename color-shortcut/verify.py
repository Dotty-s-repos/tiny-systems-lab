"""Independent scalar inference and visible synthetic image plate."""
from pathlib import Path
import json, math
from PIL import Image, ImageDraw
D=Path(__file__).resolve().parent
report=json.loads((D/"report.json").read_text())
weights=json.loads((D/"weights.json").read_text())
# Independent pixel constructor uses explicit coordinate predicate, flat index convention.
def pixels(g,label,color):
 x,y,length,t=g;w,h=(length,t) if label==0 else (t,length);l=x-w//2;top=y-h//2
 return [int(l<=xx<l+w and top<=yy<top+h and c==color) for yy in range(12) for xx in range(12) for c in range(2)]
def predict(p,x):
 w,b,v,d=p
 h=[max(0,b[j]+sum(w[i][j] for i,bit in enumerate(x) if bit)) for j in range(len(b))]
 logits=[d[j]+sum(h[i]*v[i][j] for i in range(len(h))) for j in range(2)]
 e=[math.exp(n-max(logits)) for n in logits];prob=[z/sum(e) for z in e]
 return max(range(2),key=lambda k:prob[k]),prob
def label(n):return ("Horizontal","Vertical")[n]
def color(c):return ("Coral","Mint")[c]
rows=[]
for g in report["testGeometry"]:
 for y in (0,1):
  for c in (0,1):
   x=pixels(g,y,c)
   preds={name:predict(p,x) for name,p in weights.items()}
   assert preds["matched"][0]==c
   assert preds["balanced"][0]==y
   rows.append({"geometry":g,"label":y,"color":c,"predictions":{name:{"label":a,"probabilities":p} for name,(a,p) in preds.items()}})
(D/"seed0-fixtures.json").write_text(json.dumps(rows,separators=(",",":"))+"\n")
print("Independent scalar inference verified",len(rows)*2,"model/example pairs")
# Four tiles for a single held-out geometry. Same 12x12 mask across two paint colors.
g=report["testGeometry"][0]
im=Image.new("RGB",(640,420),"#192832");dr=ImageDraw.Draw(im)
dr.text((24,13),"THE COLOR SHORTCUT / one held-out geometry",fill="#e9e1c5")
dr.text((24,38),"Only the foreground hue changes between columns.",fill="#acbec2")
for lab in (0,1):
 for c in (0,1):
  idx=2*lab+c;r=rows[idx];x0=24+c*310;y0=68+lab*174
  dr.rounded_rectangle((x0,y0,x0+286,y0+160),radius=8,fill="#293e48")
  x=pixels(g,lab,c)
  for yy in range(12):
   for xx in range(12):
    i=2*(12*yy+xx);fill=("#ea8e86" if x[i] else "#92d2ba" if x[i+1] else "#182832")
    dr.rectangle((x0+8+xx*12,y0+8+yy*12,x0+19+xx*12,y0+19+yy*12),fill=fill)
  tx=x0+158
  dr.text((tx,y0+16),label(lab),fill="#e9e1c5")
  dr.text((tx,y0+34),color(c),fill="#e9e1c5")
  for row,name in enumerate(("matched","balanced")):
   pred=r["predictions"][name]["label"]; col="#9cdbc1" if pred==lab else "#ffb79d"
   dr.text((tx,y0+66+row*38),name.title()+":",fill="#acbec2")
   dr.text((tx,y0+82+row*38),label(pred),fill=col)
im.save(D/"counterfactual.png")
