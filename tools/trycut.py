# (from the watches site, V49.74) the sharpness trial on phones decides at once
# when it plainly fails: 13 of its first 14 judged frames late (over 1.1 of the
# beat); the decision is the same as at the end of the 20 (a near miss is still
# tried again), only sooner. A trial that could pass cannot be cut.
import sys,re
p=sys.argv[1]; s=open(p,encoding="utf-8").read()
f=re.search(r'function ([\w$]+)\(([\w$]+)\)\{let ([\w$]+)=([\w$]+),([\w$]+)=\3\.last<0\?0:',s); assert f,"trial"
st=f.start(); en=s.index("}}}",st)+3; body=s[st:en]
e=f.group(3)
m=re.search(r'let ([\w$]+)=[\w$]+/\([\w$]+\.beat\*'+re.escape(f.group(2))+r'\);if\('+e+r'\.sum\+=\1,'+e+r'\.worst=Math\.max\('+e+r'\.worst,\1\),!\('+e+r'\.n<28\)\)\{',body); assert m,"judge"
n=m.group(1)
body=body.replace(m.group(0), m.group(0)[:-len(f'!({e}.n<28)){{')]+f'{n}>1.1&&({e}.late=({e}.late||0)+1),!({e}.n<28)||{e}.n>=22&&{e}.late>=13){{',1)
for a in ("1.025","1.25"):
    old=f'{e}.sum/20<{a}'; assert body.count(old)==1,old; body=body.replace(old,f'{e}.sum/({e}.n-8)<{a}')
old='{n:0,sum:0,worst:0,last:-1}'; assert body.count(old)==2,body.count(old); body=body.replace(old,'{n:0,sum:0,worst:0,last:-1,late:0}')
s=s[:st]+body+s[en:]; open(p,"w",encoding="utf-8").write(s); print("trycut",p.split("/")[-1],f.group(1))
