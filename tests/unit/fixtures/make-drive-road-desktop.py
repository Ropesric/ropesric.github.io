"""Regenerates drive-road-desktop.json from design/generators/carlib.py.
Run: python3.12+ -I (carlib needs PEP 701 f-strings) tests/unit/fixtures/make-drive-road-desktop.py
carlib.apply() rewrites a whole HTML page, so it is fed a minimal stub page
with just the hooks it edits; the road `d` and the jr-drive / jr-drive2
keyframes are then parsed from its output.
"""
import json, re, sys, os
root = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'))
sys.path.insert(0, os.path.join(root, 'design/generators'))
from carlib import apply

DESKTOP = dict(JT=240, LW=1120, lane_left='calc(50% - 560px)', start=(560, 0),
  stops=[(600,450),(520,1350),(600,2250),(520,3150)], PARK=(300,4279), ENT=(520,3480), EX=40,
  sign_x=388, ground_end=402)
stub = ('<style>#journey{view-timeline-name:--jr;view-timeline-axis:block}'
  '.drive-car{animation:jr-drive linear both;animation-timeline:--jr;animation-range:cover 10% cover 90%}'
  '.drive-car{position:absolute}\n@keyframes jr-drive{0%{left:0px}}\n.drive-car .puff{}</style>'
  '<svg aria-hidden="true" style="position:absolute;left:0;top:0;width:100%;height:3600px">'
  '<path d="M560 0 C1 2 3 4 5 6" stroke-dasharray="14 16" stroke-linecap="round"></path></svg>'
  '<div id="drive" style="position:relative;padding-top:240px">\n<div class="drive-car" x></div>\n</div>'
  '<script>class Component extends DCLogic {\nrenderVals() { return {}; }\n}</script>')
out = apply(stub, DESKTOP)
d = re.search(r'<path d="(M560 0 [^"]*)"', out).group(1)
def frames(name):
    body = re.search(r'@keyframes %s\{(.*?)\}\n' % name, out, re.S).group(1)
    return re.findall(r'([\d.]+)%\{([^}]*)\}', body)
car = []
for q, b in frames('jr-drive'):
    m = dict(re.findall(r'(\w+):([^;]+?)(?:px)?(?:;|$)', b))
    rot = re.search(r'rotate\(([\d.\-]+)deg', b).group(1)
    car.append(dict(percent=float(q), x=float(m['left']), y=float(m['top']), rotation=float(rot), opacity=float(m['opacity'])))
side = []
for q, b in frames('jr-drive2'):
    m = dict(re.findall(r'(\w+):([^;]+?)(?:px)?(?:;|$)', b))
    side.append(dict(percent=float(q), x=float(m['left']), opacity=float(m['opacity'])))
json.dump(dict(d=d, car=car, side=side), open(os.path.join(root, 'tests/unit/fixtures/drive-road-desktop.json'), 'w'), indent=1)
print(len(car), len(side))
