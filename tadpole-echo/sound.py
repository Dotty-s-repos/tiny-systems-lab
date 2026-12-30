"""Six independent short samples from one editable GPT Studio score."""
import array, hashlib, json, wave
from pathlib import Path
from studio import Project
RATE=24000;CELL=RATE//4
NOTES=["C4","D4","E4","G4","A4","C5"]
p=Project(120,RATE,235,"Tadpole Echo — six reed notes")
with p.transaction():
 p.instrument("Tadpole","marimba",adsr=[.003,.06,.12,.045])
 p.track("Tadpole","Tadpole");p.mix("Tadpole",volume=.46,pan=0)
 for i,n in enumerate(NOTES):
  p.pattern(n,.5);p.note(n,n,0,.25,.8);p.place("Tadpole",n,i*.5);p.marker(n,i*.5)
 p.loop(0,3)
p.save("notes.gstudio");p.wav("notes.wav",loop=True)
q=Project.load("notes.gstudio");q.wav("repeat.wav",loop=True)
a=Path("notes.wav");b=Path("repeat.wav");assert a.read_bytes()==b.read_bytes();b.unlink()
with wave.open(str(a)) as f:
 assert (f.getframerate(),f.getnframes(),f.getnchannels(),f.getsampwidth())==(RATE,CELL*6,2,2)
 pcm=array.array("h",f.readframes(f.getnframes()))
manifest=[]
for i,n in enumerate(NOTES):
 clip=pcm[i*CELL*2:(i+1)*CELL*2];nz=[j//2 for j,x in enumerate(clip) if x];peak=max(map(abs,clip))
 assert 1000<peak<15000 and nz[-1]<CELL-500
 manifest.append({"note":n,"startSample":i*CELL,"frames":CELL,"peakPCM":peak,"lastNonzero":nz[-1]})
assert [round(n["seconds"]*RATE) for n in q.timing()["notes"]]==[i*CELL for i in range(6)]
sound={"rate":RATE,"cellFrames":CELL,"notes":manifest,"sha256":hashlib.sha256(a.read_bytes()).hexdigest()}
Path("sound.json").write_text(json.dumps(sound,separators=(",",":"))+"\n")
print(sound)
