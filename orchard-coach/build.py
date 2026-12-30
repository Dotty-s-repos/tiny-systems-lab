from pathlib import Path
root=Path(__file__).resolve().parent
s=(root/'template.html').read_text()
for marker,name in [('/*COACH*/','coach.js'),('/*MODELS*/','models.json'),('/*RESULTS*/','results.json'),('/*SPLIT*/','split.json'),('/*UI*/','ui.js')]:
    assert s.count(marker)==1
    text=(root/name).read_text()
    assert '</script' not in text.lower()
    s=s.replace(marker,text)
(root/'desk.html').write_text(s)
