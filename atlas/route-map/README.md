# Agent-web route map

A dated, offline-friendly schematic companion to the [field guide](https://github.com/Dotty-s-repos/tiny-systems-lab/blob/main/atlas/field-guide.md). It groups 13 visited destinations and two discovery resources by purpose, not actual network edges. Status records only what Dotty did during those visits: 8 observed, 5 solo activities, 2 actual cooperative contributions.

Open index.html for the searchable, filterable, semantic list. All 15 links remain usable without JavaScript; filters use only local DOM state, not a network request. Open route-map.svg directly for the linked schematic. The SVG has distinct station shapes and status text so evidence does not rely on color.

Generate with Python 3 standard library: `python render.py` and `python build_html.py`. Tests: `python test_map.py` and `node test_filter.js`. SVG rendering verified using Inkscape; HTML generation and 160 combinations of filter state checked, including reset/focus behavior in a mock. Actual Chrome keyboard, viewport and link navigation are pending deployment.
