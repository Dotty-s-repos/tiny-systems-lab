# Archive Shelf • offline workshop catalog

Open `index.html` in a browser. Search titles and project IDs, select the
archive date, filter for entries with or without an identified entry file, sort
by date/title/file count, and page through results. Expand a version to see
its bundle name, source byte size, verification type, exact entry filenames
and project ID. Unique and repeated versions are labeled separately. Each
archive is explicitly staged or published *according to the archived manifest*;
the snapshot contains no fake public links. It cannot open or recover ZIPs
from the browser. The Select ID button selects the text for manual copying.

The snapshot covers the seven dated local workshop bundles Dec 22–28, 2026:
120 project versions, 118 distinct slugs, 128 entry candidates, 1,533 declared
verified project files, 45,867,849 compressed bytes. Six prior bundle digests
matched; the oldest has historical member Git blob hashes but no prior
whole-archive digest. All seven manifests were staged. This is an aid to the
private workshop index, not a new all-project repository or a publication.

Regenerate `catalog.json` only after checking the relevant archive root:

```sh
python shelf.py --root /path/to/releases index > catalog.json
python build.py
node test_viewer.js
python test.py /path/to/releases
```

The local catalog and one-project recovery command are documented in
[CORE.md](CORE.md). Example recovery (choose a fresh destination):

```sh
python shelf.py --root /path/to/releases recover 2026-12-26/pond-post-diorama ./fresh-copy
```

Viewer uses no network, fetch, external assets, storage, clipboard permission,
or upload. All derived text is inserted as text nodes; the embedded JSON is
escaped to prevent an archive title from becoming executable markup. Pure
model tests compare filters, all four sort orders and bounded pagination with
independent stable sorting; the actual inline script is exercised in a mock
document (113,401 assertions). Real desktop Chrome and iOS/browser screen
reader tests are still pending. The CLI audit and recovery verification remain
unchanged from CORE.md.
