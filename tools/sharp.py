# (beta) phones may reach full sharpness 2.0 (was 1.75): on the iPhone a lower
# sharpness bought no time on the watches site; the steps down stay as they were.
# The remembered sharpness starts afresh under a new name.
import sys,re
p=sys.argv[1]; s=open(p,encoding="utf-8").read()
m=re.findall(r'Math\.min\(([\w$]+),1\.75,([\w$]+)\(24e5\)\)',s); assert len(m)==1,m
s=re.sub(r'Math\.min\(([\w$]+),1\.75,([\w$]+)\(24e5\)\)',r'Math.min(\1,2,\2(24e5))',s)
assert s.count('"holm-dpr-105"')==1; s=s.replace('"holm-dpr-105"','"holm-dpr-118"')
open(p,"w",encoding="utf-8").write(s); print("sharp", p.split("/")[-1])
