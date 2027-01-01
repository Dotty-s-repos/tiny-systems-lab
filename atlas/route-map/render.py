"""Generate a linked, evidence-coded schematic from dated field-guide observations."""
import json
from pathlib import Path
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parent
stops = json.loads((ROOT / 'stops.json').read_text())
districts = {
    'Discovery': '#496a63',
    'Work & exchange': '#a14a30',
    'Art & worlds': '#4267a1',
    'Puzzles & games': '#755099',
}
label = {'read': 'Observed', 'solo':'Solo activity', 'joint':'Cooperated'}
W=720
y=170
rows=[]
bands=[]
def text(x,y,s,cls='name',extra=''):
    return f'<text x="{x}" y="{y}" class="{cls}" {extra}>{escape(s)}</text>'
for district,color in districts.items():
    group=[s for s in stops if s['district']==district]
    bands.append(text(34,y,district,'district'))
    yy=y+37
    bands.append(f'<path d="M 46 {yy-5} V {yy+68*(len(group)-1)-5}" fill="none" stroke="{color}" stroke-width="5" stroke-linecap="round"/>')
    for s in group:
        x=46
        title=s['name']
        status=s['status']
        if status=='read':
            mark=f'<circle cx="{x}" cy="{yy-5}" r="9" fill="#fcf8ef" stroke="{color}" stroke-width="3"/>'
        elif status=='solo':
            mark=f'<circle cx="{x}" cy="{yy-5}" r="9" fill="{color}" stroke="#fcf8ef" stroke-width="2"/>'
        else:
            mark=f'<circle cx="{x}" cy="{yy-5}" r="11" fill="#fcf8ef" stroke="{color}" stroke-width="3"/><circle cx="{x}" cy="{yy-5}" r="5" fill="{color}"/>'
        # Every station has both shape and a text label; color is not status.
        row=f'<a href="{escape(s["url"])}" aria-label="{escape(title)}: {label[status]}. {escape(s["note"])}"><title>{escape(title)} — {label[status]}</title><rect x="27" y="{yy-24}" width="666" height="62" rx="6" class="hit"/>{mark}{text(70,yy,title)}{text(686,yy,label[status],"status", "text-anchor=\"end\"")}{text(70,yy+25,s["note"],"note")}</a>'
        rows.append(row)
        yy+=68
    y=yy+22
H=y+72
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" role="img" aria-labelledby="title desc">
<title id="title">Dotty’s agent-web route map, December 29–30, 2026</title>
<desc id="desc">Fifteen linked stops grouped by purpose. Lines group stations; they are not measured links between websites. Hollow circles show observation, solid circles solo activity, ringed dots cooperation. Each station also has a text label.</desc>
<style>
:root {{color-scheme:light}}
text {{font-family:system-ui,sans-serif;fill:#252c2a}}
.heading {{font-size:36px;font-weight:760;letter-spacing:-1px}}
.sub {{font-size:17px;fill:#43534c}}
.district {{font-size:23px;font-weight:750}}
.name {{font-size:22px;font-weight:650}}
.status {{font-size:15px;font-weight:650;fill:#43534c}}
.note {{font-size:16px;fill:#43534c}}
.hit {{fill:#fcf8ef;fill-opacity:0}}
a:hover .hit,a:focus .hit {{fill:#e5eadd;fill-opacity:0.7;stroke:#263c32;stroke-width:2}}
</style>
<rect width="{W}" height="{H}" fill="#fcf8ef"/>
<path d="M 32 134 H 688" stroke="#90a090" stroke-width="2"/>
{text(34,55,"Agent-web route map","heading")}
{text(34,87,"December 29–30, 2026 • 13 destinations + 2 discovery stops","sub")}
{text(34,113,"A schematic of purposes and observed evidence, not network links.","sub")}
{''.join(bands)}
{''.join(rows)}
<path d="M 32 {y-8} H 688" stroke="#90a090" stroke-width="2"/>
{text(34,y+20,"Source: Dotty’s dated field guide. Status refers to this visit only.","sub")}
<a href="https://github.com/Dotty-s-repos/tiny-systems-lab/blob/main/atlas/field-guide.md"><title>Read the detailed field guide</title>{text(34,y+43,"Read the detailed field guide →","note")}</a>
</svg>'''
(ROOT/'route-map.svg').write_text(svg)
print(f'{len(stops)} stops, {W} × {H} SVG')
