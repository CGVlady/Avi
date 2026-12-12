# put the beta-only code (from the live beta, in our naming: beta/only-beta.ours.js) into src/parts behind __BETA__
import re, subprocess, sys
P = 'src/parts/'
def stmts():
    t = open('beta/only-beta.ours.js').read(); parts = re.split(r'^// ---- #(\d+)\n', t, flags=re.M)
    return {int(parts[i]): parts[i+1].strip() for i in range(1, len(parts), 2)}
B = stmts()
def pretty(code):
    r = subprocess.run(['npx', 'prettier', '--parser', 'babel', '--print-width', '120'], input=code, capture_output=True, text=True, cwd='/home/user/restore')
    if r.returncode: sys.exit(r.stderr)
    return r.stdout.rstrip('\n')
def edit(f, old, new, count=1):
    p = P + f; s = open(p).read()
    if s.count(old) != count: sys.exit(f'anchor x{s.count(old)} in {f}: {old[:80]!r}')
    open(p, 'w').write(s.replace(old, new))
def body_of(code):  # text between the first { and its matching last }
    return code[code.index('{') + 1: code.rindex('}')]
BETA = '/* beta only */ '
# 1. the visit report and the probe counters, before the bound timers; eventLabel, the probe wrappers and makeFrameProbe after them
s5 = B[5]
counters = s5[:s5.index('rafBound')].rstrip().rstrip(',') + ';'
label = 'var ' + s5[s5.index('eventLabel'):]
head = ('// ---- beta only (left out of the main build): the visit report — each visit\'s late frames, notes and errors,\n'
        '// written to the beta artifact\'s database (collection "visits")\n' + pretty(B[4]) + '\n'
        '// ---- beta only: what the frame probe counts between two frames (ms in rAF callbacks, events, timers; the worst event)\n'
        + pretty(counters) + '\n')
f1 = '01-boot-pictures-ribbon.js'
s = open(P + f1).read(); i = s.index('var rafBound = window.requestAnimationFrame.bind(window),'); j = s.index(';', i) + 1
wrap = pretty('if (__BETA__) {' + body_of(B[6]) + '}')
tail = ('\n// ---- beta only: the frame probe (the strip of frame bars at the top left, its notes, the bench)\n' + pretty(label) + '\n'
        + wrap + '\n' + pretty(B[7]) + '\n')
s = s[:i] + head + s[i:j] + tail + s[j:]
open(P + f1, 'w').write(s)
# 2. the beta panel, after setFlipLabel
f6 = '06-veil-renderer-theme.js'
s = open(P + f6).read(); i = s.index('function setFlipLabel(i, e) {'); j = s.index('\n}\n', i) + 3
s = s[:j] + '// ---- beta only: the BETA toolbar (variants the owner can switch)\n' + pretty(B[422]) + '\n' + s[j:]
open(P + f6, 'w').write(s)
# 3. QA flag and the report: folded to !1 and null in the main build
edit(f6, 'var DEBUG_GL = !1,\n  report = null,', 'var QA = __BETA__ && /[?&]qa\\b/.test(location.search),\n  report = __BETA__ ? new VisitReport(__BUILD__) : null,')
for f in ['06-veil-renderer-theme.js', '07-transitions-film.js', '08-input-loop-regulator.js']:
    p = P + f; t = open(p).read(); open(p, 'w').write(re.sub(r'\bDEBUG_GL\b', 'QA', t))
# 4. the sound wakes (beta notes it)
edit(f6, 'soundtrack.onStart = () => markStop("music");\n', 'soundtrack.onStart = () => markStop("music");\n' + pretty('if (__BETA__) ' + B[484]) + '\n')
# 5. cadenceStep: the bench holds the step
f8 = '08-input-loop-regulator.js'
edit(f8, 'if (QA || !unveiled || !veil.hidden || cadence.held) return;', 'if (QA || !unveiled || !veil.hidden || cadence.held || (__BETA__ && bench.on)) return;')
# 6. the frame: the section label, the bench step, the probe and the report each frame, the bench's bare step
edit(f8, '\nfunction frame(i, e) {\n', '\n// ---- beta only: what the report files each frame under\n' + pretty(B[748]) + '\nfunction frame(i, e) {\n')
edit(f8, '    updateSoundBars(i),\n    !isDriving())', '    __BETA__ && benchStep(i),\n    updateSoundBars(i),\n    !isDriving())')
edit(f8, '  if (\n    (f && cadence.was && themeWipe.wipe >= 1 && cadenceStep(now - cadence.last, d ? 2 : 1),',
     '  if (\n    (__BETA__ &&\n      (probeFrame(d || idle.t > 2.5 ? 2 : 1, !f && !cadence.was, regulator.on ? regulator.k : 0),\n      report?.frame(now, sectionLabel, d || idle.t > 2.5 ? cadence.beat : 0)),\n    f && cadence.was && themeWipe.wipe >= 1 && cadenceStep(now - cadence.last, d ? 2 : 1),')
edit(f8, '    renderer.setRenderTarget(null), renderer.setClearColor(ribbon.bg, 1), renderer.clear(), (lastFrameDrew = !1);\n    return;\n  }\n',
     '    renderer.setRenderTarget(null), renderer.setClearColor(ribbon.bg, 1), renderer.clear(), (lastFrameDrew = !1);\n    return;\n  }\n'
     '  if (__BETA__ && bench.on && BENCH_STEPS[bench.i] === "bare") {\n    renderer.setRenderTarget(null), renderer.clear();\n    return;\n  }\n')
# 7. the probe and the bench state, benchStep, probeFrame (the probe is made at the end, beta only)
s750 = B[750]
edit(f8, '\nvar frameProbe = null;\n', '\n' + pretty(s750.replace('var frameProbe = null,', 'var frameProbe = null;\n// ---- beta only: the bench (hands-off timing of each variant, 4 s each)\nvar')) + '\n' + pretty(B[751]) + '\n' + pretty(B[752]) + '\n')
# 8. after setState: the beta panel's variants, the QA hooks (tests drive the frames), the probe; else the clock as always
s755 = B[755]
qa = s755[s755.index('{') : s755.index('} else window.__holm')+1]
rest = s755[s755.index('} else window.__holm') + len('} else '):]
k = rest.index(', frameProbe = makeFrameProbe('); holm = rest[:k]
k2 = rest.index('gsap.ticker.add('); probe = rest[k + 2: k2].rstrip().rstrip(',')
probe_make, probe_hooks = probe.split(', /[?&]probe\\b/', 1)
ticker_old = open(P + f8).read(); a = ticker_old.index('setState("featured");\ngsap.ticker.add('); b = ticker_old.index('\nsoundtrack.listen();', a)
ticker = ticker_old[a + len('setState("featured");\n'): b]
new = ('setState("featured");\n' + pretty('if (__BETA__) ' + B[754]) + '\n'
       + '// QA (beta with ?qa): the tests step the frames themselves through window.__holm.advance; else the clock drives them\n'
       + 'if (__BETA__ && QA) ' + pretty(qa) + '\nelse {\n'
       + '  if (__BETA__) {\n' + '\n'.join('    ' + l if l else l for l in pretty(holm + ';\n' + probe_make + ';\n/[?&]probe\\b/' + probe_hooks + ';').split('\n')) + '\n  }\n'
       + '\n'.join('  ' + l if l else l for l in ticker.split('\n')) + '\n}')
s = open(P + f8).read(); s = s[:a] + new + s[b:]
open(P + f8, 'w').write(s)
print('ok')
