# the films spared after a lost video card are spared for this visit only (the
# reloads it makes keep it): a new visit starts with every film again
import sys,re
p=sys.argv[1]; s=open(p,encoding="utf-8").read()
m=re.search(r'([\w$]+)=\{key:"holm-films-spare-3"',s); assert m,"spare"; V=re.escape(m.group(1))
n=0
for f in ("getItem","setItem"):
    pat=r'localStorage\.'+f+r'\('+V+r'\.key'; k=len(re.findall(pat,s)); assert k==1,(f,k); s=re.sub(pat,'sessionStorage.'+f+'('+m.group(1)+'.key',s); n+=1
open(p,"w",encoding="utf-8").write(s); print("spare per visit", p.split("/")[-1], n)
