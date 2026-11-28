# a picture that fails to load or decode is tried again (1.5, 4, 9 s) before
# it gives up; a decode() refused for a picture that did load is let through;
# the stand-in left after the last try is plain, with no file name on it
import sys,re
p=sys.argv[1]; s=open(p,encoding="utf-8").read()
m=re.search(r'let (\w+)=new Image;\1\.decoding="async",\1\.src=(?=\w+\?\w+\.replace\(/\^photos)',s); assert m and len(re.findall(r'let (\w+)=new Image;\1\.decoding="async",\1\.src=(?=\w+\?\w+\.replace\(/\^photos)',s))==1, "loader"
a=m.group(1); st=m.start()
s=s[:st]+f'let {a},__k=0,__go=()=>{{{a}=new Image;{a}.decoding="async",{a}.src='+s[m.end():]
d=s.index(f'{a}.decode().then(',st); s=s[:d]+f'{a}.decode().catch(x=>{a}.complete&&{a}.naturalWidth>0?0:Promise.reject(x)).then('+s[d+len(f'{a}.decode().then('):]
f=re.compile(r'\(\)=>\{(\w+)\(\);let (\w+)=(\w+)\((\w+)\),(\w+)=\{tex:').search(s,d); assert f and f.start()-d<1500, "fail handler"
ins=f'()=>{{{f.group(1)}();if(++__k<4)return void setTimeout(__go,[1500,4e3,9e3][__k-1]);let {f.group(2)}={f.group(3)}({f.group(4)}),{f.group(5)}={{tex:'
s=s[:f.start()]+ins+s[f.end():]
e=re.compile(r'(\w+)\.set\((\w+),(\w+)\),(\w+)\(\3\)\}\)\}\)').search(s,f.start()); assert e and e.start()-f.start()<400, "end"
s=s[:e.end()-2]+'};__go()})'+s[e.end():]
ph=fn=f.group(3)
g=re.search(r'function '+re.escape(ph)+r'\((\w+)\)\{[^}]*?(,(\w+)\.fillStyle="#555",\3\.font=`[^`]*`,\3\.fillText\(\1,40,560\))',s); assert g, "stand-in"
s=s.replace(g.group(2),"",1)
open(p,"w",encoding="utf-8").write(s); print("pictures patched", p.split("/")[-1], a, ph)
