# a decode() the browser refuses (the iPhone's built-in browsers do, for a
# picture that loads all right) waits for the picture's own load and goes on;
# the beta's report notes why a picture was refused
import sys,re
p=sys.argv[1]; s=open(p,encoding="utf-8").read()
m=re.search(r'(\w+)\.decode\(\)\.catch\(x=>\1\.complete&&\1\.naturalWidth>0\?0:Promise\.reject\(x\)\)\.then\(',s); assert m,"catch"; a=m.group(1)
s=s.replace(m.group(0),f'{a}.decode().catch(x=>{a}.complete?{a}.naturalWidth>0?0:Promise.reject(x):new Promise((y,z)=>{{{a}.addEventListener("load",()=>y(0),{{once:!0}}),{a}.addEventListener("error",()=>z(x),{{once:!0}})}})).then(',1)
f=re.search(r'\(\)=>\{(\w+)\(\);(\w+\?\.note\(__k<3\?"pic retry":"pic lost",__k\+1,)i\);',s)
if f: s=s.replace(f.group(0),f'(__e)=>{{{f.group(1)}();{f.group(2)}i+" "+(__e&&__e.name||"")+" "+(__e&&__e.message||""));',1); print("note with reason")
else:
    g=re.search(r'\(\)=>\{(\w+)\(\);if\(\+\+__k<4\)',s); assert g,"fail handler"; print("no report in this build")
open(p,"w",encoding="utf-8").write(s); print("pics3", p.split("/")[-1])
