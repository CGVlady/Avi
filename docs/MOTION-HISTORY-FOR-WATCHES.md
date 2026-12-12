# Animation and opening history of the VLADYONE portfolio — for the watches site

Asked by the owner through the watches chat (12 Dec 2026): "весь чат перелопать" — everything about animations and
openings: the owner's words, what was done with what numbers, what he accepted and what he turned down.

## Sources, and how far each can be trusted

1. **Comments written into the code at the time, round by round** (section C, 179 lines). They survived in the built
   page (the GLSL template strings keep their comments). They are my English paraphrases of the owner's words, written
   the day of the change ("the owner's word: …"), with the round number. This is the closest record that exists.
2. **The round tracker** (section A): my task titles for rounds 7–118, close to his requests but **not verbatim**
   ("по сводкам").
3. **His own messages, verbatim, only from 19 Nov on** (section B): the log on disk starts there; the earlier journal
   (REQUIREMENTS.md, docs/MOTION.md, the source) was lost with a container reset on 27 Nov. The older messages exist
   only in the remote transcript (hundreds of pages); reading them all is possible but costly — the owner can ask.
4. Exact numbers: `docs/HANDOFF-FOR-WATCHES.md`, `docs/shaders-from-build.txt`, and the two messages sent to the
   watches chat on 12 Dec (Qi, _i, Ys, Yn, Qo, the flight shader).

## A. What he asked, round by round (tracker titles, по сводкам — not verbatim)

**Paper, physics, cards (rounds 7–23):** ribbon bends only, no twist; cursor = a glossy paper dent, no smear; all text in
WebGL so the dent presses it too; portals as a black hole, ring always moving; sheet: infinite photo scroll + stretch;
smooth timings everywhere; premium choreography; frame-by-frame motion catalogue of the reference; narrower, prettier
press; DOM motion onto GSAP; scroll closes the portal; paper press v3: physical, floating; card material like the
reference video; the ribbon holds its shape while scrolling. Round 20: the sheet's flight in four movements (deeper
arc, swing that dies as it lands, a wave along it, one corner curling). Round 23: closing pressed in, as if a finger
pushed the middle of the sheet away.

**Bulge, S, finger (39–60):** ribbon bulge physics; FULL hover shows live renders; S-shape on the band, twist as r56,
centred; finger dent lingers longer; neighbours rearrange on open without crossing; project media reveal on open and on
switching; stronger S-twist on the phone; works reveal in the project (phone: after the text and on scroll; desktop:
with the text).

**The bow, rubber and springs (61–67) — the decisive stretch:**
- 61: drag/trackpad switch between projects with a magnet hold and snap; works scroll in faster.
- 62: "bow-like stretch of canvases while dragging between projects"; works come from below, smooth settle; less mess when
  cards rearrange on the phone.
- 63: bow tension softer, stretchier; content never past the canvas edge.
- 64: "bow more rubbery/tense, visible at the edge"; works deform while scrolling in; smoother card rearrangement
  (maybe bend).
- 65: "slide a bit faster, more stretch, springy and lively"; phone open convex / close pressed in, like desktop;
  micro-stutters: frame pacing audit.
- 66: "canvas must not squeeze during the works' scroll-in"; "much faster, springy turn (spring physics), finger tension,
  landing bounce".
- 67: project elements appear a bit faster (open + turn); a more springy turn.

**Waves and the theme (70–77):** theme wipe with a chaotic, portal-like edge instead of a circle (70); a slight wave
along the edge (74); bowed mask: content clipped by the bow curve (75); convex wave on theme switch (75); clearly
convex, expressive (76); more convex and expressive both ways (77).

**Preloader (85–105):** orbiting circles, credit, wave reveal (85); pink portal ring with a running wolf (86); particle
sphere (87); preloader from the owner's reference video (88); iridescent bubble (89); paper relief with neon from under
(90); colourless embossed spinner, opening from the middle with bulges (91); loading under the sheet (92); one sheet,
bulges from under (93); one deforming band that becomes the opening's rim (94); livelier physics (95); light under the
sheet (98); expressive band, dark as relief (101–102); matte colours (103) — **rejected in 104** ("back to 102 + deeper
neumorphic relief"); colourless expressive neumorphism (105).

**Film player (102–114):** Watch video bottom-centre + player (102); film on the canvas grows from the button like
paper (103); opens/closes like a project, the button grows into it (paper flight), pressed in going back (104); film
from the first work, full-canvas cover, retracts with a dent (105); contain-fit, 8 px margins, 10 px corners (106);
film moves with its canvas when turning/held (106); custom controls in site style (106); controls appear at once with
the film, sequentially (108); bar elements come out of Watch video's text and icon (108); light shade under the flying
paper (108); pieces bend with the paper, gloss on opening, rubber bar on scrub (108); phone fullscreen as a leaf
(108); elastic fullscreen turn, the bar pulled by its ends (109); liquid flow into place instead of rotation (110);
fullscreen turn stretches from the very start, smooth landing (111); scrub bar as a filmstrip (111); elastic "close"
pill following the cursor, jelly on stop (111); concept renders of turn variants → variant Д chosen (113); the film
appears and returns as a simple convex paper sheet (114: "its coming out was not beautiful; simply convex, as a sheet
of paper").

**Turning, jelly, FULL (102–110):** project turn — springy ending without odd twitches (102); "project switch ends
jelly/rubbery — the canvas sides keep wobbling a moment after landing" (107); carousel braking smoother with a little
more physical life at the stop (107); FULL hover — text swells (convex), not shrinks (107); FULL — the cursor dent stays,
only the names swell under it (108); grab and drag the ribbon while it is still gliding (110); deeper dent on FULL
(110). Language switch: a wave as the preloader's neumorphic band (107), wider/softer waves (107: "looks sharp"), neon
like the theme switch (109), variants, then "the language's waves liked, but not so sharp" (112).

**Buttons (117):** buttons appear/disappear too quickly — smooth them (→ appear 0.95 s power3.out, step 0.1 s; leave
0.42 s power2.in); portal closing — text masked inside the portal.

**Micro-stops, every few rounds:** start stutter on the phone (52, 57, 62, 63, 68, 76, 77); micro-stutters frame pacing
(65); open/close/turn frame gaps and velocity dips (70); open/turn stumbles 84/257 ms (73); first open/turn jolt (74);
carousel micro-stalls (106, 108); "pause, stop, jerk — he always notices".

## B. His own words since 19 Nov (verbatim, motion only)

- 19 Nov: «Там где мы водим по названиям на странице full. Сделай вот эти видео, которые там появляются, они и так гибко
  шевелятся, но надо еще чуть-чуть гибче.» → stretch 0.00011→0.00014 (cap .22→.27), jelly lag .016→.02, follow spring
  damping 11→10.
- 27–28 Nov: about quality and speed, not motion: «главное, чтобы все качественно было и четко смотрелось»; the film
  must not stall (adaptive quality on GitHub).

## C. The comments in the code, by round (closest to his words at the time)

### Owner, no round number

- (the owner's word, seen: convex, but sharp; the waves wider. Its lumps broad, four and seven round it, and the band itself wider and its slopes gentler)

### Round 15

- the softbox: wide and soft, a little to the left, so a card facing you carries a sheen over its upper half that fades towards the bottom right (round 15: the broad washes made the cards look over-exposed; the gloss is now in clear places, crisp lights that read as reflections) (round 24: glossy-matte, satin: every light a little wider and softer, as on a lacquer with a fine tooth)

### Round 20

- AS A SHEET OF PAPER: on its way the canvas bends round like a sheet lifted by its middle: its top and bottom edges arc, its sides curl away (they draw in and catch a little shade), the middle a touch ahead of the sides; it lies flat again as it lands. Every open page bends the same way about its own middle, so they never run into each other (round 20: more of a sheet's life in it, in four movements laid over each other: the arc, deeper; a swing about its upright, one way and back, that dies as it lands; a wave running along it; one corner curling over a little, as a page's does)

### Round 23

- CLOSING (round 23): the other way round, pressed in. As if a finger pushed the middle of the sheet away from you: each edge is drawn in at its middle towards the centre (the more, the further from the corners), the middle sinks into shade, a faint ripple runs out from it; it closes from the inside

### Round 24

- cover-fit the picture to its frame, enlarge it, let it drift (the way the band runs, src: CARD_ST) (round 24: every window sharp, the far ones too; round 26: alive, the reflection keeps still)

### Round 28

- (round 28) the names come in as the type does everywhere on the site: letter by letter, each one whole, fading up from nothing and rising a hair, left to right along a line, each line a moment after the one above (no blur: it read as neon). The letter's place along its line is printed in blue under it (paint); two taps while it plays, one after.

### Round 32

- THE BODY (round 32, src/flex.ts): the sheet as the band's physics has it here: lifted in its own plane (its edges wave), bowed out of it, and rolled about the band's line. Its normal turns with it (the roll, and the slope of the bow and of the roll along the band), so the light slides over the waves. A sheet flying to its page lies flat

### Round 34

- the free top and bottom edges (round 34): each strip (its outer third) bent in or out by the edge field, the top where it is, the bottom a stretch further on; the bend grows towards the edge

### Round 35

- (round 37, as before round 35: the project's website, alive as in its page: it scrolls in its window, its picture flows where the mask has it, its type stays still; the reflection keeps still)
- A SLAB OF GLASS (round 35, as on the wave gallery): the picture lies under thick frosted glass; round its edge the glass shows milky (the picture seen soft through it, lightened), and where the frosted rim meets the clear middle a fine bevel catches the light

### Round 38

- (round 38: the picture keeps its own whites and colours: the light only shades the slopes of the bends a little; it had dimmed every card to 60-80 %, a grey veil over the white websites)

### Round 39

- the bulge (round 39): its share of K0 now

### Round 42

- the type of the newsletter and the profile sits in the middle: the stars there are dimmer; on the light page (round 42) the block the type takes (an oval about it) is clear of them, so they never run into a letter, and they stand round it
- the stars and the dust as neon on pearl: the colour itself, a little softened, crisp points (round 42: no wide glow round each, it read as coloured smudges over the type)

### Round 45

- 1: the sheet lies asleep, exactly flat (round 45)

### Round 48

- a website: the window's share of its page (phones, round 48) where the pictures come out from under the type and where they go into the foot of the sheet: gone at x, whole at y; whole at z, gone at w (px, y down; out of reach on a computer)

### Round 50

- (the print where it lands, read once: its picture and its type serve the sheen below too; round 50)

### Round 54

- (round 54) a phone held upright: the band runs down the screen, the cards upright on it
- (round 54, upright) the target's height (px), the share of it at the top and at the bottom where the cards go into the page, and how much of them is left at the very edge

### Round 56

- (round 56) the type uncovered by a soft sweep from the left as the site comes in on a phone; 1: all of it (round 70, a phone or a tablet) the type coming in on the GPU (src/core/unveil.ts): its map, and how far it has come (x: on, y: s since it began, z: what is left of it as it goes, w: how far it has lifted then, px); each open page's type a layer of its own, the same, and shown only inside its canvas (a rounded box, px, y down), moved with it (xy, px; z: the box's corner)

### Round 58

- (round 58, upright) a card wrung about the band's line is drawn larger on its near side: on the narrow screen it slid off the line, towards the side the wring brought nearer (the top of the band one way, the bottom the other, the band leaning off to a side). It is moved back across by as much, so it stays centred on the line (src: point)

### Round 59

- (round 59) a card's length along the band, against the computer's (upright: its height)
- (round 59) on its way, how far it swings out (NDC, at mid-way): the neighbours round the opening page
- (round 59: arriving late, it comes into focus: a blur that clears, from the picture's own smaller copies)

### Round 61

- 1: this is the window's reflection on the floor; 2 (round 61, upright): its shadow on the page

### Round 62

- sliding to the next page: the canvas is drawn along like elastic, its middle leading, its far edge lagging behind (round 62: a third more, held or turning: its leading edge bows out, its trailing edge in, as a bow drawn; its neighbours bend with it, the same way, so the gaps between them hold) (round 64: drawn harder, and as much at its sides, where it is seen)
- (round 62: upright, the swing, the wave and the corner's curl a third as strong: on the narrow screen the sheet turning about as it grew, with its neighbours going round it, read as a tangle) (round 65: half, its life kept a little more)

### Round 63

- THE THEME SWITCH: the new page opens out of the switch in a circle, the old one giving way at its edge (round 63: both drawn as they are now, every frame: the old one stood still, src/main.ts). (Round 64) its edge is a lens: a wave runs out with it, the page bending as it passes through it; the edge itself parts the two looks with a hairline of colour, as glass does, and the new look's paper spills on ahead of it (light running out over the dark, shade over the light)

### Round 64

- (round 64: upright, a neighbour going round the page bends as paper swept through the air does: its side towards where it goes leads, its far side trails, and the swing out (uArc) curves it on its way; it lies flat again as it lands, and going home the other way about)

### Round 65

- (round 65: upright, the page itself swells as it opens and is pressed in as it closes, as on a computer: on the narrow screen the sides' trail alone left it nearly flat, and closing it only shrank. Opening, its corners trail: it comes out as a cushion; closing, the middles of its four edges and its middle go first: it caves in, its sides drawn in, as it falls back into its card)

### Round 70

- (round 70, a phone or a tablet) the newsletter field's neon ring, drawn here as src/ink.ts paints it: its box (px, y down), its line (px), how far its glow reaches, where its colours and its running head have turned to (rad), how much of it shows (0: none)
- the flat sheet: the print as it is, and the faint sheen a flat sheet takes (what the rest below comes to with no dip and no push, in two reads instead of ten; most frames, on a phone) (round 70: and wherever the sheet lies flat under a finger's swipe too, away from its dip and its lane: there the rest below came to the same, ten reads and more for each pixel of the screen while a finger is on it) (round 116: the print read in one place for both, the flat sheet's and the pressed one's, and each side's colours below in turn: each read of it is all of the type's and the film's work, and a pass holding four of them cost every pixel twice what its one read did, pressed or not)
- (round 70) its clock (s), and its own seed (a new shape each time)
- (round 70) the edge is never round, as the portal's horizon (src/portal.ts wob): lobes running round it at their own speeds, and finer ripples over them, so it opens out as a living blot, not a circle (round 109) the site's neon going round (the newsletter's ring's, src/press.ts conicAt): mint, sky, violet, pink, amber

### Round 72

- (round 72) the part of the screen each layer's texture holds (x, y from the top left, w, h; 0..1: a page's type printed ahead holds only as far as it reaches); its progress ring, drawn here on a tablet (centre, radius, line, px; r 0: none), how far round it has come, its colours
- (round 72, a phone or a tablet) the music's bars, drawn here (printed, each change of theirs was a few pixels sent to the GPU, ~3 ms a time on a phone): the icon's box (px, y down), each bar's half length (in the icon's 24 units), the line (px), its colour and how much shows; and how much of the page's own type shows (the corner labels stepping aside as a project opens, faded here, not printed again every frame of it)

### Round 73

- all the type over the print at uv, premultiplied (round 73: on a computer only its type as printed: the rest of this is a phone's or a tablet's, src/main.ts LAYERS; left in, every pixel of a computer's screen paid for it, unused)
- (round 73: and of that, only what the moment has: the ring's panes coming in and the newsletter's ring (HAS_REV, HAS_NEON), the open pages (HAS_LAY); src: Press render picks the pass built for it)

### Round 74

- (round 74, a phone: its band drawn without multisampling, so the window's edge is smoothed wholly inside it: across the line it fades over, half of that fell outside the window's own triangles, unsmoothed)
- (round 74) and a wave along it, slight: the edge ripples finely as it runs (whole turns round, so it meets itself), and the page just inside it rocks after it, a few low ripples dying away, as water does behind a wave

### Round 75

- (round 75) the canvas it shows in: its box (CSS px, y down), and its sides' bow (px), how far the scroll draws it in, its corners (px) and the device px to a CSS px: inside the canvas's own edges as they bend (src/ribbon.ts uStretch, uSqueeze), not inside a straight line short of them
- (round 75) each layer's canvas's sides bowed, px (src/main.ts bowIn)
- (its canvas's sides bowed as it turns: shown inside them, round 75)
- (round 75) the wave raised, convex: a swell running just inside the edge, the page under it seen as through its rise (drawn out where it swells, as a lens does), lit on its front, shaded behind (round 76: read as a glow at the edge, not a wave: raised higher and wider, the page under it drawn out twice as far as then; round 77: wider still, and drawn out a third further again)

### Round 76

- (its front, facing the way it runs, catches the light; its back falls a little into shade; a soft sheen along its crest) (round 76: the back's shade deeper, seen on the light page; a bright line where the front faces the light most, seen on the dark one) (round 87: the theme switch's only: the way in is waves alone, no light, no shade, no line of light at its edge)

### Round 77

- (round 77: both a third stronger)

### Round 83

- (round 83) off both its arms, further than 10 px from either, a glint adds less than a tenth of a level of light: not worked out there (it was, all six, for every pixel of space)
- a page: the ribbon (0) or the list (1) (round 83: space only ever lies inside the hole, src: main; it was worked in here as a third kind, and the program carried it four times over, once for each look outside)

### Round 85

- (round 85) 1: what gives way is the preloader, the flat page...
- (round 85) wholly the preloader's here, past the edge's light

### Round 86

- (round 86) how far the open page's canvas is drawn in (src/ribbon.ts uSqueeze; 0 or more)
- (round 86: and drawn in as the canvas is while its page scrolls, most at the middle of its height, src/ribbon.ts uSqueeze: the type stood on past its edges, over the gap beside it)
- (round 86: the way in's edge lobed from the start)
- (round 86) THE WAY IN, a wave to be seen: the page bent far harder as the edge passes, and behind it the rings it leaves, dying away towards the middle, as water's after a stone (the theme switch keeps its own, slight). (Round 87: more of them, and further in: broad slow rings and finer quick ones over them; waves only, nothing lit or shaded.)

### Round 87

- (round 87: the way in's edge all waves, broad ones running round it)
- (each colour parts at a hair's different radius: a thin cool fringe, the blue reaching out, the red holding back; round 87: not on the way in, waves alone; round 107: nor under the tongue's band)

### Round 89

- (round 89) waves running out from it over the page (1: as at rest)
- (round 89) WAVES: rings running out from the horizon over the page, the page bent by them as water bends what lies under it, dying away with the distance; waves only, nothing lit or shaded

### Round 90

- (round 90) a part rising into place shows only its own type: what lies above its place, where it reads from, may be another's (a chip's foot read by the chips below it as they rose, seen again under it, a dark stripe)

### Round 91

- (round 91) the preloader's paper raised at the edge: its height, its slope
- (round 91) THE WAY IN'S EDGE A RAISED LIP of the preloader's sheet, bulges along it going round: the sheet pushed up from under it as the site opens out of it (lit and shaded below, as the cursor's dent is; the site itself still waves alone). (Round 92: higher and wider, its bulges bigger, two sets of them going round against each other, and a low swell running out before it, the sheet rising ahead of the opening.)
- (the preloader's page past the edge, its own colour exactly: no film, no vignette, no grain on it, as the veil itself had none; round 91: its lip at the edge lit from the upper left, as the preloader's sheet is (src/orb.ts): round 92, a broad satin sheen on it, more matte than gloss)

### Round 92

- (round 92) how far outside its edge its lip stands (a share of the height: the preloader's ring's radius)
- (round 92: the way in sets out from a point again, the owner's word; rounds 86 - 91 set it out from a small round, the preloader's)
- (round 107, the owner's word) THE TONGUE'S WAVE AS THE PRELOADER'S BAND: the page changes its words under a raised band of its own paper running out from the switch, convex, matte, lit and shaded as the preloader's sheet is (src/band.ts finish), the seam between the words as they were and as they are under its crest. Lumps go round it, two sets against each other (the preloader's opening's, round 92), blowing it up here and letting it down there, broadening it as they pass; it is drawn in tight at first, a bump on the page, and grows as it opens out; its outer slope is the longer, the page rising ahead of it; the page inside rocks after it in low rings. (Round 106 ran the theme's wave, the other look's paper spilt ahead of a lit edge.)
- (round 94) THE PRELOADER'S BAND THE OPENING'S RIM from the first: drawn in tight as the site began to come in, it rides out on the edge just outside its cut, blown up and let down as it was (round 95: the same ring, src/band.ts, still swinging; this one comes in as the preloader's gives way, so the two are one), the sheet drawn up and down about it. As the opening grows the band grows with it, higher and wider, and lumpier: round 92's bulges, two sets going round against each other, come up in it (in round 93 they stood apart, outside a plain rim)

### Round 93

- (round 93) the site in the sheet's shade, inside the opening's edge
- (round 93: its edge cut clean, a few pixels, not a soft fade: the sheet and the site no longer run into each other; round 94: cut at the edge itself, the sheet's relief right up to it, no strip of plain paper between)
- (round 93) matte as the preloader's sheet is, its light eased towards white and its shade a grey, neither burnt out nor black; the site in its shade inside the cut

### Round 94

- (round 94) the preloader's band, the opening's rim: its height, its slope (as they are, uv)
- (round 94) 1: the preloader's sheet in relief here (lit and shaded)

### Round 95

- (round 95) the preloader's band, its swing (src/band.ts), going on; its sheet's finish

### Round 96

- (the site under the sheet: in its shade just inside the cut, the deeper where the rim stands against the light) (round 96: its exponent kept at or below 0: outside the cut, far out on a wide screen, it overflowed, and 0 x infinity left those pixels black, half the page, as the site began to open)

### Round 97

- (round 97) all paper (an open page's canvas, its neighbours beside it): nothing of the picture, its print or its light shows through, and none of it is worked out; a full screen of it, every frame a page is open (round 116: drawn by a program of its own, PAPER, src: Ribbon render: the window's work, never drawn, cost each of its pixels three times the paper's in the one built for both; the software GPU, 227 ms against 71 for a computer's open page)
- (round 97) all of it in (src/core/unveil.ts: its time is 1e3 then), and not going, or going all at once: what the map would say, without it (it was read at every pixel of an open page, every frame)

### Round 100

- (round 100) and its own impulses running out over it beyond the band (coming out from under its swell; gone softly at the square's reach)

### Round 102

- (round 104, the owner's word: round 103's matte dyed paper not at all, round 102's much better; more expressive as soft relief is, neumorphism) (round 105, the owner's word: the colours do not sit right on it, too many or simply not it; plain soft relief, black on the dark page and light on the light one, no colours, as it was, but expressive) NO FILM ON IT ANY MORE: the sheet is the page's own colour, its relief alone drawn, as soft relief (neumorphism) draws a form pressed up out of its ground and into it, lit from the upper left: the slopes facing the light a soft light face (on the light page eased to nearly white; on the dark one a pale grey, as a raised form's lit side on black), those turned away a soft shade (deeper on both: the dark page's down to black), so each swell and each dent stands out clearly; matte: a faint soft sheen at the lit shoulders, no shine. (n: the sheet's normal; bg: the page; light: 1 the light page)
- (round 102: its finish as the preloader's, src/band.ts; round 114: the preloader's own, its shade on the dark page eased)

### Round 103


### Round 105

- where the sheet's own point q (-1..1 across it, y down) is drawn, moved from its place in the flat box as it flies, px (round 114, the owner's word: its coming out was not beautiful; simply convex, as a sheet of paper, and convex going back too) A CUSHION, either way: each edge bowed out at its middle, its corners where they are, most mid-way through its flight (round 105's arc, swing and running wave, and its going back pressed in, gone)
- (round 105: lying in its place, or not yet off its work, it is flat: the flight is nothing at either end, and is not worked out at every pixel all the while the film plays)
- the print with the film's sheet over it: (round 105) the work itself as it leaves its place (the page's print there, filling the sheet as it grows), the film coming up on it, bent with it and shaded where it bends; (a film that came in with its page: the page's paper till its first frame); (round 106, the owner's word) the page round it cleared to its paper (it lies whole on it, its margins the paper's); (round 107, the owner's word: nothing round the close button, and the work lifts off the bare paper, no dent, no shade left under it) its place the paper meanwhile
- its finish, src/band.ts: (round 105) soft relief, no colours; (round 114) its shade on the dark page eased

### Round 106

- (round 106: premultiplied, the one blend for both looks: on the dark page its light adds up (no alpha: nothing under it is covered), on the light one it is colour laid on (src: starMat))
- (round 106) the film's scrub line, over its controls: where it is (px, y down), how far the film has played (0..1), how much of it shows, how much it has swelled (under the pointer, or held), (w spare); its colour
- the film's own button and (round 106) its controls at p (px, y down): 1 on them
- the film's place at p (px) before its flight bends it: turned with it and (round 106, the owner's word: it goes with its canvas) bowed with it as the page is held or turned, each row moved as the canvas's own is
- how much of the type at p the film's sheet covers, and (round 106) the page cleared round it: none of the page's close button, nor (ui 1: type printed with the film's own button, a computer's) of the film's own button and controls; (ui 0: a page's own type, a phone's) the page's type under those too (round 110) THE FILM AT THE PIXEL BEING DRAWN, worked out once for it and read by the type over it and by the film itself: its canvas there, the point of its sheet drawn there, how much of the sheet covers it, and its own controls there (each was worked out three or four times a pixel, for both places a film may be, and a phone paid for it every frame the film was out; src: filmAt, printAt, main)
- (round 108, the owner's word: the page's close button on the film read cut, its dark disc lost on a dark frame. A hair of its paper round it, crisp, so it reads whole on any frame; round 106's soft fall of paper, gone in 107, read as a glow)
- (round 106) the film's scrub line, premultiplied: a hairline, full where the film has played, a bead at its head that swells under the pointer

### Round 107

- (round 107) the controls' own box (px, y down) and how much of them shows; (round 108) and the part of it shown as it unrolls (px, y down; its ends round), and the same for the film's own close button
- (round 107) how much of the page's type shows at p (px, y down): all but the film's controls, faded here as they come and go (src/main.ts ctlStep: printed once, at their full) (round 108) how much of a box unrolling shows at p: full, all of it; vis, the part shown; a, how much of that
- the print follows its sheet into the dip, and the hand drags it (under half a pixel it is not moved at all: a print sampled between its pixels is a blurred print) (round 108, the owner's word: on the FULL page the finger is as it is everywhere, its dent lit and shaded, but the names are not drawn into it, smaller: they swell under it, src/list.ts lens; round 107 pushed the whole sheet up there)
- (round 109) in relief: the site's neon shimmering in it (1), or none (0) (round 109) THE TONGUE'S WAVE, built into a pass of its own for the one the site shows (src: Grade tongue), known as it compiles, so the theme's wave and the way in carry not a line of it, nor one wave another's: TONGUE_BAND, round 107's raised band of the page's own paper (uWipeTo); TONGUE_RELIEF, the theme's wave, its swell the page's own paper raised in soft relief; TONGUE_NEON, the theme's wave as glass, the site's neon going round its edge
- (round 107) the tongue's band: its slope (uv)...
- (round 107: the tongue's band's edge left without its fine ripple: under the band it read as sharp kinks)
- (round 107: the tongue's wave leaves them too, lower)
- (round 107) the tongue's band over it, its relief in its own light: its crest the page's paper, hiding the seam; the sheet about it the page itself, words and all, drawn up into its light and its shade (on white paper its light cannot show, only its shade: softer there, or the band reads as a grey smudge)

### Round 108

- (round 108) the names swelling under the pointer: where (px), how far (px), how much (round 110) the name pointed at (its box, px: x0, y0, x1, y1; none: x0 past x1): the others step back; and the line under the name the keyboard is on. Printed in the names' picture, each was the whole of it drawn and sent to the GPU again, as the pointer came to a name and as it left one
- (round 108, the owner's word: on the FULL page the finger is as it is everywhere; only the names under it swell, round, as through a drop of water, the name pointed at the most, those about it less and less)
- (round 108) 1: the print is not drawn into the dent (the FULL page: its names swell under the pointer instead, src/list.ts lens)
- (round 108) "Watch video" become the film's controls, a sheet of its own paper on its way: its box now (px, y down); how much of it shows, how far its middle lags behind its ends (px, + down), a ripple running along it (px) and where that has run to (rad); its paper's grey
- (round 108, the owner's word: all that is on the controls to come out of the button's own word and sign, nothing of them lost) ITS PIECES ON THEIR WAY: its word and sign printed alone (src/main.ts glyph); for each piece (its disc, the two halves of its word, its last letter; on a phone its last two, round 108: the sound's disc and the sign to see it larger) where it is now (px, y down), where it is read in that print (0..1, y down), the control it turns into (px, y down, read in the controls' own print), and how far it has turned (each, 0..1); how much of them shows
- (round 108, the owner's word: the controls rubber as the film is run along them, a little taller run on, narrower run back) how far they are stretched from top to bottom now (a share: + taller), where the finger is along them (px) and how far round it the stretch reaches (px)
- (round 108, the owner's word: over all of a phone's screen, the controls laid down on the film carefully, as a leaf, one after another) how far along them they have been laid (0..1.35: the last of them flat at the end), and whether they are being laid
- (round 108, the owner's word: the controls to turn with the film too, laid down, bending, and back) THE CONTROLS ON THEIR WAY as the film goes over all of the screen or back: their print as it was (tSnap, along its length), where they are now in their frame (px), turned how far with it (rad, about their own middle, px) and how much they show; how far in from each end their print keeps its own length (px: their discs and times, only the run between drawn out) and how long it was (px); how high they are lifted (px), their middle's lag and a ripple (px) and where it has run to (rad)
- (round 108) the film turned to lie along a phone (src/main.ts land): p (px) in its own turned frame, turned back about the screen's middle (round 109, the owner's word: it turned stiffly, to bend, elastic) its edges behind its middle as it turns, as a soft sheet's are, and past it as it stops (twist: rad at r px, as the square of the way out, so its middle turns as it is told and its corners trail; turned back exactly: how far out a point is does not change as it turns)
- (round 108) "Watch video" not shown on its page while its paper is away as the film's controls (src: morphOver)
- (round 108) whether p (px) is anywhere near the button's paper on its way, as far as it bends, its pieces and its shade reach: the rest of the screen does none of its work
- (round 108) the button's paper on its way, as it is bent: how far down its column at x (px) has gone (its middle lagging behind its ends, a ripple running along it), and how steeply it falls there
- (round 108, the owner's word: glossy, the light running over it as it opens) ITS GLOSS at p (px, on the paper laid flat): a band of light crossing it on its way, slanted as the light from the upper left falls, a dimmer band behind it (so it reads on white paper too), and a glint where it bends towards the light; most mid-way, none at either end (x: how much light, y: how much shade)
- (round 108) one of the button's pieces at p, premultiplied: its own print read across its box now, turning into its control's (the controls are printed on their paper: a disc is read inside its round, a word only as far as it is ink, not paper); a disc turns all at once, a word letter after letter from its start
- (round 108, the owner's word: they looked flat, to be bent as the paper is) all of them, on the paper as it is bent there, shaded where it bends and lit as its gloss runs over them
- (round 108) THE CONTROLS RUBBER as the film is run along them: each column of them drawn taller or narrower from their middle, most round the finger, src/main.ts ctlStep (px, y down) (round 108: turned along a phone, w 1, across its width) (and laid down as a leaf: still in the air just behind where it has been laid to, a little larger there, src: barLift)
- (round 108) the controls on their way with the film: p (px) in their frame, and how far down their column there has gone
- (round 108: going over all of a phone's screen, not cut by its canvas)
- (round 108: going over all of a phone's screen, the page under it all hidden at once, wherever its canvas has got to yet)
- (round 108, the owner's word: over all of the phone's screen, the page round it lying still as it was, only the film and its controls turning) going there, the film not cut by its canvas
- (round 108, the owner's word: the film's controls to come out of "Watch video" itself, laid down as a leaf of paper, bending as they go) THE BUTTON'S OWN PAPER, ITS WORD GONE FROM IT, lifted off the page and drawn out into the controls' strip where they lie: its middle lagging behind its ends as it goes, a ripple running along it, a little shade where it bends; under the type, so the controls unroll over it as it lands (back, the same way into the button)
- (round 108, the owner's word: on the white page it should be seen to be lifted and to lie down over it) ITS SHADE on the page, the lightest: as high as it is lifted, thrown away from the light (the upper left, as the dent's) and softer the higher it is; gone as it lies down
- (round 108: turned along a phone, w 1, it runs down its length)
- (the film's own button stays where it is, shown, as the corner labels step aside and fade) (round 108, the owner's word: the film's close button looked cut in half. Just outside it and its controls the type stepping aside was read from them, a copy of their edge beside them; what would be read there from them is not read)

### Round 109

- (round 109: the film and its controls only in the passes built for them, HAS_FILM; their moves, "Watch video"'s paper and pieces, the controls unrolling, laid, carried or run along as rubber, only in those built for the moment they move, HAS_FX: in the rest, not a line of either, src: Press render)
- (round 109: the controls' and the labels' own coming and going, only in the pass built for the moment they move: lying still, all of the controls are shown and the labels are gone) (round 117: and a ring's pane, its field's neon too, held in its hole, src: paneHole)
- (round 109) where across it (its half widths, + outside), round it (rad), how swollen
- (round 109) where round the wave's edge (rad, turning with it)
- (round 109) the tongue's wave in relief: its slope (uv)...
- (round 109, the owner's word: the tongue's wave the theme's own, only neumorphic, one with the site, not a thing laid over it) THE THEME'S WAVE IN RELIEF: the same living blot running out from the switch, the page bending through it as through a lens; its swell is the page's own paper pushed up from under it, lit and shaded as the preloader's sheet is (src/band.ts finish), its lumps going round it (two sets against each other, as the band's), drawn tight at first and growing as it opens out
- (round 109: in relief the words as they were melt into the words as they are across the swell's front, no seam cut through them)
- (round 109, the owner's word: the tongue's wave as the theme's, at home on the page's own paper; a variant, src/main.ts TONGUE) ITS NEON: the site's (as the band's, below), going round the theme's wave and on in time: a cool thread hugging its edge, a softer light running out ahead of it over the words it leaves, a warm one on the back of its swell. On the dark page it glows; the light page's paper takes its colour, as white paper takes a coloured light. (round 109) the theme's wave in relief: the page itself drawn up into the swell's light and shade, words and pictures and all, as the preloader's sheet is; and, ITS SHIMMER, the site's neon in its light: its slopes facing the light take a cool colour, those turned away a warm one, the colours going round it and on in time and changing across it, as light does in a thin film; nothing of it on the flat
- (round 109, the owner's word: colours in it, as the theme's wave has its own at its edge, only neon, so the two read as one family) ITS NEON: the site's own (the newsletter's ring, src/press.ts conicAt), a cool light running out ahead of the band and a warm one behind it, as the theme's wave parts its colours, each going round it and on in time; brightest where the band swells, a thread of it along its crest. On the dark page it glows; on the light one the paper takes its colour, as white paper takes a coloured light.

### Round 110

- (round 110) the card itself (not its reflection, its shadow, its pick): its website's flow at this point (src/core/live.ts), for its pixels
- (round 110: none in a reflection, nor on a card in flight: not worked out there, its studio's lights six exp and pow a pixel)
- (round 110: one read where the split parts them by under a quarter of a pixel: the page far out, and all of it with no split)
- --- the photon ring: a thin line of light on the horizon, streaked and turning, and a faint halo wound into slow spiral arms (round 110: only near it: beyond seven lengths of its widest glow from the horizon all of its light together is under a fifth of one of 256 steps; worked out over all of a phone's screen, every frame it is open)
- (round 110) the two pictures' flows at this point (src/core/live.ts), for its pixels: a website's only, where it has a mask
- (round 110: each only while it shows)
- its height on the screen (px, y down) (round 110) its picture's flow at this point (src/core/live.ts), for its pixels
- (round 110) how far their middle is thinned as they are drawn out, as a stretched drop's (a share)
- (round 110) the film's moves, each only in the passes built for the moment it plays: "Watch video"'s paper and pieces and the controls and close button unrolling (FX_MORPH), the controls carried over all of a phone's screen and laid down (FX_STRIP), run along as rubber (FX_RUBBER)
- (round 110) where the film's moves can show this frame, four boxes (px, y down: x0, y0, x1, y1; src: Press fxRect): the pixels outside them take the way the film lying still takes (each move's work had its own test, each made at every pixel of the screen all the while one played: half the pass); four, as the moves lie apart (one box round all of them was all of a phone's screen)
- (round 110, the owner's word: flowing there, as the film does) drawn out, their middle thinned as a stretched drop's is, their ends whole
- (round 110) its flight bends the sheet at most so far out of its box (src: flight; round 114: its edges bowed out a share of its half size): beyond that none of it shows, and the flight is not worked out (it was, for every pixel of the screen, all the while it flew)
- (round 113: round 110's edge running in waves as it turned, gone: on its springs it keeps its own shape, src/main.ts SPRING)
- (round 110: not under the film where it covers the page wholly)
- (round 110) the scene under the print, but where the film covers it wholly
- (round 110) what of the theme's own edge a tongue's wave keeps: its light and shade (LIT), its colours parting (FRINGE); and how soft its seam is (SOFT): the theme's and the neon's all of the first two, a hard seam
- (round 110) a dent rolled out, not a swell: the page bends through it the other way; and clear water, bending it half as far again
- (round 110) how high a word stands in the paper here: how far its ink is from it
- (round 110) how far it has opened out
- (round 110, a tongue of my own: the owner asked for mine) THE WORDS PRESSED: the site is paper the pointer presses; as the wave passes, the words it leaves are pressed into the paper, going, and the words it brings are pressed up out of it behind, coming, the one fading into the other across it. Only what changes is pressed: the pictures, the same in both tongues, lie as they are; the page bends through the wave's swell as through the theme's, no colour, no light of its own.
- (round 110, a tongue of my own: the pointer's dent, src/press.ts, rolled out over the page as the theme's wave: the paper pressed in along it, the words changing at its foot; no colours)
- (the page's bare paper takes the relief whole; its words and pictures bend through it and take its light and shade softly, not washed out under its lit slope; round 110: the dent's, more softly)
- (round 110, a tongue of my own) THE THEME'S WAVE AS CLEAR WATER: no colour runs out with it, the page is the same paper; it only bends the page through its swell and the rings it leaves, half as far again as the theme's, its colours parting at the edge as glass parts them; under its crest the light it gathers (a bright line on the dark page), on its flanks the light it spreads (a soft shade on the light one)

### Round 111

- (round 111, the owner's word: the whole film along its scrub line, its frames still, side by side, as a strip of film, to run it along) ITS REEL: its frames in a grid (x across, y down), how much of it shows (z: none till it is in, src/main.ts reel), its frames' shape (w: width over height)
- (round 111) a film over its page, the page round it cleared to its paper as far as it is: away from the film, its controls, its buttons and their moves all there is of it is that paper (they are drawn over it in a pass of their own, only where they are, src: Press filmRects)
- (round 111: the reel's half height, a little taller under the pointer)
- (round 111: away from the film and its controls, src: Press filmRects, the page's type gone only as far as its page is cleared to its paper)

### Round 112

- (round 112: a phone's, their fade already in their print's share, src: filmPx ui: only the part unrolled)
- (round 112: on a phone, each as much as it is faded in: a fade alone, its box all shown, is no move to be drawn in the passes for the film's moves, src: Press render still, typeAt)
- (round 112, the owner's word: the language's waves liked, but not so sharp) the pressed words' wave calmer: its edge without its fine ripple, its lobes a little lower, the page bent through it less and over a wider swell, the words going over across a wider seam

### Round 114

- (round 114, the owner's word: the controls going round the project's corners to where they stand) THEIR WAY ROUND A CORNER (src: stripPath): the line it goes up (x, px) and the one it comes along (y), how round it is (z, px), and whether they go that way at all (w); how far along it their play disc's end has got (x, px: from where the corner's bend sets out) and how far from their middle the rest of them can reach (y, px)
- (round 114) THE CONTROLS GOING ROUND A CORNER: along the line they lie on (y), round a quarter circle where it meets the line they go up (x), and up it; p (px) in their own frame (along them from their play disc's end, and down across them), each part of them as far along the way as it is along them. (gStripBend: how far round the bend p is, 0..1; -1, on a straight: for its gloss)
- (round 114: glossy paper, matte on the straights: a sheen along their middle as they bend round the corner, src: stripPath)
- (round 114, the owner's word: turning, the film as a sheet of glossy paper, matte here and there, curling as it turns, bending, rubbery) ITS CURL: as it turns it curls along its length as a sheet swung through the air does, its ends going away from the eye (m.curl.x: rad at its ends; a round bend, each point of it as far along it as it was), so its ends draw in and, further off, grow a little smaller; lit from the upper left as all the paper is: its slopes turned from the light falling into a soft shade (matte), a broad sheen and a narrow glint where they turn to it (gloss). q: its place (px, in its turned frame, src: filmPlace); back: the point of the flat sheet drawn there (xy), how far into its shade (z, as src: filmFlat's), and its gloss there (gl, 0..1)
- (round 114: curled as it turns, src: uncurl)
- (round 114: its gloss as it curls, src: uncurl)
- (round 114, the owner's word: on the dark page the preloader's dents too deep and too sharp, no way over from them to the swells) THE PRELOADER'S SHEET'S FINISH (src/orb.ts, and its rim as the site opens, src/grade.ts): as the finish above, but on the dark page its shade no longer full at a slope barely turned away (a flat black there, its edge hard): eased in from the flat and on over the whole turn of the slope, never quite black, so a hollow reads as a soft slope down and up again into the swell beside it. (The language's waves keep the finish above.)
- (round 114: its dents on the dark page as the preloader's, src/orb.ts, eased and broadened)
- (its height along it, from below the sheet to well above; its line bent out and in; fatter where it swells) (round 114, the owner's word: on the dark page its dents too deep and too sharp, not running into its swells) where it sinks below the sheet, on the dark page, not as deep (its depth eased off towards a floor: v as it is above the sheet, below it v / (1 - v / DENT)) and broader the deeper it sinks, not narrower as a swell narrows going down: a sloping hollow, its sides as soft as a swell's

### Round 116

- (round 116) shut (src: Portal shut): the page as it is, and nothing else in the pass (the hole's work, never drawn, cost a computer's every pixel ten times the page's one read: the software GPU, 502 ms against 45, all the while a page lay open)
- (round 116: none of it in the passes for a sheet no pixel of which is pushed so far, CALM, src: Press parting)

### Round 117

- (round 117, the owner's word: a portal shutting, its words were seen past it, over the band; they are in it) the hole a ring's pane lies in: its centre, radius and wobble (px, y down; radius < 0: none), its clock, and the pane's box (px: x0, y0, x1, y1), where its type is held in it
- (round 117: a ring's pane held in its hole, src: paneHole)

### Round 118

- (round 118: never outside the table, whatever the uniforms)
- (round 118) the band as it is laid out anew: into the page and out of it
- (round 118: a little more give)
- (red from one side, blue from the other; round 118: two plain reads, not a loop bounded by a uniform, ANGLE's Metal translation of which is one of the suspects of the owner's Chrome losing its GPU)