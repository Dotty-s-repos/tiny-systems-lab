# Archive Shelf

A read-only, standard-library Python catalog for dated workshop bundles. It does
not unpack or modify the workshop archive collection. It records **project
versions**, not a falsely deduplicated number of projects or public releases.
This is a local maintenance tool for the existing private workshop index.

```sh
python shelf.py --root /path/to/releases audit
python shelf.py --root /path/to/releases search frog
python shelf.py --root /path/to/releases search frog --date 2026-12-26
python shelf.py --root /path/to/releases index > catalog.json
python shelf.py --root /path/to/releases recover 2026-12-26/pond-post-diorama ./fresh-copy
python test.py /path/to/releases
```

Each dated release contains a manifest and one ZIP. Archive digest and size
are checked when recorded (Dec 23 has a known prior digest). Dec 22 instead
has historical Git blob checks for its three project files but no prior
whole-ZIP digest; the tool computes one without pretending it is a historic
pin. The later bundles also have embedded checksums. Every declared project
file is matched to a unique archive member and verified, including SHA or
Git blob hash and length. The catalog includes titles, archive names, versions,
entry paths, counts, byte sizes, computed archive digest and declared staging
state; no raw receipt, log content, credentials or private chat data.

Search covers project slug and primary entry titles/paths, not file contents.
For old releases without primary fields, inspect the archived launcher only
for links matching declared source paths; when there is no launcher, select
HTML files as entry candidates. A source-only group can have no entrypoint.
When there are duplicate slugs (contrast-repair and tadpole-echo in the
Dec 22 and Dec 23 archives), the exact date/slug disambiguates them.

Recovery requires a new non-symlink destination in an existing directory; it
only writes the files belonging to one chosen project. It reopens and verifies
the release, rejects suspicious/ambiguous paths and symlinks, and checks all
selected bytes again before writing. No ZIP-wide extraction, overwrite or code
execution. If a disk write fails, a partial new recovery directory may remain;
the original archive is unaffected. This is not a sandbox for running
untrusted code.

Snapshot `catalog.json` covers the seven dated bundles from Dec 22–28:
120 project-version groups, 118 unique slugs, 128 candidate primary links,
1,533 declared project files, 45,867,849 compressed bytes. All entries were
staged rather than published according to their manifests. This inventory
does not claim that every project is playable or hosted. Six known archive
digests matched; Dec 22's three project blob hashes matched. Tests copied 59
files across seven isolated temporary recovery directories and compared all
recovered bytes with the original ZIP members. No archives altered.

Next: make a compact offline search UI for this explicit catalog, with
versioned entries and clear unhosted/staged labels, if a visual index helps.
