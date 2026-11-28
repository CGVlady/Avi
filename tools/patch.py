import sys,re
p=sys.argv[1]; s=open(p,encoding="utf-8").read()
# 1) remember, every frame, whether each card film is wanted
m=re.search(r'!(\w+)\|\|\1\.video\.error\|\|(\w+)!==\1\.video\.paused\|\|\(\2\?(\w+)\|\|(\w+)\(\1\.video\):\1\.video\.pause\(\)\)',s)
assert m, "frame pattern"; h,c,lh,J=m.groups()
assert s.count(m.group(0))==1
s=s.replace(m.group(0), f'!{h}||({h}.want={c},{h}.video.error)||{c}!=={h}.video.paused||({c}?{lh}||{J}({h}.video):{h}.video.pause())')
# 2) start wanted films inside the tap itself (iPhone power saving accepts only that)
m2=re.search(r'(\w+)=(\w+)\.map\(\(\)=>null\)[^;]*?'+re.escape(J)+r'=\w+=>void \w+\.play\(\)\.catch\([^;]*;window\.addEventListener\("pointerdown",\(\)=>'+re.escape(lh)+r'=!1,!0\);',s)
assert m2, "listener pattern"; Ss=m2.group(1)
old=f'window.addEventListener("pointerdown",()=>{lh}=!1,!0);'
assert s.count(old)==1
s=s.replace(old, old+f'for(let e of["touchend","pointerup","click","keydown"])window.addEventListener(e,()=>{{{lh}=!1;for(let i of {Ss})i&&i.want&&!i.video.error&&i.video.paused&&{J}(i.video)}},!0);')
open(p,"w",encoding="utf-8").write(s); print("patched",p,h,c,lh,J,Ss)
# 3) after a lost video card, spare the films down to the active card and its
#    neighbours, never to none (none left the carousel dark for a day)
s=open(p,encoding="utf-8").read()
m3=re.search(r'(\w+)=\{key:"holm-films-spare-3",for:864e5,most:2\}',s)
m4=re.search(r'(\w+)=(\w+)\?1-\2:(\w+)',s)
assert m3 and m4 and s.count(m4.group(0))==1
s=s.replace(m3.group(0), m3.group(0).replace("most:2","most:1"))
n,b,y=m4.groups(); s=s.replace(m4.group(0), f'{n}={b}?{y}-{b}:{y}')
open(p,"w",encoding="utf-8").write(s); print("spare patched", n, b, y)
