# summary of tools/perfab.cjs runs: median per side, live vs test, and the spread between runs of the same side
import json,sys,statistics as st
rows=[json.loads(l) for l in open(sys.argv[1]) if l.startswith('{')]
bad=[r for r in rows if 'fail' in r]
for r in bad: print('FAILED',r['tag'],r['dev'],r['fail'])
rows=[r for r in rows if 'fail' not in r]
keys={'load':['unveilS','scriptS','heapMB','programs','shadersCompiled','textureUploads'],
      'idle':['fps','drawsPerFrame','glCallsPerFrame','uploadsPerFrame','programsSwitchPerFrame','scriptMsPerFrame','taskMsPerFrame','layoutMsPerFrame','heapMB','nodes','dpr'],
      'open':['fps','drawsPerFrame','glCallsPerFrame','uploadsPerFrame','programsSwitchPerFrame','scriptMsPerFrame','taskMsPerFrame','layoutMsPerFrame','heapMB','nodes','dpr']}
for dev in ('desk','android'):
    print(f'\n### {dev}')
    for sec,ks in keys.items():
        print(f'{sec:5s} {"metric":24s} {"live (runs)":34s} {"test (runs)":34s} median diff')
        for k in ks:
            L=[r[sec][k] for r in rows if r['dev']==dev and r['tag'].startswith('live')]
            T=[r[sec][k] for r in rows if r['dev']==dev and r['tag'].startswith('test')]
            if not L or not T: continue
            ml,mt=st.median(L),st.median(T)
            d=(mt-ml)/ml*100 if ml else 0
            f=lambda a:' '.join(f'{x:g}' for x in a)
            print(f'      {k:24s} {f(L):34s} {f(T):34s} {d:+6.1f}%')
    print('states', [ (r['tag'],r['state'],r['errors']) for r in rows if r['dev']==dev])
