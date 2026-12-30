from pathlib import Path
p=Path(__file__).parent
s=(p/'template.html').read_text()
for marker,file in [('/*MODEL*/','model.js'),('/*UI*/','ui.js')]:
    assert s.count(marker)==1
    s=s.replace(marker,(p/file).read_text())
(p/'desk.html').write_text(s)
