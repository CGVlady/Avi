# the open project's pictures start at once (not after the page is quiet), ask
# the network first, and the beta's report notes a slow or failed picture
import sys,re
p=sys.argv[1]; s=open(p,encoding="utf-8").read()
m=re.search(r',([\w$]+)=[\w$]+=>[\w$]+&&!![\w$]+\.project\?\.takes\.some\(',s); assert m,"open test"; N=m.group(1)
q=re.search(r'for\(;([\w$]+)&&!([\w$]+)\(\);\)await ([\w$]+)\(\);let ([\w$]+)=([\w$]+)\[([\w$]+)\]\.shift\(\)',s); assert q and len(re.findall(r'for\(;([\w$]+)&&!([\w$]+)\(\);\)await ([\w$]+)\(\);let ([\w$]+)=([\w$]+)\[([\w$]+)\]\.shift\(\)',s))==1,"queue"
A,T,I,X,M,V=q.groups()
s=s.replace(q.group(0),f'if({A}&&!{T}()&&!{N}({M}[{V}][0])){{await {I}();continue}}let {X}={M}[{V}].shift()')
a=re.search(r'let ([\w$]+),__k=0,__go=\(\)=>\{\1=new Image;\1\.decoding="async",\1\.src=',s); assert a,"loader (run pics.py first)"; a=a.group(1)
s=s.replace(f'__go=()=>{{{a}=new Image;{a}.decoding="async",{a}.src=',f'__go=()=>{{__t=performance.now();{a}=new Image;{a}.decoding="async",{a}.fetchPriority="high",{a}.src=',1).replace(f'let {a},__k=0,',f'let {a},__k=0,__t=0,',1)
r=re.search(r'([\w$]+)\?\.note\("gl lost"',s); R=r.group(1) if r else None
if R:
    s=s.replace('if(++__k<4)return void setTimeout(__go,',f'{R}?.note(__k<3?"pic retry":"pic lost",__k+1,i);if(++__k<4)return void setTimeout(__go,',1)
    ok=re.search(r'\.then\(async\(\)=>\{let ([\w$]+)=await ([\w$]+)\('+re.escape(a)+r'\)',s); assert ok,"ok handler"
    s=s.replace(ok.group(0),f'.then(async()=>{{performance.now()-__t>2500&&{R}?.note("pic slow",performance.now()-__t,i);let {ok.group(1)}=await {ok.group(2)}({a})',1)
open(p,"w",encoding="utf-8").write(s); print("pics2", p.split("/")[-1], "open-test", N, "report", R)
