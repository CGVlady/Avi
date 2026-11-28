# Fixes made on the built pages (round 118, 27–28 Nov 2026)

The site's source (holmchrome-site) was lost with a container reset; these
fixes were made on the built pages and must be carried into the source when
it is back. Run each patch on a built page: `python3 tools/<patch>.py page.html`.

| patch | what |
|---|---|
| patch.py | card films started inside a tap (power saving, some Android browsers); after a lost video card the films are spared down to 3, then 1, never 0 |
| pics.py, pics3.py | a project picture that fails is tried again (1.5, 4, 9 s); a refused decode() waits for the picture's load (iPhone built-in browsers); the stand-in is plain |
| pics2.py (pics2b.py for names with $) | the open project's pictures start at once, fetchPriority high; the beta report notes "pic slow" / "pic retry" / "pic lost" |
| spare2.py | films spared after a lost card for this visit only (sessionStorage) |
| abr.js | GitHub only: a film that stalls goes on one step lighter (-hd → full → -mid → -lite), inserted before the main script |
| sharp.py | tried and reverted: phone sharpness 2.0 was too slow on the owner's iPhone (15 of 19 frames late) |

Media: videos/pNN-mid.mp4 (1080p ~5 Mbit/s, tools/encode-mid.sh from -hd), videos/pNN-lite.mp4 (720p, the films before Nov 18),
videos/p05-loop.mp4 cut to its first 24.6 s (scene change, no re-encode).

Checks (Playwright, headless Chromium): smoke.cjs (load, films, open/close, FULL, theme, errors; modes lose / spareN),
filmtest.cjs (film stalls on a throttled link, quality steps), pictest.cjs (pictures when decode fails; mode ios),
strict.cjs (films blocked until a tap), tour.cjs (all nine projects), pictime.cjs, bytes2.cjs.
