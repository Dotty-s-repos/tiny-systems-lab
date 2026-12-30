from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile,ZipInfo
import hashlib, json, sys, warnings
from shelf import read_release,index,search,recover,Error,sha,blob,safe_name

def fail(fn,label):
    try:fn()
    except (Error, OSError, ValueError, KeyError, TypeError):return
    raise AssertionError('not rejected: '+label)

def fixture(root,files=None,extra=None,changes=None,date='2026-06-10',symlink=False,duplicate=False):
    d=root/date;d.mkdir()
    files=files or {'frog/index.html':b'<title>Frog</title>','frog/assets/colors.txt':b'green'}
    zpath=d/'test.zip'
    manifest={'date':date,'state':'staged','files':[{'target':'workspace/dotty/'+k,'bytes':len(v),'sha256':sha(v),'blob':blob(v)} for k,v in files.items()], 'primary':['frog/index.html'],'titles':{'frog/index.html':'Lovely Frog'}}
    with ZipFile(zpath,'w') as z:
        for k,v in files.items():z.writestr(k,v)
        for k,v in (extra or {}).items():z.writestr(k,v)
        if symlink:
            zinfo=ZipInfo('README.txt');zinfo.create_system=3;zinfo.external_attr=0o120777<<16;z.writestr(zinfo,'frog/index.html')
        if duplicate:
            with warnings.catch_warnings():
                warnings.simplefilter('ignore');z.writestr('frog/index.html',b'duplicate')
    manifest.update(changes or {})
    (d/'manifest.json').write_text(json.dumps(manifest))
    return d

def run():
    checks=0
    def check(cond):
        nonlocal checks
        assert cond
        checks+=1
    def reject(fn,label):
        nonlocal checks
        fail(fn,label);checks+=1
    with TemporaryDirectory() as td:
        r=Path(td).resolve();d=fixture(r)
        c=index(r);check(c['totals']['project_versions']==1)
        check(search(c,'lovely FROG')[0]['id']=='2026-06-10/frog')
        check(search(c,'frog assets')==[]) # search indexes entrypoints, not every asset
        check(search(c,'frog',date='2026-06-11')==[])
        dest=r/'recovered';check(recover(r,'2026-06-10/frog',dest)['files']==2)
        check((dest/'assets/colors.txt').read_bytes()==b'green')
        reject(lambda:recover(r,'2026-06-10/frog',dest),'existing directory')
        reject(lambda:recover(r,'2026-06-10/../frog',r/'other'),'path traversal')
        reject(lambda:recover(r,'2026-06-10/no-project',r/'other'),'unknown id')
        check(not (r/'other').exists())
        (r/'existing').write_text('untouched')
        reject(lambda:recover(r,'2026-06-10/frog',r/'existing'),'existing file')
        check((r/'existing').read_text()=='untouched')
    for bad in ['../frog','/x','a//b','a/./b','x\\y','a/b/','C:/file','x/a\x00','x/space.','x/space ']:
        reject(lambda bad=bad:safe_name(bad),bad)
    cases=[
        ('unknown-extra',{'extra':{'x/unknown':b'bad'}}),
        ('path-traversal',{'extra':{'../escaped':b'bad'}}),
        ('symlink',{'symlink':True}),('duplicate',{'duplicate':True}),
        ('case-duplicate',{'extra':{'FROG/index.html':b'bad'}}),
        ('file-dir',{'extra':{'frog/index.html/extra':b'bad'}}),
        ('wrong-date',{'changes':{'date':'2026-06-11'}}),
        ('wrong-archive-sha',{'changes':{'archive_sha256':'0'*64}}),
        ('wrong-primary',{'changes':{'primary':['frog/nonexistent.html']}}),
        ('wrong-member-count',{'changes':{'members':9}}),
        ('checksum-omitted',{'extra':{'checksums.json':b'{}'}}),
        ('wrong-archive-size',{'changes':{'archive_bytes':1}}),
    ]
    for label,kwargs in cases:
        with TemporaryDirectory() as td:
            r=Path(td);d=fixture(r,**kwargs)
            reject(lambda:read_release(d),label)
            dest=r/'fresh';reject(lambda:recover(r,'2026-06-10/frog',dest),label+' recovery')
            check(not dest.exists())
    with TemporaryDirectory() as td:
        r=Path(td);d=fixture(r)
        mp=d/'manifest.json';m=json.loads(mp.read_text());m['files'][0]['sha256']='0'*64;mp.write_text(json.dumps(m))
        reject(lambda:read_release(d),'member mismatch')
    print(f'{checks} synthetic assertions passed')
    if len(sys.argv)>1:
        root=Path(sys.argv[1]).resolve();c=index(root)
        files=0;used=[]
        with TemporaryDirectory() as td:
            out=Path(td).resolve()
            for rel in c['releases']:
                # One full project per dated archive, verify every recovered file
                # against a separate direct ZIP read, never execute content.
                choice=next(p for p in c['projects'] if p['date']==rel['date'])
                dest=out/rel['date'];result=recover(root,choice['id'],dest)
                with ZipFile(root/rel['date']/rel['archive']) as z:
                    names=[k for k in z.namelist() if k.startswith(choice['project']+'/')]
                    assert len(names)==result['files']
                    for k in names:assert (dest/k.split('/',1)[1]).read_bytes()==z.read(k)
                files+=result['files'];used.append(choice['id'])
        print('Recovered byte-identical',files,'files across',len(used),'sample projects: '+', '.join(used))
        print('Full manifest/ZIP verification:',c['totals'])
if __name__=='__main__':run()
