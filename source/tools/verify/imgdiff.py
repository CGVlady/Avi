import sys,os,glob
from PIL import Image, ImageChops
import numpy as np
d,ta,tb=sys.argv[1:4]
fa=sorted(glob.glob(os.path.join(d,ta+'-[0-9][0-9]-*.png')))
tot=0
for f in fa:
    g=os.path.join(d,tb+os.path.basename(f)[len(ta):])
    if not os.path.exists(g): print('   shot',os.path.basename(f),'no counterpart'); continue
    A=Image.open(f).convert('RGB'); B=Image.open(g).convert('RGB')
    if A.size!=B.size: print('   shot %-22s SIZE %s vs %s'%(os.path.basename(f)[len(ta)+1:-4],A.size,B.size)); continue
    x=np.abs(np.asarray(A,dtype=np.int16)-np.asarray(B,dtype=np.int16)).max(axis=2)
    n=x.size; ne=int((x>0).sum()); n8=int((x>8).sum()); n32=int((x>32).sum())
    ys,xs=np.nonzero(x>8); bb=('bbox>8 x%d-%d y%d-%d'%(xs.min(),xs.max(),ys.min(),ys.max())) if len(xs) else ''
    print('   shot %-22s %dx%d  identical=%s  px!=: %.3f%%  >8: %.3f%%  >32: %.3f%%  mean|d|=%.3f  max=%d  %s'%(os.path.basename(f)[len(ta)+1:-4],A.size[0],A.size[1],ne==0,100*ne/n,100*n8/n,100*n32/n,float(x.mean()),int(x.max()),bb))
