from pathlib import Path
D=Path(__file__).parent
s=(D/'template.html').read_text().replace('/*DATA*/',(D/'results.json').read_text().strip()).replace('/*MODEL*/',(D/'model.js').read_text()).replace('/*UI*/',(D/'ui.js').read_text());(D/'desk.html').write_text(s)
