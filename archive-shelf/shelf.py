"""Read-only catalog and selected-project recovery for dated workshop ZIPs."""
from __future__ import annotations
import argparse, hashlib, json, re, stat, sys, zipfile
from collections import defaultdict
from pathlib import Path, PurePosixPath
from html.parser import HTMLParser

PREFIX='workspace/dotty/'
DATES=re.compile(r'\d{4}-\d{2}-\d{2}\Z')
HEX=re.compile(r'[0-9a-f]{64}\Z')
BLOB=re.compile(r'[0-9a-f]{40}\Z')
OLDER_PINS={'2026-12-23':'966b0ade0075c02efcdf63774e8294fe9bbb01f3819be1513927c1dde1d7c707'}
MAX_ZIP_FILE=100*1024*1024
MAX_TOTAL=512*1024*1024
class Error(ValueError):pass

def sha(data):return hashlib.sha256(data).hexdigest()
def blob(data):return hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()
def filehash(path):
    h=hashlib.sha256()
    with path.open('rb') as f:
        for chunk in iter(lambda:f.read(1<<20),b''):h.update(chunk)
    return h.hexdigest()

def safe_name(s):
    if not isinstance(s,str) or not s or '\\' in s or any(ord(x)<32 or ord(x)==127 for x in s):
        raise Error('invalid member path')
    p=PurePosixPath(s)
    if p.is_absolute() or str(p)!=s or any(x in ('.','..','') or ':' in x or x.endswith((' ','.')) for x in p.parts):
        raise Error('nonportable member path: '+repr(s))
    return s

class Links(HTMLParser):
    def __init__(self):super().__init__(convert_charrefs=True);self.href=None;self.buf=[];self.links={}
    def handle_starttag(self,tag,attrs):
        if tag=='a':
            self.href=dict(attrs).get('href')
            self.buf=[]
    def handle_data(self,data):
        if self.href is not None:self.buf.append(data)
    def handle_endtag(self,tag):
        if tag=='a' and self.href is not None:
            title=' '.join(''.join(self.buf).split())
            if title:self.links[self.href]=title
            self.href=None;self.buf=[]

def read_release(directory):
    directory=Path(directory)
    if not DATES.fullmatch(directory.name):raise Error('expected dated directory')
    manifest=directory/'manifest.json'
    if not manifest.is_file() or manifest.is_symlink():raise Error('manifest missing or symlink')
    m=json.loads(manifest.read_bytes())
    if m.get('date')!=directory.name:raise Error('date mismatch')
    archives=list(directory.glob('*.zip'))
    if len(archives)!=1 or archives[0].is_symlink():raise Error('expected one regular ZIP')
    archive=archives[0]
    if 'archive' in m and m['archive']!=archive.name:raise Error('archive filename mismatch')
    size=archive.stat().st_size
    if m.get('archive_bytes',size)!=size:raise Error('archive byte size mismatch')
    actual=filehash(archive)
    expected=m.get('archive_sha256') or OLDER_PINS.get(directory.name)
    if expected is not None and (not isinstance(expected,str) or not HEX.fullmatch(expected) or actual!=expected):
        raise Error('archive SHA mismatch')
    declared={}
    for entry in m['files']:
        path=entry['target']
        if not path.startswith(PREFIX):raise Error('not a project target')
        name=safe_name(path[len(PREFIX):])
        if '/' not in name or name in declared:raise Error('duplicate or non-project target')
        if not isinstance(entry.get('bytes'),int) or not 0<=entry['bytes']<=MAX_ZIP_FILE:raise Error('invalid declared size')
        if not(entry.get('sha256') or entry.get('blob')):raise Error('missing member hash')
        if 'sha256' in entry and not HEX.fullmatch(entry['sha256']):raise Error('invalid SHA')
        if 'blob' in entry and not BLOB.fullmatch(entry['blob']):raise Error('invalid blob')
        declared[name]=entry
    if not declared:raise Error('no declared projects')
    with zipfile.ZipFile(archive) as z:
        info=z.infolist()
        names=[safe_name(x.filename) for x in info]
        if len(set(names))!=len(names) or len({s.casefold() for s in names})!=len(names):
            raise Error('duplicate archive names')
        if len(info)!=m.get('members',m.get('archive_items',len(info))):raise Error('member count mismatch')
        for item in info:
            mode=stat.S_IFMT(item.external_attr>>16)
            if item.is_dir() or mode not in (0,stat.S_IFREG) or item.flag_bits&1:raise Error('non-regular or encrypted member')
            if item.file_size>MAX_ZIP_FILE:raise Error('member too large')
        if sum(item.file_size for item in info)>MAX_TOTAL:raise Error('archive exceeds local verification limit')
        ns=set(names)
        folded={n.casefold() for n in ns}
        if any(str(parent).casefold() in folded for name in ns for parent in PurePosixPath(name).parents if str(parent)!='.'):
            raise Error('file/directory path collision')
        allowed={'index.html','LOG-draft.md','checksums.json','README.txt','RELEASE-NOTES.md'}
        if not set(declared)<=ns or not ns-set(declared)<=allowed:raise Error('manifest coverage mismatch')
        data_hashes={}
        for name in sorted(ns):
            data=z.read(name)
            h=sha(data);data_hashes[name]={'sha256':h,'bytes':len(data)}
            if name in declared:
                d=declared[name]
                if len(data)!=d['bytes'] or ('sha256' in d and h!=d['sha256']) or ('blob'in d and blob(data)!=d['blob']):
                    raise Error('member hash mismatch: '+name)
        if 'checksums.json' in ns:
            checks=json.loads(z.read('checksums.json'))
            if checks!={k:v for k,v in data_hashes.items() if k!='checksums.json'}:
                raise Error('embedded checksum coverage mismatch')
        if 'log_sha256' in m and data_hashes.get('LOG-draft.md',{}).get('sha256')!=m['log_sha256']:
            raise Error('log hash mismatch')
        links=Links()
        if 'index.html' in ns:links.feed(z.read('index.html').decode())
        titles=m.get('titles',{})
        primaries=m.get('primary')
        if primaries is None:
            # Older packages: use only in-archive launcher targets or the
            # obvious standalone HTML entry filename when no launcher exists.
            primaries=[k for k in links.links if k in declared]
            if not primaries:
                primaries=[k for k in declared if PurePosixPath(k).suffix=='.html']
        if len(set(primaries))!=len(primaries) or not set(primaries)<=set(declared):raise Error('primary target coverage mismatch')
        groups=defaultdict(list)
        for name in sorted(declared):groups[name.split('/')[0]].append(name)
        catalog=[]
        for project,paths in sorted(groups.items()):
            entry=[{'path':k,'title':titles.get(k) or links.links.get(k) or PurePosixPath(k).stem.replace('-',' ').title()} for k in primaries if k in paths]
            if not entry:
                # Do not invent a playable link for a source-only project.
                title=project.replace('-',' ').title()
            else:title=entry[0]['title']
            catalog.append({'id':directory.name+'/'+project,'date':directory.name,'project':project,'title':title,
                'entries':entry,'files':len(paths),'bytes':sum(declared[k]['bytes'] for k in paths),
                'declared_state':m.get('state','unknown'),
                'published':m.get('published') is True,
                'archive':archive.name,'archive_sha256':actual,
                'checks':'archive digest + members' if expected else 'member Git/SHA hashes; no prior archive digest'})
        return {'date':directory.name,'archive':archive.name,'bytes':size,'sha256':actual,'prior_archive_digest':bool(expected),
            'members':len(info),'project_files':len(declared),'projects':catalog},declared,data_hashes

def index(root):
    root=Path(root).resolve()
    dirs=sorted(p for p in root.iterdir() if DATES.fullmatch(p.name) and p.is_dir())
    if not dirs:raise Error('no dated releases')
    rows=[]
    for p in dirs:
        if p.is_symlink():raise Error('symlink release directory')
        rows.append(read_release(p)[0])
    items=[q for r in rows for q in r['projects']]
    return {'schema':1,'releases':[{k:v for k,v in r.items() if k!='projects'} for r in rows],
        'projects':items,'totals':{'releases':len(rows),'project_versions':len(items),'distinct_project_slugs':len({q['project'] for q in items}),
        'project_files':sum(r['project_files'] for r in rows),'zip_bytes':sum(r['bytes'] for r in rows)}}

def search(catalog,query='',date=None):
    terms=query.casefold().split()
    return [p for p in catalog['projects'] if (date is None or date==p['date']) and
            all(t in ' '.join([p['project'],p['title'],*(x['title']+' '+x['path'] for x in p['entries'])]).casefold() for t in terms)]

def recover(root,project_id,dest):
    # Exactly one version. Never overwrite. No extractall, no symlinks,
    # no code execution, only manifest-listed source members.
    parts=project_id.split('/')
    if len(parts)!=2 or not DATES.fullmatch(parts[0]) or safe_name(parts[1])!=parts[1]:
        raise Error('specify YYYY-MM-DD/project-slug')
    date,project=parts
    directory=Path(root).resolve()/date
    if directory.is_symlink():raise Error('symlink release directory')
    release,declared,hashes=read_release(directory)
    selected=[k for k in sorted(declared) if k.split('/')[0]==project]
    if not selected:raise Error('unknown project version')
    dest=Path(dest)
    # a fresh directory exclusively; ensure the parent already exists,
    # is a real directory and is not reached through a symlink.
    if dest.exists() or dest.is_symlink() or not dest.parent.is_dir() or dest.parent.resolve()!=dest.parent.absolute():
        raise Error('destination must be a fresh directory in a real existing parent')
    # Read and recheck all selected members before any writes (avoids partial
    # extraction on a corrupt archive). Archive must still match its digest.
    archive=directory/release['archive']
    if filehash(archive)!=release['sha256']:raise Error('archive changed since review')
    with zipfile.ZipFile(archive) as z:
        content={k:z.read(k) for k in selected}
    for k,v in content.items():
        if sha(v)!=hashes[k]['sha256']:raise Error('source changed since verification')
    dest.mkdir(exist_ok=False)
    for k,v in content.items():
        part=PurePosixPath(k).relative_to(project)
        output=dest.joinpath(*part.parts)
        output.parent.mkdir(parents=True,exist_ok=True)
        with output.open('xb') as f:f.write(v)
    return {'id':project_id,'files':len(content),'bytes':sum(map(len,content.values()))}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--root',type=Path,required=True,help='directory containing YYYY-MM-DD releases')
    sub=p.add_subparsers(dest='action',required=True)
    sub.add_parser('index',help='JSON index with no source contents')
    sub.add_parser('audit',help='short integrity and inventory report')
    s=sub.add_parser('search');s.add_argument('query',nargs='?',default='');s.add_argument('--date')
    e=sub.add_parser('recover');e.add_argument('project_id');e.add_argument('destination',type=Path)
    a=p.parse_args()
    try:
        if a.action=='recover':print(json.dumps(recover(a.root,a.project_id,a.destination),indent=2));return
        c=index(a.root)
        if a.action=='index':print(json.dumps(c,indent=2,ensure_ascii=False))
        elif a.action=='audit':print(json.dumps({'totals':c['totals'],'releases':c['releases']},indent=2))
        else:
            for q in search(c,a.query,a.date):print(q['id'],q['title'],str(q['files'])+' files',q['declared_state'],sep=' | ')
    except (Error, OSError, KeyError, TypeError, ValueError, zipfile.BadZipFile) as e:
        print('Shelf error: '+str(e),file=sys.stderr);raise SystemExit(1)
if __name__=='__main__':main()
