from pathlib import Path
d=Path(__file__).parent
page=(d/'desk.template.html').read_text()
for marker,file in [('/*GEOMETRY*/','rule-preview.js'),('/*WORKSHOP*/','workshop.js'),('/*UI*/','desk-ui.js')]:
    assert page.count(marker)==1
    src=(d/file).read_text()
    assert '</script' not in src.lower()
    page=page.replace(marker,src)
(d/'desk.html').write_text(page)
