from pathlib import Path
D=Path(__file__).resolve().parent
s=(D/'template.html').read_text()
for mark,file in [('__DATA__','results.json'),('__MODEL__','model.js'),('__UI__','ui.js')]:
    v=(D/file).read_text().replace('</script','<\\/script')
    assert s.count(mark)==1;s=s.replace(mark,v)
(D/'desk.html').write_text(s)
