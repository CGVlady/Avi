// VLADYONE portfolio — the site's program, restored from the round-118 build (see source/README.md)
import * as THREE from "three";
import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { SplitText } from "gsap/SplitText";

/**
 * PART 1. Boot helpers: black box, math and easing, device flags, project list and contact links.
 * Language strings and Russian project texts, text printing helpers.
 * Picture loading and upload queue (texture uploads within a frame budget, retries), card print canvas, live-flow GLSL.
 * Config numbers for the ribbon, BandFlex wave simulation, ribbon geometry constants.
 * GLSL for the band, card vertex/fragment/shadow/pick shaders, then RibbonScene (scene, scroll, glide, hover pick, flight to page).
 */
function blackBox(i, e) {
  let t = performance.now(),
    n = [],
    s = [],
    r = {},
    a = (g) => {
      s.push(`${Math.round(performance.now() - t)} ${g}`), s.length > 16 && s.shift();
    },
    o = new Map(),
    l = new Map(),
    c = "-",
    h = 0,
    u = (g) => {
      n.push(`${Math.round(performance.now() - t)} ${g}`), n.length > 30 && n.shift();
    },
    f = i,
    d = (g, p) => {
      let v = f[g];
      typeof v == "function" && (f[g] = (..._) => (p(_), v.apply(i, _)));
    },
    m = (g) => {
      let p = g;
      return p
        ? `${p.constructor?.name ?? "?"} ${p.videoWidth ?? p.width ?? "?"}x${p.videoHeight ?? p.height ?? "?"}`
        : "none";
    };
  d("shaderSource", (g) =>
    o.set(g[0], /#define SHADER_NAME (\S+)/.exec(String(g[1]))?.[1] ?? `${String(g[1]).length}ch`),
  ),
    d("compileShader", (g) => u(`compile ${o.get(g[0])}`)),
    d("attachShader", (g) => l.set(g[0], [l.get(g[0]), o.get(g[1])].filter(Boolean).join("+"))),
    d("linkProgram", (g) => u(`link ${l.get(g[0])}`)),
    d("useProgram", (g) => void (c = l.get(g[0]) ?? "?")),
    d("drawArrays", () => void h++),
    d("drawElements", () => void h++),
    d("texStorage2D", (g) => u(`texStorage ${g[3]}x${g[4]} f${g[2]}`)),
    d("texImage2D", (g) => u(`texImage ${g.length > 6 ? `${g[3]}x${g[4]}` : m(g[5])}`)),
    d("renderbufferStorageMultisample", (g) => u(`msaa ${g[1]} ${g[3]}x${g[4]}`)),
    d("renderbufferStorage", (g) => u(`renderbuffer ${g[2]}x${g[3]}`)),
    d("readPixels", (g) => u(`readPixels ${g[2]}x${g[3]}`));
  for (let g of [
    "texSubImage2D",
    "blitFramebuffer",
    "bufferData",
    "fenceSync",
    "clientWaitSync",
    "getBufferSubData",
    "copyTexSubImage2D",
  ])
    d(g, (p) => {
      (r[g] = (r[g] ?? 0) + 1),
        a(
          g === "texSubImage2D"
            ? `texSub ${p.length > 7 ? `${p[4]}x${p[5]}` : m(p[6])}`
            : g === "blitFramebuffer"
              ? `blit ${p[2]}x${p[3]}`
              : g,
        );
    });
  return {
    mark(g) {
      u(`step ${g} err ${i.getError()}`);
    },
    dump: () =>
      `${e} || ${n.join(" | ")} || each frame: ${s.join(" | ")} || ${JSON.stringify(r)} || last drawn with ${c}, ${h} draws`,
  };
}
var clamp01 = (i) => Math.min(1, Math.max(0, i)),
  clamp = (i, e, t) => Math.min(t, Math.max(e, i)),
  mix = (i, e, t) => i + (e - i) * t,
  ramp = (i, e, t) => clamp01((i - e) / t),
  easeOutExpo = (i) => (i >= 1 ? 1 : 1 - Math.pow(2, -10 * i)),
  easeOutCubic = (i) => 1 - (1 - i) ** 3,
  smooth = (i) => i * i * (3 - 2 * i),
  smoothBetween = (i, e, t) => smooth(clamp01((t - i) / (e - i))),
  wobble = (i, e = 5, t = 16) => (i <= 0 || i >= 1 ? 0 : Math.exp(-e * i) * Math.sin(t * i));
function bezier(i, e, t, n) {
  let s = 3 * i - 3 * t + 1,
    r = 3 * t - 6 * i,
    a = 3 * i,
    o = 3 * e - 3 * n + 1,
    l = 3 * n - 6 * e,
    c = 3 * e,
    h = (f) => ((s * f + r) * f + a) * f,
    u = (f) => (3 * s * f + 2 * r) * f + a;
  return (f) => {
    if (f <= 0) return 0;
    if (f >= 1) return 1;
    let d = f;
    for (let m = 0; m < 6; m++) {
      let g = u(d);
      if (Math.abs(g) < 1e-6) break;
      d -= (h(d) - f) / g;
    }
    return (d = clamp01(d)), ((o * d + l) * d + c) * d;
  };
}
var easeInOut = bezier(0.76, 0, 0.24, 1),
  easeOpen = bezier(0.2, 0, 0.25, 1),
  easeClose = bezier(0.5, 0, 0.2, 1),
  easeOpenUpright = bezier(0.36, 0.04, 0.2, 1),
  damp = (i, e) => 1 - Math.exp(-i * e),
  REDUCED = typeof window < "u" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  COARSE = typeof window < "u" && window.matchMedia("(pointer: coarse)").matches,
  CHROMIUM_DESK = typeof window < "u" && !COARSE && /Chrome\//.test(navigator.userAgent);
var rafBound = window.requestAnimationFrame.bind(window),
  setTimerBound = window.setTimeout.bind(window),
  setIntervalBound = window.setInterval.bind(window);
var takePicture = (i, e, t) => ({
    src: `photos/p${String(i).padStart(2, "0")}-${e}.webp`,
    w: t ? 720 : 1280,
    h: t ? 1280 : 720,
  }),
  PROJECT_ROWS = [
    ["Cones", "Bodega Boyz", 2024, !1, 23.96, "A film for Bodega Boyz: Cones."],
    ["Deuces", "Bodega Boyz", 2024, !1, 20.68, "A film for Bodega Boyz: Deuces."],
    ["Shorties", "Bodega Boyz", 2024, !0, 18.92, "A film for Bodega Boyz: Shorties, upright for the phone."],
    ["Elevate", "Elevate", 2024, !1, 15.36, "A film for Elevate."],
    ["Xiaomi", "Xiaomi", 2026, !1, 69.67, "A film for Xiaomi, 2026."],
    ["Silencer", "DB", 2025, !1, 15, "A film for DB: the Silencer, its music and sound."],
    ["Transceiver", "NVIDIA", 2025, !1, 5.04, "A film for NVIDIA: the transceiver."],
    ["Ping Pong", "Roei", 2025, !1, 27.56, "A film for Roei: Ping Pong."],
    ["Tanaor", "Tanaor", 2025, !1, 27.92, "A film for Tanaor."],
  ],
  formatDuration = (i) => `${Math.floor(i / 60)}:${String(Math.round(i % 60)).padStart(2, "0")}`,
  PROJECTS = PROJECT_ROWS.map(([i, e, t, n, s, r], a) => ({
    slug: i.toLowerCase().replace(/ /g, "-"),
    title: i,
    site: "",
    place: e,
    year: t,
    meta: [n ? "9:16" : "16:9", formatDuration(s)],
    text: r,
    takes: [1, 2, 3, 4].map((o) => takePicture(a + 1, o, n)),
    video: [`videos/p${String(a + 1).padStart(2, "0")}.mp4`],
    reel: `videos/p${String(a + 1).padStart(2, "0")}-reel.webp`,
    loop: `videos/p${String(a + 1).padStart(2, "0")}-loop.mp4`,
    loopAt: Math.round(s * 0.15 * 100) / 100,
  })),
  CONTACT_LINKS = [
    {
      name: "Email",
      handle: "__CONTACT_EMAIL__",
      href: "mailto:__CONTACT_EMAIL__",
      icon: "mail",
    },
    {
      name: "Instagram",
      handle: "@vlady.one",
      href: "https://www.instagram.com/vlady.one/",
      icon: "instagram",
    },
    {
      name: "LinkedIn",
      handle: "vladyone",
      href: "https://www.linkedin.com/in/vladyone/",
      icon: "linkedin",
    },
  ],
  ICON_PATHS = {
    screen: ["M3 4.5h18v11.5H3z", "M9 20h6", "M12 16v4"],
    mail: ["M3.5 6h17v12h-17z", "M3.8 6.5l8.2 6.3l8.2-6.3"],
    instagram: [
      "M7.5 3h9A4.5 4.5 0 0 1 21 7.5v9a4.5 4.5 0 0 1-4.5 4.5h-9A4.5 4.5 0 0 1 3 16.5v-9A4.5 4.5 0 0 1 7.5 3z",
      "M12 8.2a3.8 3.8 0 1 0 0 7.6a3.8 3.8 0 1 0 0-7.6z",
      "M17.2 6.7v.1",
    ],
    linkedin: ["M5 10v9", "M5 5.6v.1", "M10 19v-9", "M10 13.6a3.6 3.6 0 0 1 7.2 0V19"],
  };
var TONGUES = [
    {
      id: "en",
      ready: !0,
    },
    {
      id: "ru",
      ready: !0,
    },
    {
      id: "he",
      ready: !1,
    },
  ],
  LANG_STORAGE_KEY = "holm-lang",
  readSavedLanguage = () => {
    try {
      return localStorage.getItem(LANG_STORAGE_KEY) === "ru" ? "ru" : "en";
    } catch {
      return "en";
    }
  },
  language = readSavedLanguage();
function setLanguage(i) {
  (language = i), (document.documentElement.lang = i);
  try {
    localStorage.setItem(LANG_STORAGE_KEY, i);
  } catch {}
}
var STRINGS = {
    title: {
      en: "VLADYONE, portrait photography",
      ru: "VLADYONE, \u043F\u043E\u0440\u0442\u0440\u0435\u0442\u043D\u0430\u044F \u0444\u043E\u0442\u043E\u0433\u0440\u0430\u0444\u0438\u044F",
    },
    profile: {
      en: "PROFILE",
      ru: "\u041F\u0420\u041E\u0424\u0418\u041B\u042C",
    },
    newsletter: {
      en: "NEWSLETTER",
      ru: "\u0420\u0410\u0421\u0421\u042B\u041B\u041A\u0410",
    },
    close: {
      en: "CLOSE",
      ru: "\u0417\u0410\u041A\u0420\u042B\u0422\u042C",
    },
    featured: {
      en: "FEATURED",
      ru: "\u0418\u0417\u0411\u0420\u0410\u041D\u041D\u041E\u0415",
    },
    full: {
      en: "FULL",
      ru: "\u0412\u0421\u0415",
    },
    dark: {
      en: "DARK",
      ru: "\u0422\u0401\u041C\u041D\u0410\u042F",
    },
    light: {
      en: "LIGHT",
      ru: "\u0421\u0412\u0415\u0422\u041B\u0410\u042F",
    },
    toDark: {
      en: "Light page: switch to dark",
      ru: "\u0421\u0432\u0435\u0442\u043B\u0430\u044F \u0442\u0435\u043C\u0430: \u0432\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0442\u0451\u043C\u043D\u0443\u044E",
    },
    toLight: {
      en: "Dark page: switch to light",
      ru: "\u0422\u0451\u043C\u043D\u0430\u044F \u0442\u0435\u043C\u0430: \u0432\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0441\u0432\u0435\u0442\u043B\u0443\u044E",
    },
    themeSound: {
      en: "Theme, sound and language",
      ru: "\u0422\u0435\u043C\u0430, \u0437\u0432\u0443\u043A \u0438 \u044F\u0437\u044B\u043A",
    },
    music: {
      en: "Music",
      ru: "\u041C\u0443\u0437\u044B\u043A\u0430",
    },
    language: {
      en: "Language",
      ru: "\u042F\u0437\u044B\u043A",
    },
    soon: {
      en: "Hebrew: coming soon",
      ru: "\u0418\u0432\u0440\u0438\u0442: \u0441\u043A\u043E\u0440\u043E",
    },
    gallery: {
      en: "Gallery",
      ru: "\u0413\u0430\u043B\u0435\u0440\u0435\u044F",
    },
    galleryNav: {
      en: "Gallery navigation",
      ru: "\u041D\u0430\u0432\u0438\u0433\u0430\u0446\u0438\u044F \u043F\u043E \u0433\u0430\u043B\u0435\u0440\u0435\u0435",
    },
    prevProject: {
      en: "Previous project",
      ru: "\u041F\u0440\u0435\u0434\u044B\u0434\u0443\u0449\u0438\u0439 \u043F\u0440\u043E\u0435\u043A\u0442",
    },
    nextProject: {
      en: "Next project",
      ru: "\u0421\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0439 \u043F\u0440\u043E\u0435\u043A\u0442",
    },
    projects: {
      en: "Projects",
      ru: "\u041F\u0440\u043E\u0435\u043A\u0442\u044B",
    },
    allProjects: {
      en: "All projects",
      ru: "\u0412\u0441\u0435 \u043F\u0440\u043E\u0435\u043A\u0442\u044B",
    },
    project: {
      en: "Project",
      ru: "\u041F\u0440\u043E\u0435\u043A\u0442",
    },
    closeProject: {
      en: "Close project",
      ru: "\u0417\u0430\u043A\u0440\u044B\u0442\u044C \u043F\u0440\u043E\u0435\u043A\u0442",
    },
    elsewhere: {
      en: "Elsewhere",
      ru: "\u0421\u0441\u044B\u043B\u043A\u0438",
    },
    watchVideo: {
      en: "Watch video",
      ru: "\u0421\u043C\u043E\u0442\u0440\u0435\u0442\u044C \u0432\u0438\u0434\u0435\u043E",
    },
    closeVideo: {
      en: "Close video",
      ru: "\u0417\u0430\u043A\u0440\u044B\u0442\u044C \u0432\u0438\u0434\u0435\u043E",
    },
    videoControls: {
      en: "Video controls",
      ru: "\u0423\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0435 \u0432\u0438\u0434\u0435\u043E",
    },
    play: {
      en: "Play",
      ru: "\u0412\u043E\u0441\u043F\u0440\u043E\u0438\u0437\u0432\u0435\u0441\u0442\u0438",
    },
    pause: {
      en: "Pause",
      ru: "\u041F\u0430\u0443\u0437\u0430",
    },
    seek: {
      en: "Seek",
      ru: "\u041F\u0435\u0440\u0435\u043C\u043E\u0442\u043A\u0430",
    },
    mute: {
      en: "Mute",
      ru: "\u0412\u044B\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0437\u0432\u0443\u043A",
    },
    unmute: {
      en: "Sound on",
      ru: "\u0412\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0437\u0432\u0443\u043A",
    },
    fullScreen: {
      en: "Full screen",
      ru: "\u0412\u043E \u0432\u0435\u0441\u044C \u044D\u043A\u0440\u0430\u043D",
    },
    smallScreen: {
      en: "Exit full screen",
      ru: "\u0421\u0432\u0435\u0440\u043D\u0443\u0442\u044C",
    },
    newsPane: {
      en: "Newsletter",
      ru: "\u0420\u0430\u0441\u0441\u044B\u043B\u043A\u0430",
    },
    profilePane: {
      en: "Profile",
      ru: "\u041F\u0440\u043E\u0444\u0438\u043B\u044C",
    },
    email: {
      en: "Email address",
      ru: "\u042D\u043B\u0435\u043A\u0442\u0440\u043E\u043D\u043D\u0430\u044F \u043F\u043E\u0447\u0442\u0430",
    },
    subscribe: {
      en: "Subscribe",
      ru: "\u041F\u043E\u0434\u043F\u0438\u0441\u0430\u0442\u044C\u0441\u044F",
    },
    badEmail: {
      en: "Enter an email address, like name@studio.com.",
      ru: "\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u0430\u0434\u0440\u0435\u0441 \u043F\u043E\u0447\u0442\u044B, \u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440 name@studio.com.",
    },
    demoForm: {
      en: "Demo form: nothing was sent. Connect it to your mailing service to go live.",
      ru: "\u0414\u0435\u043C\u043E-\u0444\u043E\u0440\u043C\u0430: \u043D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043E. \u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0438\u0442\u0435 \u0441\u0435\u0440\u0432\u0438\u0441 \u0440\u0430\u0441\u0441\u044B\u043B\u043A\u0438, \u0447\u0442\u043E\u0431\u044B \u043E\u043D\u0430 \u0437\u0430\u0440\u0430\u0431\u043E\u0442\u0430\u043B\u0430.",
    },
    madeBy: {
      en: "Made by:",
      ru: "\u0410\u0432\u0442\u043E\u0440:",
    },
    newsText: {
      en: "Contact sheets, darkroom notes and new portraits, sent a few times a year from the studio in Istanbul.",
      ru: "\u041A\u043E\u043D\u0442\u0430\u043A\u0442\u043D\u044B\u0435 \u043B\u0438\u0441\u0442\u044B, \u0437\u0430\u043C\u0435\u0442\u043A\u0438 \u0438\u0437 \u043F\u0440\u043E\u044F\u0432\u043E\u0447\u043D\u043E\u0439 \u0438 \u043D\u043E\u0432\u044B\u0435 \u043F\u043E\u0440\u0442\u0440\u0435\u0442\u044B \u2014 \u043D\u0435\u0441\u043A\u043E\u043B\u044C\u043A\u043E \u043F\u0438\u0441\u0435\u043C \u0432 \u0433\u043E\u0434 \u0438\u0437 \u0441\u0442\u0443\u0434\u0438\u0438 \u0432 \u0421\u0442\u0430\u043C\u0431\u0443\u043B\u0435.",
    },
    profileText: {
      en: "VLADYONE is a portrait photographer working between the studio and the street. One roll, one light, one person, and a contact sheet read frame by frame until the picture chooses itself.",
      ru: "VLADYONE \u2014 \u043F\u043E\u0440\u0442\u0440\u0435\u0442\u043D\u044B\u0439 \u0444\u043E\u0442\u043E\u0433\u0440\u0430\u0444, \u0440\u0430\u0431\u043E\u0442\u0430\u044E\u0449\u0438\u0439 \u043C\u0435\u0436\u0434\u0443 \u0441\u0442\u0443\u0434\u0438\u0435\u0439 \u0438 \u0443\u043B\u0438\u0446\u0435\u0439. \u041E\u0434\u043D\u0430 \u043F\u043B\u0451\u043D\u043A\u0430, \u043E\u0434\u0438\u043D \u0441\u0432\u0435\u0442, \u043E\u0434\u0438\u043D \u0447\u0435\u043B\u043E\u0432\u0435\u043A \u0438 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u043D\u044B\u0439 \u043B\u0438\u0441\u0442, \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u043D\u043D\u044B\u0439 \u043A\u0430\u0434\u0440 \u0437\u0430 \u043A\u0430\u0434\u0440\u043E\u043C, \u043F\u043E\u043A\u0430 \u0441\u043D\u0438\u043C\u043E\u043A \u043D\u0435 \u0432\u044B\u0431\u0435\u0440\u0435\u0442 \u0441\u0435\u0431\u044F \u0441\u0430\u043C.",
    },
    profileTags: {
      en: "Portrait \xB7 Editorial \xB7 Campaign \xB7 Print & archive",
      ru: "\u041F\u043E\u0440\u0442\u0440\u0435\u0442 \xB7 \u0420\u0435\u0434\u0430\u043A\u0446\u0438\u043E\u043D\u043D\u0430\u044F \u0441\u044A\u0451\u043C\u043A\u0430 \xB7 \u041A\u0430\u043C\u043F\u0430\u043D\u0438\u0438 \xB7 \u041F\u0435\u0447\u0430\u0442\u044C \u0438 \u0430\u0440\u0445\u0438\u0432",
    },
  },
  textFor = (i) => STRINGS[i][language === "ru" ? "ru" : "en"],
  RU_PROJECTS = {
    "golden-hour": {
      title: "\u0417\u043E\u043B\u043E\u0442\u043E\u0439 \u0447\u0430\u0441",
      place: "\u0421\u0442\u0430\u043C\u0431\u0443\u043B",
      text: "\u0422\u0440\u0438 \u043A\u0430\u0434\u0440\u0430 \u043F\u043E\u0434\u0440\u044F\u0434 \u0441 \u043E\u0434\u043D\u043E\u0439 \u0441\u044A\u0451\u043C\u043A\u0438, \u043F\u0440\u0438 \u0441\u0432\u0435\u0442\u0435 \u0435\u0434\u0438\u043D\u0441\u0442\u0432\u0435\u043D\u043D\u043E\u0439 \u0442\u0451\u043F\u043B\u043E\u0439 \u043B\u0430\u043C\u043F\u044B: \u043E\u043D\u0430 \u0437\u0430\u043C\u0435\u043D\u0438\u043B\u0430 \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0439 \u0447\u0430\u0441 \u0434\u043D\u0435\u0432\u043D\u043E\u0433\u043E \u0441\u0432\u0435\u0442\u0430.",
    },
    "blue-room": {
      title: "\u0421\u0438\u043D\u044F\u044F \u043A\u043E\u043C\u043D\u0430\u0442\u0430",
      place: "\u0411\u0435\u0440\u043B\u0438\u043D",
      text: "\u0421\u044A\u0451\u043C\u043D\u0430\u044F \u043A\u043E\u043C\u043D\u0430\u0442\u0430 \u0446\u0432\u0435\u0442\u0430 \u0445\u043E\u043B\u043E\u0434\u043D\u043E\u0433\u043E \u0443\u0442\u0440\u0430. \u041C\u043E\u0434\u0435\u043B\u044C \u043D\u0435 \u0441\u043D\u044F\u043B\u0430 \u043F\u0430\u043B\u044C\u0442\u043E, \u0438 \u043F\u0430\u043B\u044C\u0442\u043E \u043E\u0441\u0442\u0430\u043B\u043E\u0441\u044C \u0432 \u043A\u0430\u0436\u0434\u043E\u043C \u043A\u0430\u0434\u0440\u0435.",
    },
    "late-smile": {
      title: "\u041F\u043E\u0437\u0434\u043D\u044F\u044F \u0443\u043B\u044B\u0431\u043A\u0430",
      place: "\u041B\u0438\u0441\u0441\u0430\u0431\u043E\u043D",
      text: "\u0423\u043B\u044B\u0431\u043A\u0430 \u043F\u0440\u0438\u0448\u043B\u0430 \u043D\u0430 \u0434\u0432\u0430 \u043A\u0430\u0434\u0440\u0430 \u043F\u043E\u0437\u0436\u0435, \u0447\u0435\u043C \u0437\u0430\u0442\u0432\u043E\u0440 \u0431\u044B\u043B \u043A \u043D\u0435\u0439 \u0433\u043E\u0442\u043E\u0432. \u041D\u0430 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u043D\u043E\u043C \u043B\u0438\u0441\u0442\u0435 \u043E\u0441\u0442\u0430\u043B\u0430\u0441\u044C \u043F\u043E\u0437\u0434\u043D\u044F\u044F.",
    },
    "between-takes": {
      title: "\u041C\u0435\u0436\u0434\u0443 \u0434\u0443\u0431\u043B\u044F\u043C\u0438",
      place: "\u0410\u0444\u0438\u043D\u044B",
      text: "\u0421\u043D\u044F\u0442\u043E, \u043F\u043E\u043A\u0430 \u043A\u043E\u043C\u0430\u043D\u0434\u0430 \u043F\u0435\u0440\u0435\u0441\u0442\u0430\u0432\u043B\u044F\u043B\u0430 \u0441\u0432\u0435\u0442. \u0412\u0441\u0435 \u0436\u0434\u0430\u043B\u0438, \u0430 \u043E\u0436\u0438\u0434\u0430\u043D\u0438\u0435 \u0432\u044B\u0433\u043B\u044F\u0434\u0438\u0442 \u0447\u0435\u0441\u0442\u043D\u043E.",
    },
    weathered: {
      title: "\u041E\u0431\u0432\u0435\u0442\u0440\u0435\u043D\u043D\u044B\u0439",
      place: "\u0413\u043B\u0430\u0437\u0433\u043E",
      text: "\u0412\u0435\u0442\u0435\u0440 \u0441 \u0440\u0435\u043A\u0438, \u043E\u0434\u0438\u043D \u043E\u0442\u0440\u0430\u0436\u0430\u0442\u0435\u043B\u044C \u0438 \u0447\u0435\u043B\u043E\u0432\u0435\u043A, \u043F\u0440\u043E\u0441\u0442\u043E\u044F\u0432\u0448\u0438\u0439 \u043D\u0430 \u044D\u0442\u043E\u043C \u0443\u0433\u043B\u0443 \u0442\u0440\u0438\u0434\u0446\u0430\u0442\u044C \u043B\u0435\u0442.",
    },
    "acid-green": {
      title: "\u041A\u0438\u0441\u043B\u043E\u0442\u043D\u043E-\u0437\u0435\u043B\u0451\u043D\u044B\u0439",
      place: "\u041C\u0438\u043B\u0430\u043D",
      text: "\u0417\u0435\u043B\u0451\u043D\u044B\u0439 \u0444\u0438\u043B\u044C\u0442\u0440 \u043D\u0430 \u0444\u043E\u043D\u043E\u0432\u043E\u043C \u0441\u0432\u0435\u0442\u0435 \u0438 \u043D\u0438\u0447\u0435\u0433\u043E \u043D\u0430 \u043B\u0438\u0446\u0435. \u0426\u0432\u0435\u0442 \u043E\u0441\u0442\u0430\u0451\u0442\u0441\u044F \u0442\u0430\u043C, \u043A\u0443\u0434\u0430 \u0435\u0433\u043E \u043F\u043E\u043B\u043E\u0436\u0438\u043B\u0438.",
    },
    patience: {
      title: "\u0422\u0435\u0440\u043F\u0435\u043D\u0438\u0435",
      place: "\u0418\u0437\u043C\u0438\u0440",
      text: "\u0422\u0440\u0438\u0434\u0446\u0430\u0442\u044C \u0448\u0435\u0441\u0442\u044C \u043A\u0430\u0434\u0440\u043E\u0432 \u0440\u0430\u0434\u0438 \u043E\u0434\u043D\u043E\u0433\u043E \u0432\u044B\u0440\u0430\u0436\u0435\u043D\u0438\u044F \u043B\u0438\u0446\u0430. \u041F\u043B\u0451\u043D\u043A\u0430 \u043A\u043E\u043D\u0447\u0438\u043B\u0430\u0441\u044C \u0440\u0430\u043D\u044C\u0448\u0435, \u0447\u0435\u043C \u0442\u0435\u0440\u043F\u0435\u043D\u0438\u0435 \u043C\u043E\u0434\u0435\u043B\u0438.",
    },
    "north-light": {
      title: "\u0421\u0435\u0432\u0435\u0440\u043D\u044B\u0439 \u0441\u0432\u0435\u0442",
      place: "\u041A\u043E\u043F\u0435\u043D\u0433\u0430\u0433\u0435\u043D",
      text: "\u0421\u0442\u0443\u0434\u0438\u044F \u0441 \u043E\u0434\u043D\u0438\u043C \u0432\u044B\u0441\u043E\u043A\u0438\u043C \u043E\u043A\u043D\u043E\u043C \u043D\u0430 \u0441\u0435\u0432\u0435\u0440. \u041D\u0438 \u043B\u0430\u043C\u043F, \u043D\u0438 \u0432\u0441\u043F\u044B\u0448\u043A\u0438, \u0442\u043E\u043B\u044C\u043A\u043E \u0434\u043E\u043B\u0433\u0438\u0439 \u0434\u0435\u043D\u044C.",
    },
    sunday: {
      title: "\u0412\u043E\u0441\u043A\u0440\u0435\u0441\u0435\u043D\u044C\u0435",
      place: "\u041F\u043E\u0440\u0442\u0443",
      text: "\u0421\u0435\u043C\u0435\u0439\u043D\u044B\u0439 \u043E\u0431\u0435\u0434, \u0437\u0430\u0442\u044F\u043D\u0443\u0432\u0448\u0438\u0439\u0441\u044F \u0434\u043E \u0432\u0435\u0447\u0435\u0440\u0430. \u041A\u0430\u043C\u0435\u0440\u0430 \u0441\u0442\u043E\u044F\u043B\u0430 \u043D\u0430 \u0441\u0442\u043E\u043B\u0435 \u043C\u0435\u0436\u0434\u0443 \u0442\u0430\u0440\u0435\u043B\u043A\u0430\u043C\u0438.",
    },
    squint: {
      title: "\u041F\u0440\u0438\u0449\u0443\u0440",
      place: "\u0421\u0435\u0432\u0438\u043B\u044C\u044F",
      text: "\u0416\u0451\u0441\u0442\u043A\u043E\u0435 \u043F\u043E\u043B\u0443\u0434\u0435\u043D\u043D\u043E\u0435 \u0441\u043E\u043B\u043D\u0446\u0435, \u043F\u043E\u043B\u0443\u043F\u0440\u0438\u043A\u0440\u044B\u0442\u044B\u0435 \u0433\u043B\u0430\u0437\u0430, \u043F\u043B\u0451\u043D\u043A\u0430 \u043F\u0440\u043E\u044F\u0432\u043B\u0435\u043D\u0430 \u0441 push \u043D\u0430 \u0434\u0432\u0435 \u0441\u0442\u0443\u043F\u0435\u043D\u0438, \u0447\u0442\u043E\u0431\u044B \u0443\u0434\u0435\u0440\u0436\u0430\u0442\u044C \u0442\u0435\u043D\u0438.",
    },
    "pink-noise": {
      title: "\u0420\u043E\u0437\u043E\u0432\u044B\u0439 \u0448\u0443\u043C",
      place: "\u0422\u043E\u043A\u0438\u043E",
      text: "\u041D\u0435\u043E\u043D \u0441\u043A\u0432\u043E\u0437\u044C \u043E\u043A\u043D\u043E \u0442\u0430\u043A\u0441\u0438. \u0417\u0435\u0440\u043D\u043E \u043E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u043E \u0442\u0430\u043A\u0438\u043C, \u043A\u0430\u043A\u0438\u043C \u0432\u044B\u0448\u043B\u043E \u0438\u0437 \u043F\u0440\u043E\u044F\u0432\u0438\u0442\u0435\u043B\u044F.",
    },
    "last-frame": {
      title: "\u041F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0439 \u043A\u0430\u0434\u0440",
      place: "\u041F\u0430\u0440\u0438\u0436",
      text: "\u0422\u0440\u0438\u0434\u0446\u0430\u0442\u044C \u0441\u0435\u0434\u044C\u043C\u043E\u0439 \u043A\u0430\u0434\u0440 \u043D\u0430 \u043F\u043B\u0451\u043D\u043A\u0435 \u0438\u0437 \u0442\u0440\u0438\u0434\u0446\u0430\u0442\u0438 \u0448\u0435\u0441\u0442\u0438. \u041D\u0430\u043F\u043E\u043B\u043E\u0432\u0438\u043D\u0443 \u0437\u0430\u0441\u0432\u0435\u0442\u043A\u0430, \u0438 \u0432\u0435\u0441\u044C \u043E\u043D \u043E\u0441\u0442\u0430\u043B\u0441\u044F.",
    },
    "wide-open": {
      title: "\u041E\u0442\u043A\u0440\u044B\u0442\u0430\u044F \u0434\u0438\u0430\u0444\u0440\u0430\u0433\u043C\u0430",
      place: "\u0420\u0435\u0439\u043A\u044C\u044F\u0432\u0438\u043A",
      text: "\u0414\u0438\u0430\u0444\u0440\u0430\u0433\u043C\u0430 \u043E\u0442\u043A\u0440\u044B\u0442\u0430 \u0434\u043E \u043A\u043E\u043D\u0446\u0430, \u043C\u043E\u0434\u0435\u043B\u044C \u043D\u0430 \u0448\u0430\u0433 \u0431\u043B\u0438\u0436\u0435, \u0447\u0435\u043C \u043D\u0443\u0436\u043D\u043E. \u0424\u043E\u043A\u0443\u0441 \u043B\u0451\u0433 \u043D\u0430 \u0433\u043B\u0430\u0437\u0430 \u0438 \u0442\u0430\u043C \u043E\u0441\u0442\u0430\u043B\u0441\u044F.",
    },
  },
  localizedProject = (i) =>
    (language === "ru" && RU_PROJECTS[i.slug]) || {
      title: i.title,
      place: i.place,
      text: i.text,
    };
function takesLabel(i) {
  if (language !== "ru") return `${i} ${i === 1 ? "TAKE" : "TAKES"}`;
  let e = i % 10,
    t = i % 100;
  return `${i} ${e === 1 && t !== 11 ? "\u041A\u0410\u0414\u0420" : e >= 2 && e <= 4 && (t < 12 || t > 14) ? "\u041A\u0410\u0414\u0420\u0410" : "\u041A\u0410\u0414\u0420\u041E\u0412"}`;
}
function translateDom(i = document) {
  for (let e of i.querySelectorAll("[data-t]")) {
    let t = textFor(e.dataset.t);
    e.textContent !== t && (e.textContent = t);
  }
  for (let e of i.querySelectorAll("[data-t-label]")) {
    let t = textFor(e.dataset.tLabel);
    e.getAttribute("aria-label") !== t && e.setAttribute("aria-label", t);
  }
  for (let e of i.querySelectorAll("[data-t-ph]")) {
    let t = textFor(e.dataset.tPh);
    e.placeholder !== t && (e.placeholder = t);
  }
}
var FONT_STACK = '"Helvetica Neue", Helvetica, Arial, system-ui, sans-serif',
  pictureLoads = new Map(),
  pictures = new Map(),
  pictureNow = (i) => pictures.get(i) ?? null,
  uploadRenderer = null,
  setUploadRenderer = (i) => (uploadRenderer = i),
  uploadHold = () => Promise.resolve(),
  setUploadHold = (i) => (uploadHold = i),
  uploadQueue = [],
  uploadWaiters = [],
  uploadPumpRunning = !1,
  UPLOAD_BUDGET_MS = 6,
  uploadPaused = () => !1,
  setUploadPaused = (i) => (uploadPaused = i);
function pumpUploadQueue() {
  if (uploadPumpRunning) return;
  uploadPumpRunning = !0;
  let i = () => {
    if (uploadPaused()) return void requestAnimationFrame(i);
    let e = performance.now();
    do uploadQueue.shift()();
    while (uploadQueue.length && performance.now() - e < UPLOAD_BUDGET_MS);
    if (uploadQueue.length) return void requestAnimationFrame(i);
    uploadPumpRunning = !1;
    for (let t of uploadWaiters.splice(0)) t();
  };
  requestAnimationFrame(i);
}
function queueUpload(i) {
  uploadQueue.push(i), pumpUploadQueue();
}
var whenUploadsDrained = () =>
    uploadQueue.length || uploadPumpRunning ? new Promise((i) => uploadWaiters.push(i)) : Promise.resolve(),
  uploadsIdle = () => !uploadQueue.length && !uploadPumpRunning,
  uploadRigCache = null,
  getUploadRig = () => {
    if (uploadRigCache) return uploadRigCache;
    let i = new THREE.ShaderMaterial({
        vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
        fragmentShader: "uniform sampler2D t; void main() { gl_FragColor = texture2D(t, vec2(0.5)); }",
        uniforms: {
          t: {
            value: null,
          },
        },
        depthTest: !1,
        depthWrite: !1,
      }),
      e = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), i);
    e.frustumCulled = !1;
    let t = new THREE.Scene();
    return (
      t.add(e),
      (uploadRigCache = {
        scene: t,
        cam: new THREE.Camera(),
        rt: new THREE.WebGLRenderTarget(1, 1, {
          depthBuffer: !1,
        }),
        mat: i,
      })
    );
  },
  uploadMaterial = () => getUploadRig().mat;
function drawTextureOnce(i) {
  let e = uploadRenderer;
  if (!e) return;
  let t = getUploadRig();
  t.mat.uniforms.t.value = i;
  let n = e.getRenderTarget();
  e.setRenderTarget(t.rt), e.render(t.scene, t.cam), e.setRenderTarget(n), (t.mat.uniforms.t.value = null);
}
var uploadTexture = (i) => {
  uploadRenderer && (uploadRenderer.initTexture(i), drawTextureOnce(i));
};
function prepareTexture(i, e = !1) {
  return (
    (i.colorSpace = THREE.NoColorSpace),
    (i.anisotropy = 8),
    (i.minFilter = THREE.LinearMipmapLinearFilter),
    (i.generateMipmaps = !0),
    (i.needsUpdate = !0),
    e ? uploadTexture(i) : queueUpload(() => uploadTexture(i)),
    i
  );
}
var bitmapFlipCache = null,
  bitmapFlipWorks = () =>
    bitmapFlipCache ??
    (bitmapFlipCache = (async () => {
      try {
        let i = document.createElement("canvas");
        (i.width = 1), (i.height = 2);
        let e = i.getContext("2d");
        (e.fillStyle = "#f00"), e.fillRect(0, 0, 1, 1), (e.fillStyle = "#00f"), e.fillRect(0, 1, 1, 1);
        let t = await createImageBitmap(i, {
            imageOrientation: "flipY",
          }),
          n = document.createElement("canvas");
        (n.width = 1), (n.height = 2);
        let s = n.getContext("2d", {
          willReadFrequently: !0,
        });
        return s.drawImage(t, 0, 0), t.close(), s.getImageData(0, 0, 1, 1).data[2] > 128;
      } catch {
        return !1;
      }
    })());
async function flipBitmap(i) {
  if (COARSE || typeof createImageBitmap > "u" || !(await bitmapFlipWorks())) return i;
  try {
    return await createImageBitmap(i, {
      imageOrientation: "flipY",
      colorSpaceConversion: "none",
      premultiplyAlpha: "none",
    });
  } catch {
    return i;
  }
}
function standIn(i) {
  let e = document.createElement("canvas");
  (e.width = 900), (e.height = 600);
  let t = e.getContext("2d");
  return (t.fillStyle = "#1c1c1c"), t.fillRect(0, 0, 900, 600), e;
}
var decodeForce = new Map(),
  decodeGates = new Map(),
  pictureTurn = (i) => decodeGates.get(i) ?? Promise.resolve();
function loadPicture(i, e) {
  let t = pictureLoads.get(i);
  if (t) return t;
  let n = () => {},
    s = new Promise((r) => (n = r));
  return (
    (t = new Promise((r) => {
      // (round 118) a picture that fails to load or decode is tried again (1.5, 4, 9 s) before it gives up; a
      // decode() the browser refuses for a picture that loads all right (the iPhone's built-in browsers do) waits
      // for its own load and goes on; pictures ask the network first; the beta's report notes a slow or lost one
      let a,
        tries = 0,
        at = 0;
      const go = () => {
        at = performance.now();
        (a = new Image()),
          (a.decoding = "async"),
          (a.fetchPriority = "high"),
          (a.src = COARSE ? i.replace(/^photos\/(?=[^/]+\.webp$)/, "photos/m/") : i),
          a
            .decode()
            .catch((x) =>
              a.complete
                ? a.naturalWidth > 0
                  ? 0
                  : Promise.reject(x)
                : new Promise((y, z) => {
                    a.addEventListener("load", () => y(0), {
                      once: !0,
                    }),
                      a.addEventListener("error", () => z(x), {
                        once: !0,
                      });
                  }),
            )
            .then(
              async () => {
                performance.now() - at > 2500 && report?.note("pic slow", performance.now() - at, i);
                let o = await flipBitmap(a),
                  l = (c = !1) => {
                    if (pictures.has(i)) return;
                    decodeForce.delete(i);
                    let h = new THREE.Texture(o);
                    typeof ImageBitmap < "u" &&
                      o instanceof ImageBitmap &&
                      (h.onUpdate = () => {
                        (h.onUpdate = null), (h.image = a), o.close();
                      });
                    let u = {
                      tex: prepareTexture(h, c),
                      img: a,
                      aspect: a.naturalWidth / a.naturalHeight,
                    };
                    pictures.set(i, u), r(u);
                  };
                decodeForce.set(i, () => l(!0)), n(), await uploadHold(), await e?.(), l();
              },
              (x) => {
                n();
                report?.note(
                  tries < 3 ? "pic retry" : "pic lost",
                  tries + 1,
                  i + " " + (x?.name || "") + " " + (x?.message || ""),
                );
                if (++tries < 4) return void setTimeout(go, [1500, 4e3, 9e3][tries - 1]);
                let o = standIn(i),
                  l = {
                    tex: prepareTexture(new THREE.CanvasTexture(o)),
                    img: o,
                    aspect: 1.5,
                  };
                pictures.set(i, l), r(l);
              },
            );
      };
      go();
    })),
    pictureLoads.set(i, t),
    decodeGates.set(i, s),
    t
  );
}
function forcePictures(i) {
  for (let e of i) decodeForce.get(e)?.();
}
var CARD_ASPECT = 1.528,
  CARD_PRINT_WIDTH = 1360,
  CARD_PRINT_HEIGHT = Math.round(CARD_PRINT_WIDTH / CARD_ASPECT),
  CARD_PRINT_SCALE = COARSE ? Math.min(1, Math.max(screen.width, screen.height) / CARD_PRINT_WIDTH) : 1;
function printCardCanvas(i, e, t, n = !1) {
  let s = document.createElement("canvas");
  (s.width = Math.round(CARD_PRINT_WIDTH * CARD_PRINT_SCALE)),
    (s.height = Math.round(CARD_PRINT_HEIGHT * CARD_PRINT_SCALE));
  let r = s.getContext("2d");
  r.scale(CARD_PRINT_SCALE, CARD_PRINT_SCALE);
  let a = (l) => (r.shadowBlur = l * CARD_PRINT_SCALE),
    o = r.createLinearGradient(0, CARD_PRINT_HEIGHT * (n ? 0.62 : 0.72), 0, CARD_PRINT_HEIGHT);
  return (
    o.addColorStop(0, "rgba(0,0,0,0)"),
    o.addColorStop(1, `rgba(0,0,0,${n ? 0.24 : 0.16})`),
    (r.fillStyle = o),
    r.fillRect(0, 0, CARD_PRINT_WIDTH, CARD_PRINT_HEIGHT),
    (r.fillStyle = "#f4f3ef"),
    (r.textBaseline = "alphabetic"),
    (r.shadowColor = "rgba(0,0,0,0.35)"),
    n
      ? ((r.font = `italic 700 72px ${FONT_STACK}`),
        (r.letterSpacing = "-0.5px"),
        a(18),
        r.fillText(i.title, 64, CARD_PRINT_HEIGHT - 66))
      : ((r.font = `500 42px ${FONT_STACK}`),
        (r.letterSpacing = "-0.4px"),
        (r.globalAlpha = 0.72),
        a(10),
        r.fillText(i.title, 62, CARD_PRINT_HEIGHT - 58)),
    (r.globalAlpha = 0.8),
    a(8),
    (r.font = "500 20px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"),
    (r.letterSpacing = "3px"),
    r.fillText(
      `${String(e + 1).padStart(2, "0")} / ${String(t).padStart(2, "0")}  \xB7  ${i.place.toUpperCase()}`,
      64,
      76,
    ),
    s
  );
}
function canvasTexture(i) {
  let e = new THREE.CanvasTexture(i);
  return (e.premultiplyAlpha = !0), COARSE && (e.onUpdate = () => void (i.width = i.height = 0)), prepareTexture(e);
}
var liveTimeUniform = {
    value: 0,
  },
  LIVE_AMOUNT = REDUCED ? 0 : 1;
function seedFromPath(i) {
  let e = 7;
  for (let t = 0; t < i.length; t++) e = (e * 31 + i.charCodeAt(t)) % 100003;
  return (e % 1e3) / 1e3;
}
var maskPathFor = (i) => null,
  liveTimeGlsl = `
uniform float uLiveT;
// A website seen through its window (f: the window's share of the page's
// height): it rests at the top, glides down to the frames, rests, glides to
// the foot, rests, and goes back up; ~18 s, each site in its own time.
vec2 pageUV(vec2 st, float f, float seed) {
  if (f >= 0.999) return st;
  float c = fract(uLiveT / 18.0 + seed);
  float s = 0.42 * smoothstep(0.18, 0.34, c) + 0.58 * smoothstep(0.5, 0.66, c) - smoothstep(0.84, 0.98, c);
  return vec2(st.x, 1.0 - s * (1.0 - f) - (1.0 - st.y) * f);
}
`,
  liveFlowGlsl = `
${liveTimeGlsl}
float lvH(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float lvN(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(lvH(i), lvH(i + vec2(1.0, 0.0)), f.x), mix(lvH(i + vec2(0.0, 1.0)), lvH(i + 1.0), f.x), f.y);
}
float lvF(vec2 p) { return 0.6 * lvN(p) + 0.24 * lvN(p * 1.9 + 7.1); }
// the curl of the noise: a swirling field, no sinks, no sources
vec2 lvCurl(vec2 p) {
  const float e = 0.05;
  return vec2(lvF(p + vec2(0.0, e)) - lvF(p - vec2(0.0, e)), lvF(p - vec2(e, 0.0)) - lvF(p + vec2(e, 0.0))) / (2.0 * e);
}
// the flow at st (the picture's own uv; asp: its width / height): one
// swirling field, drifting and swaying (one curl: half the work of two, the
// same kind of motion)
vec2 liveFlow(vec2 st, float asp, float seed) {
  float t = uLiveT + seed * 40.0;
  vec2 q = st * vec2(asp, 1.0) * 1.15 + seed * 13.0;
  vec2 drift = vec2(t * 0.035, -t * 0.024) + vec2(sin(t * 0.41), cos(t * 0.29)) * 0.55;
  return lvCurl(q + drift);
}
`,
  liveAtGlsl = `
${liveTimeGlsl}
// where st is read, the flow there given (src: liveFlow); amt: 0 still .. 1
// alive
vec2 liveAt(vec2 st, float asp, float seed, float amt, vec2 flow) {
  if (amt <= 0.001) return st;
  float t = uLiveT + seed * 40.0;
  vec2 d = amt * 0.03 * flow;
  float z = 1.0 - amt * 0.014 * (0.5 - 0.5 * cos(t * 0.33));
  return (st - 0.5) * z + 0.5 + d / vec2(asp, 1.0);
}
// a band of light gliding over the gloss, every few seconds
float liveSheen(vec2 st, float seed, float amt) {
  float p = fract(uLiveT / 6.5 + seed);
  float x = (st.x * 0.8 + st.y * 0.45) - (-0.45 + 1.9 * p);
  return amt * exp(-x * x / 0.02) * 0.1;
}
`;
function sceneMaterials(...i) {
  let e = new Set();
  for (let t of i)
    t.traverse((n) => {
      let s = n.material;
      if (s) for (let r of Array.isArray(s) ? s : [s]) e.add(r);
    });
  return [...e];
}
async function compileShaderVariants(i, e, t, n) {
  let s = new THREE.PlaneGeometry(2, 2),
    r = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    a = (c) => {
      let h = new THREE.Scene();
      for (let u of c) h.add(new THREE.Mesh(s, u));
      return h;
    },
    o = i.extensions.has("KHR_parallel_shader_compile"),
    l = i.getRenderTarget();
  try {
    if (o) {
      i.setRenderTarget(e);
      let h = i.compileAsync(a(t), r);
      i.setRenderTarget(null);
      let u = i.compileAsync(a(n), r);
      i.setRenderTarget(l), await Promise.all([h, u]);
      return;
    }
    let c = new Set();
    for (let [h, u] of [
      [t, e],
      [n, null],
    ])
      for (let f of h) {
        i.setRenderTarget(u), i.compile(a([f]), r), i.setRenderTarget(l);
        let d = i.properties.get(f).currentProgram;
        !d || c.has(d) || (c.add(d), d.getUniforms(), await new Promise((m) => requestAnimationFrame(m)));
      }
  } finally {
    s.dispose();
  }
}
var SITE_CONFIG = {
    background: "#050505",
    window: "dark",
    cards: {
      size: 44,
      gapX: 12,
      gapY: 12,
      radius: 14,
      shade: 80,
      gloss: 60,
    },
    hover: {
      lift: 33,
      zoom: 50,
    },
    linkIcon: {
      show: "always",
      size: 100,
    },
    ribbon: {
      shape: "sweep",
      depth: 50,
      curveCenter: 17,
      lean: 32,
      tilt: 20,
      swing: 30,
    },
    floor: 50,
    cursorWave: {
      strength: 4,
      size: 50,
      speed: 50,
    },
    motion: {
      wheel: "auto",
      dragSpeed: 1.2,
      glide: 70,
      speedTwist: 100,
      speedLift: 50,
      autoplay: 0,
      intro: !0,
    },
    arrows: {
      show: "auto",
      position: "below",
      size: 44,
    },
    label: "Gallery",
  },
  BACKGROUND = (() => {
    let i = SITE_CONFIG.background.replace("#", ""),
      e = [0, 2, 4].map((t) => parseInt(i.slice(t, t + 2), 16) / 255);
    return {
      rgb: e,
      hex: parseInt(i, 16),
      light: e[0] * 0.3 + e[1] * 0.59 + e[2] * 0.11 > 0.5,
    };
  })();
var FLEX_NODES = 512,
  FLEX_SUBSTEPS_PER_SEC = 240,
  FLEX_CHANNELS = [
    {
      c: 2.6,
      k: 52,
      g: 2.1,
      reach: 0.11,
      rest: 0.55,
      waves: [
        {
          n: 13,
          w: 0.6,
          drift: 0.5,
        },
        {
          n: 21,
          w: 0.4,
          drift: -0.8,
        },
      ],
    },
    {
      c: 3,
      k: 40,
      g: 1.7,
      reach: 0.3,
      rest: 0.8,
      waves: [
        {
          n: 7,
          w: 0.7,
          drift: 0.25,
        },
        {
          n: 13,
          w: 0.3,
          drift: -0.4,
        },
      ],
    },
    {
      c: 2.2,
      k: 60,
      g: 2.4,
      reach: 0.24,
      rest: 0.6,
      waves: [
        {
          n: 7,
          w: 0.5,
          drift: -0.3,
        },
        {
          n: 11,
          w: 0.5,
          drift: 0.45,
        },
      ],
    },
    {
      c: 3.6,
      k: 70,
      g: 3.2,
      reach: 0.21,
      rest: 0,
      waves: [
        {
          n: 21,
          w: 0.55,
          drift: 1.3,
        },
        {
          n: 34,
          w: 0.45,
          drift: -1.7,
        },
      ],
    },
  ],
  BandFlex = class {
    constructor(e) {
      this.loop = e;
      this.data = new Float32Array(FLEX_NODES * 4);
      this.u = FLEX_CHANNELS.map(() => new Float32Array(FLEX_NODES));
      this.v = FLEX_CHANNELS.map(() => new Float32Array(FLEX_NODES));
      this.lap = new Float32Array(FLEX_NODES);
      this.sn = FLEX_CHANNELS.map((e) =>
        e.waves.map((t) =>
          Float32Array.from(
            {
              length: FLEX_NODES,
            },
            (n, s) => Math.sin((2 * Math.PI * t.n * s) / FLEX_NODES),
          ),
        ),
      );
      this.cs = FLEX_CHANNELS.map((e) =>
        e.waves.map((t) =>
          Float32Array.from(
            {
              length: FLEX_NODES,
            },
            (n, s) => Math.cos((2 * Math.PI * t.n * s) / FLEX_NODES),
          ),
        ),
      );
      this.push = new Float32Array(FLEX_NODES);
      this.t = 0;
      this.acc = 0;
      this.lastSv = 0;
      this.hand = {
        m: 0,
        press: 0,
        turn: 0,
      };
      this.air = {
        drive: 0,
        kick: 0,
        roll: 0,
      };
      (this.dx = e / FLEX_NODES),
        (this.tex = new THREE.DataTexture(this.data, FLEX_NODES, 1, THREE.RGBAFormat, THREE.FloatType)),
        (this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter),
        (this.tex.needsUpdate = !0);
    }
    held(e, t, n) {
      (this.air.drive = e), (this.air.kick = t), (this.air.roll = n);
    }
    touch(e, t, n) {
      let s = this.hand;
      (s.m = e), (s.press = Math.min(1.5, t)), (s.turn = s.press * n);
    }
    force(e, t, n) {
      let s = FLEX_CHANNELS[e],
        r = this.push;
      r.fill(0);
      for (let a = 0; a < s.waves.length; a++) {
        let o = s.waves[a],
          l = this.t * o.drift + e * 1.3 + a * 2.4,
          c = l * 1.7 + 0.9,
          h = c + 1.9 + e,
          u = s.k * s.reach * o.w,
          f = u * (s.rest * Math.cos(l) + t * Math.cos(c) + n * Math.cos(h)),
          d = u * (s.rest * Math.sin(l) + t * Math.sin(c) + n * Math.sin(h)),
          m = this.sn[e][a],
          g = this.cs[e][a];
        for (let p = 0; p < FLEX_NODES; p++) r[p] += m[p] * f + g[p] * d;
      }
      return r;
    }
    press(e, t, n) {
      let r = Math.ceil(1.7999999999999998 / this.dx),
        a = Math.round(t / this.dx);
      for (let o = a - r; o <= a + r; o++) {
        let l = o * this.dx - t;
        e[((o % FLEX_NODES) + FLEX_NODES) % FLEX_NODES] += n * Math.exp(-(l * l) / (0.6 * 0.6));
      }
    }
    step(e, t) {
      e = Math.min(e, 0.05);
      let n = e > 0 ? (t - this.lastSv) / e : 0;
      (this.lastSv = t), (this.acc += (n - this.acc) * (1 - Math.exp(-e * 12)));
      let s = Math.max(-3, Math.min(3, this.acc)) * 0.35,
        r = this.hand,
        a = r.press,
        o = r.turn;
      r.press = r.turn = 0;
      let l = ((r.m % this.loop) + this.loop) % this.loop;
      this.t += e;
      let c = Math.max(1, Math.ceil(e * FLEX_SUBSTEPS_PER_SEC - 1e-6)),
        h = e / c,
        u = 1 / (this.dx * this.dx),
        f = this.lap;
      for (let d = 0; d < FLEX_CHANNELS.length; d++) {
        let m = FLEX_CHANNELS[d],
          g = this.u[d],
          p = this.v[d],
          v = this.force(d, t + this.air.drive, s + this.air.kick),
          _ = d === 1 ? -a * 0.5 : d === 2 ? o * 0.45 : 0;
        if ((_ !== 0 && this.press(v, l, m.k * m.reach * _), d === 2 && this.air.roll !== 0)) {
          let b = m.k * m.reach * 0.5 * this.air.roll;
          for (let w = 0; w < FLEX_NODES; w++) v[w] += b;
        }
        let T = m.c * m.c * u;
        for (let b = 0; b < c; b++) {
          f[0] = g[FLEX_NODES - 1] - 2 * g[0] + g[1];
          for (let w = 1; w < FLEX_NODES - 1; w++) f[w] = g[w - 1] - 2 * g[w] + g[w + 1];
          f[FLEX_NODES - 1] = g[FLEX_NODES - 2] - 2 * g[FLEX_NODES - 1] + g[0];
          for (let w = 0; w < FLEX_NODES; w++)
            (p[w] += (T * f[w] - m.k * g[w] - m.g * p[w] + v[w]) * h), (g[w] += p[w] * h);
        }
        let y = this.data;
        for (let b = 0; b < FLEX_NODES; b++) y[b * 4 + d] = g[b];
      }
      this.tex.needsUpdate = !0;
    }
  },
  flexGlsl = `
uniform highp sampler2D uFlex;
uniform vec2 uFlexN; // nodes, the loop's length
void flexAt(float m, out vec4 v, out vec4 slope) {
  float x = fract(m / uFlexN.y) * uFlexN.x;
  int n = int(uFlexN.x);
  int i = int(floor(x));
  float f = x - floor(x);
  vec4 a0 = texelFetch(uFlex, ivec2((i + n - 1) % n, 0), 0);
  vec4 a1 = texelFetch(uFlex, ivec2(i % n, 0), 0);
  vec4 a2 = texelFetch(uFlex, ivec2((i + 1) % n, 0), 0);
  vec4 a3 = texelFetch(uFlex, ivec2((i + 2) % n, 0), 0);
  v = mix(a1, a2, f);
  vec4 lo = f < 0.5 ? mix(a0, a1, f + 0.5) : mix(a1, a2, f - 0.5);
  vec4 hi = f < 0.5 ? mix(a1, a2, f + 0.5) : mix(a2, a3, f - 0.5);
  slope = (hi - lo) * (uFlexN.x / uFlexN.y); // (one node apart)
}
`,
  FLEX_NODES_OUT = FLEX_NODES;
var CARD_HEIGHT = 1.2,
  setUniformIfChanged = (i, e) => void (i.value !== e && (i.value = e)),
  CARD_WIDTH = CARD_HEIGHT * CARD_ASPECT,
  WORLD_PER_DESIGN_PX = CARD_HEIGHT / ((SITE_CONFIG.cards.size / 100) * 800),
  CARD_GAP_X = SITE_CONFIG.cards.gapX * WORLD_PER_DESIGN_PX,
  CARD_PITCH = CARD_WIDTH + CARD_GAP_X,
  CARD_PITCH_UPRIGHT = CARD_HEIGHT + CARD_GAP_X,
  CARD_COUNT = PROJECTS.length,
  BAND_LOOP_LENGTH = CARD_COUNT * CARD_PITCH,
  SPREAD_PUSH = 0.07,
  PEEK_PULL = 0.16,
  HOVER_TILT_GAIN = 0.11,
  PICK_POLL_SECONDS = 1.2,
  UPRIGHT_ARC_SWING = [0.5, 0.46],
  UPRIGHT_TRAIL_MAX = 0.3,
  UPRIGHT_LAG_MAX = {
    OUT: 0.17,
    IN: 0.11,
  },
  CARD_SHADOW = {
    REACH: 0.4,
    BACK: 0.16,
    DROP: 0.07,
    MAX: 0.15,
  },
  HOVER_LIFT = 0.08 * (SITE_CONFIG.hover.lift / 33),
  CARD_RECT_SAMPLES = {
    along: [-0.5, -0.25, 0, 0.25, 0.5],
    across: [-0.5, 0.5],
  },
  RIBBON_BASE = {
    SP: -1.13,
    LAM: 5.148,
    K0: 0.401,
    KL: 0.59,
    TILT: 0.0218,
    LEAN: 0.0333,
    CY: -0.014,
    CENTRE: 0.4715,
  },
  RIBBON_CONFIG = SITE_CONFIG.ribbon,
  RIBBON = {
    SP: RIBBON_BASE.SP + (RIBBON_CONFIG.curveCenter - 17) * 0.06,
    LAM: RIBBON_BASE.LAM,
    K0: RIBBON_BASE.K0 * (RIBBON_CONFIG.depth / 50),
    KL: RIBBON_BASE.KL,
    SWING: (RIBBON_CONFIG.swing - 30) * 0.008,
    TILT: RIBBON_BASE.TILT * (RIBBON_CONFIG.tilt / 20),
    LEAN: RIBBON_BASE.LEAN * (RIBBON_CONFIG.lean / 32) * 3.5,
    REST: 0.15,
    TWIST: 0.33 * (SITE_CONFIG.motion.speedTwist / 75) * 1.35 * 1.5,
    TWIST_EDGE: 0.9,
    DEEPEN: 0.55,
    LIFT: 0.26 * (SITE_CONFIG.motion.speedLift / 50),
    ARC: 3.4,
    SIZE: SITE_CONFIG.cards.size / 100,
    CY: RIBBON_BASE.CY,
    CENTRE: RIBBON_BASE.CENTRE,
    FOV: 75,
  },
  UPRIGHT_PITCH_RATIO = CARD_PITCH_UPRIGHT / CARD_PITCH,
  UPRIGHT_BULGE_SCALE = 0.8,
  BULGE_SPRING = {
    REST: 0.35,
    SPEED: 0.85,
    W: 1.9,
    K: 34,
    ZETA: 0.42,
  },
  GLIDE_LIMITS = {
    idle: 0.12,
    vmax: 2.2,
    min: 0.9,
    max: 3.6,
    ahead: 4.5,
    on: 0.2,
    still: 0.05,
    back: 0.4,
    backK: 0.8,
    tail: 4,
  },
  FLICK_BOOST = {
    within: 150,
    quick: 0.3,
    tau: 0.06,
  },
  GLIDE_LANDING = {
    k: 0.24,
    max: 0.6,
    w: 6,
    z: 0.5,
    end: 0.01,
  },
  BULGE_WIDTH_SQ = BULGE_SPRING.W * BULGE_SPRING.W,
  BAND_SHAPES = {
    sweep: 0,
    arc: 1,
    flat: 2,
  },
  CURVE_BAKE_STEPS = 40,
  CURVE_POINTS = 4096,
  CURVE_TEX_SIDE = 64,
  CURVE_HALF_SPAN = 26,
  bandGlsl = `
uniform vec4  uSh0;   // SP, k, K0, KL
uniform vec4  uSh1;   // shape (0 sweep, 1 arc, 2 flat), arc radius, swing, tilt
uniform vec4  uSh2;   // lean, twist (at full speed), lift (at full speed), wring at rest
uniform float uSv;    // the scroll speed, smoothed and signed (\u22121..1)
uniform vec3  uCW;    // the cursor wave: where (s), how far (y), how wide
uniform vec2  uDeep;  // the middle card's depth, how much the depth deepens at full speed
uniform float uBulge; // the bulge (round 39): its share of K0 now
uniform float uAlong; // (round 59) a card's length along the band, against the computer's (upright: its height)
uniform highp sampler2D uCurve; // the centre line in plan: x, z at CURVE_N points
uniform vec3  uCurveR;  // its first s, 1 / its span, its count
float theta(float s) {
  float d = s - uSh0.x;
  float t = 0.0;
  if (uSh1.x < 0.5) t = uSh0.z * ((d < 0.0 ? uSh0.w : 1.0) / uSh0.y * sin(uSh0.y * d) + uBulge * d * exp(-d * d / ${BULGE_WIDTH_SQ.toFixed(4)}));
  else if (uSh1.x < 1.5) t = d / uSh1.y;
  return t + (uSh1.x < 0.5 ? uSh1.z : 0.0); // the swing: sweep only
}
float kappa(float s) {
  float d = s - uSh0.x;
  if (uSh1.x < 0.5) {
    float q = d * d / ${BULGE_WIDTH_SQ.toFixed(4)};
    return uSh0.z * ((d < 0.0 ? uSh0.w : 1.0) * cos(uSh0.y * d) + uBulge * (1.0 - 2.0 * q) * exp(-q));
  }
  if (uSh1.x < 1.5) return 1.0 / uSh1.y;
  return 0.0;
}
// the centre line at arc length s (with the bulge: the table holds the
// line as it is and how it moves for a whole bulge), and its angle there
vec2 plan(float s) {
  float u = clamp((s - uCurveR.x) * uCurveR.y, 0.0, 1.0) * (uCurveR.z - 1.0);
  float i = min(floor(u), uCurveR.z - 2.0);
  // (round 118: never outside the table, whatever the uniforms)
  int a = clamp(int(i), 0, ${CURVE_TEX_SIDE * CURVE_TEX_SIDE - 2});
  int b = a + 1;
  vec4 p0 = texelFetch(uCurve, ivec2(a % ${CURVE_TEX_SIDE}, a / ${CURVE_TEX_SIDE}), 0);
  vec4 p1 = texelFetch(uCurve, ivec2(b % ${CURVE_TEX_SIDE}, b / ${CURVE_TEX_SIDE}), 0);
  vec4 p = mix(p0, p1, u - i);
  return p.xy + uBulge * p.zw;
}
vec3 centre(float s, out float th) {
  vec2 p = plan(s);
  p.y = uDeep.x + (p.y - uDeep.x) * (1.0 + uDeep.y * abs(uSv));
  th = theta(s);
  float y = uSh1.w * s;
  y += uSh2.z * abs(uSv) * pow(clamp(-s / 4.0, 0.0, 1.0), 1.5);
  y += uCW.y * exp(-pow((s - uCW.x) / uCW.z, 2.0));
  return vec3(p.x, y, p.y);
}
// the bank at s: into the curve, the wring with the speed and at rest
// (its lengths in cards: uAlong, a card's length along the band against the
// computer's)
float bank(float s) {
  float q = s / uAlong;
  return uSh2.x * kappa(s) + uSh2.y * uSv * tanh(q / 1.6) * (1.0 + ${RIBBON.TWIST_EDGE.toFixed(3)} * smoothstep(1.5, 5.0, abs(q))) + uSh2.w * tanh(q / 2.4);
}
// columns: tangent, up, out (towards the camera); the up and out turned
// about the tangent by the bank
mat3 frame(float s, float th) {
  float phi = bank(s);
  vec3 n = vec3(sin(th), 0.0, cos(th));
  float c = cos(phi), sn = sin(phi);
  return mat3(vec3(cos(th), 0.0, -sin(th)), vec3(n.x * sn, c, n.z * sn), vec3(n.x * c, -sn, n.z * c));
}
`,
  photoCoverGlsl = `
vec2 cardST(vec2 uv) {
  vec2 q = uv - 0.5;
  float k = uPhotoAspect / ${CARD_ASPECT.toFixed(4)};
  q = k > 1.0 ? vec2(q.x / k, q.y) : vec2(q.x, q.y * k);
  q = q / uZoom + (uVert > 0.5 ? vec2(0.0, -uPar) : vec2(uPar, 0.0));
  return q + 0.5;
}
`,
  cardVert = `
${bandGlsl}
${flexGlsl}
uniform float uS;      // the card's centre along the ribbon (wrapped per card)
uniform float uMat;    // where the card starts in the band's own material (src/flex.ts)
uniform float uLift;   // hover: the card comes forward a little
uniform vec2  uTilt;   // hover: the side under the pointer sinks, the other rises
uniform float uFly;    // 0 on the ribbon, 1 landed on uRect
uniform vec4  uRect;   // landing rectangle, NDC (x0, y0, x1, y1)
uniform float uWob;    // wave through the paper while it flies
uniform vec2  uArc;    // (round 59) on its way, how far it swings out (NDC, at mid-way): the neighbours round the opening page
uniform float uTime;
uniform float uMirror; // 1: this is the window's reflection on the floor; 2 (round 61, upright): its shadow on the page
uniform float uSqueeze; // the open sheet scrolling: > 0 its edges draw in (up), < 0 they reach out (down)
uniform float uStretch; // the sheet sliding to the next: drawn sideways like elastic (signed)
uniform float uFloorGap;
uniform float uIn;     // the entrance after the preloader: 0 below, sunk back; 1 in place
uniform float uClose;  // 1 while the page closes: the sheet is pressed in, not bowed out
uniform float uVert;   // (round 54) a phone held upright: the band runs down the screen, the cards upright on it
uniform float uMatK;   // the band's material per unit along it (src/flex.ts keeps the lying band's lengths)
uniform vec2  uFlexK;  // the body's gain, and how far of it the sheet moves in its own plane (upright: livelier, but hardly sideways)
varying vec2 vUv;
varying vec3 vW;       // world position and normal, for the light
varying vec3 vN;
varying float vBelow;  // the reflection: how far below the floor
varying float vLag;    // flying: how far this point trails the sheet's middle (the bend)
#ifdef LIVE_FLOW
// (round 110) the card itself (not its reflection, its shadow, its pick):
// its website's flow at this point (src/core/live.ts), for its pixels
uniform float uLive;
uniform float uHasMask;
uniform float uHasTex;
uniform float uPhotoAspect;
uniform float uZoom;
uniform float uPar;
uniform float uPageF;
uniform float uSeed;
${liveFlowGlsl}
${photoCoverGlsl}
varying vec2 vFlow;
#endif
void main() {
  vUv = uv;
#ifdef LIVE_FLOW
  vFlow = vec2(0.0);
  if (uLive > 0.0 && uHasMask > 0.5 && uHasTex > 0.5) vFlow = liveFlow(pageUV(cardST(uv), uPageF, uSeed), uPhotoAspect * uPageF, uSeed);
#endif
  // where on the band this point of the card lies: along it and across it
  // (upright on a band that runs down the screen, the card's height lies
  // along the band, its width across it), and the card's own right and up
  // in the band's frame
  bool vt = uVert > 0.5;
  // (its shadow: reaching out past the window all round, for its soft edge)
  bool shadow = uMirror > 1.5;
  vec2 grow = shadow ? (vec2(${(CARD_WIDTH / 2).toFixed(4)}, ${(CARD_HEIGHT / 2).toFixed(4)}) + ${CARD_SHADOW.REACH.toFixed(3)}) / vec2(${(CARD_WIDTH / 2).toFixed(4)}, ${(CARD_HEIGHT / 2).toFixed(4)}) : vec2(1.0);
  vec2 pg = position.xy * grow;
  float al = vt ? -pg.y : pg.x;
  float ac = vt ? pg.x : pg.y;
  float wid = vt ? ${CARD_WIDTH.toFixed(4)} : ${CARD_HEIGHT.toFixed(4)};
  float s = uS + al;
  float th;
  vec3 c = centre(s, th);
  mat3 F = frame(s, th);
  vec3 ex = vt ? F[1] : F[0];
  vec3 ey = vt ? -F[0] : F[1];
  // the card tilts under the pointer like a print pressed at one corner
  // (and the studio light slides over it as it turns)
  vec2 tq = uTilt * ${HOVER_TILT_GAIN.toFixed(3)};
  vec3 p = c + F[1] * ac + F[2] * (uLift * ${HOVER_LIFT.toFixed(4)} + dot(uv - 0.5, tq));
  // (round 58, upright) a card wrung about the band's line is drawn larger
  // on its near side: on the narrow screen it slid off the line, towards
  // the side the wring brought nearer (the top of the band one way, the
  // bottom the other, the band leaning off to a side). It is moved back
  // across by as much, so it stays centred on the line (src: point)
  if (vt) {
    float ph = bank(s);
    p.y -= 0.25 * wid * wid * cos(th) * sin(ph) * cos(ph) / max(cameraPosition.z - c.z, 0.5);
  }
  // (normalised below, with the body's turns)
  vN = F[2] - ex * (tq.x / ${CARD_WIDTH.toFixed(4)}) - ey * (tq.y / ${CARD_HEIGHT.toFixed(4)});
  // THE BODY (round 32, src/flex.ts): the sheet as the band's physics has
  // it here: lifted in its own plane (its edges wave), bowed out of it, and
  // rolled about the band's line. Its normal turns with it (the roll, and
  // the slope of the bow and of the roll along the band), so the light
  // slides over the waves. A sheet flying to its page lies flat
  float fa = 1.0 - uFly;
  float mat = uMat + al * uMatK;
  vec4 fx, fd;
  flexAt(mat, fx, fd);
  fx *= fa * uFlexK.x;
  fd *= fa * uFlexK.x;
  // the free top and bottom edges (round 34): each strip (its outer
  // third) bent in or out by the edge field, the top where it is, the
  // bottom a stretch further on; the bend grows towards the edge
  vec4 fb, fbd;
  flexAt(mat + ${(CARD_PITCH * 0.37).toFixed(4)}, fb, fbd);
  float eb = fb.w * fa * uFlexK.x;
  float ebd = fbd.w * fa * uFlexK.x;
  float eq = ac / wid;
  float tt = clamp((eq - 0.17) / 0.33, 0.0, 1.0);
  float tb = clamp((-eq - 0.17) / 0.33, 0.0, 1.0);
  float wt = tt * tt * (3.0 - 2.0 * tt);
  float wb = tb * tb * (3.0 - 2.0 * tb);
  // (their rise across the strip, per unit of height, for the normal)
  float dwt = 6.0 * tt * (1.0 - tt) / (0.33 * wid);
  float dwb = -6.0 * tb * (1.0 - tb) / (0.33 * wid);
  float edge = wt * fx.w + wb * eb;
  p += F[1] * (fx.x * uFlexK.y + ac * (cos(fx.z) - 1.0)) + F[2] * (fx.y + ac * sin(fx.z) + edge);
  vN = normalize(vN - fx.z * F[1] - (fd.y + ac * fd.z + wt * fd.w + wb * ebd) * uMatK * F[0] - (dwt * fx.w + dwb * eb) * F[1]);
  // the entrance: each window rises into its place from a little below and
  // behind, the bottom edge first, like a print lifted off the table
  float rin = 1.0 - uIn;
  p += ey * (-rin * ${(CARD_HEIGHT * 0.32).toFixed(4)} * (1.0 - 0.25 * uv.y)) - F[2] * rin * ${(CARD_HEIGHT * 0.5).toFixed(4)};
  vBelow = 0.0;
  vLag = 0.0;
  if (shadow) p -= F[2] * ${CARD_SHADOW.BACK.toFixed(3)};
  else if (uMirror > 0.5) {
    // mirrored in the floor just under this window
    float fy = c.y - ${(CARD_HEIGHT / 2).toFixed(4)} - uFloorGap;
    vBelow = p.y - fy;
    p.y = 2.0 * fy - p.y;
    vN.y = -vN.y;
  }
  // (the band turned a quarter about the view: its length down the screen)
  if (vt) {
    p = vec3(p.y, -p.x, p.z);
    // (the shadow falls a little below the window, the light being above)
    if (shadow) p.y -= ${CARD_SHADOW.DROP.toFixed(3)};
    vN = vec3(vN.y, -vN.x, vN.z);
  }
  vW = p;
  vec4 clip = projectionMatrix * viewMatrix * vec4(p, 1.0);
  if (uFly > 0.0 && uMirror < 0.5) {
    vec2 ndc = clip.xy / clip.w;
    float z = clip.z / clip.w;
    vec2 t = mix(uRect.xy, uRect.zw, uv);
    float rw = uRect.z - uRect.x;
    float rh = uRect.w - uRect.y;
    float bow = sin(uv.y * 3.14159);
    // scrolling the open page: the canvas narrows a little at its edges,
    // most at the middle of its height (both ways, with the speed)
    t.x += (0.5 - uv.x) * 2.0 * uSqueeze * rw * 0.014 * (0.5 + 0.5 * bow);
    t.y += (0.5 - uv.y) * 2.0 * uSqueeze * rh * 0.006;
    // sliding to the next page: the canvas is drawn along like elastic,
    // its middle leading, its far edge lagging behind
    // (round 62: a third more, held or turning: its leading edge bows out,
    // its trailing edge in, as a bow drawn; its neighbours bend with it, the
    // same way, so the gaps between them hold)
    // (round 64: drawn harder, and as much at its sides, where it is seen)
    t.x += uStretch * rw * 0.085 * bow * (0.65 + 0.35 * (1.0 - abs(uv.x - 0.5) * 2.0));
    float w = uWob * sin(uv.x * 3.14159);
    // (a soft breath through the paper; the bend above does the shape)
    t.y += w * 0.016 * sin(uv.x * 5.0 - uTime * 4.0) * (uRect.w - uRect.y);
    t.x += w * 0.008 * sin(uv.y * 3.14159 + uTime * 3.0) * (uRect.z - uRect.x);
    // AS A SHEET OF PAPER: on its way the canvas bends round like a sheet
    // lifted by its middle: its top and bottom edges arc, its sides curl
    // away (they draw in and catch a little shade), the middle a touch
    // ahead of the sides; it lies flat again as it lands. Every open page
    // bends the same way about its own middle, so they never run into
    // each other
    // (round 20: more of a sheet's life in it, in four movements laid over
    // each other: the arc, deeper; a swing about its upright, one way and
    // back, that dies as it lands; a wave running along it; one corner
    // curling over a little, as a page's does)
    vec2 rq = (uv - 0.5) * 2.0;
    // (round 64: upright, a neighbour going round the page bends as paper
    // swept through the air does: its side towards where it goes leads,
    // its far side trails, and the swing out (uArc) curves it on its way;
    // it lies flat again as it lands, and going home the other way about)
    float tmax = uVert > 0.5 && uArc.x != 0.0 ? ${UPRIGHT_TRAIL_MAX.toFixed(2)} : 0.0;
    float trail = tmax * (0.5 - 0.5 * sign(uArc.x) * rq.x);
    // (the sides trail the middle a little on the way)
    float lag = rq.x * rq.x * 0.1;
    float lmax = 0.1;
    // (round 65: upright, the page itself swells as it opens and is pressed
    // in as it closes, as on a computer: on the narrow screen the sides'
    // trail alone left it nearly flat, and closing it only shrank. Opening,
    // its corners trail: it comes out as a cushion; closing, the middles of
    // its four edges and its middle go first: it caves in, its sides drawn
    // in, as it falls back into its card)
    if (uVert > 0.5 && uArc.x == 0.0) {
      float cn = rq.x * rq.x * rq.y * rq.y;
      lmax = uClose < 0.5 ? ${UPRIGHT_LAG_MAX.OUT.toFixed(2)} : ${UPRIGHT_LAG_MAX.IN.toFixed(2)};
      lag = lmax * (uClose < 0.5 ? cn : 1.0 - cn);
    }
    float fv = clamp((uFly - lag - trail) / (1.0 - lmax - tmax), 0.0, 1.0);
    ndc = mix(ndc, t, fv);
    ndc += uArc * sin(3.14159 * fv);
    float on = 1.0 - uMirror;
    float bend = sin(3.14159 * uFly) * on;
    // (round 62: upright, the swing, the wave and the corner's curl a third
    // as strong: on the narrow screen the sheet turning about as it grew,
    // with its neighbours going round it, read as a tangle)
    // (round 65: half, its life kept a little more)
    float calm = uVert > 0.5 ? 0.5 : 1.0;
    float swing = sin(6.28318 * uFly) * (1.0 - uFly) * on * calm;
    float wave = sin(rq.x * 3.4 - uFly * 9.0) * bend * calm;
    float curl = pow(max(0.0, (rq.x + rq.y) * 0.5), 3.0) * bend * calm;
    if (uClose < 0.5) {
      // the arc: top and bottom bow, the sides roll away
      ndc.y += bend * rh * 0.075 * (1.0 - rq.x * rq.x);
      ndc.x -= bend * rw * 0.05 * rq.x * rq.x * rq.x;
      // the swing: the near side grows, the far side shrinks
      ndc.y += swing * rh * 0.07 * rq.x * rq.y;
      ndc.x -= swing * rw * 0.025 * rq.y * rq.y * rq.x;
      // the wave
      ndc.y += wave * rh * 0.022;
      // the corner (top right) curling in towards the middle
      ndc -= vec2(rw, rh) * 0.05 * curl;
      vLag = bend * rq.x * rq.x * 0.3 + swing * rq.x * 0.12 + curl * 0.6 + max(0.0, -wave) * 0.08 + (uFly - fv);
    } else {
      // CLOSING (round 23): the other way round, pressed in. As if a
      // finger pushed the middle of the sheet away from you: each edge is
      // drawn in at its middle towards the centre (the more, the further
      // from the corners), the middle sinks into shade, a faint ripple
      // runs out from it; it closes from the inside
      float press = bend;
      // (upright, the sides drawn in twice as far: the screen is narrow)
      ndc.y -= sign(rq.y) * press * rh * 0.06 * (1.0 - rq.x * rq.x) * abs(rq.y);
      ndc.x -= sign(rq.x) * press * rw * (uVert > 0.5 ? 0.07 : 0.035) * (1.0 - rq.y * rq.y) * abs(rq.x);
      float r = length(rq * vec2(1.0, 0.75));
      ndc.y += sin(r * 6.0 - uFly * 10.0) * press * rh * 0.012 * r;
      vLag = press * (1.0 - min(1.0, r)) * 0.32 + (uFly - fv);
    }
    gl_Position = vec4(ndc, mix(z, -0.98, uFly), 1.0);
  } else {
    gl_Position = clip;
  }
}
`,
  cardFrag = `
uniform sampler2D uTex;    // the print: the name, premultiplied
uniform sampler2D uTexA;   // ...as the active card prints it (large, bold)
uniform float uAct;        // 0..1 how much this card is the active one
uniform sampler2D uPhoto;  // the project's website (its first picture), shared with the sheet
uniform float uPhotoAspect;
uniform sampler2D uMask;   // where on the website its picture is (it alone moves)
uniform float uHasMask;
uniform float uPageF;      // the window's share of the website's page (it scrolls)
uniform float uSeed;       // the picture's own (src/core/live.ts)
uniform float uLive;       // how alive (0 with reduced motion)
${liveAtGlsl}
uniform float uZoom;       // the picture a little larger than its frame...
uniform float uPar;        // ...so it can drift inside it (uv)
uniform float uVert;
uniform float uHasTex;
${photoCoverGlsl}
#ifdef LIVE_FLOW
varying vec2 vFlow;
#else
// (its reflection: its picture still)
const vec2 vFlow = vec2(0.0);
#endif
uniform float uWhite;  // the card turning into paper (the project sheet)
uniform float uDim;    // neighbours greyed out behind the sheet
uniform vec3  uDimTo;
uniform float uShow;   // (round 118) the band as it is laid out anew: into the page and out of it
uniform vec3  uPaper;  // the sheet's paper: white on the dark page, a dark canvas on the light one
uniform vec2  uRad;    // corner radius in uv (x, y)
uniform float uAlpha;
uniform float uFly;    // a flying card loses its gloss: the sheet is paper
uniform float uLift;   // hover: a little more light
uniform float uFrost;  // 0 the card in front, 1 the ones further off (frosted)
uniform float uGloss;    // the sheen (panel 50 -> 1)
uniform float uShade;    // sinking into the background towards the back (0..1)
uniform vec2  uDepth;    // the band's nearest and farthest depth
uniform vec3  uBg;
uniform float uIcon;     // the link icon (0..1, it scales in on hover)
uniform float uIconSize; // its radius, share of the window's height
uniform float uMirror;
uniform float uFloor;    // the reflection's strength (panel 50 -> 1)
uniform float uIn;
uniform vec3  uEdge;     // (round 54, upright) the target's height (px), the share of it at the top and at the bottom where the cards go into the page, and how much of them is left at the very edge
varying vec2 vUv;
varying float vLag;
varying vec3 vW;
varying vec3 vN;
varying float vBelow;

vec3 studio(vec3 r) {
  // the softbox: wide and soft, a little to the left, so a card facing you
  // carries a sheen over its upper half that fades towards the bottom right
  // (round 15: the broad washes made the cards look over-exposed; the
  // gloss is now in clear places, crisp lights that read as reflections)
  // (round 24: glossy-matte, satin: every light a little wider and softer,
  // as on a lacquer with a fine tooth)
  float box = exp(-pow((r.y - 0.08) / 0.17, 2.0)) * (1.0 - smoothstep(0.0, 0.55, abs(r.x + 0.1)));
  float over = exp(-pow((r.y - 0.62) / 0.19, 2.0)) * (1.0 - smoothstep(0.15, 0.7, abs(r.x)));
  float wash = smoothstep(-0.1, 0.8, r.y) * 0.04;
  float strip = exp(-pow((r.x + 0.8) / 0.07, 2.0)) * smoothstep(-0.3, 0.3, r.y) * 0.5;
  // two tall narrow lights (the wave gallery's streaks): as a card bends
  // and travels, their reflections slide across it as clear vertical bands
  float tall = (exp(-pow((r.x - 0.2) / 0.03, 2.0)) + 0.75 * exp(-pow((r.x + 0.4) / 0.025, 2.0)))
             * smoothstep(-0.35, 0.25, r.y) * 0.62;
  return vec3(1.0, 0.985, 0.96) * (box * 0.42 + over * 0.5 + wash + strip * 0.8 + tall);
}
float seg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}

void main() {
  vec2 q = abs(vUv - 0.5) - (0.5 - uRad);
  float d = length(max(q, 0.0) / uRad) - 1.0;
  float aa = max(fwidth(d), 1e-4) * 1.2;
#ifdef EDGE_IN
  // (round 74, a phone: its band drawn without multisampling, so the
  // window's edge is smoothed wholly inside it: across the line it fades
  // over, half of that fell outside the window's own triangles, unsmoothed)
  float a = (1.0 - smoothstep(-2.0 * aa, 0.0, d)) * uAlpha * uIn;
#else
  float a = (1.0 - smoothstep(-aa, aa, d)) * uAlpha * uIn;
#endif
  if (uMirror > 0.5) a *= uFloor * 0.17 * pow(1.0 - smoothstep(0.0, ${(CARD_HEIGHT * 0.45).toFixed(3)}, vBelow), 1.5) * (1.0 - uFly);
  if (a < 0.004) discard;
  // (round 97) all paper (an open page's canvas, its neighbours beside it):
  // nothing of the picture, its print or its light shows through, and none
  // of it is worked out; a full screen of it, every frame a page is open
  // (round 116: drawn by a program of its own, PAPER, src: Ribbon render:
  // the window's work, never drawn, cost each of its pixels three times
  // the paper's in the one built for both; the software GPU, 227 ms
  // against 71 for a computer's open page)
#ifdef PAPER
  gl_FragColor = vec4(mix(uPaper * (1.0 - clamp(vLag, 0.0, 0.3) * 0.5), uDimTo, uDim), a);
#else
  if (uWhite >= 1.0) {
    gl_FragColor = vec4(mix(uPaper * (1.0 - clamp(vLag, 0.0, 0.3) * 0.5), uDimTo, uDim), a);
    return;
  }
  float blur = uMirror * 2.5;
  vec3 base = vec3(0.1);
  if (uHasTex > 0.5) {
    // cover-fit the picture to its frame, enlarge it, let it drift (the
    // way the band runs, src: CARD_ST)
    // (round 24: every window sharp, the far ones too; round 26: alive,
    // the reflection keeps still)
    vec2 st = cardST(vUv);
    // (round 37, as before round 35: the project's website, alive as in its
    // page: it scrolls in its window, its picture flows where the mask has
    // it, its type stays still; the reflection keeps still)
    vec2 ps = pageUV(st, uPageF, uSeed);
    float amt = uLive * (1.0 - uMirror) * uHasMask * texture(uMask, ps).r;
    base = texture(uPhoto, liveAt(ps, uPhotoAspect * uPageF, uSeed, amt, vFlow), blur).rgb;
    base += vec3(1.0, 0.98, 0.95) * liveSheen(st, uSeed, amt) * (0.3 + 0.7 * smoothstep(0.2, 0.85, dot(base, vec3(0.3, 0.59, 0.11))));
    // A SLAB OF GLASS (round 35, as on the wave gallery): the picture lies
    // under thick frosted glass; round its edge the glass shows milky (the
    // picture seen soft through it, lightened), and where the frosted rim
    // meets the clear middle a fine bevel catches the light
    float de = min((0.5 - abs(vUv.x - 0.5)) * ${CARD_ASPECT.toFixed(4)}, 0.5 - abs(vUv.y - 0.5));
    float rimBand = (1.0 - smoothstep(0.006, 0.05, de)) * (1.0 - uFly);
    if (rimBand > 0.001) {
      // (an explicit level: this branch differs from pixel to pixel)
      vec3 frosted = mix(textureLod(uPhoto, ps, 5.0 + blur).rgb, vec3(0.9, 0.91, 0.93), 0.3);
      base = mix(base, frosted, rimBand * rimBand * 0.75);
    }
    base += vec3(1.0) * exp(-pow((de - 0.008) / 0.004, 2.0)) * 0.08 * (1.0 - uFly);
    vec4 print = mix(texture(uTex, vUv, blur), texture(uTexA, vUv, blur), uAct);
    // the print lifts off as the card flies: the sheet sets its own type
    print *= 1.0 - smoothstep(0.0, 0.35, uFly);
    base = base * (1.0 - print.a) + print.rgb;
    // the arrow bottom right: a dark glassy disc with a white arrow
    // pointing on, scaling in (0.25 -> 1)
    if (uIcon > 0.001) {
      vec2 pq = vec2(vUv.x * ${CARD_ASPECT.toFixed(4)}, vUv.y);
      float m = 0.055 + uIconSize;
      vec2 dd = pq - vec2(${CARD_ASPECT.toFixed(4)} - m, m);
      float r = uIconSize * mix(0.25, 1.0, uIcon);
      float ea = fwidth(pq.y) * 1.1;
      float disc = smoothstep(ea, -ea, length(dd) - r);
      vec2 ar = dd / max(r, 1e-4);
      float l = min(seg(ar, vec2(-0.36, 0.0), vec2(0.36, 0.0)), min(seg(ar, vec2(0.1, 0.26), vec2(0.36, 0.0)), seg(ar, vec2(0.1, -0.26), vec2(0.36, 0.0))));
      float arrow = smoothstep(0.07 + ea / r, 0.07 - ea / r, l);
      base = mix(base, mix(base * 0.3 + 0.03, vec3(1.0), arrow), disc * smoothstep(0.0, 0.4, uIcon) * (1.0 - uFly));
    }
  }

  vec3 V = normalize(cameraPosition - vW);
  bool front = uMirror > 0.5 ? !gl_FrontFacing : gl_FrontFacing;
  vec3 N = normalize(vN) * (front ? 1.0 : -1.0);
  float nv = max(dot(N, V), 0.0);
  vec3 L = normalize(vec3(-0.25, 0.75, 0.6));

  vec3 c;
  if (front) {
    // (round 38: the picture keeps its own whites and colours: the light
    // only shades the slopes of the bends a little; it had dimmed every
    // card to 60-80 %, a grey veil over the white websites)
    c = base * (0.86 + 0.2 * max(dot(N, L), 0.0)) * mix(0.94, 1.02, vUv.y);
  } else {
    c = vec3(0.045);
  }
  float g = (1.0 - uFly) * (1.0 - uMirror) * uGloss;
  // (round 110: none in a reflection, nor on a card in flight: not worked
  // out there, its studio's lights six exp and pow a pixel)
  if (g > 0.0) {
    vec3 R = reflect(-V, N);
    float F = 0.05 + 0.95 * pow(1.0 - nv, 5.0);
    float spec = pow(max(dot(N, normalize(L + V)), 0.0), 45.0);
    c += studio(R) * mix(0.26, 1.0, F) * (1.0 + 0.35 * uLift) * g + spec * 0.26 * g;
  }
  // the matte in it: a fine film over the picture (a touch less contrast)
  // and a soft sheen where the window turns away
  if (front) {
    c = c * (1.0 - 0.025 * g);
    c += vec3(1.0, 0.99, 0.97) * pow(1.0 - nv, 2.0) * 0.06 * g;
  }
  // the cards further off sit behind matte glass, milky, quieter, and every
  // card has a thin bright edge, a glass plate's
  float fr = uFrost * (1.0 - uFly);
  vec3 milk = mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))), c, 0.55) * 0.7 + vec3(0.165, 0.17, 0.18);
  c = mix(c, milk, fr * 0.07); // (a faint haze for depth only)
  vec2 ed = min(vUv, 1.0 - vUv) / max(fwidth(vUv), vec2(1e-5));
  float px = min(min(ed.x, ed.y), max(-d, 0.0) / max(fwidth(d), 1e-4));
  float rim = exp(-px / 1.1) * (0.55 + 0.45 * vUv.y);
  c += vec3(0.9, 0.93, 1.0) * rim * 0.32 * (1.0 - uFly) * (front ? 1.0 : 0.4);
  // the windows towards the back sink into the page
  float depth = cameraPosition.z - vW.z;
  float back = clamp((depth - uDepth.x) / max(uDepth.y - uDepth.x, 1e-3), 0.0, 1.0);
  c = mix(c, uBg, back * uShade * 0.5 * (1.0 - uFly));
  // (upright, the band runs off the screen's top and bottom under the
  // corner labels: there it fades into the page, so they read)
  if (uEdge.y > 0.0) {
    float ey = gl_FragCoord.y / uEdge.x;
    float keep = mix(uEdge.z, 1.0, smoothstep(0.0, uEdge.y, ey) * smoothstep(0.0, uEdge.y, 1.0 - ey));
    c = mix(uBg, c, mix(keep, 1.0, uFly));
  }
  c = mix(c, base, uFly);
  c = mix(c, uPaper, uWhite);
  // the bend catches a little shade where the sheet trails
  c *= 1.0 - clamp(vLag, 0.0, 0.3) * 0.5;
  c = mix(c, uDimTo, uDim);
  c = mix(uBg, c, uShow);
  gl_FragColor = vec4(c, a);
#endif
}
`,
  cardFragDefines = COARSE
    ? {
        EDGE_IN: "",
      }
    : {},
  cardShadowFrag = `
uniform float uShadow;   // the shadows' strength
uniform float uIn;
uniform float uAlpha;
uniform float uFly;
uniform float uShow;
uniform vec3  uBg;
varying vec2 vUv;
void main() {
  vec2 h = vec2(${(CARD_WIDTH / 2).toFixed(4)}, ${(CARD_HEIGHT / 2).toFixed(4)});
  vec2 lp = abs((vUv - 0.5) * 2.0 * (h + ${CARD_SHADOW.REACH.toFixed(3)})) - (h - 0.06);
  float sd = length(max(lp, 0.0)) + min(max(lp.x, lp.y), 0.0) - 0.06;
  // (falling away from the window's edge like a blur's: soft from the start)
  float fall = 1.0 - smoothstep(-0.1, ${(CARD_SHADOW.REACH * 0.95).toFixed(3)}, sd);
  float sa = fall * fall * uShadow * uIn * uAlpha * (1.0 - uFly) * uShow;
  if (sa < 0.004) discard;
  gl_FragColor = vec4(uBg * 0.55, sa);
}
`,
  cardPickFrag = `
uniform float uId;
uniform vec2 uRad;
varying vec2 vUv;
void main() {
  vec2 q = abs(vUv - 0.5) - (0.5 - uRad);
  if (length(max(q, 0.0) / uRad) > 1.0) discard;
  gl_FragColor = vec4((uId + 1.0) / 255.0, vUv, 1.0);
}
`,
  paperLevel = (i) => 1 + (0.047 - 1) * i,
  INTRO_RELAY = {
    hide: 0.06,
    T: 0.55,
    from: 0.9,
  },
  RibbonScene = class {
    constructor(e, t) {
      this.renderer = e;
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(RIBBON.FOV, 1, 0.1, 80);
      this.cards = [];
      this.flex = new BandFlex(BAND_LOOP_LENGTH);
      this.shared = {
        uShow: {
          value: 1,
        },
        uFlex: {
          value: this.flex.tex,
        },
        uFlexN: {
          value: new THREE.Vector2(FLEX_NODES_OUT, BAND_LOOP_LENGTH),
        },
        uGloss: {
          value: SITE_CONFIG.cards.gloss / 50,
        },
        uShade: {
          value: SITE_CONFIG.cards.shade / 100,
        },
        uDepth: {
          value: new THREE.Vector2(1, 2),
        },
        uBg: {
          value: new THREE.Vector3(...BACKGROUND.rgb),
        },
        uDimTo: {
          value: new THREE.Vector3().setScalar(BACKGROUND.light ? 0.86 : 0.23),
        },
        uPaper: {
          value: new THREE.Vector3().setScalar(paperLevel(BACKGROUND.light ? 1 : 0)),
        },
        uFloor: {
          value: SITE_CONFIG.floor / 50,
        },
        uFloorGap: {
          value: SITE_CONFIG.cards.gapY * WORLD_PER_DESIGN_PX,
        },
        uIconSize: {
          value: (0.07 * SITE_CONFIG.linkIcon.size) / 100,
        },
        uClose: {
          value: 0,
        },
        uTime: {
          value: 0,
        },
        uSh0: {
          value: new THREE.Vector4(),
        },
        uSh1: {
          value: new THREE.Vector4(),
        },
        uSh2: {
          value: new THREE.Vector4(),
        },
        uSv: {
          value: 0,
        },
        uCW: {
          value: new THREE.Vector3(0, 0, 1),
        },
        uDeep: {
          value: new THREE.Vector2(0, REDUCED ? 0 : RIBBON.DEEPEN),
        },
        uBulge: {
          value: BULGE_SPRING.REST,
        },
        uCurve: {
          value: null,
        },
        uCurveR: {
          value: new THREE.Vector3(-CURVE_HALF_SPAN, 1 / (2 * CURVE_HALF_SPAN), CURVE_POINTS),
        },
        uVert: {
          value: 0,
        },
        uMatK: {
          value: 1,
        },
        uEdge: {
          value: new THREE.Vector3(1, 0, 1),
        },
        uFlexK: {
          value: new THREE.Vector2(1, 1),
        },
        uShadow: {
          value: 0,
        },
        uAlong: {
          value: 1,
        },
      };
      this.shape = BAND_SHAPES[SITE_CONFIG.ribbon.shape];
      this.bg = BACKGROUND.hex;
      this.vert = !1;
      this.pitch = CARD_PITCH;
      this.len = CARD_WIDTH;
      this.wid = CARD_HEIGHT;
      this.sc = {
        target: 0,
        current: 0,
        vel: 0,
        speed: 0,
        sv: 0,
        tau: 0.32,
      };
      this.cw = {
        s: 0,
        y: 0,
        ty: 0,
        w: CARD_WIDTH * (SITE_CONFIG.cursorWave.size / 50) * 0.6,
      };
      this.last = 0;
      this.drag = null;
      this.pointer = {
        x: -1e4,
        y: -1e4,
        inside: !1,
      };
      this.hovered = -1;
      this.easing = !1;
      this.spread = {
        s: 0,
        k: 0,
      };
      this.active = 0;
      this.input = !0;
      this.fly = {
        card: -1,
        e: 0,
        rect: [0, 0, 0, 0],
        wob: 0,
        white: 0,
        push: 0,
        dim: 0,
        dolly: 0,
        peekL: 0,
        peekR: 0,
        squeeze: 0,
      };
      this.row = {
        on: 0,
        pos: 0,
        pitch: 0,
        stretch: 0,
        peekPx: 0,
        box: [1, 1],
        radPx: 22,
      };
      this.intro = {
        t: REDUCED || !SITE_CONFIG.motion.intro ? 1 : 0,
        from: -5 * CARD_PITCH,
      };
      this.ready = !1;
      this.loaded = 0;
      this.stills = [];
      this.films = [];
      this.hold = !0;
      this.appear = REDUCED || !SITE_CONFIG.motion.intro ? 1 : 0;
      this.W = 1;
      this.H = 1;
      this.D = 4;
      this.cx = 0;
      this.cy = RIBBON.CY;
      this.depth0 = 4;
      this.pickScene = new THREE.Scene();
      this.pickRT = new THREE.WebGLRenderTarget(1, 1);
      this.pickBuf = new Uint8Array(4);
      this.v = new THREE.Vector3();
      this.v2 = new THREE.Vector2();
      this.geoH = new THREE.PlaneGeometry(CARD_WIDTH, CARD_HEIGHT, 72, 24);
      this.geoV = new THREE.PlaneGeometry(CARD_WIDTH, CARD_HEIGHT, 30, 56);
      this.rad = new THREE.Vector2(0.035 / CARD_ASPECT, 0.035);
      this.light = 0;
      this.curve = new Float32Array(CURVE_POINTS * 4);
      this.curveTex = new THREE.DataTexture(
        this.curve,
        CURVE_TEX_SIDE,
        CURVE_TEX_SIDE,
        THREE.RGBAFormat,
        THREE.FloatType,
      );
      this.curveFrom = new Float64Array(7).fill(NaN);
      this.mid = [0, 0, 0, 0];
      this.bulge = {
        b: BULGE_SPRING.REST,
        v: 0,
      };
      this.at = {
        x: 0,
        z: 0,
        nx: 0,
        nz: 0,
        c: 0,
        sn: 0,
        n: 0,
        cy: 0,
      };
      this.plan = [0, 0, 0, 0];
      this.pt = [0, 0, 0];
      this.scr = {
        x: 0,
        y: 0,
      };
      this.relay = 9;
      this.fit = {
        depth0: 4,
        D: 4,
        cx: 0,
        cy: RIBBON.CY,
        zmin: 0,
        zmax: 0,
      };
      this.fitted = !1;
      this.trail = [];
      this.quiet = 0;
      this.inst = 0;
      this.tail = 0;
      this.tailMag = 0;
      this.tailSign = 0;
      this.tailTaken = !1;
      this.flingV = 0;
      this.glide = null;
      this.focused = !1;
      this.frameNo = 0;
      this.hoverUv = new THREE.Vector2(0.5, 0.5);
      this.pointerMove = {
        x: 0,
        y: 0,
        v: 0,
      };
      this.forceSpeed = null;
      this.measureWhite = 0;
      this.syncPick = !1;
      this.picking = !1;
      this.readBuf = new Uint8Array(4);
      this.picked = () => {
        this.input &&
          this.pointer.inside &&
          (!this.drag || this.drag.touch) &&
          (this.hovered = this.pickRead(this.readBuf));
      };
      this.pickFailed = () => void (this.syncPick = !0);
      this.pickDone = () => void (this.picking = !1);
      this.still = {
        x: NaN,
        y: NaN,
        s: NaN,
        t: 0,
      };
      let n = this.geoH,
        s = CARD_COUNT;
      PROJECTS.forEach((r, a) => {
        let o = {
            ...this.shared,
            uS: {
              value: 0,
            },
            uLift: {
              value: 0,
            },
            uFrost: {
              value: 0,
            },
            uTilt: {
              value: new THREE.Vector2(),
            },
            uFly: {
              value: 0,
            },
            uRect: {
              value: new THREE.Vector4(),
            },
            uWob: {
              value: 0,
            },
            uArc: {
              value: new THREE.Vector2(),
            },
            uTex: {
              value: null,
            },
            uTexA: {
              value: null,
            },
            uAct: {
              value: 0,
            },
            uPhoto: {
              value: null,
            },
            uPhotoAspect: {
              value: 1.5,
            },
            uMask: {
              value: null,
            },
            uHasMask: {
              value: 0,
            },
            uPageF: {
              value: 1,
            },
            uSeed: {
              value: seedFromPath(r.takes[0].src),
            },
            uLive: {
              value: LIVE_AMOUNT,
            },
            uLiveT: liveTimeUniform,
            uZoom: {
              value: 1.08,
            },
            uPar: {
              value: 0,
            },
            uHasTex: {
              value: 0,
            },
            uWhite: {
              value: 0,
            },
            uDim: {
              value: 0,
            },
            uRad: {
              value: this.rad.clone(),
            },
            uAlpha: {
              value: 1,
            },
            uId: {
              value: a,
            },
            uIcon: {
              value: 0,
            },
            uMirror: {
              value: 0,
            },
            uSqueeze: {
              value: 0,
            },
            uStretch: {
              value: 0,
            },
            uIn: {
              value: this.appear,
            },
            uMat: {
              value: a * CARD_PITCH,
            },
          },
          l = (_ = {}) =>
            new THREE.ShaderMaterial({
              vertexShader: cardVert,
              fragmentShader: cardFrag,
              uniforms: o,
              defines: {
                ...cardFragDefines,
                LIVE_FLOW: "",
                ..._,
              },
              transparent: !0,
              side: THREE.DoubleSide,
            }),
          c = l(),
          h = l({
            PAPER: "",
          }),
          u = new THREE.Mesh(n, c);
        (u.frustumCulled = !1), this.scene.add(u);
        let f = (_, T) =>
            new THREE.ShaderMaterial({
              vertexShader: cardVert,
              fragmentShader: _,
              uniforms: {
                ...o,
                uMirror: {
                  value: T,
                },
              },
              defines: cardFragDefines,
              transparent: !0,
              depthWrite: !1,
              side: THREE.DoubleSide,
            }),
          d = [f(cardFrag, 1), f(cardShadowFrag, 2)],
          m = new THREE.Mesh(n, d[0]);
        (m.frustumCulled = !1), (m.renderOrder = -100), this.scene.add(m);
        let g = new THREE.Mesh(
          n,
          new THREE.ShaderMaterial({
            vertexShader: cardVert,
            fragmentShader: cardPickFrag,
            uniforms: o,
            side: THREE.DoubleSide,
          }),
        );
        (g.frustumCulled = !1),
          this.pickScene.add(g),
          this.cards.push({
            i: a,
            mesh: u,
            full: c,
            paper: h,
            mirror: m,
            mirrors: d,
            pick: g,
            u: o,
            lift: 0,
            s: 0,
            tilt: new THREE.Vector2(),
            icon: 0,
          });
        let p = r.takes[0],
          v = maskPathFor(p.src);
        v &&
          loadPicture(v).then((_) => {
            (o.uMask.value = _.tex), (o.uHasMask.value = 1);
          }),
          loadPicture(p.src).then((_) => {
            queueUpload(() => (o.uTex.value = canvasTexture(printCardCanvas(r, a, CARD_COUNT)))),
              queueUpload(() => {
                (o.uTexA.value = canvasTexture(printCardCanvas(r, a, CARD_COUNT, !0))),
                  (o.uPhoto.value = this.films[a] ?? _.tex),
                  (this.stills[a] = _.tex),
                  (o.uPhotoAspect.value = p.page ? p.w / p.h : _.aspect),
                  (o.uPageF.value = p.page ? p.h / p.page : 1),
                  (o.uHasTex.value = 1),
                  this.loaded++,
                  --s === 0 && ((this.ready = !0), t());
              });
          });
      }),
        (this.sc.current = this.sc.target = this.intro.from);
    }
    held(e, t, n) {
      this.flex.held(e, t, n);
    }
    get loop() {
      return CARD_COUNT * this.pitch;
    }
    get along() {
      return this.vert ? UPRIGHT_PITCH_RATIO : 1;
    }
    get k0() {
      return this.vert ? (RIBBON.K0 * UPRIGHT_BULGE_SCALE) / UPRIGHT_PITCH_RATIO : RIBBON.K0;
    }
    get lam() {
      return RIBBON.LAM * this.along;
    }
    get rest() {
      return REDUCED ? 0 : RIBBON.REST;
    }
    get twist() {
      return RIBBON.TWIST * (this.vert ? 1.25 : 1);
    }
    picture(e, t) {
      this.films[e] = t;
      let n = this.cards.find((r) => r.i === e),
        s = this.stills[e];
      n && s && (n.u.uPhoto.value = t ?? s);
    }
    get materials() {
      return [
        ...new Set([
          ...sceneMaterials(this.scene, this.pickScene),
          ...this.cards.flatMap((e) => [e.full, e.paper, ...e.mirrors]),
        ]),
      ];
    }
    applyShade() {
      (this.shared.uShadow.value = this.vert ? CARD_SHADOW.MAX * this.light : 0),
        (this.shared.uShade.value =
          this.shape === 0 || this.vert
            ? (SITE_CONFIG.cards.shade / 100) * (1 - 0.7 * this.light) * (this.vert ? 0.5 : 1)
            : 0),
        (this.shared.uGloss.value = (SITE_CONFIG.cards.gloss / 50) * (1 - 0.55 * this.light));
      let e = this.shared.uEdge.value;
      e.z = this.vert ? 0.03 + (0.33 - 0.03) * this.light : 1;
    }
    setBackground(e, t) {
      (this.light = t),
        this.applyShade(),
        (this.bg = new THREE.Color(e[0], e[1], e[2]).getHex()),
        this.shared.uBg.value.set(e[0], e[1], e[2]),
        this.shared.uDimTo.value.setScalar(0.23 + (0.86 - 0.23) * t),
        this.shared.uPaper.value.setScalar(paperLevel(t));
    }
    bakeCurve() {
      let e = this.curveFrom,
        t = this.sp();
      if (
        e[0] === t &&
        e[1] === this.lam &&
        e[2] === this.k0 &&
        e[3] === RIBBON.KL &&
        e[4] === this.shape &&
        e[5] === RIBBON.ARC &&
        e[6] === RIBBON.SWING
      )
        return;
      e.set([t, this.lam, this.k0, RIBBON.KL, this.shape, RIBBON.ARC, RIBBON.SWING]);
      for (let s = 0; s < CURVE_POINTS; s++)
        this.curve.set(
          this.planAt(-CURVE_HALF_SPAN + (2 * CURVE_HALF_SPAN * s) / (CURVE_POINTS - 1), this.plan),
          s * 4,
        );
      let n = this.curveTex;
      (n.minFilter = n.magFilter = THREE.NearestFilter),
        (n.generateMipmaps = !1),
        (n.needsUpdate = !0),
        (this.shared.uCurve.value = n),
        this.planAt(0, this.mid);
    }
    planAt(e, t = [0, 0, 0, 0]) {
      let n = this.sp(),
        s = (e - n) / CURVE_BAKE_STEPS,
        r = 0,
        a = 0,
        o = 0,
        l = 0;
      for (let c = 0; c < CURVE_BAKE_STEPS; c++) {
        let h = n + (c + 0.5) * s,
          u = this.theta(h),
          f = this.thetaB(h) * s;
        (r += Math.cos(u) * s), (a -= Math.sin(u) * s), (o -= Math.sin(u) * f), (l -= Math.cos(u) * f);
      }
      return (t[0] = n + r), (t[1] = a), (t[2] = o), (t[3] = l), t;
    }
    thetaB(e) {
      let t = e - this.sp();
      return this.shape === 0 ? this.k0 * t * Math.exp(-(t * t) / BULGE_WIDTH_SQ) : 0;
    }
    kappaB(e) {
      let t = e - this.sp(),
        n = (t * t) / BULGE_WIDTH_SQ;
      return this.shape === 0 ? this.k0 * (1 - 2 * n) * Math.exp(-n) : 0;
    }
    stepBulge(e, t) {
      let n = BULGE_SPRING,
        s = this.bulge;
      this.vert && (s.b = s.v = 0);
      let r = this.vert ? 0 : n.REST + n.SPEED * t,
        a = Math.max(1, Math.ceil(e * 120)),
        o = e / a;
      for (let l = 0; l < a; l++) (s.v += (n.K * (r - s.b) - 2 * n.ZETA * Math.sqrt(n.K) * s.v) * o), (s.b += s.v * o);
      (this.shared.uBulge.value = s.b), (this.shared.uDeep.value.x = this.mid[1] + s.b * this.mid[3]);
    }
    sp() {
      return this.shape === 1 ? 0 : RIBBON.SP * this.along;
    }
    theta(e) {
      let t = e - this.sp();
      if (this.shape === 0) {
        let n = (2 * Math.PI) / this.lam;
        return ((this.k0 * (t < 0 ? RIBBON.KL : 1)) / n) * Math.sin(n * t) + RIBBON.SWING;
      }
      return this.shape === 1 ? t / RIBBON.ARC : 0;
    }
    kappa(e) {
      let t = e - this.sp();
      return this.shape === 0
        ? this.k0 * (t < 0 ? RIBBON.KL : 1) * Math.cos(((2 * Math.PI) / this.lam) * t)
        : this.shape === 1
          ? 1 / RIBBON.ARC
          : 0;
    }
    bandAt(e, t, n) {
      let s = this.bulge.b,
        r = this.planAt(e, this.plan),
        a = r[0] + s * r[2],
        o = this.theta(e) + s * this.thetaB(e),
        l = REDUCED ? 0 : this.sc.sv,
        c = this.shared.uDeep.value,
        h = c.x + (r[1] + s * r[3] - c.x) * (1 + c.y * Math.abs(l)),
        u = e / this.along,
        f = 1 + RIBBON.TWIST_EDGE * smoothBetween(1.5, 5, Math.abs(u)),
        d =
          RIBBON.LEAN * (this.kappa(e) + s * this.kappaB(e)) +
          this.twist * l * Math.tanh(u / 1.6) * f +
          this.rest * Math.tanh(u / 2.4),
        m = Math.sin(o),
        g = Math.cos(o),
        p = Math.cos(d),
        v = Math.sin(d),
        _ = t * HOVER_LIFT,
        T = this.vert ? 0 : RIBBON.TILT,
        y = this.vert ? 0 : RIBBON.LIFT,
        b = this.vert && n ? (0.25 * this.wid * this.wid * g * v * p) / Math.max(this.camera.position.z - h, 0.5) : 0,
        w =
          T * e +
          y * Math.abs(l) * Math.pow(clamp(-e / 4, 0, 1), 1.5) +
          this.cw.y * Math.exp(-(((e - this.cw.s) / this.cw.w) ** 2)) -
          b,
        M = this.at;
      (M.x = a), (M.z = h), (M.nx = m), (M.nz = g), (M.c = p), (M.sn = v), (M.n = _), (M.cy = w);
    }
    across(e, t) {
      let { x: n, z: s, nx: r, nz: a, c: o, sn: l, n: c, cy: h } = this.at,
        u = n + r * l * e + r * o * c,
        f = h + o * e - l * c,
        d = s + a * l * e + a * o * c;
      return (t[0] = this.vert ? f : u), (t[1] = this.vert ? -u : f), (t[2] = d), t;
    }
    point(e, t, n, s = !0, r = [0, 0, 0]) {
      return this.bandAt(e, n, s), this.across(t, r);
    }
    toScreen(e) {
      return (
        this.v.set(e[0], e[1], e[2]).project(this.camera),
        (this.scr.x = (this.v.x * 0.5 + 0.5) * this.W),
        (this.scr.y = (0.5 - this.v.y * 0.5) * this.H),
        this.scr
      );
    }
    cardRect(e) {
      let t = this.cards[e],
        n = 1 / 0,
        s = 1 / 0,
        r = -1 / 0,
        a = -1 / 0;
      for (let o of CARD_RECT_SAMPLES.along) {
        this.bandAt(t.s + o * this.len, t.lift, !0);
        for (let l of CARD_RECT_SAMPLES.across) {
          let c = this.toScreen(this.across(l * this.wid, this.pt));
          (n = Math.min(n, c.x)), (r = Math.max(r, c.x)), (s = Math.min(s, c.y)), (a = Math.max(a, c.y));
        }
      }
      return {
        x: n,
        y: s,
        w: r - n,
        h: a - s,
      };
    }
    sOf(e, t) {
      let n = this.loop;
      return ((((e * this.pitch + t + n / 2) % n) + n) % n) - n / 2;
    }
    scrollFor(e) {
      let t = -e * this.pitch;
      return t + Math.round((this.sc.target - t) / this.loop) * this.loop;
    }
    halt() {
      this.glide && (this.sc.target = this.sc.current + this.inst * this.sc.tau), (this.glide = null);
    }
    centreOn(e, t = !1) {
      this.halt(),
        (this.sc.target = this.scrollFor(e)),
        t &&
          ((this.sc.current = this.sc.target),
          (this.sc.vel = 0),
          (this.sc.speed = this.sc.sv = 0),
          (this.intro.t = 1),
          (this.last = performance.now()));
    }
    setVert(e) {
      if (e === this.vert) return;
      this.ready && !REDUCED && ((this.relay = 0), (this.shared.uShow.value = 0));
      let t = (e ? CARD_PITCH_UPRIGHT : CARD_PITCH) / this.pitch;
      (this.vert = e),
        (this.pitch = e ? CARD_PITCH_UPRIGHT : CARD_PITCH),
        (this.len = e ? CARD_HEIGHT : CARD_WIDTH),
        (this.wid = e ? CARD_WIDTH : CARD_HEIGHT);
      let n = this.sc;
      (n.target *= t),
        (n.current *= t),
        (n.vel *= t),
        (this.intro.from *= t),
        (this.flingV *= t),
        (this.glide = null),
        (this.cw.w = this.len * (SITE_CONFIG.cursorWave.size / 50) * 0.6),
        (this.shared.uVert.value = e ? 1 : 0),
        (this.shared.uMatK.value = CARD_PITCH / this.pitch),
        this.relay === 0 && (n.current -= INTRO_RELAY.from * this.pitch),
        this.shared.uEdge.value.set(this.shared.uEdge.value.x, e ? 0.2 : 0, e ? 0.03 : 1),
        this.shared.uFlexK.value.set(1, e ? 0.33 : 1),
        (this.shared.uAlong.value = this.along),
        (this.shared.uDeep.value.y = REDUCED || e ? 0 : RIBBON.DEEPEN),
        this.applyShade();
      for (let s of this.cards) {
        for (let r of [s.mesh, s.mirror, s.pick]) r.geometry = e ? this.geoV : this.geoH;
        s.mirror.material = s.mirrors[e ? 1 : 0];
      }
    }
    resize(e, t) {
      (this.W = e), (this.H = t), (this.still.t = 0);
      let n = e / t,
        s = `${this.vert} ${this.shape}`;
      this.setVert(e < 640 && t > e);
      let r = Math.tan((this.camera.fov * Math.PI) / 360);
      (this.shape = this.vert
        ? BAND_SHAPES.sweep
        : SITE_CONFIG.ribbon.shape === "sweep" && e < 640
          ? 1
          : BAND_SHAPES[SITE_CONFIG.ribbon.shape]),
        this.applyShade();
      let a = this.sc.sv,
        o = this.cw.y;
      (this.sc.sv = 0), (this.cw.y = 0);
      let l = this.point(0, 0, 0, !1),
        c = CARD_HEIGHT / (RIBBON.SIZE * 2 * r),
        h = this.fit;
      if (this.vert) {
        let d = -1 / 0;
        for (let m = -2.6; m <= 2.6; m += 0.1) d = Math.max(d, this.point(m, 0, 0)[2]);
        (h.D = CARD_WIDTH / (0.9 * 2 * r * n) + d), (h.depth0 = h.D - l[2]);
      } else {
        let d = CARD_WIDTH / (1.68 * r * n);
        (h.depth0 = Math.max(c, n < 1.1 ? d : 0)), (h.D = h.depth0 + l[2]);
      }
      let u = this.shape === 0 && !this.vert ? RIBBON.CENTRE : 0.5;
      (h.cx = l[0] - (u - 0.5) * 2 * h.depth0 * r * n),
        (h.cy = this.vert ? l[1] + RIBBON.CY : RIBBON.CY),
        (h.zmin = 1 / 0),
        (h.zmax = -1 / 0);
      for (let d = -this.pitch * 2.5; d <= this.pitch * 2.5; d += 0.1) {
        let m = this.point(d, 0, 0)[2];
        (h.zmin = Math.min(h.zmin, m)), (h.zmax = Math.max(h.zmax, m));
      }
      (!this.fitted || `${this.vert} ${this.shape}` !== s) && this.glideFit(1),
        (this.fitted = !0),
        (this.sc.sv = a),
        (this.cw.y = o);
      let f = SITE_CONFIG.cards.radius / (RIBBON.SIZE * t);
      this.rad.set(f / CARD_ASPECT, f);
      for (let d of this.cards) d.i !== this.fly.card && d.u.uRad.value.copy(this.rad);
      (this.camera.aspect = n), this.camera.updateProjectionMatrix(), this.pickRT.setSize(1, 1);
    }
    glideFit(e) {
      let t = this.fit;
      (this.depth0 += (t.depth0 - this.depth0) * e),
        (this.D += (t.D - this.D) * e),
        (this.cx += (t.cx - this.cx) * e),
        (this.cy += (t.cy - this.cy) * e),
        this.shared.uDepth.value.set(this.D - t.zmax, this.D - t.zmin);
    }
    wheel(e) {
      let t = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      e.deltaMode === 1 ? (t *= 16) : e.deltaMode === 2 && (t *= this.H);
      let n = Math.abs(t),
        s = n > 0 && Math.sign(t) === this.tailSign && n < this.tailMag * 0.98;
      (this.tail = s ? this.tail + 1 : 0),
        (this.tailMag = n),
        (this.tailSign = Math.sign(t)),
        s || (this.tailTaken = !1),
        !this.tailTaken &&
          ((this.quiet = 0),
          this.halt(),
          (this.sc.target -= t * 0.0042),
          (this.intro.t = 1),
          (this.last = performance.now()));
    }
    down(e) {
      let t = e.timeStamp,
        n = e.pointerType === "touch",
        s = Math.abs(this.sc.vel) > this.pitch * 0.6;
      (this.glide = null),
        (this.flingV = 0),
        (this.sc.target = this.sc.current),
        n &&
          (Object.assign(this.pointer, {
            x: e.clientX,
            y: e.clientY,
            inside: !0,
          }),
          Object.assign(this.pointerMove, {
            x: e.clientX,
            y: e.clientY,
            v: 0,
          })),
        (this.drag = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          t: t,
          t0: t,
          moved: 0,
          vx: 0,
          touch: n,
          caught: s,
          carry: s ? this.inst : 0,
        }),
        (this.quiet = 0),
        (this.trail.length = 0),
        this.trail.push(t, this.sc.target);
    }
    drive(e) {
      (this.sc.target += e), (this.quiet = 0);
    }
    move(e) {
      this.pointer.inside ||
        Object.assign(this.pointerMove, {
          x: e.clientX,
          y: e.clientY,
          v: 0,
        }),
        (this.pointer.x = e.clientX),
        (this.pointer.y = e.clientY),
        (this.pointer.inside = !0);
      let t = this.drag;
      if (!t || t.id !== e.pointerId) return;
      let n = e.clientX - t.x,
        s = e.clientY - t.y,
        r = e.timeStamp;
      t.moved += Math.abs(n) + Math.abs(s);
      let a = (2 * this.depth0 * Math.tan((this.camera.fov * Math.PI) / 360)) / this.H,
        o = (this.vert ? s : Math.abs(n) >= Math.abs(s) || !COARSE ? n : s) * a * SITE_CONFIG.motion.dragSpeed;
      (this.sc.target += o), (this.quiet = 0);
      let l = Math.max(1, r - t.t) / 1e3;
      if (t.carry && o) {
        if (
          r - t.t0 < FLICK_BOOST.within &&
          o * t.carry > 0 &&
          Math.abs(o / l) > FLICK_BOOST.quick * Math.abs(t.carry)
        ) {
          let c = t.carry * FLICK_BOOST.tau;
          this.sc.target += c;
          for (let h = 1; h < this.trail.length; h += 2) this.trail[h] += c;
        }
        t.carry = 0;
      }
      if (((t.vx += (o / l - t.vx) * Math.min(1, l / 0.05)), t.touch)) {
        let c = this.trail;
        for (c.push(r, this.sc.target); c.length > 4 && r - c[2] > 100; ) c.splice(0, 2);
      }
      (t.x = e.clientX), (t.y = e.clientY), (t.t = r), (this.intro.t = 1), (this.last = performance.now());
    }
    up(e) {
      let t = this.drag;
      if (!t || t.id !== e.pointerId) return -1;
      if (((this.drag = null), t.moved > 8)) {
        let n = e.timeStamp,
          s = this.trail;
        return (
          t.touch
            ? s.length >= 4 &&
              n - s[s.length - 2] < 80 &&
              this.throw((s[s.length - 1] - s[1]) / Math.max(0.016, (s[s.length - 2] - s[0]) / 1e3))
            : n - t.t < 80 && (this.flingV = t.vx),
          -1
        );
      }
      return t.caught
        ? -1
        : (e.pointerType === "mouse" || t.touch) && !this.syncPick && this.hovered >= 0
          ? this.hovered
          : this.syncPick
            ? this.pick(e.clientX, e.clientY)
            : this.pickOutline(e.clientX, e.clientY, t.touch ? 2.2 : 4);
    }
    leave() {
      this.pointer.inside = !1;
    }
    landing(e, t, n, s) {
      let r = REDUCED ? 0 : Math.sign(n) * Math.min(GLIDE_LANDING.k * Math.abs(n), GLIDE_LANDING.max * this.pitch);
      return {
        from: e,
        to: t,
        T: (3 * (t - e)) / (n + 2 * r),
        t: 0,
        v0: n,
        v1: r,
        soft: s,
      };
    }
    throw(e) {
      if ((this.inst * e > 0 && (e = this.inst), !e)) return;
      let t = this.sc.current,
        n = this.pitch,
        s = Math.round((t + clamp(e * 0.68, -8 * n, 8 * n)) / n) * n;
      for (; (s - t) * e <= 0 || this.landing(t, s, e, !1).T < GLIDE_LIMITS.min; ) s += Math.sign(e) * n;
      let r = this.landing(t, s, e, !1);
      r.T > GLIDE_LIMITS.ahead || (this.glide = r);
    }
    settle() {
      let e = this.sc,
        t = this.pitch,
        n = e.current,
        s = this.inst,
        r = Math.round(e.target / t) * t;
      if (Math.abs(s) > GLIDE_LIMITS.on * t) {
        let l = (s > 0 ? Math.ceil(n / t + 1e-6) : Math.floor(n / t - 1e-6)) * t;
        for (; this.landing(n, l, s, !0).T < GLIDE_LIMITS.min; ) l += Math.sign(s) * t;
        let c = this.landing(n, l, s, !0);
        if (c.T <= GLIDE_LIMITS.ahead) return void (this.glide = c);
      }
      let a = r - n;
      if (Math.abs(a) < t * 0.002 && Math.abs(s) < GLIDE_LIMITS.still) {
        e.target = e.current = r;
        return;
      }
      let o =
        a * s > 0
          ? clamp((3 * a) / s, GLIDE_LIMITS.min, GLIDE_LIMITS.max)
          : clamp(GLIDE_LIMITS.back + (GLIDE_LIMITS.backK * Math.abs(a)) / t, GLIDE_LIMITS.min, GLIDE_LIMITS.max);
      this.glide = {
        from: n,
        to: r,
        T: o,
        t: 0,
        v0: s,
        v1: 0,
        soft: !0,
      };
    }
    pickDraw(e, t) {
      let n = this.renderer.getRenderTarget(),
        s = this.camera;
      s.setViewOffset(this.W, this.H, clamp(Math.round(e), 0, this.W - 1), clamp(Math.round(t), 0, this.H - 1), 1, 1),
        this.renderer.setRenderTarget(this.pickRT),
        this.renderer.setClearColor(0, 0),
        this.renderer.clear(),
        this.renderer.render(this.pickScene, s),
        s.clearViewOffset(),
        this.renderer.setRenderTarget(n);
    }
    pickRead(e) {
      return e[0] !== 0 && this.hoverUv.set(e[1] / 255, e[2] / 255), e[0] === 0 ? -1 : e[0] - 1;
    }
    warmPick() {
      this.pickDraw(0, 0),
        !this.syncPick &&
          this.renderer.readRenderTargetPixelsAsync(this.pickRT, 0, 0, 1, 1, new Uint8Array(4)).catch(this.pickFailed);
    }
    pick(e, t) {
      return (
        this.pickDraw(e, t),
        this.renderer.readRenderTargetPixels(this.pickRT, 0, 0, 1, 1, this.pickBuf),
        this.pickRead(this.pickBuf)
      );
    }
    pickOutline(e, t, n = 2.2) {
      let s = -1,
        r = 1 / 0;
      for (let a of this.cards) {
        if (!a.mesh.visible || Math.abs(a.s) > n * this.pitch) continue;
        let o = this.cardRect(a.i);
        if (e < o.x || e > o.x + o.w || t < o.y || t > o.y + o.h) continue;
        let l = Math.hypot(e - o.x - o.w / 2, t - o.y - o.h / 2);
        l >= r ||
          ((r = l), (s = a.i), this.hoverUv.set((e - o.x) / Math.max(o.w, 1), 1 - (t - o.y) / Math.max(o.h, 1)));
      }
      return s;
    }
    pickAsync(e, t) {
      if (this.syncPick) return void (this.hovered = this.pick(e, t));
      this.picking ||
        ((this.picking = !0),
        this.pickDraw(e, t),
        this.renderer
          .readRenderTargetPixelsAsync(this.pickRT, 0, 0, 1, 1, this.readBuf)
          .then(this.picked)
          .catch(this.pickFailed)
          .finally(this.pickDone));
    }
    update(e, t) {
      let n = this.sc,
        s = n.current;
      if (
        ((this.shared.uTime.value = t),
        this.shared.uSh0.value.set(this.sp(), (2 * Math.PI) / this.lam, this.k0, RIBBON.KL),
        this.shared.uSh1.value.set(this.shape, RIBBON.ARC, RIBBON.SWING, this.vert ? 0 : RIBBON.TILT),
        this.shared.uSh2.value.set(RIBBON.LEAN, this.twist, this.vert ? 0 : RIBBON.LIFT, this.rest),
        this.bakeCurve(),
        this.relay < INTRO_RELAY.T)
      ) {
        this.relay += e;
        let C = Math.min(1, Math.max(0, (this.relay - INTRO_RELAY.hide) / (INTRO_RELAY.T - INTRO_RELAY.hide)));
        this.shared.uShow.value = C * C * (3 - 2 * C);
      }
      this.ready &&
        !this.hold &&
        this.intro.t < 1 &&
        ((this.intro.t = Math.min(1, this.intro.t + e / 2.6)),
        (n.target = this.intro.from * (1 - easeOutExpo(this.intro.t)))),
        !this.drag &&
          Math.abs(this.flingV) > 0.01 &&
          ((n.target += this.flingV * e),
          (this.flingV *= Math.exp((-e * 280) / Math.max(SITE_CONFIG.motion.glide, 5))));
      let r = SITE_CONFIG.motion.autoplay;
      r > 0 &&
        this.input &&
        this.intro.t >= 1 &&
        !this.drag &&
        this.hovered < 0 &&
        !this.focused &&
        performance.now() - this.last > 3e3 &&
        (n.target -= ((r * 2 * this.depth0 * Math.tan((this.camera.fov * Math.PI) / 360)) / this.H) * e),
        this.input || (this.glide = null),
        (this.quiet += e);
      let a = this.tail >= GLIDE_LIMITS.tail && this.quiet < GLIDE_LIMITS.idle;
      if (
        !this.drag &&
        !this.glide &&
        this.intro.t >= 1 &&
        this.input &&
        r <= 0 &&
        (this.quiet > GLIDE_LIMITS.idle || a) &&
        Math.abs(n.vel) < GLIDE_LIMITS.vmax
      ) {
        let C = this.pitch;
        Math.abs(n.target - Math.round(n.target / C) * C) > C * 0.002 && (this.settle(), a && (this.tailTaken = !0));
      }
      let o = this.glide;
      if (o) {
        o.t += e;
        let C = Math.min(1, o.t / o.T);
        if (C < 1)
          n.target = n.current = o.v1
            ? o.from + o.T * (o.v1 * C + ((o.v0 - o.v1) * (1 - (1 - C) ** 3)) / 3)
            : o.from + (o.to - o.from) * C * C * (3 - 2 * C) + o.v0 * o.T * C * (1 - C) * (1 - C);
        else {
          let G = o.t - o.T,
            $ = GLIDE_LANDING.w * Math.sqrt(1 - GLIDE_LANDING.z * GLIDE_LANDING.z),
            ae = Math.exp(-GLIDE_LANDING.z * GLIDE_LANDING.w * G);
          (n.target = n.current = o.to + (o.v1 / $) * ae * Math.sin($ * G)),
            (!o.v1 || ae < GLIDE_LANDING.end) && ((n.target = n.current = o.to), (this.glide = null));
        }
        o.soft || (this.last = performance.now());
      }
      let l = !!o?.soft && o.t < o.T,
        c = n.target - n.current,
        h = Math.abs(c);
      if (
        ((n.tau = this.drag ? (this.drag.touch ? FLICK_BOOST.tau : 0.08) : n.tau + (0.32 - n.tau) * damp(3, e)), h > 0)
      ) {
        let C = Math.max(h * (1 - Math.exp(-e / n.tau)), 0.25 * e);
        n.current += Math.sign(c) * Math.min(h, C);
      }
      let u = (n.current - s) / Math.max(e, 1e-4);
      (this.inst = u), (n.vel += (u - n.vel) * damp(1 / 0.12, e));
      let f = REDUCED ? 0 : Math.tanh(n.vel / this.along / (this.vert ? 6 : 9)) * (this.intro.t < 1 ? 0.6 : 1);
      l && f * n.sv < 0 && (f = 0),
        (n.sv += (f - n.sv) * damp(Math.abs(f) > Math.abs(n.sv) ? 4 : 2.2, e)),
        this.forceSpeed !== null && (n.sv = this.forceSpeed),
        (n.speed = Math.abs(n.sv)),
        (this.shared.uSv.value = REDUCED ? 0 : n.sv),
        this.stepBulge(REDUCED ? 0 : e, REDUCED ? 0 : n.speed);
      let d = this.pointerMove,
        m = e > 0 ? Math.hypot(this.pointer.x - d.x, this.pointer.y - d.y) / Math.max(this.H, 1) / e : 0;
      (d.x = this.pointer.x), (d.y = this.pointer.y), (d.v += (m - d.v) * damp(10, e));
      let g = this.hoverUv,
        p = this.vert ? -(g.y - 0.5) * CARD_HEIGHT : (g.x - 0.5) * CARD_WIDTH,
        v = (this.vert ? g.x : g.y) * 2 - 1;
      REDUCED ||
        (this.hovered >= 0 &&
          this.fly.card < 0 &&
          this.flex.touch(this.hovered * CARD_PITCH + p * this.shared.uMatK.value, d.v, v),
        this.flex.step(e, n.sv));
      let _ = this.cw,
        T = SITE_CONFIG.cursorWave;
      if (this.hovered >= 0 && !REDUCED) {
        let G = this.cards[this.hovered].s + p;
        _.s += (G - _.s) * damp((6 * T.speed) / 50, e);
        let $ = this.toScreen(this.point(_.s, 0, 0, !0, this.pt)),
          ae = this.vert
            ? (this.pointer.x - $.x) / (0.42 * this.W)
            : ($.y - this.pointer.y) / ((RIBBON.SIZE * this.H) / 2);
        _.ty = clamp(ae, -1, 1) * 0.012 * T.strength * (this.vert ? 0.35 : 1);
      } else _.ty = 0;
      (_.y += (_.ty - _.y) * damp((3 * T.speed) / 50, e)),
        this.shared.uCW.value.set(_.s, _.y, _.w),
        this.glideFit(damp(9, e));
      let y = this.D * (1 - 0.3 * this.fly.dolly),
        b = this.cy + 0.06 * this.fly.dolly;
      this.camera.position.set(this.cx, b, y), this.camera.lookAt(this.cx, b, 0), this.camera.updateMatrixWorld();
      let w = 1 / 0,
        M = this.fly,
        x = M.card >= 0 ? this.sOf(M.card, n.current) : 0,
        E = this.spread,
        R = this.hovered,
        I = R >= 0 && M.card < 0 && !REDUCED ? 1 : 0;
      if (R >= 0) {
        let C = this.sOf(R, n.current);
        E.s = E.k < 0.02 ? C : E.s + (C - E.s) * damp(12, e);
      }
      E.k += (I - E.k) * damp(I ? 7 : 4.5, e);
      for (let C of this.cards) {
        let G = this.sOf(C.i, n.current);
        if (E.k > 0.001) {
          let ge = G - E.s,
            Ie = Math.abs(ge) / this.pitch;
          G += Math.sign(ge) * SPREAD_PUSH * E.k * Math.min(1, Ie * 1.5);
        }
        let $ = 0;
        M.card >= 0 &&
          (($ = clamp((G - x) / this.pitch, -1, 1)), (G += $ * M.push - $ * ($ < 0 ? M.peekL : M.peekR) * PEEK_PULL)),
          (C.s = G),
          setUniformIfChanged(C.u.uS, G);
        let ae = C.i === M.card,
          le = this.row.on > 5e-4,
          He = le ? this.row.pos : M.card,
          Ye = Math.abs(((((C.i - He) % CARD_COUNT) + CARD_COUNT + CARD_COUNT / 2) % CARD_COUNT) - CARD_COUNT / 2),
          ot = M.card >= 0 && M.e >= 1 && !ae && Ye > (le ? 2.2 : 1.5);
        (C.mesh.visible = (Math.abs(G) < (this.vert ? 4.6 : 7.5) || ae) && !ot),
          (C.mirror.visible =
            C.mesh.visible && (this.vert ? this.shared.uShadow.value > 0.004 : SITE_CONFIG.floor > 0)),
          (C.mesh.renderOrder = ae && M.e > 0 ? 10 : -Math.abs(G)),
          (C.full.depthTest = C.paper.depthTest = !(this.vert && ae && M.e > 0)),
          (C.pick.visible = C.mesh.visible),
          Math.abs(G) < w && ((w = Math.abs(G)), (this.active = C.i)),
          setUniformIfChanged(C.u.uFly, ae ? M.e : 0),
          setUniformIfChanged(C.u.uAlpha, 1),
          setUniformIfChanged(C.u.uWhite, ae ? M.white : this.measureWhite),
          setUniformIfChanged(C.u.uSqueeze, ae ? M.squeeze : 0),
          setUniformIfChanged(C.u.uStretch, 0),
          setUniformIfChanged(C.u.uWob, ae ? M.wob : 0);
        let J = $ < 0 ? M.peekL : M.peekR;
        setUniformIfChanged(C.u.uDim, ae ? 0 : M.dim * (1 - 0.4 * J * Math.abs($))),
          ae && C.u.uRect.value.fromArray(M.rect);
        let Q = this.row;
        if ((C.u.uArc.value.set(0, 0), Q.on > 5e-4 && M.card >= 0)) {
          let ge = ((((C.i - Q.pos) % CARD_COUNT) + CARD_COUNT + CARD_COUNT / 2) % CARD_COUNT) - CARD_COUNT / 2;
          if (Math.abs(ge) < 2.2) {
            let Ie = Math.min(1, Math.abs(ge)),
              Ce = 1 - Ie,
              lt = this.vert ? (this.shared.uClose.value > 0.5 ? Q.on : 1 - (1 - Q.on) ** 2) : Q.on,
              fn = lt + (M.e - lt) * Ce;
            setUniformIfChanged(C.u.uFly, fn),
              this.vert &&
                C.u.uArc.value.set(
                  Math.sign(ge) * UPRIGHT_ARC_SWING[0] * Ie,
                  -Math.sign(ge) * UPRIGHT_ARC_SWING[1] * Ie,
                ),
              setUniformIfChanged(C.u.uWhite, M.white),
              setUniformIfChanged(C.u.uStretch, Q.stretch),
              setUniformIfChanged(C.u.uSqueeze, M.squeeze),
              setUniformIfChanged(C.u.uWob, M.wob),
              setUniformIfChanged(C.u.uDim, 0);
            let ht = this.rowDx(ge);
            C.u.uRect.value.set(M.rect[0] + ht, M.rect[1], M.rect[2] + ht, M.rect[3]);
            let Tt = Q.radPx / Math.max(Q.box[0], 1),
              Xt = Q.radPx / Math.max(Q.box[1], 1);
            C.u.uRad.value.set(this.rad.x + (Tt - this.rad.x) * fn, this.rad.y + (Xt - this.rad.y) * fn),
              (C.mesh.visible = !0),
              (C.mirror.visible = SITE_CONFIG.floor > 0 && !this.vert),
              (C.mesh.renderOrder = 10 - Math.abs(ge));
          } else ae || C.u.uRad.value.copy(this.rad);
        } else ae || C.u.uRad.value.copy(this.rad);
      }
      let L = COARSE && !!this.drag?.touch && !this.syncPick,
        D = this.still;
      D.x !== this.pointer.x || D.y !== this.pointer.y || Math.abs(D.s - n.current) > 1e-4 || this.appear < 1
        ? Object.assign(D, {
            x: this.pointer.x,
            y: this.pointer.y,
            s: n.current,
            t: 0,
          })
        : (D.t += e),
        this.input && (L || (!COARSE && !this.drag)) && this.pointer.inside && Math.abs(n.vel) < (L ? 6 : 3)
          ? L
            ? this.frameNo++ % 3 === 0 && (this.hovered = this.pickOutline(this.pointer.x, this.pointer.y))
            : D.t < PICK_POLL_SECONDS && this.frameNo++ % 2 === 0 && this.pickAsync(this.pointer.x, this.pointer.y)
          : ((this.hovered = -1), (D.t = 0));
      let F = this.hovered,
        N = this.input && M.card < 0 ? 0.5 * (1 - n.speed) : 0,
        B = F >= 0 && !REDUCED ? -(this.hoverUv.x - 0.5) * 2 : 0,
        H = F >= 0 && !REDUCED ? -(this.hoverUv.y - 0.5) * 2 : 0;
      for (let C of this.cards) {
        let G = clamp(this.appear * 1.9 - Math.min(Math.abs(C.s) / this.pitch, 4) * 0.22, 0, 1);
        setUniformIfChanged(C.u.uIn, this.appear >= 1 ? 1 : 1 - Math.pow(1 - G, 3));
      }
      let Z = 0;
      for (let C of this.cards) {
        let G = C.i === F ? 1 : C.i === this.active ? N : 0;
        (C.lift += (G - C.lift) * damp(7, e)),
          (Z = Math.max(Z, Math.abs(G - C.lift))),
          setUniformIfChanged(C.u.uLift, C.lift),
          setUniformIfChanged(
            C.u.uFrost,
            Math.min(1, Math.max(0, (Math.abs(C.s) / this.pitch - 0.35) / 0.6)) * (1 - 0.5 * C.lift),
          );
        let $ = clamp(1 - (Math.abs(C.s) / this.pitch - 0.15) / 0.4, 0, 1);
        setUniformIfChanged(C.u.uAct, $ * $ * (3 - 2 * $));
        let ae = SITE_CONFIG.linkIcon.show,
          le =
            M.card < 0 &&
            (ae === "always" || (ae === "auto" && (COARSE ? C.i === this.active && n.speed < 0.05 : C.i === F)));
        if (
          ((C.icon += ((le ? 1 : 0) - C.icon) * damp(le ? 9 : 12, e)),
          (Z = Math.max(Z, Math.abs((le ? 1 : 0) - C.icon))),
          setUniformIfChanged(C.u.uIcon, REDUCED ? (le ? 1 : 0) : C.icon),
          !REDUCED)
        ) {
          let ot = 1.085 - ((0.03 * SITE_CONFIG.hover.zoom) / 50) * C.lift + 0.012 * Math.sin(t * 0.33 + C.i * 1.7),
            J = ((1 - 1 / ot) / 2) * 0.9;
          setUniformIfChanged(C.u.uZoom, ot),
            setUniformIfChanged(C.u.uPar, clamp(-clamp(C.s / (this.pitch * 2.5), -1, 1) * 0.028, -J, J));
        }
        let He = C.i === F;
        (C.tilt.x += ((He ? B : 0) - C.tilt.x) * damp(He ? 6 : 4, e)),
          (C.tilt.y += ((He ? H : 0) - C.tilt.y) * damp(He ? 6 : 4, e)),
          (Z = Math.max(Z, Math.abs((He ? B : 0) - C.tilt.x), Math.abs((He ? H : 0) - C.tilt.y))),
          C.u.uTilt.value.copy(C.tilt).multiplyScalar(1 - (C.i === M.card ? M.e : 0));
      }
      this.easing = Z > 0.002;
    }
    pushFor(e) {
      let t = this.camera,
        n = t.position.clone(),
        s = t.quaternion.clone();
      t.position.set(this.cx, this.cy + 0.06, this.D * 0.7),
        t.lookAt(this.cx, this.cy + 0.06, 0),
        t.updateMatrixWorld();
      let r = this.sc.speed,
        a = this.sc.sv;
      this.sc.speed = this.sc.sv = 0;
      let o = 0,
        l = this.pitch * (this.vert ? 6 : 3);
      for (let c = 0; c < 26; c++) {
        let h = (o + l) / 2,
          u = this.toScreen(this.point(-(this.pitch + h) + this.len / 2, 0, 0, !0, this.pt));
        (this.vert ? u.y > e.y - 8 : u.x > Math.max(6, e.x - 8)) ? (o = h) : (l = h);
      }
      return (
        (this.sc.speed = r),
        (this.sc.sv = a),
        t.position.copy(n),
        t.quaternion.copy(s),
        t.updateMatrixWorld(),
        (o + l) / 2
      );
    }
    rowDx(e) {
      let t = this.fly,
        n = this.row,
        s = e < -0.5 ? t.peekL : e > 0.5 ? t.peekR : 0,
        r = Math.max(0, -t.squeeze) * 2 * 0.014 * (t.rect[2] - t.rect[0]) * Math.min(1, Math.abs(e));
      return e * n.pitch - Math.sign(e) * s * ((2 * n.peekPx) / this.W) + Math.sign(e) * r;
    }
    setFlyRadius(e, t, n, s, r) {
      let a = r / Math.max(n, 1),
        o = r / Math.max(s, 1);
      this.cards[e].u.uRad.value.set(this.rad.x + (a - this.rad.x) * t, this.rad.y + (o - this.rad.y) * t);
    }
    warm(e) {
      let t = this.cards.map((n) => [n.mesh.visible, n.u.uIn.value]);
      for (let n of this.cards) (n.mesh.visible = !0), (n.u.uIn.value = 1);
      this.render(e, !0),
        this.render(e),
        this.cards.forEach((n, s) => {
          (n.mesh.visible = t[s][0]), (n.u.uIn.value = t[s][1]);
        });
    }
    render(e, t = !1) {
      for (let n of this.cards) n.mesh.material = t || Math.fround(n.u.uWhite.value) >= 1 ? n.paper : n.full;
      (this.shared.uEdge.value.x = e ? e.height : this.renderer.getDrawingBufferSize(this.v2).y),
        this.renderer.setRenderTarget(e),
        this.renderer.setClearColor(this.bg, 1),
        this.renderer.clear(),
        this.renderer.render(this.scene, this.camera);
    }
  };
/**
 * PART 2. Sound engine: constants for music/UI sounds and per-language voices, sample generators, SoundEngine class (music with dim/far space, tones, hiss, ticks, wind, lamp, tongue, portal, note, form sounds, offline bake). Then the portal (black-hole) pass: fullscreen vertex shader, horizon SDF helper, portal fragment shader (lensing, stars, neon ring, SHUT variant), tints, default state, and PortalPass class that sets its uniforms and renders.
 */
var SOUND_STORAGE_KEY = "holm-music",
  MUSIC_URL = "music/forest.mp3",
  MUSIC_VOLUME = 0.14,
  MUSIC_FADE_IN_SECONDS = 1.1,
  MUSIC_FIRST_FADE_IN_SECONDS = 0.28,
  MUSIC_FADE_OUT_SECONDS = 0.9,
  MUSIC_PAUSE_DELAY = 2.4,
  NOTE_SCALE_STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24],
  NOTE_ROOT_HZ = 392,
  MOUTH_GAIN = 0.085,
  TICK_BASE_HZ = 480,
  TICK_BASE_GAIN = 0.045,
  PORTAL_SOUND_VARIANTS = [
    [3, !0, "full"],
    [1.4, !1, "full"],
    [1.2, !0, "cold"],
    [1.2, !0, "pink"],
    [1, !1, "cold"],
    [1, !1, "pink"],
  ],
  TONGUE_VOICES = {
    en: {
      root: 392,
      notes: [0, 4, 7, 11, 14, 18],
      vowels: [
        [300, 2300],
        [730, 1100],
      ],
    },
    ru: {
      root: 293.66,
      notes: [15, 14, 10, 7, 3, 0],
      vowels: [
        [500, 900],
        [730, 1100],
      ],
    },
    he: {
      root: 329.63,
      notes: [0, 1, 4, 7, 8, 12],
      vowels: [
        [530, 1850],
        [730, 1100],
      ],
    },
  },
  SOUND_SAMPLE_RATE = 48e3;
function makeSoundSamples(i = SOUND_SAMPLE_RATE) {
  let e = Math.round(i * 3.6),
    t = [new Float32Array(e), new Float32Array(e)];
  for (let a of t) {
    let o = 0;
    for (let l = Math.round(i * 0.03); l < e; l++) {
      let c = l / i;
      (o += (Math.random() * 2 - 1 - o) * (0.22 - 0.17 * (l / e))),
        (a[l] = o * Math.min(1, c / 0.16) * Math.exp(-c * 1.25));
    }
  }
  let n = Math.round(i * 2.2),
    s = [new Float32Array(n), new Float32Array(n)];
  for (let a of s) {
    let o = 0;
    for (let l = 0; l < n; l++) {
      let c = l / n;
      (o += (Math.random() * 2 - 1 - o) * (0.55 - 0.47 * c)), (a[l] = o * Math.pow(1 - c, 3));
    }
  }
  let r = new Float32Array(i * 2);
  for (let a = 0; a < r.length; a++) r[a] = Math.random() * 2 - 1;
  return {
    room: s,
    noise: r,
    space: t,
    rate: i,
  };
}
function trimSilentTail(i, e) {
  let t = 0;
  for (let s = 0; s < e.numberOfChannels; s++) {
    let r = e.getChannelData(s),
      a = r.length - 1;
    for (; a > t && Math.abs(r[a]) < 1e-4; ) a--;
    t = Math.max(t, a + 1);
  }
  if (t >= e.length - 1) return e;
  let n = i.createBuffer(e.numberOfChannels, Math.max(1, t), e.sampleRate);
  for (let s = 0; s < e.numberOfChannels; s++) n.copyToChannel(e.getChannelData(s).subarray(0, t), s);
  return n;
}
var SoundEngine = class {
  constructor() {
    this.on = !1;
    this.samples = null;
    this.c = null;
    this.lastTick = 0;
    this.lastHover = 0;
    this.music = null;
    this.away = !1;
    this.wired = !1;
    this.unwire = 0;
    this.heard = !1;
    this.woke = -1e9;
    this.firstAt = -1;
    this.hush = 0;
    this.live = null;
    this.onStart = () => {};
    this.onWoke = () => {};
    this.baking = null;
    this.benched = !1;
    this.ducked = !1;
    this.roomOff = 0;
    this.baked = new Map();
    this.bus = null;
    try {
      this.on = localStorage.getItem(SOUND_STORAGE_KEY) !== "off";
    } catch {}
    this.session(),
      (this.wake = (e) => {
        if (e.type === "pointerdown" && e.pointerType !== "mouse") return;
        let t = (!this.heard || (this.on && !!this.music?.el.paused)) && !document.hidden;
        t && this.onStart(), this.ensure(), this.live?.state !== "running" && (this.woke = performance.now());
        let n = performance.now();
        this.resume();
        let s = performance.now();
        (this.heard = !0),
          this.on && this.music?.el.paused && !document.hidden && this.tune(),
          t && this.onWoke(s - n, performance.now() - s);
      }),
      document.addEventListener("visibilitychange", () => {
        this.c && (this.resume(), this.tune());
      });
  }
  listen() {
    for (let e of ["pointerdown", "pointerup", "touchend", "click"])
      window.addEventListener(e, this.wake, {
        passive: !0,
        capture: !0,
      });
    window.addEventListener("keydown", this.wake, {
      capture: !0,
    });
  }
  prepare() {
    return (
      this.baking ??
      (this.baking = (async () => {
        this.samples ?? (this.samples = makeSoundSamples()),
          await new Promise((e) => requestAnimationFrame(e)),
          this.ensure(),
          await new Promise((e) => requestAnimationFrame(e)),
          await this.bake();
      })())
    );
  }
  resume() {
    let e = this.live;
    e && e.state !== "running" && !document.hidden && e.resume().catch(() => {});
  }
  session() {
    let e = navigator.audioSession;
    e && (e.type = this.on ? "playback" : "ambient");
  }
  get playing() {
    let e = this.music?.el;
    return !!e && this.on && !e.paused && !document.hidden;
  }
  benchOff(e) {
    e !== this.benched &&
      ((this.benched = e), e ? (this.music?.el.pause(), this.live?.suspend()) : (this.resume(), this.tune()));
  }
  space(e) {
    this.away !== e && ((this.away = e), this.distance(e ? 0.5 : 0.35));
  }
  distance(e) {
    let t = this.music;
    if (!t || !this.c) return;
    let n = this.c.ac.currentTime,
      s = this.away;
    clearTimeout(this.unwire), s && !this.wired && (t.far.connect(t.space), (this.wired = !0));
    for (let [r, a] of [
      [t.dim.frequency, s ? 620 : 2e4],
      [t.near.gain, s ? 0.38 : 1],
      [t.far.gain, s ? 1.15 : 0],
    ])
      r.cancelScheduledValues(n), r.setValueAtTime(r.value, n), e ? r.setTargetAtTime(a, n, e) : r.setValueAtTime(a, n);
    !s &&
      this.wired &&
      (this.unwire = window.setTimeout(
        () => {
          this.away || !this.wired || (t.far.disconnect(t.space), (this.wired = !1));
        },
        (e * 7 + 3.8) * 1e3,
      ));
  }
  duck(e) {
    (this.ducked = e), this.tune();
  }
  set(e) {
    this.on = e;
    try {
      localStorage.setItem(SOUND_STORAGE_KEY, e ? "on" : "off");
    } catch {}
    this.session(), this.ensure(), this.resume(), this.tune();
  }
  tune() {
    let e = this.c,
      t = this.music;
    if (!e || !t) return;
    clearTimeout(this.hush);
    let n = e.ac.currentTime,
      s = this.on && this.heard && !document.hidden && !this.ducked,
      r = !t.el.paused && t.el.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA;
    for (let { gain: a } of t.gains)
      a.cancelScheduledValues(n),
        a.setValueAtTime(a.value, n),
        s
          ? r &&
            a.setTargetAtTime(
              Math.sqrt(MUSIC_VOLUME),
              n,
              this.firstAt < 0 || n - this.firstAt < 1.5 ? MUSIC_FIRST_FADE_IN_SECONDS : MUSIC_FADE_IN_SECONDS,
            )
          : a.setTargetAtTime(0, n, MUSIC_FADE_OUT_SECONDS);
    if ((s && r && this.firstAt < 0 && (this.firstAt = n), s)) {
      t.el.paused && t.el.play().catch(() => {});
      return;
    }
    this.hush = window.setTimeout(() => {
      t.el.pause(), document.hidden && this.live?.suspend();
    }, MUSIC_PAUSE_DELAY * 1e3);
  }
  ensure() {
    if (this.c) return this.c;
    let e = window.AudioContext || window.webkitAudioContext;
    if (!e) return null;
    let t;
    try {
      t = new e({
        latencyHint: "interactive",
        sampleRate: SOUND_SAMPLE_RATE,
      });
    } catch {
      t = new e({
        latencyHint: "interactive",
      });
    }
    t.addEventListener("statechange", () => t.state === "running" && this.tune());
    let n = t.createDynamicsCompressor();
    (n.threshold.value = -14),
      (n.knee.value = 8),
      (n.ratio.value = 6),
      (n.attack.value = 0.003),
      (n.release.value = 0.2);
    let s = t.createGain();
    (s.gain.value = 0.75), n.connect(s).connect(t.destination);
    let r = t.createGain();
    r.connect(n);
    let a = this.samples?.rate === t.sampleRate ? this.samples : makeSoundSamples(t.sampleRate),
      o = t.createBuffer(2, a.room[0].length, a.rate);
    o.copyToChannel(a.room[0], 0), o.copyToChannel(a.room[1], 1);
    let l = t.createConvolver();
    l.buffer = o;
    let c = t.createGain();
    (c.gain.value = 0.34), c.connect(l);
    let h = t.createBuffer(1, a.noise.length, a.rate);
    h.copyToChannel(a.noise, 0),
      (this.c = {
        ac: t,
        dry: r,
        wet: c,
        verb: l,
        lim: n,
        heard: !1,
        noise: h,
      }),
      (this.live = t),
      (this.bus = t.createGain()),
      this.bus.connect(n);
    let u = new Audio();
    (u.preload = "none"), (u.loop = !0), (u.src = MUSIC_URL), u.addEventListener("playing", () => this.tune());
    let f = [t.createGain(), t.createGain()];
    for (let _ of f) _.gain.value = 0;
    let d = t.createBiquadFilter();
    (d.type = "lowpass"), (d.frequency.value = 2e4), (d.Q.value = 0.5);
    let m = t.createGain(),
      g = t.createGain();
    g.gain.value = 0;
    let p = t.createConvolver(),
      v = t.createBuffer(2, a.space[0].length, a.rate);
    return (
      v.copyToChannel(a.space[0], 0),
      v.copyToChannel(a.space[1], 1),
      (p.buffer = v),
      t.createMediaElementSource(u).connect(f[0]).connect(f[1]).connect(d),
      d.connect(m).connect(s),
      d.connect(g),
      p.connect(s),
      (this.music = {
        el: u,
        gains: f,
        dim: d,
        near: m,
        far: g,
        space: p,
      }),
      this.distance(0),
      this.c
    );
  }
  ready() {
    let e = this.c;
    return e && (e.ac.state === "running" || (performance.now() - this.woke < 500 && !document.hidden)) ? e : null;
  }
  ahead() {
    this.music && this.on && (this.music.el.preload = "auto");
  }
  voice(e, t = 0.3, n = 0) {
    let s = e.ac.createGain(),
      r = s;
    if (n && e.ac.createStereoPanner) {
      let a = e.ac.createStereoPanner();
      (a.pan.value = Math.max(-1, Math.min(1, n))), s.connect(a), (r = a);
    }
    if ((r.connect(e.dry), t > 0)) {
      let a = e.ac.createGain();
      (a.gain.value = t), r.connect(a).connect(e.wet), this.room(e);
    }
    return s;
  }
  room(e) {
    e.baked ||
      (e.heard || e.verb.connect(e.lim),
      (e.heard = !0),
      clearTimeout(this.roomOff),
      (this.roomOff = window.setTimeout(() => {
        e.verb.disconnect(), (e.heard = !1);
      }, 5e3)));
  }
  tone(e, t, n, s, r, a = "sine", o = 0.3, l = 0.004, c = 0, h = 0) {
    let u = e.ac.createOscillator();
    (u.type = a), u.frequency.setValueAtTime(t, n), h && u.frequency.exponentialRampToValueAtTime(t * h, n + s);
    let f = this.voice(e, o, c);
    f.gain.setValueAtTime(0, n),
      f.gain.linearRampToValueAtTime(r, n + l),
      f.gain.exponentialRampToValueAtTime(1e-4, n + s),
      u.connect(f),
      u.start(n),
      u.stop(n + s + 0.05);
  }
  hiss(e, t, n, s, r, a, o, l = 1, c = 0.4, h = 0.005, u = 0) {
    let f = e.ac.createBufferSource();
    f.buffer = e.noise;
    let d = e.ac.createBiquadFilter();
    (d.type = r), (d.Q.value = l), d.frequency.setValueAtTime(a, t), d.frequency.exponentialRampToValueAtTime(o, t + n);
    let m = this.voice(e, c, u);
    m.gain.setValueAtTime(0, t),
      m.gain.linearRampToValueAtTime(s, t + h),
      m.gain.exponentialRampToValueAtTime(1e-4, t + n),
      f.connect(d).connect(m),
      f.start(t, Math.random() * 1.5),
      f.stop(t + n + 0.05);
  }
  click(e, t, n, s, r = 0, a = 0) {
    this.hiss(e, t, 0.012 + 0.01 * (1 - n), s, "bandpass", 2600 + 3200 * n, 1900 + 2400 * n, 2.6, 0.08, 8e-4, r),
      a > 0 && this.tone(e, 140 + 60 * n, t, 0.05, s * a, "sine", 0.05, 0.001, r, 0.6);
  }
  paper(e, t, n, s, r = 0) {
    this.hiss(e, t, n, 0.05, "bandpass", s ? 900 : 2600, s ? 2800 : 700, 0.7, 0.3, n * 0.35, r),
      this.hiss(e, t, n * 0.8, 0.02, "highpass", 5e3, 3500, 0.5, 0.2, n * 0.3, r),
      s || this.tone(e, 85, t + n * 0.75, 0.12, 0.08, "sine", 0.1, 0.004, r, 0.7);
  }
  recipes() {
    let e = [
      ["hover", 2.4, (t, n) => this.click(t, n, 0.9, 0.018)],
      ["press", 2.5, (t, n) => this.pressAt(t, n)],
      ["shutter", 3.4, (t, n) => this.shutterAt(t, n)],
      ["close", 3, (t, n) => this.paper(t, n, 0.55, !1)],
      ["note", 3.3, (t, n) => this.noteAt(t, n, NOTE_ROOT_HZ)],
    ];
    for (let t of [-1, 0, 1]) e.push([`tick${t}`, 2.5, (n, s) => this.tickAt(n, s, TICK_BASE_HZ, TICK_BASE_GAIN, t)]);
    for (let t of [-1, 1]) e.push([`wind${t}`, 3.2, (n, s) => this.windAt(n, s, t)]);
    for (let t of [!0, !1]) e.push([`lamp${+t}`, 4.2, (n, s) => this.lampAt(n, s, t)]);
    for (let t in TONGUE_VOICES) e.push([`tongue-${t}`, 4, (n, s) => this.tongueAt(n, s, TONGUE_VOICES[t])]);
    for (let t of [!0, !1]) e.push([`form${+t}`, 3.4, (n, s) => this.formAt(n, s, t)]);
    for (let t of ["cold", "pink"]) e.push([`swap-${t}`, 3.5, (n, s) => this.swapAt(n, s, t)]);
    for (let [t, n, s] of PORTAL_SOUND_VARIANTS)
      e.push([`portal-${t}-${+n}-${s}`, t * 1.2 + 3.5, (r, a) => this.portalAt(r, a, t, n, s)]);
    return e;
  }
  async bake() {
    let e = this.samples,
      t = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!(!e || !t || this.baked.size))
      for (let [n, s, r] of this.recipes()) {
        let a = new t(2, Math.ceil(s * e.rate), e.rate),
          o = a.createBuffer(2, e.room[0].length, e.rate);
        o.copyToChannel(e.room[0], 0), o.copyToChannel(e.room[1], 1);
        let l = a.createConvolver();
        (l.buffer = o), l.connect(a.destination);
        let c = a.createGain();
        (c.gain.value = 0.34), c.connect(l);
        let h = a.createGain();
        h.connect(a.destination);
        let u = a.createBuffer(1, e.noise.length, e.rate);
        u.copyToChannel(e.noise, 0),
          r(
            {
              ac: a,
              dry: h,
              wet: c,
              verb: l,
              lim: a.destination,
              heard: !0,
              noise: u,
              baked: !0,
            },
            0,
          );
        try {
          this.baked.set(n, trimSilentTail(a, await a.startRendering()));
        } catch {
          return;
        }
      }
  }
  play(e, t = 1, n = 1) {
    let s = this.ready(),
      r = this.baked.get(e);
    if (!s || !r || !this.bus) return !1;
    let a = s.ac.createBufferSource();
    if (((a.buffer = r), (a.playbackRate.value = t), n === 1)) a.connect(this.bus);
    else {
      let o = s.ac.createGain();
      (o.gain.value = n), a.connect(o).connect(this.bus);
    }
    return a.start(), !0;
  }
  sound(e, t, n = 1, s = 1) {
    let r = this.ready();
    !r || this.play(e, n, s) || t(r, r.ac.currentTime);
  }
  hover() {
    let e = this.ready();
    if (!e) return;
    let t = e.ac.currentTime;
    t - this.lastHover < 0.035 || ((this.lastHover = t), this.sound("hover", (n, s) => this.click(n, s, 0.9, 0.018)));
  }
  press() {
    this.sound("press", (e, t) => this.pressAt(e, t));
  }
  pressAt(e, t) {
    this.click(e, t, 0.45, 0.06, 0, 0.5), this.click(e, t + 0.055, 0.7, 0.03);
  }
  tick(e, t = 0) {
    let n = this.ready();
    if (!n || REDUCED) return;
    let s = n.ac.currentTime,
      r = s - this.lastTick;
    if (r < 0.06) return;
    this.lastTick = s;
    let a = Math.min(1, Math.max(0, e)),
      o = TICK_BASE_HZ + 160 * a + Math.random() * 12,
      l = (TICK_BASE_GAIN - 0.015 * a) * Math.min(1, r / 0.18 + 0.4),
      c = Math.sign(t);
    this.sound(`tick${c}`, (h, u) => this.tickAt(h, u, o, l, c), o / TICK_BASE_HZ, l / TICK_BASE_GAIN);
  }
  tickAt(e, t, n, s, r) {
    let a = e.ac.createBiquadFilter();
    (a.type = "lowpass"), (a.frequency.value = 1400);
    let o = this.voice(e, 0.18, r * 0.2);
    a.connect(o);
    for (let [l, c] of [
      [1, 1],
      [2.01, 0.25],
    ]) {
      let h = e.ac.createOscillator();
      (h.type = "sine"),
        h.frequency.setValueAtTime(n * l, t),
        h.frequency.exponentialRampToValueAtTime(n * l * 0.92, t + 0.08);
      let u = e.ac.createGain();
      u.gain.setValueAtTime(0, t),
        u.gain.linearRampToValueAtTime(s * c, t + 0.003),
        u.gain.exponentialRampToValueAtTime(1e-4, t + 0.09),
        h.connect(u).connect(a),
        h.start(t),
        h.stop(t + 0.12);
    }
    o.gain.value = 1;
  }
  shutter() {
    this.sound("shutter", (e, t) => this.shutterAt(e, t));
  }
  shutterAt(e, t) {
    this.tone(e, 95, t, 0.09, 0.14, "sine", 0.1, 0.002, 0, 0.55),
      this.hiss(e, t, 0.05, 0.09, "bandpass", 1500, 900, 1.6, 0.15, 0.001),
      this.click(e, t + 0.07, 1, 0.09),
      this.click(e, t + 0.1, 0.8, 0.06, 0, 0.4);
    let n = t + 0.2,
      s = e.ac.createOscillator();
    (s.type = "sawtooth"), s.frequency.setValueAtTime(180, n), s.frequency.linearRampToValueAtTime(240, n + 0.28);
    let r = e.ac.createBiquadFilter();
    (r.type = "lowpass"), (r.frequency.value = 900);
    let a = this.voice(e, 0.1);
    a.gain.setValueAtTime(0, n),
      a.gain.linearRampToValueAtTime(0.014, n + 0.04),
      a.gain.setValueAtTime(0.014, n + 0.24),
      a.gain.exponentialRampToValueAtTime(1e-4, n + 0.34),
      s.connect(r).connect(a),
      s.start(n),
      s.stop(n + 0.4);
    for (let o = 0; o < 6; o++) this.click(e, n + 0.02 + o * 0.05, 0.6, 0.012);
    this.paper(e, t + 0.15, 0.7, !0);
  }
  wind(e) {
    let t = e < 0 ? -1 : 1;
    this.sound(`wind${t}`, (n, s) => this.windAt(n, s, t));
  }
  windAt(e, t, n) {
    let s = t;
    for (let r = 0; r < 7; r++)
      this.click(e, s, 0.5 + r * 0.05, 0.022 + r * 0.002, -n * 0.3 + n * r * 0.08), (s += 0.05 - r * 0.004);
    this.click(e, s + 0.02, 0.9, 0.05, n * 0.3, 0.5), this.paper(e, t + 0.05, 0.6, !0, n * 0.4);
  }
  close() {
    this.sound("close", (e, t) => this.paper(e, t, 0.55, !1));
  }
  portal(e, t, n = "cold") {
    this.sound(`portal-${e}-${+t}-${n}`, (s, r) => this.portalAt(s, r, e, t, n));
  }
  portalAt(e, t, n, s, r) {
    let a = Math.max(0.5, n),
      o = e.ac.createOscillator();
    (o.type = "sine"),
      o.frequency.setValueAtTime(s ? 44 : 64, t),
      o.frequency.exponentialRampToValueAtTime(s ? 66 : 38, t + a);
    let l = this.voice(e, 0.25);
    l.gain.setValueAtTime(1e-4, t),
      l.gain.exponentialRampToValueAtTime(0.17, t + a * 0.45),
      l.gain.exponentialRampToValueAtTime(1e-4, t + a * 1.15),
      o.connect(l),
      o.start(t),
      o.stop(t + a * 1.2),
      this.hiss(e, t, a, 0.075, "bandpass", s ? 180 : 1800, s ? 1800 : 160, 0.9, 0.5, a * 0.45);
    let c = r === "full" ? 220 : r === "pink" ? 261.63 : 329.63,
      h = r === "pink" ? [0, 4, 7, 11, 14, 19] : r === "full" ? [0, 7, 12, 14, 19, 24] : [0, 7, 9, 14, 16, 21],
      u = 9;
    for (let f = 0; f < u; f++) {
      let d = s ? f / (u - 1) : 1 - f / (u - 1),
        m = t + a * (0.12 + 0.75 * (f / (u - 1))) + Math.random() * 0.04,
        g = c * Math.pow(2, h[Math.floor(d * (h.length - 0.01))] / 12 + 1);
      this.tone(e, g, m, 1.1, 0.016 + 0.01 * Math.random(), "sine", 0.85, 0.003, Math.random() * 1.6 - 0.8),
        this.tone(e, g * 2.76, m, 0.4, 0.004, "sine", 0.85, 0.002);
    }
  }
  swap(e) {
    this.sound(`swap-${e}`, (t, n) => this.swapAt(t, n, e));
  }
  swapAt(e, t, n) {
    let s = n === "pink" ? 261.63 : 329.63;
    this.hiss(e, t, 0.6, 0.04, "bandpass", 500, 2400, 0.8, 0.5, 0.25),
      [0, 7, 12].forEach((r, a) =>
        this.tone(e, s * Math.pow(2, r / 12 + 1), t + 0.12 + a * 0.07, 0.9, 0.018, "sine", 0.8, 0.003, a - 1),
      );
  }
  lamp(e) {
    this.sound(`lamp${+e}`, (t, n) => this.lampAt(t, n, e));
  }
  lampAt(e, t, n) {
    this.click(e, t, n ? 0.8 : 0.4, 0.08, 0, 0.8),
      (n ? [523.25, 659.25, 783.99, 1046.5] : [440, 349.23, 261.63, 220]).forEach((r, a) => {
        let o = t + 0.05 + a * 0.065;
        this.tone(
          e,
          r,
          o,
          n ? 1.3 : 1.6,
          n ? 0.03 : 0.04,
          n ? "sine" : "triangle",
          0.6,
          n ? 0.004 : 0.02,
          (a - 1.5) * 0.25,
        ),
          n && this.tone(e, r * 2, o, 0.6, 0.006, "sine", 0.7, 0.003);
      });
  }
  tongue(e) {
    let t = e in TONGUE_VOICES ? e : "en";
    this.sound(`tongue-${t}`, (n, s) => this.tongueAt(n, s, TONGUE_VOICES[t]));
  }
  tongueAt(e, t, n) {
    this.click(e, t, 0.55, 0.05, 0.3, 0.45),
      this.click(e, t + 0.05, 0.85, 0.028, 0.3),
      this.sweep(e, t + 0.03, 0.46, 0.07, 1100, 3400, 0.35, -0.45),
      this.sweep(e, t + 0.36, 0.16, 0.045, 2600, 900, -0.45, -0.55),
      this.mouth(e, t + 0.06, 0.62, n.root / 2, n.vowels),
      n.notes.forEach((s, r) => {
        let a = t + 0.1 + r * 0.058,
          o = n.root * Math.pow(2, s / 12),
          l = 0.35 - r * 0.16;
        this.tone(e, o, a, 1 - r * 0.08, 0.026, "sine", 0.7, 0.003, l),
          this.tone(e, o * 2.76, a, 0.32, 0.004, "sine", 0.8, 0.002, l);
      });
  }
  sweep(e, t, n, s, r, a, o, l) {
    let c = e.ac.createBufferSource();
    c.buffer = e.noise;
    let h = e.ac.createBiquadFilter();
    (h.type = "bandpass"),
      (h.Q.value = 0.8),
      h.frequency.setValueAtTime(r, t),
      h.frequency.exponentialRampToValueAtTime(a, t + n);
    let u = e.ac.createGain();
    u.gain.setValueAtTime(0, t),
      u.gain.linearRampToValueAtTime(s, t + n * 0.35),
      u.gain.exponentialRampToValueAtTime(1e-4, t + n);
    let f = this.voice(e, 0.3);
    if ((c.connect(h).connect(u), e.ac.createStereoPanner)) {
      let d = e.ac.createStereoPanner();
      d.pan.setValueAtTime(o, t), d.pan.linearRampToValueAtTime(l, t + n), u.connect(d).connect(f);
    } else u.connect(f);
    c.start(t, Math.random() * 1.5), c.stop(t + n + 0.05);
  }
  mouth(e, t, n, s, [r, a]) {
    let o = e.ac.createOscillator();
    (o.type = "sawtooth"), o.frequency.setValueAtTime(s, t), o.frequency.linearRampToValueAtTime(s * 1.02, t + n);
    let l = this.voice(e, 0.5);
    l.gain.setValueAtTime(0, t),
      l.gain.linearRampToValueAtTime(MOUTH_GAIN, t + 0.09),
      l.gain.exponentialRampToValueAtTime(1e-4, t + n);
    for (let c = 0; c < 2; c++) {
      let h = e.ac.createBiquadFilter();
      (h.type = "bandpass"),
        (h.Q.value = 5 + c * 4),
        h.frequency.setValueAtTime(r[c], t),
        h.frequency.exponentialRampToValueAtTime(a[c], t + n * 0.7),
        o.connect(h).connect(l);
    }
    o.start(t), o.stop(t + n + 0.05);
  }
  note(e) {
    let t = NOTE_ROOT_HZ * Math.pow(2, NOTE_SCALE_STEPS[e % NOTE_SCALE_STEPS.length] / 12);
    this.sound("note", (n, s) => this.noteAt(n, s, t), t / NOTE_ROOT_HZ);
  }
  noteAt(e, t, n) {
    this.tone(e, n, t, 0.9, 0.028, "sine", 0.6, 0.006), this.tone(e, n * 3, t, 0.25, 0.006, "sine", 0.6, 0.003);
  }
  form(e) {
    this.sound(`form${+e}`, (t, n) => this.formAt(t, n, e));
  }
  formAt(e, t, n) {
    n
      ? [783.99, 1174.66, 1567.98].forEach((s, r) => this.tone(e, s, t + r * 0.08, 0.9, 0.03, "sine", 0.6))
      : this.tone(e, 196, t, 0.35, 0.05, "triangle", 0.2, 0.01);
  }
};
var fullscreenQuadVert = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`,
  horizonGlsl = `
float wob(float a, float t) {
  return 0.42 * sin(3.0 * a + t * 1.3) + 0.3 * sin(5.0 * a - t * 1.7 + 1.0)
       + 0.18 * sin(2.0 * a + t * 0.9 + 2.0) + 0.1 * sin(7.0 * a + t * 2.3 + 4.0);
}
// (p and h.xy px, y down; h.z its radius, h.w its wobble; t its clock):
// 1 deeper in than soft px, 0 past it
float horizonIn(vec2 p, vec4 h, float t, float soft) {
  vec2 d = p - h.xy;
  float Rh = h.z * (1.0 + h.w * wob(atan(d.y, d.x), t));
  return clamp((Rh - length(d)) / soft, 0.0, 1.0);
}
`,
  portalFrag = `
precision highp float;
uniform sampler2D tRibbon;
uniform sampler2D tList;
uniform int   uA;        // outside: the page (0 the ribbon, 1 the list)
uniform int   uB;        // inside the hole: a page, or space (2)
uniform vec2  uRes;      // CSS px
uniform float uTime;
uniform float uOn;       // 0: layer A as it is
uniform vec2  uC;        // centre (px, y down)
uniform float uR;        // horizon radius (px)
uniform float uBlob;     // organic wobble of the horizon (share of the radius)
uniform float uMass;     // Einstein radius as a share of the horizon
uniform float uReach;    // how far out the lensing carries (in radii)
uniform float uSpin;     // swirl at the horizon (rad)
uniform float uWave;     // breathing of the swirl (rad)
uniform float uRipple;   // (round 89) waves running out from it over the page (1: as at rest)
uniform float uChroma;   // colour split of the lensing
uniform float uGlow;     // photon ring and halo
uniform vec3  uTint;     // their colour
uniform float uIris;     // oil-slick colours in the ring
uniform float uZoom;     // inside: the next page seen from closer (<1)
uniform float uShade;    // inside: dark band along the horizon (px)
uniform float uVoidFade; // space shows (0..1)
uniform float uWarp;     // flight speed through the stars (rest ~0.03)
uniform float uFlight;   // how far we have flown (the speed, integrated)
uniform float uQuality;  // 1: four star layers and the nebula's detail; 0: two
uniform float uLight;    // the light page: space is pearl, its specks ink, the ring a dark oil-slick line
uniform vec3  uBg;       // the page
uniform float uNeon;     // the neon palette: 0 cold (teal, cyan, blue, green), 1 pink (magenta, violet, rose)
varying vec2 vUv;

vec2 toUv(vec2 p) { return vec2(p.x / uRes.x, 1.0 - p.y / uRes.y); }

float h21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + 1.0), f.x), f.y);
}

// NEON: the colours of the stars, the dust and the rim
vec3 pal(float i) {
  vec3 c0 = i < 0.5 ? vec3(0.0, 1.0, 0.78) : i < 1.5 ? vec3(0.05, 0.78, 1.0) : i < 2.5 ? vec3(0.22, 0.42, 1.0) : vec3(0.35, 1.0, 0.42);
  vec3 c1 = i < 0.5 ? vec3(1.0, 0.22, 0.72) : i < 1.5 ? vec3(0.7, 0.3, 1.0) : i < 2.5 ? vec3(1.0, 0.42, 0.55) : vec3(0.45, 0.45, 1.0);
  return mix(c0, c1, uNeon);
}
vec3 neonAt(float x) {
  x = fract(x) * 4.0;
  float i = floor(x);
  return mix(pal(i), pal(mod(i + 1.0, 4.0)), smoothstep(0.0, 1.0, fract(x)));
}

// Stars flying towards you: each layer is a grid of cells, one star per
// cell (or none); a layer's scale shrinks as it comes closer (stars spread
// out from the centre and grow), and it fades in far and out near. Sizes
// are worked in pixels so a star stays a soft round point at any distance.
vec3 starsAt(vec2 q, float s) {
  vec3 c = vec3(0.0);
  float streak = clamp((uWarp - 0.04) * 3.0, 0.0, 3.0);
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    if (fi >= 2.0 + 2.0 * uQuality) break;
    float depth = fract(fi * 0.25 + uFlight);
    float scale = mix(16.0, 1.2, depth);
    vec2 uv = q * scale + fi * 17.31;
    vec2 id = floor(uv);
    float n = h21(id + fi * 3.7);
    // (the light page keeps the brighter third of them: fewer, cleaner)
    if (n < 0.5 + 0.2 * uLight) continue;
    vec2 o = vec2(h21(id + 1.3), h21(id + 7.9)) - 0.5;
    vec2 dpx = (fract(uv) - 0.5 - o * 0.8) * s / scale;
    // in flight the star is drawn out along its way from the centre
    vec2 rad = normalize(q + 1e-4);
    float along = dot(dpx, rad);
    dpx += rad * along * (1.0 / (1.0 + streak * depth * 4.0) - 1.0);
    float r = mix(0.55, 1.6, (n - 0.5) * 2.0) * (0.8 + depth * 1.8);
    float d2 = dot(dpx, dpx);
    // a hot core and a neon glow around it
    float core = exp(-d2 / (r * r)) + 0.22 * exp(-d2 / (r * r * 10.0));
    float fade = smoothstep(0.0, 0.3, depth) * smoothstep(1.0, 0.82, depth);
    float tw = 0.65 + 0.35 * sin(uTime * (1.5 + n * 4.0) + n * 40.0);
    float hh = h21(id + 5.1);
    vec3 col = mix(mix(vec3(0.72, 0.82, 1.0), vec3(1.0, 0.88, 0.74), hh), pal(floor(hh * 4.0)), 0.6 + 0.4 * uLight);
    c += col * core * fade * tw * 1.15;
  }
  return c;
}

// a faint nebula in the light of the ring, drifting
vec3 nebulaAt(vec2 q) {
  vec2 p = q * 2.2 + vec2(uTime * 0.012, -uTime * 0.008);
  float n = vnoise(p) * 0.6 + vnoise(p * 2.1 + 3.7) * 0.3;
  if (uQuality > 0.5) n += vnoise(p * 4.3 - 1.9) * 0.15;
  n = smoothstep(0.34, 0.95, n);
  vec3 tint = mix(neonAt(q.x * 0.6 + q.y * 0.4 + uTime * 0.01), vec3(0.45, 0.4, 0.9), 0.25 + 0.2 * sin(q.x * 3.0 + uTime * 0.05));
  // brighter towards the rim, quiet behind the type in the middle
  return tint * n * 0.3 * smoothstep(0.05, 0.45, length(q));
}

// a streak of light across the dark every few seconds
vec3 shootingAt(vec2 q) {
  float cyc = floor(uTime / 6.5);
  float k = fract(uTime / 6.5) / 0.14;
  if (k > 1.0) return vec3(0.0);
  vec2 a = vec2(h21(vec2(cyc, 1.0)), h21(vec2(cyc, 2.0))) - 0.5;
  vec2 dir = normalize(vec2(h21(vec2(cyc, 3.0)) - 0.5, h21(vec2(cyc, 4.0)) - 0.5) + 1e-3);
  vec2 head = a * 0.8 + dir * (k * 0.9);
  vec2 d = q - head;
  float t = dot(d, -dir);
  float w = length(d + dir * t);
  float tail = smoothstep(0.22, 0.0, t) * step(0.0, t);
  return vec3(0.9, 0.95, 1.0) * exp(-w * w / 1.2e-6) * tail * sin(3.14159 * k);
}

// Particles: fine coloured dust whirling slowly round the centre (faster
// near it, as if drawn in), twinkling; and now and then a four-pointed
// glint that swells and fades. Worked in pixels like the stars.
vec2 rot2(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
vec3 dustAt(vec2 q, float s) {
  vec3 c = vec3(0.0);
  float r = length(q);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    if (fi >= 2.0 + uQuality) break;
    float ang = uTime * (0.04 + 0.025 * fi) + (0.32 + 0.1 * fi) / (r + 0.18) + uFlight * 0.6;
    vec2 w = rot2(q, ang);
    float scale = 20.0 + fi * 13.0;
    vec2 uv = w * scale + fi * 9.17 + vec2(0.0, uTime * 0.03 * (fi + 1.0));
    vec2 id = floor(uv);
    float n = h21(id + fi * 5.3);
    if (n > 0.38 - 0.2 * uLight) continue;
    vec2 o = vec2(h21(id + 2.1), h21(id + 8.3)) - 0.5;
    vec2 dpx = (fract(uv) - 0.5 - o * 0.7) * s / scale;
    float rr = 0.45 + 1.0 * h21(id + 3.3);
    float core = exp(-dot(dpx, dpx) / (rr * rr));
    float hue = h21(id + 4.4);
    vec3 col = pal(floor(hue * 4.0));
    float tw = 0.45 + 0.55 * sin(uTime * (1.6 + n * 9.0) + n * 60.0);
    c += col * core * tw * (0.55 + 0.35 * fi);
  }
  // glints
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float life = fract(uTime * (0.09 + 0.02 * fi) + fi * 0.37);
    float cyc = floor(uTime * (0.09 + 0.02 * fi) + fi * 0.37);
    vec2 pos = (vec2(h21(vec2(fi, cyc)), h21(vec2(cyc, fi + 3.0))) - 0.5) * vec2(1.3, 0.95);
    vec2 d = (q - pos) * s;
    // (round 83) off both its arms, further than 10 px from either, a glint
    // adds less than a tenth of a level of light: not worked out there (it
    // was, all six, for every pixel of space)
    if (min(abs(d.x), abs(d.y)) > 10.0) continue;
    float amp = pow(sin(3.14159 * life), 4.0);
    float g = exp(-dot(d, d) / 5.0) + 0.55 * (exp(-abs(d.x) / 1.1) * exp(-abs(d.y) / 16.0) + exp(-abs(d.y) / 1.1) * exp(-abs(d.x) / 16.0));
    c += mix(vec3(1.0), pal(mod(fi, 4.0)), 0.55) * g * amp * mix(0.9, 0.45, uLight);
  }
  return c;
}


// Space: the stars, the nebula, the dust
vec3 voidAt(vec2 p) {
  float s = min(uRes.x, uRes.y);
  vec2 q = (p - uC) / s;
  // the type of the newsletter and the profile sits in the middle: the
  // stars there are dimmer; on the light page (round 42) the block the type
  // takes (an oval about it) is clear of them, so they never run into a
  // letter, and they stand round it
  float calm = mix(0.45, 1.0, smoothstep(0.08, 0.36, length(q)));
  calm = mix(calm, smoothstep(0.85, 1.25, length(q / vec2(0.31, 0.21))), uLight);
  vec3 c = (starsAt(q, s) * calm + dustAt(q, s) * calm + nebulaAt(q) * (1.0 - 0.7 * uLight) + shootingAt(q)) * uVoidFade;
  if (uLight > 0.5) {
    // the light page: pale pearl space, a little deeper towards the rim;
    // the stars and the dust are drawn in ink (their colours kept, darker),
    // the nebula a faint wash of tint
    float r = length(q);
    vec3 pearl = mix(vec3(0.985, 0.982, 0.975), vec3(0.9, 0.905, 0.925), smoothstep(0.1, 0.75, r));
    pearl += 0.025 * (0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + r * 0.8 + uTime * 0.02)));
    // the stars and the dust as neon on pearl: the colour itself, a little
    // softened, crisp points (round 42: no wide glow round each, it read as
    // coloured smudges over the type)
    float lv = clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0);
    vec3 hue = c / max(max(c.r, max(c.g, c.b)), 1e-3);
    vec3 neonC = mix(hue, vec3(1.0), 0.18);
    c = mix(pearl, neonC, smoothstep(0.1, 0.65, lv) * 0.85);
    c = mix(uBg, c, uVoidFade);
  }
  return c;
}

// a page: the ribbon (0) or the list (1)
// (round 83: space only ever lies inside the hole, src: main; it was worked
// in here as a third kind, and the program carried it four times over, once
// for each look outside)
vec3 page(int id, vec2 p) {
  vec2 uv = clamp(toUv(p), 0.001, 0.999);
  return id == 1 ? texture2D(tList, uv).rgb : texture2D(tRibbon, uv).rgb;
}

${horizonGlsl}

void main() {
  vec2 p = vec2(vUv.x * uRes.x, (1.0 - vUv.y) * uRes.y);
#ifdef SHUT
  // (round 116) shut (src: Portal shut): the page as it is, and nothing else
  // in the pass (the hole's work, never drawn, cost a computer's every pixel
  // ten times the page's one read: the software GPU, 502 ms against 45, all
  // the while a page lay open)
  gl_FragColor = vec4(page(uA, p), 1.0);
#else
  if (uOn < 0.5) { gl_FragColor = vec4(page(uA, p), 1.0); return; }

  vec2 d = p - uC;
  float L = max(length(d), 1e-3);
  vec2 dir = d / L;
  float ang = atan(d.y, d.x);
  float Rh = uR * (1.0 + uBlob * wob(ang, uTime));
  float e = L - Rh;                       // > 0 outside the horizon

  float inside = clamp(0.5 - e, 0.0, 1.0);
  vec3 A = vec3(0.0);
  vec3 B = vec3(0.0);
  // --- outside: the page, lensed and dragged round
  if (inside < 1.0) {
    float E = Rh * uMass;
    float fall = 1.0 / (1.0 + pow(max(e, 0.0) / (Rh * uReach + 1.0), 2.0));
    float shift = E * E / max(L, Rh) * fall;
    float sw = (uSpin + uWave * sin(uTime * 0.7) + 0.35 * uWave * sin(uTime * 1.9 + 1.0)) * pow(Rh / max(L, Rh), 2.0);
    float cs = cos(sw), sn = sin(sw);
    vec2 rd = vec2(cs * dir.x - sn * dir.y, sn * dir.x + cs * dir.y);
    // (round 89) WAVES: rings running out from the horizon over the page, the
    // page bent by them as water bends what lies under it, dying away with
    // the distance; waves only, nothing lit or shaded
    float ro = max(e, 0.0);
    shift -= uRipple * sin(ro / (Rh * 0.17 + 9.0) * 6.2832 - uTime * 3.4) * exp(-ro / (Rh * 0.85 + 40.0)) * (Rh * 0.024 + 2.0);
    // (the split shows twice as loud on white: half on the light page)
    float ch = uChroma * mix(1.0, 0.5, uLight);
    // (round 110: one read where the split parts them by under a quarter of
    // a pixel: the page far out, and all of it with no split)
    if (abs(shift * ch) < 0.25) A = page(uA, uC + rd * (L - shift));
    else A = vec3(
      page(uA, uC + rd * (L - shift * (1.0 - ch))).r,
      page(uA, uC + rd * (L - shift)).g,
      page(uA, uC + rd * (L - shift * (1.0 + ch))).b
    );
    // the shadow just outside the horizon
    // (on the light page a soft grey, not a pit of black)
    A *= 1.0 - min(uMass, 1.0) * mix(0.8, 0.38, uLight) * exp(-max(e, 0.0) / (Rh * 0.16 + 3.0)) * step(0.5, uR);
  }
  // --- inside: the next page (or space), coming through
  if (inside > 0.0) {
    B = uB == 2 ? voidAt(uC + d * uZoom) : page(uB, uC + d * uZoom);
    B = mix(B * mix(0.0, 0.55, uLight), B, smoothstep(0.0, max(uShade, 0.001), -e));
  }

  vec3 col = mix(A, B, inside);

  // --- the photon ring: a thin line of light on the horizon, streaked and
  // turning, and a faint halo wound into slow spiral arms
  // (round 110: only near it: beyond seven lengths of its widest glow from
  // the horizon all of its light together is under a fifth of one of 256
  // steps; worked out over all of a phone's screen, every frame it is open)
  float reach = 7.0 * (uLight > 0.5 ? Rh * 0.09 + 10.0 : max(Rh * 0.08 + 5.0, Rh * 0.045 + 6.0));
  if (abs(e) >= reach) { gl_FragColor = vec4(col, 1.0); return; }
  float streak = 0.55 + 0.45 * sin(ang * 6.0 - uTime * 2.2 + 2.0 * sin(ang * 3.0 + uTime * 0.9));
  vec3 irid = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + ang * 0.32 + uTime * 0.08));
  // the rim: a neon tube running round in the far side's colours
  vec3 neon = neonAt(ang / 6.2832 * 2.0 + uTime * 0.06);
  vec3 light = mix(mix(uTint, neon, 0.6), irid, uIris * 0.35) * (0.6 + 0.4 * streak);
  float line = exp(-pow(e / 2.0, 2.0));
  // its glow, both sides of the horizon
  float glowR = exp(-abs(e) / (Rh * 0.045 + 6.0));
  float arms = 0.5 + 0.5 * sin(ang * 3.0 + log(max(L, 1.0)) * 7.0 - uTime * 1.4);
  float halo = exp(-max(e, 0.0) / (Rh * 0.08 + 5.0)) * step(0.0, e) * (0.6 + 0.8 * arms);
  if (uLight > 0.5) {
    // on white light shows as colour: the rim a saturated neon line with a
    // thin bright core, its glow a tint breathing out round it, wound into
    // the arms
    // (lighter and wider than before: neon light, not a dark line)
    float glowW = exp(-abs(e) / (Rh * 0.09 + 10.0));
    col = mix(col, mix(neon, vec3(1.0), 0.25), clamp(glowW * 0.4 * uGlow, 0.0, 1.0));
    col = mix(col, neon, clamp(glowR * 0.42 * uGlow, 0.0, 1.0));
    col = mix(col, neon * (0.9 + 0.1 * streak), clamp(line * uGlow, 0.0, 1.0));
    col = mix(col, vec3(1.0), clamp(exp(-pow(e / 0.8, 2.0)) * 0.6 * uGlow, 0.0, 1.0));
    col = mix(col, mix(neon, vec3(1.0), 0.3), clamp(halo * 0.22 * streak * uGlow, 0.0, 1.0));
  } else {
    col += light * uGlow * (line * 1.5 + halo * 0.3 * streak) + neon * uGlow * glowR * 0.45;
  }
  gl_FragColor = vec4(col, 1.0);
#endif
}
`,
  PORTAL_TINTS = {
    cold: [0.86, 0.9, 1],
    pink: [1, 0.62, 0.74],
  },
  makePortalState = () => ({
    on: 0,
    a: 0,
    b: 2,
    c: [0, 0],
    r: 0,
    blob: 0,
    mass: 0,
    reach: 1.4,
    spin: 0,
    wave: 0,
    ripple: 0,
    chroma: 0.06,
    glow: 0,
    tint: PORTAL_TINTS.cold,
    iris: 0.6,
    zoom: 1,
    shade: 0,
    voidFade: 1,
    warp: 0.03,
  }),
  PortalPass = class {
    constructor(e, t) {
      this.scene = new THREE.Scene();
      this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      this.s = makePortalState();
      this.flight = 0;
      this.lastTime = 0;
      this.u = {
        tRibbon: {
          value: e,
        },
        tList: {
          value: t,
        },
        uA: {
          value: 0,
        },
        uB: {
          value: 2,
        },
        uRes: {
          value: new THREE.Vector2(1, 1),
        },
        uTime: {
          value: 0,
        },
        uOn: {
          value: 0,
        },
        uC: {
          value: new THREE.Vector2(),
        },
        uR: {
          value: 0,
        },
        uBlob: {
          value: 0,
        },
        uMass: {
          value: 0,
        },
        uReach: {
          value: 1.4,
        },
        uSpin: {
          value: 0,
        },
        uWave: {
          value: 0,
        },
        uRipple: {
          value: 0,
        },
        uChroma: {
          value: 0.06,
        },
        uGlow: {
          value: 0,
        },
        uTint: {
          value: new THREE.Vector3(1, 1, 1),
        },
        uIris: {
          value: 0.6,
        },
        uZoom: {
          value: 1,
        },
        uShade: {
          value: 0,
        },
        uVoidFade: {
          value: 1,
        },
        uWarp: {
          value: 0.03,
        },
        uFlight: {
          value: 0,
        },
        uQuality: {
          value: 1,
        },
        uLight: {
          value: 0,
        },
        uBg: {
          value: new THREE.Vector3(),
        },
        uNeon: {
          value: 0,
        },
      };
      let n = (s = {}) =>
        new THREE.ShaderMaterial({
          vertexShader: fullscreenQuadVert,
          fragmentShader: portalFrag,
          uniforms: this.u,
          defines: s,
          depthTest: !1,
          depthWrite: !1,
        });
      (this.open = n()),
        (this.shut = n({
          SHUT: "",
        })),
        (this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.shut)),
        (this.quad.frustumCulled = !1),
        this.scene.add(this.quad);
    }
    get materials() {
      return [this.open, this.shut];
    }
    setTheme(e, t) {
      (this.u.uLight.value = t), this.u.uBg.value.set(e[0], e[1], e[2]);
    }
    render(e, t, n, s, r = null, a = Math.fround(this.s.on) >= 0.5) {
      let o = this.s,
        l = this.u;
      (this.flight = (this.flight + o.warp * Math.min(Math.max(s - this.lastTime, 0), 0.1)) % 1e3),
        (this.lastTime = s),
        (l.uFlight.value = this.flight),
        l.uRes.value.set(t, n),
        (l.uTime.value = s),
        (l.uOn.value = o.on),
        (l.uA.value = o.a),
        (l.uB.value = o.b),
        l.uC.value.set(o.c[0], o.c[1]),
        (l.uR.value = o.r),
        (l.uBlob.value = o.blob),
        (l.uMass.value = o.mass),
        (l.uReach.value = o.reach),
        (l.uSpin.value = o.spin),
        (l.uWave.value = o.wave),
        (l.uRipple.value = o.ripple),
        (l.uChroma.value = o.chroma),
        (l.uGlow.value = o.glow),
        l.uTint.value.set(...o.tint),
        (l.uNeon.value = Math.min(1, Math.max(0, (0.9 - o.tint[1]) / 0.28))),
        (l.uIris.value = o.iris),
        (l.uZoom.value = o.zoom),
        (l.uShade.value = o.shade),
        (l.uVoidFade.value = o.voidFade),
        (l.uWarp.value = o.warp),
        (this.quad.material = a ? this.open : this.shut),
        e.setRenderTarget(r),
        e.render(this.scene, this.camera);
    }
  };
/**
 * PART 3. Part 3: FULL list page (names canvas, hover picture, sky stars shaders, FullListView class); GSAP SplitText text-reveal helpers (split, prepare, play, fade out, clear); open project page (SheetPage) with picture shaders, page box and scroll-in config; then the dent height-field sim shader, the 56KB page compositor shader and its PageCompositor class with dent feels, layers, film, bar, neon, reveal and variants.
 */
var MAX_NAME_ROWS = 24,
  NAME_SWELL = {
    k: 0.34,
  },
  fullListVert = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`,
  fullListNamesFrag = `
uniform sampler2D uTex;
uniform vec2  uRes;
uniform float uTop[${MAX_NAME_ROWS}];
uniform float uBot[${MAX_NAME_ROWS}];
uniform int   uN;
uniform float uOpen;
uniform float uSpan;  // the reveal's length, in its own steps (see paint)
uniform float uDots;
uniform vec4  uLens;  // (round 108) the names swelling under the pointer: where (px), how far (px), how much
// (round 110) the name pointed at (its box, px: x0, y0, x1, y1; none: x0
// past x1): the others step back; and the line under the name the keyboard
// is on. Printed in the names' picture, each was the whole of it drawn and
// sent to the GPU again, as the pointer came to a name and as it left one
uniform vec4  uPoint;
uniform vec4  uFocus;
varying vec2 vUv;
// (round 28) the names come in as the type does everywhere on the site:
// letter by letter, each one whole, fading up from nothing and rising a
// hair, left to right along a line, each line a moment after the one above
// (no blur: it read as neon). The letter's place along its line is printed
// in blue under it (paint); two taps while it plays, one after.
bool within(vec2 p, vec4 b) { return p.x >= b.x && p.x <= b.z && p.y >= b.y && p.y <= b.w; }
vec3 ink(vec2 p) {
  vec3 m = texture2D(uTex, vec2(p.x / uRes.x, 1.0 - p.y / uRes.y)).rgb;
  if (uPoint.x <= uPoint.z && !within(p, uPoint)) m.rg *= 0.32;
  if (within(p, uFocus)) m.r = 1.0;
  return m;
}
// (round 108, the owner's word: on the FULL page the finger is as it is
// everywhere; only the names under it swell, round, as through a drop of
// water, the name pointed at the most, those about it less and less)
vec2 lensed(vec2 p) {
  if (uLens.w <= 0.0) return p;
  vec2 d = p - uLens.xy;
  return uLens.xy + d * (1.0 - uLens.w * exp(-dot(d, d) / (uLens.z * uLens.z)));
}
void main() {
  vec2 px = lensed(vec2(vUv.x * uRes.x, (1.0 - vUv.y) * uRes.y));
  float y = px.y;
  float a = 0.0; // the names over the page (and over the picture under the pointer)
  if (uOpen >= 0.999) {
    vec3 m = ink(px);
    a = clamp(m.r + m.g * 0.55 * uDots, 0.0, 1.0);
  } else if (uOpen > 0.0) {
    // the line this pixel belongs to (its band, with room for the rise)
    // (the nearest line: its own glyphs only, never a neighbour's)
    float li = -1.0, lh = 1.0, lt = 0.0, lb = 0.0, best = 1e9;
    for (int i = 0; i < ${MAX_NAME_ROWS}; i++) {
      if (i >= uN) break;
      float dc = abs(y - 0.5 * (uTop[i] + uBot[i]));
      if (dc < best && y >= uTop[i] - 12.0 && y < uBot[i] + 12.0) {
        best = dc;
        li = float(i);
        lt = uTop[i];
        lb = uBot[i];
        lh = lb - lt;
      }
    }
    if (li >= 0.0) {
      // (steps: a line 0.1 after the one above, a letter 0.012 after the
      // one before it, each taking 0.12 to come)
      float ci = floor(ink(px).b * 255.0 + 0.5);
      float k = uOpen * uSpan - (li * 0.1 + ci * 0.012);
      float t = clamp(k / 0.12, 0.0, 1.0);
      float e = 1.0 - pow(1.0 - t, 3.0);
      vec2 p = px - vec2(0.0, (1.0 - e) * 0.16 * lh);
      vec3 m = ink(p) * step(lt, p.y) * step(p.y, lb);
      a = clamp(m.r + m.g * 0.55 * uDots, 0.0, 1.0) * t * (2.0 - t);
    }
  }
  // printed in difference (the page's ink on its own page: dark on the
  // light one, light on the dark one; over the picture the letters invert
  // it, so the name pointed at reads on any photograph)
  gl_FragColor = vec4(vec3(a), a);
}
`,
  hoverPictureVert = `
uniform vec4 uRect;   // centre x, y, width, height (px, y down)
uniform vec2 uVel;    // its speed (px/s, y down), springy
uniform float uSpin;  // its turn (rad)
uniform vec2 uView;
// (round 110) the two pictures' flows at this point (src/core/live.ts), for
// its pixels: a website's only, where it has a mask
uniform vec2 uCropA;
uniform vec2 uCropB;
uniform vec4 uLiveAB;
uniform vec4 uPageAB;
uniform float uLive;
${liveFlowGlsl}
varying vec2 vUv;
varying vec2 vFlowA;
varying vec2 vFlowB;
vec2 flowOf(vec2 crop, float seed, float asp, float f, float hm) {
  return uLive > 0.0 && hm > 0.5 ? liveFlow(pageUV((uv - 0.5) * crop + 0.5, f, seed), asp * f, seed) : vec2(0.0);
}
void main() {
  vUv = uv;
  vFlowA = flowOf(uCropA, uLiveAB.x, uLiveAB.y, uPageAB.x, uPageAB.y);
  vFlowB = flowOf(uCropB, uLiveAB.z, uLiveAB.w, uPageAB.z, uPageAB.w);
  vec2 q = (uv - 0.5) * uRect.zw;
  q.y = -q.y;                                   // y down, like the screen
  // ELASTIC: drawn out along its way and narrower across it...
  float sp = length(uVel);
  vec2 dir = sp > 1.0 ? uVel / sp : vec2(1.0, 0.0);
  float st = min(sp * 0.00014, 0.27);   // (round 118: a little more give)
  float along = dot(q, dir);
  q += dir * along * st - (q - dir * along) * st * 0.45;
  // ...and like jelly: the middle leads, the corners lag behind
  vec2 r = (uv - 0.5) * 2.0;
  float lag = dot(r, r) * 0.5;
  q -= uVel * 0.02 * lag;
  // a turn, like a print held by its top swinging
  float c = cos(uSpin), s = sin(uSpin);
  q = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
  vec2 px = uRect.xy + q;
  gl_Position = vec4(px.x / uView.x * 2.0 - 1.0, 1.0 - px.y / uView.y * 2.0, 0.0, 1.0);
}
`,
  hoverPictureFrag = `
uniform sampler2D uA;
uniform sampler2D uB;
uniform float uMix;    // 0 picture A, 1 picture B
uniform vec2 uCropA;
uniform vec2 uCropB;
uniform float uAlpha;
uniform vec4 uRect;
uniform vec4 uLiveAB;  // the two pictures alive: seed A, aspect A, seed B, aspect B
uniform vec4 uPageAB;  // the window's share of the page A, has a mask A, the same for B
uniform sampler2D uMaskA;
uniform sampler2D uMaskB;
uniform float uLive;
varying vec2 vUv;
varying vec2 vFlowA;
varying vec2 vFlowB;
${liveAtGlsl}
// (as src/ribbon.ts reads a card's website)
vec3 site(sampler2D tex, sampler2D mask, vec2 st, float seed, float asp, float f, float hm, vec2 flow) {
  vec2 ps = pageUV(st, f, seed);
  float amt = uLive * hm * texture2D(mask, ps).r;
  vec3 c = texture2D(tex, liveAt(ps, asp * f, seed, amt, flow)).rgb;
  return c + vec3(1.0, 0.98, 0.95) * liveSheen(st, seed, amt) * (0.3 + 0.7 * smoothstep(0.2, 0.85, dot(c, vec3(0.3, 0.59, 0.11))));
}
void main() {
  vec2 sa = (vUv - 0.5) * uCropA + 0.5;
  vec2 sb = (vUv - 0.5) * uCropB + 0.5;
  // (round 110: each only while it shows)
  vec3 a = uMix < 1.0 ? site(uA, uMaskA, sa, uLiveAB.x, uLiveAB.y, uPageAB.x, uPageAB.y, vFlowA) : vec3(0.0);
  vec3 b = uMix > 0.0 ? site(uB, uMaskB, sb, uLiveAB.z, uLiveAB.w, uPageAB.z, uPageAB.w, vFlowB) : vec3(0.0);
  vec3 c = mix(a, b, uMix);
  vec2 q = abs(vUv - 0.5) * uRect.zw - (uRect.zw * 0.5 - 6.0);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 6.0;
  gl_FragColor = vec4(c, uAlpha * clamp(0.5 - d, 0.0, 1.0));
}
`,
  STAR_COUNT = 900,
  neonPaletteGlsl = `
vec3 neon(float i) {
  return i < 0.5 ? vec3(0.0, 1.0, 0.82) : i < 1.5 ? vec3(0.15, 0.8, 1.0) : i < 2.5 ? vec3(0.35, 0.55, 1.0) : vec3(0.4, 1.0, 0.55);
}
// on the light page: clean light neon (no deep blue: on white it looked
// like dust), cyan, teal, lilac, mint
vec3 neonL(float i) {
  return i < 0.5 ? vec3(0.0, 0.78, 1.0) : i < 1.5 ? vec3(0.0, 0.84, 0.72) : i < 2.5 ? vec3(0.62, 0.48, 1.0) : vec3(0.3, 0.9, 0.58);
}
`,
  starVert = `
attribute vec4 aStar;  // x, y (0..1 of the screen), depth phase, seed
uniform vec2  uView;   // px
uniform float uTime;
uniform float uDpr;
uniform float uOpen;
uniform vec2  uMouse;  // px (far away when there is none)
uniform vec2  uPar;    // the pointer from the middle, -1..1 (eased)
uniform vec4  uAvoid;  // the names' box, px
uniform float uLight;
varying float vA;
varying vec3  vCol;
varying float vGlint;
${neonPaletteGlsl}
void main() {
  float s = aStar.w;
  float kind = fract(s * 5.7);             // < 0.32 pollen, > 0.95 glint, else star
  bool dust = kind < 0.32;
  vGlint = kind > 0.95 ? 1.0 : 0.0;
  vec2 C = uView * 0.5;
  vec2 base = aStar.xy * uView;
  // the flight: depth runs from far to near, over about a minute
  float z = fract(aStar.z + uTime * (0.012 + 0.01 * fract(s * 3.1)));
  float d = dust ? aStar.z : z;
  vec2 p = dust ? base : C + (base - C) * mix(0.55, 1.5, z);
  float life = dust ? 1.0 : smoothstep(0.0, 0.2, z) * smoothstep(1.0, 0.8, z);
  // pollen drifts on slow swirls
  if (dust) {
    float t = uTime * (0.12 + 0.1 * fract(s * 9.1));
    p += vec2(sin(t + s * 31.0) + 0.5 * sin(t * 2.3 + s * 7.0), cos(t * 0.8 + s * 17.0) + 0.5 * cos(t * 1.7 + s * 3.0)) * (18.0 + 30.0 * fract(s * 2.3));
  } else {
    p += vec2(sin(uTime * 0.05 + s * 6.28), cos(uTime * 0.04 + s * 5.1)) * (4.0 + 8.0 * d);
  }
  // depth against the pointer
  p -= uPar * (5.0 + 26.0 * d);
  // the wake round the pointer
  vec2 to = p - uMouse;
  float R = 150.0;
  float near = exp(-dot(to, to) / (R * R));
  p += normalize(to + 1e-3) * near * (22.0 + 34.0 * d);
  // few and faint over the names
  vec2 q = clamp(p, uAvoid.xy, uAvoid.zw);
  float keep = mix(0.1, 1.0, smoothstep(6.0, 70.0, length(p - q)));
  float tw = 0.5 + 0.5 * sin(uTime * (0.7 + s * 2.6) + s * 41.0);
  tw = mix(tw, 1.0, near);
  // a glint swells now and then
  float g = vGlint * pow(max(0.0, sin(uTime * (0.35 + s * 0.4) + s * 50.0)), 6.0);
  vA = keep * uOpen * life * mix(0.3, 1.0, d) * (0.35 + 0.65 * tw) * (1.0 + 0.8 * near + 1.5 * g) * mix(1.4, 1.3, uLight);
  float k = floor(fract(s * 7.13) * 4.0);
  vec3 cold = mix(vec3(0.82, 0.88, 1.0), neon(k), step(0.62, fract(s * 3.7)) * 0.75);
  if (dust) cold = mix(neon(k), vec3(1.0), 0.25);
  vCol = mix(cold, dust ? mix(neonL(k), vec3(1.0), 0.2) : neonL(k), uLight);
  float size = dust ? 1.1 + 1.6 * fract(s * 4.3) : 1.3 + 3.2 * d * d;
  size = mix(size, 9.0 + 10.0 * d, g);
  gl_PointSize = (size + near * 2.5) * uDpr * mix(1.0, 1.75, uLight);
  gl_Position = vec4(p.x / uView.x * 2.0 - 1.0, 1.0 - p.y / uView.y * 2.0, 0.0, 1.0);
}
`,
  starFrag = `
uniform float uLight;
varying float vA;
varying vec3  vCol;
varying float vGlint;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r2 = dot(c, c) * 4.0;
  // (on the light page a softer, wider glow round a clear core: soft, not
  // smudged)
  float a = exp(-r2 * mix(5.0, 7.0, uLight)) + exp(-r2 * mix(1.4, 1.8, uLight)) * mix(0.3, 0.5, uLight);
  // the glint's four points
  if (vGlint > 0.5) {
    vec2 ac = abs(c) * 2.0;
    a = exp(-r2 * 18.0) * 1.2 + (exp(-ac.x * 14.0) * exp(-ac.y * 2.2) + exp(-ac.y * 14.0) * exp(-ac.x * 2.2)) * 0.7 + exp(-r2 * 3.0) * 0.15;
  }
  a *= vA;
  if (a < 0.003) discard;
  // (round 106: premultiplied, the one blend for both looks: on the dark
  // page its light adds up (no alpha: nothing under it is covered), on the
  // light one it is colour laid on (src: starMat))
  a = min(a, 1.0);
  gl_FragColor = vec4(vCol * a, a * step(0.5, uLight));
}
`,
  makeInkTexture = (i) => {
    let e = new THREE.CanvasTexture(i);
    return (e.colorSpace = THREE.NoColorSpace), (e.minFilter = THREE.LinearFilter), (e.generateMipmaps = !1), e;
  },
  FullListView = class {
    constructor(e, t, n = () => {}) {
      this.renderer = e;
      this.onPoint = n;
      this.rt = new THREE.WebGLRenderTarget(4, 4, {
        depthBuffer: !1,
      });
      this.scene = new THREE.Scene();
      this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      this.canvas = document.createElement("canvas");
      this.items = [];
      this.hovered = -1;
      this.open = 0;
      this.W = 1;
      this.H = 1;
      this.dpr = 1;
      this.bg = new THREE.Color(0, 0, 0);
      this.time = 0;
      this.par = new THREE.Vector2();
      this.ptr = {
        x: 0,
        y: 0,
        seen: !1,
      };
      this.lens = {
        x: 0,
        y: 0,
        k: 0,
      };
      this.fl = {
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        show: 0,
        mix: 0,
        cur: -1,
        a: -1,
        b: -1,
        s: 0,
        sv: 0,
        spin: 0,
        spinV: 0,
      };
      this.pointed = -1;
      this.aspects = [];
      this.pages = [];
      this.masks = [];
      this.loaded = {
        A: -1,
        B: -1,
      };
      this.seeds = PROJECTS.map((e) => seedFromPath(e.takes[0].src));
      this.boxes = [];
      this.was = null;
      this.spare = document.createElement("canvas");
      this.el = document.getElementById("full");
      let s = this.el.querySelector(".full-names");
      PROJECTS.forEach((c, h) => {
        let u = document.createElement("button");
        if (
          ((u.type = "button"),
          (u.className = "full-name"),
          (u.textContent = localizedProject(c).title),
          u.addEventListener("click", (f) => t(h, f.clientX || innerWidth / 2, f.clientY || innerHeight / 2)),
          u.addEventListener("focus", () => u.matches(":focus-visible") && this.hover(h)),
          u.addEventListener("blur", () => this.hover(-1)),
          s.appendChild(u),
          this.items.push(u),
          h < PROJECTS.length - 1)
        ) {
          let f = document.createElement("span");
          (f.className = "full-sep"), f.setAttribute("aria-hidden", "true"), (f.textContent = "\xB7"), s.appendChild(f);
        }
      }),
        (this.tex = makeInkTexture(this.canvas)),
        (this.u = {
          uTex: {
            value: this.tex,
          },
          uRes: {
            value: new THREE.Vector2(1, 1),
          },
          uTop: {
            value: new Array(MAX_NAME_ROWS).fill(0),
          },
          uBot: {
            value: new Array(MAX_NAME_ROWS).fill(0),
          },
          uN: {
            value: 0,
          },
          uOpen: {
            value: 0,
          },
          uSpan: {
            value: 1,
          },
          uDots: {
            value: 0,
          },
          uLens: {
            value: new THREE.Vector4(),
          },
          uPoint: {
            value: new THREE.Vector4(1, 1, 0, 0),
          },
          uFocus: {
            value: new THREE.Vector4(1, 1, 0, 0),
          },
        });
      let r = new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        new THREE.ShaderMaterial({
          vertexShader: fullListVert,
          fragmentShader: fullListNamesFrag,
          uniforms: this.u,
          depthTest: !1,
          transparent: !0,
          blending: THREE.CustomBlending,
          blendEquation: THREE.AddEquation,
          blendSrc: THREE.OneMinusDstColorFactor,
          blendDst: THREE.OneMinusSrcAlphaFactor,
        }),
      );
      (r.frustumCulled = !1),
        (r.renderOrder = 1),
        (this.pic = {
          uA: {
            value: null,
          },
          uB: {
            value: null,
          },
          uMix: {
            value: 0,
          },
          uCropA: {
            value: new THREE.Vector2(1, 1),
          },
          uCropB: {
            value: new THREE.Vector2(1, 1),
          },
          uAlpha: {
            value: 0,
          },
          uRect: {
            value: new THREE.Vector4(),
          },
          uVel: {
            value: new THREE.Vector2(),
          },
          uLiveAB: {
            value: new THREE.Vector4(0, 1.5, 0, 1.5),
          },
          uPageAB: {
            value: new THREE.Vector4(1, 0, 1, 0),
          },
          uMaskA: {
            value: null,
          },
          uMaskB: {
            value: null,
          },
          uLive: {
            value: LIVE_AMOUNT,
          },
          uLiveT: liveTimeUniform,
          uSpin: {
            value: 0,
          },
          uView: {
            value: new THREE.Vector2(1, 1),
          },
        });
      let a = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1, 20, 20),
        new THREE.ShaderMaterial({
          vertexShader: hoverPictureVert,
          fragmentShader: hoverPictureFrag,
          uniforms: this.pic,
          depthTest: !1,
          transparent: !0,
        }),
      );
      a.frustumCulled = !1;
      let o = new THREE.BufferGeometry(),
        l = new Float32Array(STAR_COUNT * 4);
      for (let c = 0; c < STAR_COUNT; c++)
        (l[c * 4] = Math.random()),
          (l[c * 4 + 1] = Math.random()),
          (l[c * 4 + 2] = Math.pow(Math.random(), 2.2)),
          (l[c * 4 + 3] = Math.random());
      o.setAttribute("aStar", new THREE.BufferAttribute(l, 4)),
        o.setAttribute("position", new THREE.BufferAttribute(new Float32Array(STAR_COUNT * 3), 3)),
        (this.sky = {
          uView: {
            value: new THREE.Vector2(1, 1),
          },
          uTime: {
            value: 0,
          },
          uDpr: {
            value: 1,
          },
          uOpen: {
            value: 0,
          },
          uMouse: {
            value: new THREE.Vector2(-1e4, -1e4),
          },
          uPar: {
            value: new THREE.Vector2(),
          },
          uAvoid: {
            value: new THREE.Vector4(-1, -1, -1, -1),
          },
          uLight: {
            value: 0,
          },
        }),
        (this.starMat = new THREE.ShaderMaterial({
          vertexShader: starVert,
          fragmentShader: starFrag,
          uniforms: this.sky,
          depthTest: !1,
          depthWrite: !1,
          transparent: !0,
          blending: THREE.CustomBlending,
          blendSrc: THREE.OneFactor,
          blendDst: THREE.OneMinusSrcAlphaFactor,
        })),
        (this.stars = new THREE.Points(o, this.starMat)),
        (this.stars.frustumCulled = !1),
        (this.stars.renderOrder = -1),
        this.scene.add(this.stars),
        this.scene.add(a),
        this.scene.add(r),
        this.items.forEach((c, h) => {
          c.addEventListener("pointerenter", (u) => u.pointerType === "mouse" && this.point(h)),
            c.addEventListener("pointerleave", (u) => u.pointerType === "mouse" && this.point(-1));
        }),
        window.addEventListener("pointermove", (c) => {
          (this.ptr.x = c.clientX),
            (this.ptr.y = c.clientY),
            this.ptr.seen || ((this.ptr.seen = !0), (this.fl.x = c.clientX), (this.fl.y = c.clientY));
        });
    }
    get materials() {
      return sceneMaterials(this.scene);
    }
    setTheme(e, t) {
      this.bg.setRGB(e[0], e[1], e[2]), (this.sky.uLight.value = t);
    }
    point(e) {
      if (((this.pointed = e), this.hover(e), this.marks(), e < 0)) return;
      this.onPoint(e);
      let t = this.fl;
      t.cur < 0 || t.show < 0.05
        ? (Object.assign(t, {
            x: this.ptr.x,
            y: this.ptr.y,
            vx: 0,
            vy: 0,
            s: 0,
            sv: 0,
            spin: 0,
            spinV: 0,
          }),
          (t.a = e),
          (t.mix = 0),
          this.setPic("A", e))
        : e !== t.cur &&
          ((t.sv -= 2.2), t.mix < 0.5 ? ((t.b = e), this.setPic("B", e)) : ((t.a = e), this.setPic("A", e))),
        (t.cur = e);
    }
    setPic(e, t) {
      let n = PROJECTS[t].takes[0],
        s = maskPathFor(n.src);
      Promise.all([loadPicture(n.src), s ? loadPicture(s) : null]).then(([r, a]) => {
        (this.aspects[t] = n.page ? n.w / n.h : r.aspect),
          (this.pages[t] = n.page ? n.h / n.page : 1),
          (this.masks[t] = a ? a.tex : null),
          (e === "A" ? this.fl.a : this.fl.b) === t &&
            ((this.pic[`u${e}`].value = r.tex), (this.pic[`uMask${e}`].value = this.masks[t]), (this.loaded[e] = t));
      });
    }
    film(e, t) {
      for (let n of ["A", "B"]) this.loaded[n] === e && this.pic[`u${n}`].value !== t && (this.pic[`u${n}`].value = t);
    }
    moving() {
      let e = this.fl,
        t = this.lens.k;
      return (
        (e.show > 0.01 && e.show < 0.99) ||
        Math.abs(e.vx) + Math.abs(e.vy) > 2 ||
        Math.abs(e.sv) > 0.01 ||
        (e.mix > 0.01 && e.mix < 0.99) ||
        (t > 0 && t < NAME_SWELL.k)
      );
    }
    update(e) {
      let t = this.fl;
      this.time += e;
      let n = this.sky;
      (n.uTime.value = REDUCED ? 0 : this.time),
        (n.uOpen.value = this.open),
        this.ptr.seen &&
          !REDUCED &&
          (n.uMouse.value.set(this.ptr.x, this.ptr.y),
          (this.par.x += ((this.ptr.x / this.W) * 2 - 1 - this.par.x) * damp(3, e)),
          (this.par.y += ((this.ptr.y / this.H) * 2 - 1 - this.par.y) * damp(3, e)),
          n.uPar.value.copy(this.par));
      let s = this.lens,
        r = this.pointed >= 0 && this.open > 0.5 && !REDUCED ? NAME_SWELL.k : 0;
      (s.k = Math.abs(r - s.k) < 0.001 ? r : s.k + (r - s.k) * damp(r ? 9 : 7, e)),
        (s.x += (this.ptr.x - s.x) * (s.k > 0.001 ? damp(18, e) : 1)),
        (s.y += (this.ptr.y - s.y) * (s.k > 0.001 ? damp(18, e) : 1)),
        this.u.uLens.value.set(s.x, s.y, Math.min(126, Math.max(72, this.H * 0.096)), s.k);
      let a = this.loaded.A === t.cur || this.loaded.B === t.cur,
        o = this.pointed >= 0 && this.open > 0.5 && (a || t.show > 0.05);
      (t.show += ((o ? 1 : 0) - t.show) * damp(o ? 7 : 10, e)),
        this.pic.uLiveAB.value.set(
          this.seeds[t.a] ?? 0,
          this.aspects[t.a] ?? 1.5,
          this.seeds[t.b] ?? 0,
          this.aspects[t.b] ?? 1.5,
        ),
        this.pic.uPageAB.value.set(
          this.pages[t.a] ?? 1,
          this.masks[t.a] ? 1 : 0,
          this.pages[t.b] ?? 1,
          this.masks[t.b] ? 1 : 0,
        );
      let l =
        t.cur === t.b && this.loaded.B === t.b ? 1 : t.cur === t.a && this.loaded.A === t.a ? 0 : t.mix > 0.5 ? 1 : 0;
      t.mix += (l - t.mix) * damp(9, e);
      let c = Math.max(1, Math.ceil(e / (1 / 120))),
        h = Math.min(e, 0.1) / c;
      for (let g = 0; g < c; g++) {
        REDUCED
          ? ((t.x = this.ptr.x), (t.y = this.ptr.y), (t.vx = t.vy = 0))
          : ((t.vx += (110 * (this.ptr.x - t.x) - 10 * t.vx) * h),
            (t.vy += (110 * (this.ptr.y - t.y) - 10 * t.vy) * h),
            (t.x += t.vx * h),
            (t.y += t.vy * h)),
          (t.sv += (170 * (t.show - t.s) - 12 * t.sv) * h),
          (t.s += t.sv * h);
        let p = Math.max(-0.22, Math.min(0.22, t.vx * 12e-5));
        (t.spinV += (90 * (p - t.spin) - 9 * t.spinV) * h), (t.spin += t.spinV * h);
      }
      let u = this.aspects[t.cur] ?? 1.5,
        f = Math.min(this.W * 0.3, 460) * Math.max(0, 0.7 + 0.3 * t.s),
        d = f / u;
      this.pic.uRect.value.set(t.x, t.y, f, d), this.pic.uView.value.set(this.W, this.H);
      let m = (g) => Math.max(-3e3, Math.min(3e3, g));
      this.pic.uVel.value.set(REDUCED ? 0 : m(t.vx), REDUCED ? 0 : m(t.vy)),
        (this.pic.uSpin.value = REDUCED ? 0 : t.spin),
        (this.pic.uAlpha.value = t.show),
        (this.pic.uMix.value = t.mix),
        this.cover(this.pic.uCropA.value, t.a, u),
        this.cover(this.pic.uCropB.value, t.b, u);
    }
    cover(e, t, n) {
      let s = this.aspects[t] ?? 1.5;
      s > n ? e.set(n / s, 1) : e.set(1, s / n);
    }
    hover(e) {
      (this.hovered = e), this.marks();
    }
    marks() {
      let e = [1, 1, 0, 0],
        t = this.boxes[this.pointed] ?? e;
      this.u.uPoint.value.set(t[0], t[1], t[2], t[3]);
      let n = this.pointed < 0 ? this.boxes[this.hovered] : void 0;
      this.u.uFocus.value.set(...(n ? [n[0] + 2, n[3] - 3, n[2] - 2, n[3] - 2] : e));
    }
    resize(e, t, n) {
      (this.W = e),
        (this.H = t),
        (this.dpr = n),
        this.rt.setSize(Math.round(e * n), Math.round(t * n)),
        this.u.uRes.value.set(e, t),
        this.sky.uView.value.set(e, t),
        (this.sky.uDpr.value = n),
        this.stars.geometry.setDrawRange(0, Math.min(STAR_COUNT, Math.round((e * t) / 1500))),
        this.paint();
    }
    rename(e = !1) {
      e &&
        (this.letGo(),
        (this.was = {
          canvas: this.canvas,
          tex: this.tex,
        }),
        (this.canvas = this.spare),
        (this.tex = makeInkTexture(this.canvas)),
        (this.u.uTex.value = this.tex)),
        PROJECTS.forEach((t, n) => (this.items[n].textContent = localizedProject(t).title)),
        this.paint();
    }
    showOld(e) {
      this.u.uTex.value = e && this.was ? this.was.tex : this.tex;
    }
    letGo() {
      this.was &&
        (this.was.tex.dispose(),
        (this.spare = this.was.canvas),
        (this.spare.width = this.spare.height = 1),
        (this.was = null));
    }
    paint() {
      let { W: e, H: t, dpr: n } = this,
        s = this.canvas,
        r = Math.round(e * n),
        a = Math.round(t * n);
      (r !== s.width || a !== s.height) && ((s.width = r), (s.height = a), this.tex.dispose());
      let o = s.getContext("2d");
      o.setTransform(n, 0, 0, n, 0, 0),
        (o.fillStyle = "#000"),
        o.fillRect(0, 0, e, t),
        (o.globalCompositeOperation = "lighter");
      let l = this.el.getBoundingClientRect(),
        c = [...this.el.querySelectorAll(".full-name, .full-sep")],
        h = [],
        u = [],
        f = [],
        d = [1 / 0, 1 / 0, -1 / 0, -1 / 0];
      for (let g of c) {
        let p = g.getBoundingClientRect(),
          v = getComputedStyle(g);
        (o.font = `${v.fontWeight} ${v.fontSize} ${v.fontFamily}`),
          (o.letterSpacing = v.letterSpacing === "normal" ? "0px" : v.letterSpacing);
        let _ = this.items.indexOf(g);
        (o.fillStyle = g.classList.contains("full-sep") ? "#00ff00" : "#ff0000"), (o.textBaseline = "alphabetic");
        let T = o.measureText("Hg"),
          y = T.fontBoundingBoxAscent,
          b = T.fontBoundingBoxDescent,
          w = p.left - l.left,
          M = p.top - l.top;
        (d[0] = Math.min(d[0], w)),
          (d[1] = Math.min(d[1], M)),
          (d[2] = Math.max(d[2], w + p.width)),
          (d[3] = Math.max(d[3], M + p.height));
        let x = g.textContent || "",
          E = w + parseFloat(v.paddingLeft || "0");
        o.fillText(x, E, M + (p.height - (y + b)) / 2 + y),
          _ >= 0 && (this.boxes[_] = [w, M, w + p.width, M + p.height]);
        let R = Math.round(M),
          I = h.findIndex((D) => Math.abs(D - R) < 4);
        I < 0 && ((I = h.push(R) - 1), u.push(Math.round(M + p.height) + 2), f.push(0));
        let L = 0;
        for (let D = 0; D < x.length; D++) {
          let F = o.measureText(x.slice(0, D + 1)).width;
          (o.fillStyle = `rgb(0,0,${Math.min(255, f[I]++)})`), o.fillRect(E + L, M, F - L, p.height), (L = F);
        }
      }
      o.globalCompositeOperation = "source-over";
      let m = h.map((g, p) => [g, u[p]]).sort((g, p) => g[0] - p[0]);
      m.slice(0, MAX_NAME_ROWS).forEach(([g, p], v) => {
        (this.u.uTop.value[v] = g), (this.u.uBot.value[v] = p);
      }),
        (this.u.uN.value = Math.min(MAX_NAME_ROWS, m.length)),
        (this.u.uSpan.value = (this.u.uN.value - 1) * 0.1 + Math.max(0, ...f) * 0.012 + 0.12),
        d[0] < d[2] && this.sky.uAvoid.value.set(d[0], d[1], d[2], d[3]),
        this.marks(),
        (this.tex.needsUpdate = !0);
    }
    render() {
      this.u.uOpen.value = REDUCED ? (this.open > 0 ? 1 : 0) : this.open;
      let e = Math.min(1, Math.max(0, (this.open - 0.82) / 0.18));
      (this.u.uDots.value = REDUCED ? (this.open > 0 ? 1 : 0) : e * e * (3 - 2 * e)),
        this.renderer.setRenderTarget(this.rt),
        this.renderer.setClearColor(this.bg, 1),
        this.renderer.clear(),
        this.renderer.render(this.scene, this.cam);
    }
    setInteractive(e) {
      (this.el.hidden = !1),
        this.el.classList.toggle("on", e),
        this.el.setAttribute("aria-hidden", e ? "false" : "true");
      for (let t of this.items) t.tabIndex = e ? 0 : -1;
      if (e)
        for (let t of PROJECTS) {
          loadPicture(t.takes[0].src);
          let n = maskPathFor(t.takes[0].src);
          n && loadPicture(n);
        }
      e || this.point(-1);
    }
  };
gsap.registerPlugin(SplitText, CustomEase);
CustomEase.create("hc.out", "0.16, 1, 0.3, 1");
CustomEase.create("hc.in", "0.7, 0, 0.84, 0");
gsap.defaults({
  ease: "hc.out",
  duration: 0.6,
});
var splitByElement = new Map();
function splitIntoLines(i) {
  revertSplit(i);
  let e = SplitText.create(i, {
    type: "lines,words,chars",
    linesClass: "ln",
    wordsClass: "wd",
    charsClass: "ch",
    aria: "auto",
  });
  return splitByElement.set(i, e), e.lines;
}
var splitTargetsIn = (i) => [...(i.matches("[data-split]") ? [i] : []), ...i.querySelectorAll("[data-split]")],
  preparedReveals = new Map();
function prepareTextReveal(i, e = 75, t = 0, n = 1) {
  REDUCED ||
    (preparedReveals.get(i)?.tl.kill(),
    preparedReveals.set(i, {
      w: i.clientWidth,
      tl: buildTextRevealTimeline(i, e, t, 0, !0, n),
    }));
}
function playTextReveal(i, e = 0, t = 75, n = 0, s = 1) {
  gsap.killTweensOf(i),
    gsap.set(i, {
      opacity: 1,
      y: 0,
    });
  let r = preparedReveals.get(i);
  return (
    preparedReveals.delete(i),
    r && r.w === i.clientWidth
      ? (e > 0 ? gsap.delayedCall(e / 1e3, () => void r.tl.play()) : r.tl.play(), r.tl)
      : (r?.tl.kill(), buildTextRevealTimeline(i, t, n, e, !1, s))
  );
}
function buildTextRevealTimeline(i, e, t, n = 0, s = !1, r = 1) {
  let a = gsap.timeline({
    delay: n / 1e3,
    paused: s,
  });
  if (REDUCED)
    return (
      a.from(i, {
        opacity: 0,
        duration: 0.2,
        ease: "none",
      }),
      a
    );
  let o = 0,
    l = splitTargetsIn(i);
  for (let h of l) {
    let u = splitIntoLines(h),
      f = 0.18 * (parseFloat(getComputedStyle(h).fontSize) || 16);
    u.forEach((d) => {
      let m = (o * e + (o > 0 ? t : 0)) / 1e3,
        g = [...d.querySelectorAll(".ch")],
        p = Math.min(0.022, 0.6 / Math.max(1, g.length)) * r,
        v = p * Math.max(0, g.length - 1);
      a.fromTo(
        d,
        {
          y: f,
        },
        {
          y: 0,
          duration: v + 0.5 * r,
          ease: "power2.out",
        },
        m,
      ),
        g.length
          ? a.fromTo(
              g,
              {
                opacity: 0,
              },
              {
                opacity: 1,
                duration: 0.42 * r,
                ease: "power2.out",
                stagger: {
                  each: p,
                },
              },
              m,
            )
          : a.fromTo(
              d,
              {
                opacity: 0,
              },
              {
                opacity: 1,
                duration: 0.42 * r,
                ease: "power2.out",
              },
              m,
            ),
        o++;
    });
  }
  let c = [...i.querySelectorAll("[data-fade]")];
  if (c.length) {
    gsap.killTweensOf(c);
    let h = (o * e + (o > 1 ? t : 0)) / 1e3;
    c.forEach((u, f) => {
      f > 0 && (h += (parseFloat(u.dataset.fade || "") || 0.06) * r),
        a.fromTo(
          u,
          {
            y: 6,
            opacity: 0,
          },
          {
            y: 0,
            opacity: 1,
            duration: 0.7 * r,
            ease: "power3.out",
          },
          h,
        );
    });
  }
  return (
    a.eventCallback("onComplete", () => {
      for (let h of l) revertSplit(h);
    }),
    a
  );
}
function fadeOutText(i, e = 260) {
  let t = (REDUCED ? 120 : e) / 1e3;
  return gsap.timeline().to(
    i,
    {
      opacity: 0,
      y: -4,
      duration: t,
      ease: "power2.in",
    },
    0,
  );
}
function clearTextReveal(i) {
  let e = [i, ...i.querySelectorAll(".ln, .wd, .ch, [data-fade]")];
  gsap.killTweensOf(e);
  let t = e.filter((n) => n.style.opacity || n.style.transform);
  t.length &&
    gsap.set(t, {
      clearProps: "opacity,transform",
    });
}
function revertSplitsIn(i) {
  for (let e of splitTargetsIn(i)) revertSplit(e);
}
function revertSplit(i) {
  splitByElement.get(i)?.revert(), splitByElement.delete(i);
}
var SHEET_FOV = 40,
  setUniformIfChanged2 = (i, e) => void (i.value !== e && (i.value = e)),
  SCROLL_IN = {
    FROM: 0.9,
    T: 1,
    FADE: 0.3,
    CASCADE: 0.28,
  },
  sheetPictureVert = `
uniform vec2  uView;
uniform vec2  uPos;     // centre (px, y down)
uniform vec2  uBox;     // size (px)
uniform float uPull;    // -1..1: the scroll's speed
uniform float uMove;    // 0 still, 1 flowing: the bend comes only with the scroll
uniform float uScrollPx;
uniform vec2  uEdges;   // top and bottom of the sheet (px)
uniform float uWob;     // ring after landing
uniform float uTime;
varying vec2 vUv;
varying float vBend;
varying float vY;       // its height on the screen (px, y down)
// (round 110) its picture's flow at this point (src/core/live.ts), for its
// pixels
uniform vec2  uCrop;
uniform float uAspect;
uniform float uSeed;
uniform float uAmt;
uniform float uPageF;
${liveFlowGlsl}
varying vec2 vFlow;
void main() {
  vUv = uv;
  vFlow = uAmt > 0.0 ? liveFlow(pageUV((uv - 0.5) * uCrop + 0.5, uPageF, uSeed), uAspect * uPageF, uSeed) : vec2(0.0);
  vec2 px = uPos + (uv - 0.5) * uBox * vec2(1.0, -1.0);
  vY = px.y;
  // THE BEND (ProjectPage's "k\u0131vr\u0131lma", its locked tuning): every vertex
  // follows a depth curve at its own screen height, a real bend, not a
  // shift. A wide bump at the middle of the sheet and a wave dragged along
  // by the scroll, its height growing with the speed; both weighted by the
  // motion, so a still page is flat and the curve rises only as it flows.
  float hgt = uEdges.y - uEdges.x;
  float fy = (px.y - uEdges.x) / hgt;
  float gt = fy - 0.5;
  float bump = hgt * 0.145 * exp(-gt * gt) * uMove;
  float ph = fy * 6.8 + uScrollPx * 2.1 * 0.001;
  float wave = hgt * 0.175 * abs(uPull) * sin(ph);
  // (into the depth, away from you, as on ProjectPage: the pictures never
  // grow past the canvas)
  float z = -(bump + wave);
  vBend = clamp(cos(ph) * abs(uPull) * 2.0 - 2.0 * gt * exp(-gt * gt) * 0.87, -1.0, 1.0) * uMove;
  float nx = uv.x - 0.5;
  z += uWob * uBox.y * 0.07 * sin(nx * 6.2832 + uTime * 11.0) * sin(uv.y * 3.14159);
  vec3 w = vec3(px.x - uView.x * 0.5, uView.y * 0.5 - px.y, z);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}
`,
  sheetPictureFrag = `
uniform sampler2D uTex;
uniform vec2 uCrop;
uniform float uAlpha;
uniform float uHas;
uniform vec3  uWait;  // a picture on its way: a pale (or dark) card
uniform vec2  uBox;   // the box (px), for its corners
uniform float uAspect;  // the picture's own shape
uniform float uSeed;
uniform float uAmt;     // how alive (src/core/live.ts)
uniform sampler2D uMask;
uniform float uHasMask;
uniform float uPageF;   // a website: the window's share of its page
// (phones, round 48) where the pictures come out from under the type and
// where they go into the foot of the sheet: gone at x, whole at y; whole at
// z, gone at w (px, y down; out of reach on a computer)
uniform vec4  uFade;
// (round 75) the canvas it shows in: its box (CSS px, y down), and its sides'
// bow (px), how far the scroll draws it in, its corners (px) and the device
// px to a CSS px: inside the canvas's own edges as they bend (src/ribbon.ts
// uStretch, uSqueeze), not inside a straight line short of them
uniform vec4  uClipB;
uniform vec4  uClipK;
uniform vec2  uView;
varying vec2 vUv;
varying float vBend;
varying float vY;
varying vec2 vFlow;
${liveAtGlsl}
void main() {
  vec2 t = (vUv - 0.5) * uCrop + 0.5;
  // alive (a website only where its picture is)
  vec2 ps = pageUV(t, uPageF, uSeed);
  float amt = uAmt * (uHasMask > 0.5 ? texture2D(uMask, ps).r : 1.0);
  // (round 59: arriving late, it comes into focus: a blur that clears,
  // from the picture's own smaller copies)
  float blur = 4.0 * (1.0 - uHas);
  vec3 ph = texture2D(uTex, liveAt(ps, uAspect * uPageF, uSeed, amt, vFlow), blur).rgb;
  ph += vec3(1.0, 0.98, 0.95) * liveSheen(t, uSeed, amt) * (0.3 + 0.7 * smoothstep(0.2, 0.85, dot(ph, vec3(0.3, 0.59, 0.11))));
  // a picture still on its way is a pale card; it comes up when it arrives
  vec3 c = mix(uWait, ph, uHas);
  // the bend's light: a faint brightening and shading along the curve
  c *= 1.0 + 0.06 * vBend;
  // every picture has softly rounded corners (3 px)
  vec2 q = abs(vUv - 0.5) * uBox - (uBox * 0.5 - 3.0);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 3.0;
  float m = clamp(0.5 - d, 0.0, 1.0);
  m *= smoothstep(uFade.x, uFade.y, vY) * (1.0 - smoothstep(uFade.z, uFade.w, vY));
  vec2 fp = vec2(gl_FragCoord.x, uView.y * uClipK.w - gl_FragCoord.y) / uClipK.w;
  float sv = sin(3.14159 * clamp((fp.y - uClipB.y) / max(uClipB.w, 1.0), 0.0, 1.0));
  vec2 hc = vec2(uClipB.z * 0.5 - uClipK.y * uClipB.z * 0.014 * (0.5 + 0.5 * sv), uClipB.w * 0.5 - uClipK.y * uClipB.w * 0.006);
  vec2 qc = abs(fp - vec2(uClipB.x + uClipB.z * 0.5 + uClipK.x * sv, uClipB.y + uClipB.w * 0.5)) - (hc - uClipK.z);
  float dc = length(max(qc, 0.0)) + min(max(qc.x, qc.y), 0.0) - uClipK.z;
  m *= clamp(0.5 - dc * uClipK.w, 0.0, 1.0);
  gl_FragColor = vec4(c, uAlpha * m);
}
`;
function pageBox(i, e) {
  let t = i < 760,
    n = t ? 10 : Math.max(16, i * 0.033),
    s = t ? 10 : Math.max(14, e * 0.024);
  return {
    x: n,
    y: s,
    w: i - 2 * n,
    h: e - 2 * s,
  };
}
var SheetPage = class {
  constructor(e, t = "sheet") {
    this.renderer = e;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(SHEET_FOV, 1, 10, 2e4);
    this.project = null;
    this.takes = [];
    this.film0 = null;
    this.pics = [];
    this.geo = new THREE.PlaneGeometry(1, 1, 24, 24);
    this.sc = {
      target: 0,
      current: 0,
      vel: 0,
      period: 1,
      total: 1,
      touchY: null,
      touchT: 0,
      touchVel: 0,
      finger: !1,
    };
    this.glide = null;
    this.trail = [];
    this.pull = 0;
    this.move = 0;
    this.squeeze = 0;
    this.wob = 0;
    this.hero = null;
    this.heroIndex = 0;
    this.contentAlpha = 0;
    this.inT = -1;
    this.ringOff = 0;
    this.autoTo = null;
    this.W = 1;
    this.H = 1;
    this.rect = {
      x: 0,
      y: 0,
      w: 1,
      h: 1,
    };
    this.col = {
      x: 0,
      top: 0,
      w: 1,
      gap: 64,
    };
    this.narrow = !1;
    this.wait = new THREE.Vector3().setScalar(0.92);
    this.maxH = 1;
    this.clip = null;
    this.dash = NaN;
    this.progress = 0;
    this.printRing = () => {};
    this.keep = null;
    this.spare = [];
    this.all = {
      uView: {
        value: new THREE.Vector2(),
      },
      uScrollPx: {
        value: 0,
      },
      uEdges: {
        value: new THREE.Vector2(),
      },
      uTime: {
        value: 0,
      },
      uFade: {
        value: new THREE.Vector4(-1e6, -999999, 1e6, 1000001),
      },
    };
    this.fitKey = "";
    this.showing = !1;
    this.clipB = new THREE.Vector4();
    this.clipK = new THREE.Vector4();
    (this.el = document.getElementById(t)),
      (this.ringEl = this.el.querySelector(".sh-ring circle:not(.bg)")),
      (this.colEl = this.el.querySelector(".sh-col"));
  }
  scrollIn() {
    let e = this.sc,
      t = this.rect,
      n = e.target - SCROLL_IN.FROM * Math.max(1, t.y + t.h - this.col.top);
    if (
      ((e.current = n),
      (e.finger = !0),
      (this.glide = REDUCED
        ? null
        : {
            from: n,
            to: e.target,
            T: SCROLL_IN.T,
            t: 0,
            auto: !0,
          }),
      REDUCED && (e.current = e.target),
      (this.inT = 0),
      REDUCED)
    )
      return;
    let s = (3 * (e.target - n)) / SCROLL_IN.T;
    (e.vel = s), (this.pull = clamp(s / 1400, -1, 1)), (this.move = Math.min(1, Math.abs(s) / 500));
  }
  get stacked() {
    return this.narrow;
  }
  setPaper(e) {
    this.wait.setScalar(0.92 + (0.16 - 0.92) * e);
  }
  typeset(e) {
    (this.project = e), this.fill(e), this.layout();
  }
  load(e) {
    this.project = e;
    for (let t of this.pics) this.scene.remove(t.mesh), this.spare.push(t);
    (this.pics = []),
      (this.takes = e.takes.map((t) => {
        let n = pictureNow(t.src),
          s = maskPathFor(t.src),
          r = t.page ? t.h / t.page : 1,
          a = {
            tex: n?.tex ?? null,
            aspect: t.page ? t.w / t.h : (n?.aspect ?? t.w / t.h),
            shown: n ? 1 : 0,
            seed: seedFromPath(t.src),
            mask: null,
            amt: s ? 0 : LIVE_AMOUNT,
            pageF: r,
          };
        return (
          s &&
            loadPicture(s).then((o) => {
              (a.mask = o.tex), (a.amt = LIVE_AMOUNT);
            }),
          n ||
            loadPicture(t.src).then((o) => {
              (a.tex = o.tex), t.page || (a.aspect = o.aspect), this.layout();
            }),
          a
        );
      })),
      this.fill(e),
      (this.glide = null),
      (this.sc.target = this.sc.current = 0),
      (this.ringOff = 0),
      (this.autoTo = null),
      (this.heroIndex = 0),
      (this.inT = -1),
      this.layout();
  }
  kept() {
    if (!this.keep) {
      let e = this.addPic(0);
      this.scene.remove(e.mesh), this.pics.splice(this.pics.indexOf(e), 1), (this.keep = e.mesh);
    }
    return this.keep;
  }
  get materials() {
    return sceneMaterials(this.kept());
  }
  warm(e) {
    let t = this.kept();
    this.scene.add(t),
      this.renderer.setRenderTarget(e),
      this.renderer.render(this.scene, this.camera),
      this.scene.remove(t);
  }
  addPic(e) {
    let t = this.spare.pop();
    if (t)
      return (
        Object.assign(t, {
          take: e,
          y: 0,
          h: 0,
          w: 0,
        }),
        this.scene.add(t.mesh),
        this.pics.push(t),
        t
      );
    let n = this.all,
      s = {
        uView: n.uView,
        uPos: {
          value: new THREE.Vector2(),
        },
        uBox: {
          value: new THREE.Vector2(1, 1),
        },
        uPull: {
          value: 0,
        },
        uMove: {
          value: 0,
        },
        uScrollPx: n.uScrollPx,
        uEdges: n.uEdges,
        uWob: {
          value: 0,
        },
        uTime: n.uTime,
        uTex: {
          value: null,
        },
        uFade: n.uFade,
        uCrop: {
          value: new THREE.Vector2(1, 1),
        },
        uAlpha: {
          value: 0,
        },
        uHas: {
          value: 0,
        },
        uWait: {
          value: this.wait,
        },
        uAspect: {
          value: 1.5,
        },
        uSeed: {
          value: 0,
        },
        uAmt: {
          value: 0,
        },
        uMask: {
          value: null,
        },
        uHasMask: {
          value: 0,
        },
        uPageF: {
          value: 1,
        },
        uClipB: {
          value: this.clipB,
        },
        uClipK: {
          value: this.clipK,
        },
        uLiveT: liveTimeUniform,
      },
      r = new THREE.Mesh(
        this.geo,
        new THREE.ShaderMaterial({
          vertexShader: sheetPictureVert,
          fragmentShader: sheetPictureFrag,
          uniforms: s,
          transparent: !0,
          depthTest: !1,
        }),
      );
    (r.frustumCulled = !1), this.scene.add(r);
    let a = {
      mesh: r,
      u: s,
      take: e,
      y: 0,
      h: 0,
      w: 0,
    };
    return this.pics.push(a), a;
  }
  fill(e) {
    revertSplitsIn(this.el);
    let t = (r) => this.el.querySelector(r),
      n = localizedProject(e);
    (t(".sh-title").textContent = n.title), (t(".sh-text").textContent = n.text), (t(".sh-meta").innerHTML = "");
    let s = [n.place.toUpperCase(), ...e.meta, String(e.year)];
    for (let r of s) {
      let a = document.createElement("span");
      (a.className = "chip"), (a.dataset.fade = ""), (a.textContent = r), t(".sh-meta").appendChild(a);
    }
    t(".sh-count").textContent = takesLabel(e.takes.length);
  }
  resize(e, t) {
    (this.W = e),
      (this.H = t),
      (this.camera.aspect = e / t),
      this.camera.position.set(0, 0, t / 2 / Math.tan((SHEET_FOV * Math.PI) / 360)),
      this.camera.updateProjectionMatrix(),
      this.layout();
  }
  layout() {
    let { W: e, H: t } = this,
      n = (this.rect = pageBox(e, t));
    if (
      ((this.narrow = e < 760),
      Object.assign(this.el.style, {
        left: `${n.x}px`,
        top: `${n.y}px`,
        width: `${n.w}px`,
        height: `${n.h}px`,
      }),
      this.el.classList.toggle("narrow", this.narrow),
      this.fitCol(),
      this.narrow)
    ) {
      let c = this.colEl;
      this.col = {
        x: n.x + 16,
        top: n.y + c.offsetTop + c.offsetHeight + 18,
        w: n.w - 32,
        gap: 16,
      };
      let h = c.querySelector(".sh-social"),
        u = this.el.querySelector(".sh-nav");
      this.el.style.setProperty("--nav-y", `${c.offsetTop + h.offsetTop + (h.offsetHeight - u.offsetHeight) / 2}px`);
    } else
      this.col = {
        x: n.x + n.w * 0.415,
        top: n.y + 44,
        w: n.w * 0.5,
        gap: 64,
      };
    if (!this.takes.length) return;
    let s = this.takes.map((c) => this.col.w / c.aspect);
    this.maxH = Math.max(...s);
    let r = s.reduce((c, h) => c + h + this.col.gap, 0),
      a = n.h + 2 * (this.maxH + this.col.gap) + (this.col.top - n.y),
      o = Math.max(2, Math.ceil(a / r) + 1);
    for (; this.pics.length < o * this.takes.length; ) this.addPic(this.pics.length % this.takes.length);
    let l = 0;
    for (let c of this.pics) (c.w = this.col.w), (c.h = s[c.take]), (c.y = l), (l += c.h + this.col.gap);
    (this.sc.period = r), (this.sc.total = this.pics.length > 0 ? l : 1);
  }
  fitCol() {
    let e = this.colEl,
      t = this.el.querySelector(".sh-nav");
    if (this.el.hidden) return;
    let n = `${this.project?.slug}|${this.rect.w}x${this.rect.h}|${this.narrow}`;
    if (n === this.fitKey) return;
    this.fitKey = n;
    let s = 1;
    for (let r = 0; r < 5; r++) {
      e.style.setProperty("--sf", s.toFixed(3));
      let a = this.narrow ? this.rect.h * 0.55 - e.offsetTop : t.offsetTop - 14 - e.offsetTop,
        o = e.offsetHeight;
      if (o <= a) break;
      s = Math.max(0.5, s * Math.max(0.6, a / o) * 0.97);
    }
  }
  placed(e) {
    let t = this.sc,
      n = this.col.top - this.rect.y + this.maxH + this.col.gap,
      s = e.y - t.current,
      r = -n;
    return this.col.top + r + ((((s - r) % t.total) + t.total) % t.total);
  }
  pickHero() {
    let e = 1 / 0;
    this.pics.forEach((t, n) => {
      if (t.take !== 0) return;
      let s = Math.abs(this.placed(t) - this.col.top);
      s < e && ((e = s), (this.heroIndex = n));
    });
  }
  heroSlot() {
    let e = this.pics[this.heroIndex],
      t = this.takes[0],
      n = this.col.w;
    return e
      ? {
          x: this.col.x,
          y: this.placed(e),
          w: n,
          h: e.h,
        }
      : {
          x: this.col.x,
          y: this.col.top,
          w: n,
          h: n / (t ? t.aspect : 1.5),
        };
  }
  toFirst() {
    let e = this.sc,
      t = Math.round(e.current / e.period) * e.period,
      n = ((t % e.total) + e.total) % e.total,
      s = this.pics.findIndex((o) => o.take === 0 && Math.abs(o.y - n) < 0.5);
    s >= 0 && (this.heroIndex = s);
    let r = Math.abs(t - e.current);
    if (((e.touchVel = 0), r < 1)) return (e.target = e.current = t), (this.glide = null), 0;
    let a = clamp(0.42 + r / 2600, 0.42, 0.85);
    return (
      (e.finger = !0),
      (e.target = e.current),
      (this.glide = {
        from: e.current,
        to: t,
        T: a,
        t: 0,
      }),
      a
    );
  }
  wheel(e) {
    let t = e.deltaY;
    e.deltaMode === 1 ? (t *= 16) : e.deltaMode === 2 && (t *= this.H),
      (this.sc.finger = !1),
      (this.glide = null),
      (this.sc.target += t);
  }
  touchStart(e, t, n = !1) {
    let s = this.sc;
    (s.touchY = e),
      (s.touchT = t),
      (s.touchVel = 0),
      (s.finger = n),
      (this.glide = null),
      n && (s.target = s.current),
      (this.trail.length = 0),
      this.trail.push(t, s.target);
  }
  touchMove(e, t, n = 1.25) {
    let s = this.sc;
    if (s.touchY === null) return;
    let r = -(e - s.touchY) * (s.finger ? 1 : n);
    if (
      ((s.target += r), (s.touchVel = r / (Math.max(1, t - s.touchT) / 1e3)), (s.touchY = e), (s.touchT = t), s.finger)
    ) {
      let a = this.trail;
      for (a.push(t, s.target); a.length > 4 && t - a[2] > 100; ) a.splice(0, 2);
    }
  }
  touchEnd(e) {
    let t = this.sc;
    if (((t.touchY = null), !t.finger)) return;
    let n = this.trail;
    if (n.length < 4 || e - n[n.length - 2] >= 80) return;
    let s = (n[n.length - 1] - n[1]) / Math.max(0.016, (n[n.length - 2] - n[0]) / 1e3);
    Math.abs(s) > 30 &&
      (this.glide = {
        from: t.target,
        to: t.target + s * 0.68,
        T: 2.04,
        t: 0,
      });
  }
  update(e, t) {
    let n = this.sc,
      s = this.glide;
    if (s) {
      s.t += e;
      let _ = Math.min(1, s.t / s.T);
      (n.target = s.to + (s.from - s.to) * (1 - _) ** 3), s.auto && (this.autoTo = s.to), _ >= 1 && (this.glide = null);
    } else
      n.touchY === null &&
        !n.finger &&
        Math.abs(n.touchVel) > 1 &&
        ((n.target += n.touchVel * e), (n.touchVel *= Math.exp(-e * 3.5)));
    let r = n.current,
      a = n.target - n.current;
    if (Math.abs(a) > 0.01) {
      let _ = n.finger
        ? Math.abs(a) * (1 - Math.exp(-e / 0.05))
        : Math.max(Math.abs(a) * (1 - Math.exp(-e / 0.42)), 120 * e);
      n.current += Math.sign(a) * Math.min(Math.abs(a), _);
    } else n.current = n.target;
    let o = (n.current - r) / Math.max(e, 1e-4);
    n.vel += (o - n.vel) * damp(1 / 0.12, e);
    let l = REDUCED ? 0 : clamp(n.vel / 1400, -1, 1);
    this.pull += (l - this.pull) * damp(l * l > this.pull * this.pull ? 9 : 5.5, e);
    let c = REDUCED ? 0 : Math.min(1, Math.abs(n.vel) / 500);
    this.move += (c - this.move) * (1 - Math.exp(-e * 5));
    let h = REDUCED || this.glide?.auto ? 0 : n.vel > 0 ? -1.3 * Math.min(1, n.vel / 1800) : Math.min(1, -n.vel / 1800);
    (this.squeeze += (h - this.squeeze) * damp(Math.abs(h) > Math.abs(this.squeeze) ? 7 : 3.5, e)),
      this.autoTo !== null && ((this.ringOff = n.current - this.autoTo), this.glide?.auto || (this.autoTo = null));
    let u = Math.round((n.current - this.ringOff) * 1e3) / 1e3,
      f = Math.round((100 - ((((u % n.period) + n.period) % n.period) / n.period) * 100) * 2) / 2;
    (this.progress = (100 - f) / 100), this.ringEl && f !== this.dash && this.printRing(this.ringEl, (this.dash = f));
    let d = this.rect;
    (this.showing = !1), this.inT >= 0 && (this.inT += e);
    let m = this.inT < 0 || REDUCED ? 0 : (1 - Math.min(1, this.inT / SCROLL_IN.T)) ** 3,
      g = this.inT < 0 ? 0 : REDUCED ? 1 : Math.min(1, this.inT / SCROLL_IN.FADE),
      p = g * g * (3 - 2 * g),
      v = this.all;
    v.uView.value.set(this.W, this.H),
      (v.uTime.value = t),
      v.uEdges.value.set(d.y, d.y + d.h),
      (v.uScrollPx.value = n.current),
      this.narrow
        ? v.uFade.value.set(this.col.top - 16, this.col.top + 36, d.y + d.h - 70, d.y + d.h - 8)
        : v.uFade.value.set(-1e6, -999999, 1e6, 1000001);
    for (let _ = 0; _ < this.pics.length; _++) {
      let T = this.pics[_],
        y = this.takes[T.take];
      y.tex && y.shown < 1 && (y.shown = Math.min(1, y.shown + e * 1.6));
      let b = this.col.x,
        w = this.placed(T);
      m > 0 && (w += SCROLL_IN.CASCADE * d.h * m * clamp((w - this.col.top) / d.h, 0, 1.6));
      let M = T.w,
        x = T.h,
        E = _ === this.heroIndex,
        R = (E ? 1 : this.contentAlpha) * p;
      E &&
        this.hero &&
        ((b = this.hero.rect.x),
        (w = this.hero.rect.y),
        (M = this.hero.rect.w),
        (x = this.hero.rect.h),
        (R = this.hero.alpha));
      let I = x + 400;
      if (((T.mesh.visible = R > 0.002 && w < this.H + I && w + x > -I), !T.mesh.visible)) continue;
      this.showing = !0;
      let L = T.u,
        D = T.take === 0 && this.film0 && this.film0.slug === this.project?.slug ? this.film0.tex : null;
      (L.uTex.value = D ?? y.tex),
        (L.uMask.value = y.mask),
        setUniformIfChanged2(L.uAspect, y.aspect),
        setUniformIfChanged2(L.uSeed, y.seed),
        setUniformIfChanged2(L.uAmt, D ? 0 : y.amt),
        setUniformIfChanged2(L.uHasMask, y.mask ? 1 : 0),
        setUniformIfChanged2(L.uPageF, y.pageF),
        setUniformIfChanged2(L.uHas, y.tex ? y.shown * y.shown * (3 - 2 * y.shown) : 0),
        L.uPos.value.set(b + M / 2, w + x / 2),
        L.uBox.value.set(M, x),
        setUniformIfChanged2(L.uPull, E && this.hero ? 0 : this.pull),
        setUniformIfChanged2(L.uMove, E && this.hero ? 0 : this.move),
        setUniformIfChanged2(L.uWob, E ? this.wob : this.wob * 0.4),
        setUniformIfChanged2(L.uAlpha, R);
      let F = M / Math.max(x, 1),
        N = y.aspect;
      N > F ? L.uCrop.value.set(F / N, 1) : L.uCrop.value.set(1, N / F);
    }
  }
  render(e) {
    let t = this.clip ?? this.rect,
      n = this.renderer,
      s = e.width / this.W,
      r = t.bow ?? 0;
    this.clipB.set(t.x, t.y, t.w, t.h), this.clipK.set(r, Math.max(0, this.squeeze), 22, s);
    let a = t.x + Math.min(0, r),
      o = t.x + t.w + Math.max(0, r);
    e.scissor.set(Math.floor(a * s), Math.floor((this.H - t.y - t.h) * s), Math.ceil((o - a) * s), Math.ceil(t.h * s)),
      (e.scissorTest = !0),
      n.setRenderTarget(e),
      n.render(this.scene, this.camera),
      (e.scissorTest = !1);
  }
};
var LAYER_CORNER_RADIUS = 22,
  makeFilmLayerUniforms = () => ({
    box: new THREE.Vector4(0, 0, 0, 0),
    K: new THREE.Vector4(0, 0, 0, 0),
    F: new THREE.Vector4(0, 0, 1, 0.07),
    V: new THREE.Vector4(0, 0, 0, 0),
    P: new THREE.Vector4(14, 1, 1, 0),
    keep: new THREE.Vector4(0, 0, 0, 0),
    ui: new THREE.Vector4(0, 0, 0, 0),
    bar: new THREE.Vector4(0, 0, 0, 0),
    from: new THREE.Vector4(0, 0, 0, 0),
    clip: new THREE.Vector4(-1e5, -1e5, 2e5, 2e5),
    clipK: new THREE.Vector2(),
    full: new THREE.Vector4(),
    twist: new THREE.Vector2(0, 1),
    curl: new THREE.Vector2(),
  }),
  fullscreenVert = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`,
  dentFieldFrag = `
uniform sampler2D tPrev;
uniform vec2  uTexel;   // one texel of the map
uniform vec2  uRes;     // CSS px
uniform vec2  uP;       // the fingertip (px, y up)
uniform vec2  uQ;       // the pointer itself (the push follows the hand, not the floating tip)
uniform float uRadius;  // px
uniform float uPress;   // 0..1, how hard it presses now
uniform float uDt;      // s
uniform float uC2;      // tension: how strongly a point follows its neighbours
uniform float uK0;      // how strongly the sheet wants to lie flat
uniform float uKF;      // how firmly the finger holds the sheet down
uniform float uDamp;    // what is left of the sheet's motion after a step
uniform vec2  uVel;     // the hand's velocity (px per ms, y up)
uniform float uRelaxV;  // what is left of the push after a step
varying vec2 vUv;
void main() {
  vec4 o = texture2D(tPrev, vUv);
  float h = o.r;
  float lap = texture2D(tPrev, vUv - vec2(uTexel.x, 0.0)).r + texture2D(tPrev, vUv + vec2(uTexel.x, 0.0)).r
            + texture2D(tPrev, vUv - vec2(0.0, uTexel.y)).r + texture2D(tPrev, vUv + vec2(0.0, uTexel.y)).r - 4.0 * h;
  float d = length(vUv * uRes - uP) / uRadius;
  float target = uPress * exp(-d * d * 2.6);
  float touch = exp(-d * d * 1.3);
  float a = uC2 * lap - uK0 * h + uKF * (target - h) * touch;
  float v = (o.g + a * uDt) * uDamp;
  h += v * uDt;
  // the push: the hand's velocity, written in a narrow lane, fading
  vec2 ov = o.ba * uRelaxV;
  float lane = smoothstep(0.6, 0.0, length(vUv * uRes - uQ) / uRadius);
  vec2 pv = mix(ov, uVel, lane * step(dot(ov, ov), dot(uVel, uVel) * lane + 1e-6));
  gl_FragColor = vec4(h, v, pv);
}
`,
  pageCompositorFrag = `
uniform sampler2D tScene;
uniform sampler2D tInk;
uniform sampler2D tMap;
uniform vec2  uRes;     // CSS px
uniform vec2  uTexel;   // one texel of the map
uniform float uDeep;    // px of depth at the bottom of a full dip
uniform float uBend;    // px the print follows a slope of 1
uniform float uLight;   // how strongly the slopes catch light and shade
uniform float uGloss;
uniform float uGain;    // px of push per px/ms of the hand
uniform float uMax;     // px, the most a pixel is pushed
uniform float uSplit;   // share of the push by which the colours part
uniform float uFlat;    // 1: the sheet lies asleep, exactly flat (round 45)
uniform float uStill;   // (round 108) 1: the print is not drawn into the dent (the FULL page: its names swell under the pointer instead, src/list.ts lens)
uniform float uInkIn;   // (round 56) the type uncovered by a soft sweep from the left as the site comes in on a phone; 1: all of it
// (round 70, a phone or a tablet) the type coming in on the GPU
// (src/core/unveil.ts): its map, and how far it has come (x: on, y: s
// since it began, z: what is left of it as it goes, w: how far it has
// lifted then, px); each open page's type a layer of its own, the same,
// and shown only inside its canvas (a rounded box, px, y down), moved
// with it (xy, px; z: the box's corner)
uniform sampler2D tRev;
uniform vec4  uRev;
uniform sampler2D tLay0;
uniform sampler2D tRev0;
uniform vec4  uLay0;
uniform vec4  uClip0;
uniform vec3  uOff0;
uniform sampler2D tLay1;
uniform sampler2D tRev1;
uniform vec4  uLay1;
uniform vec4  uClip1;
uniform vec3  uOff1;
uniform vec3  uPace;    // the letters' pace in each
uniform float uDpr;
// (round 72) the part of the screen each layer's texture holds (x, y from
// the top left, w, h; 0..1: a page's type printed ahead holds only as far
// as it reaches); its progress ring, drawn here on a tablet (centre, radius,
// line, px; r 0: none), how far round it has come, its colours
uniform vec4  uSub0;
uniform vec4  uSub1;
uniform vec4  uRing0;
uniform vec4  uRing1;
uniform vec2  uRingK;
uniform vec2  uBow;     // (round 75) each layer's canvas's sides bowed, px (src/main.ts bowIn)
uniform float uSqueeze; // (round 86) how far the open page's canvas is drawn in (src/ribbon.ts uSqueeze; 0 or more)
uniform vec3  uRingFg;
uniform vec3  uRingBg;
// (round 70, a phone or a tablet) the newsletter field's neon ring, drawn
// here as src/ink.ts paints it: its box (px, y down), its line (px), how
// far its glow reaches, where its colours and its running head have turned
// to (rad), how much of it shows (0: none)
uniform vec4  uNeon;
uniform vec4  uNeonP;
uniform float uNeonA;
// (round 117, the owner's word: a portal shutting, its words were seen past
// it, over the band; they are in it) the hole a ring's pane lies in: its
// centre, radius and wobble (px, y down; radius < 0: none), its clock, and
// the pane's box (px: x0, y0, x1, y1), where its type is held in it
uniform vec4  uHole;
uniform float uHoleT;
uniform vec4  uHoleBox;
// (round 72, a phone or a tablet) the music's bars, drawn here (printed,
// each change of theirs was a few pixels sent to the GPU, ~3 ms a time on
// a phone): the icon's box (px, y down), each bar's half length (in the
// icon's 24 units), the line (px), its colour and how much shows; and how
// much of the page's own type shows (the corner labels stepping aside as a
// project opens, faded here, not printed again every frame of it)
uniform vec4  uEq;
uniform float uEqH[5];
uniform float uEqS;
uniform vec4  uEqC;
uniform vec2  uUi;      // (x: how much shows; y: how far the labels have stepped aside, px: up above the middle, down below it)
// (round 103) THE PROJECT'S FILM, ON ITS CANVAS (src/main.ts film), drawn
// with the page, so the dent presses it and the light lies on it as on the
// rest; (round 105) the page's first work grown into it, as a card grows
// into its page. Two at once (round 104: the film open on the page turned
// away goes with it, the next page's comes in open with it), each: its
// sheet now (box, px, y down); K: its corners (px), how far it has come out
// of its work (0 the work, 1 its place), how much of the film shows on it,
// how much of the sheet shows; F: (x spare), whether it shows its work
// under the film (else the paper), how much of the page it clears (round
// 106: all of it, its type and its print, to its paper, but for its close
// button), (w spare);
// V: the film's own box on it as it lies flat (px, y down);
// P: the film's corners (px), the paper's grey, the film's light (1; less
// while it is held), (w spare); keep: the page's close button, left lying
// over it; ui, bar: the film's own button and (round 106) its controls
// (never faded or moved with the corner labels on a phone); from: the work where it lies on the page (none: its
// page going): the sheet is that work as it leaves (the page's print there,
// tScene), and its place is the bare paper meanwhile (round 107; a hollow till then);
// clip, clipK: the canvas of its page now, how far its sides bow (px) and
// whether it is drawn in with the page's scroll (1): the film shows only
// inside it, as all that is on a page does, as the page is held, turned or
// scrolled; (round 108) full: how far it is over all of the screen (a
// phone's, src/main.ts land), how far it is turned on the way (rad,
// clockwise) and about where (px: its own middle); (round 114) curl: how
// far it is curled along its length as it turns (x, rad at its ends; src:
// uncurl)
struct Film { vec4 box; vec4 K; vec4 F; vec4 V; vec4 P; vec4 keep; vec4 ui; vec4 bar; vec4 from; vec4 clip; vec2 clipK; vec4 full; vec2 twist; vec2 curl; };
uniform Film uFilm0;
uniform Film uFilm1;
uniform sampler2D tFilm0;
uniform sampler2D tFilm1;
// (round 106) the film's scrub line, over its controls: where it is (px, y
// down), how far the film has played (0..1), how much of it shows, how much
// it has swelled (under the pointer, or held), (w spare); its colour
uniform vec4 uScrub;
uniform vec4 uScrubK;
uniform vec3 uScrubC;
// (round 111, the owner's word: the whole film along its scrub line, its
// frames still, side by side, as a strip of film, to run it along) ITS
// REEL: its frames in a grid (x across, y down), how much of it shows (z:
// none till it is in, src/main.ts reel), its frames' shape (w: width over
// height)
uniform sampler2D tReel;
uniform vec4 uReelK;
// (its half height and its corners, px)
#define REEL_H 13.0
#define REEL_R 6.0
// (round 107) the controls' own box (px, y down) and how much of them shows;
// (round 108) and the part of it shown as it unrolls (px, y down; its ends
// round), and the same for the film's own close button
uniform vec4 uBar;
uniform vec4 uBarV;
uniform float uBarA;
uniform vec4 uPill;
uniform vec4 uPillV;
uniform float uPillA;
// (round 108) "Watch video" become the film's controls, a sheet of its own
// paper on its way: its box now (px, y down); how much of it shows, how far
// its middle lags behind its ends (px, + down), a ripple running along it
// (px) and where that has run to (rad); its paper's grey
uniform vec4 uMorph;
uniform vec4 uMorphK;
uniform float uMorphP;
// (and the button itself on the page, px, y down: its print not shown
// while its paper is away, how much)
uniform vec4 uMorphAt;
uniform float uMorphOff;
// (and how high it is lifted off the page, px: its shade, src: morphOver)
uniform float uMorphH;
// (round 108, the owner's word: all that is on the controls to come out of
// the button's own word and sign, nothing of them lost) ITS PIECES ON THEIR
// WAY: its word and sign printed alone (src/main.ts glyph); for each piece
// (its disc, the two halves of its word, its last letter; on a phone its
// last two, round 108: the sound's disc and the sign to see it larger) where it is now
// (px, y down), where it is read in that print (0..1, y down), the control
// it turns into (px, y down, read in the controls' own print), and how far
// it has turned (each, 0..1); how much of them shows
uniform sampler2D tGlyph;
uniform vec4 uGlyR[5];
uniform vec4 uGlyS[5];
uniform vec4 uGlyD[5];
uniform float uGlyK[5];
uniform float uGlyA;
// (round 108, the owner's word: the controls rubber as the film is run
// along them, a little taller run on, narrower run back) how far they are
// stretched from top to bottom now (a share: + taller), where the finger
// is along them (px) and how far round it the stretch reaches (px)
uniform vec4 uBarJ;
// (round 108, the owner's word: over all of a phone's screen, the controls
// laid down on the film carefully, as a leaf, one after another) how far
// along them they have been laid (0..1.35: the last of them flat at the
// end), and whether they are being laid
uniform vec2 uBarL;
// (round 108, the owner's word: the controls to turn with the film too,
// laid down, bending, and back) THE CONTROLS ON THEIR WAY as the film goes
// over all of the screen or back: their print as it was (tSnap, along its
// length), where they are now in their frame (px), turned how far with it
// (rad, about their own middle, px) and how much they show; how far in from
// each end their print keeps its own length (px: their discs and times,
// only the run between drawn out) and how long it was (px); how high they
// are lifted (px), their middle's lag and a ripple (px) and where it has
// run to (rad)
uniform sampler2D tSnap;
uniform vec4 uStripB;
uniform vec4 uStripA;
uniform vec3 uStripS;
uniform vec4 uStripK;
// (round 110) how far their middle is thinned as they are drawn out, as a
// stretched drop's (a share)
uniform float uStripP;
// (round 114, the owner's word: the controls going round the project's
// corners to where they stand) THEIR WAY ROUND A CORNER (src: stripPath):
// the line it goes up (x, px) and the one it comes along (y), how round it
// is (z, px), and whether they go that way at all (w); how far along it
// their play disc's end has got (x, px: from where the corner's bend sets
// out) and how far from their middle the rest of them can reach (y, px)
uniform vec4 uStripC;
uniform vec2 uStripL;
// (round 110) the film's moves, each only in the passes built for the
// moment it plays: "Watch video"'s paper and pieces and the controls and
// close button unrolling (FX_MORPH), the controls carried over all of a
// phone's screen and laid down (FX_STRIP), run along as rubber (FX_RUBBER)
#if defined(FX_MORPH) || defined(FX_STRIP) || defined(FX_RUBBER)
#define HAS_FX
#endif
// (round 110) where the film's moves can show this frame, four boxes (px,
// y down: x0, y0, x1, y1; src: Press fxRect): the pixels outside them take
// the way the film lying still takes (each move's work had its own test,
// each made at every pixel of the screen all the while one played: half
// the pass); four, as the moves lie apart (one box round all of them was
// all of a phone's screen)
uniform vec4 uFxR[4];
varying vec2 vUv;

bool inBox(vec2 p, vec4 r) { return all(greaterThanEqual(p, r.xy)) && all(lessThanEqual(p, r.zw)); }
#ifdef HAS_HOLE
${horizonGlsl}
// how much of a ring's pane shows at p (px, y down): what lies in its hole,
// fading over the last 10 px before its horizon (src: uHole)
float paneHole(vec2 p) {
  if (uHole.z < 0.0 || !inBox(p, uHoleBox)) return 1.0;
  return horizonIn(p, uHole, uHoleT, 10.0);
}
#endif
bool fxIn(vec2 p) { return any(bvec4(inBox(p, uFxR[0]), inBox(p, uFxR[1]), inBox(p, uFxR[2]), inBox(p, uFxR[3]))); }
// a rounded box's signed distance at p (px)
float boxD(vec2 p, vec4 b, float r) {
  vec2 q = abs(p - b.xy - b.zw * 0.5) - (b.zw * 0.5 - r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
// (round 108) the film turned to lie along a phone (src/main.ts land): p
// (px) in its own turned frame, turned back about the screen's middle
// (round 109, the owner's word: it turned stiffly, to bend, elastic) its
// edges behind its middle as it turns, as a soft sheet's are, and past it
// as it stops (twist: rad at r px, as the square of the way out, so its
// middle turns as it is told and its corners trail; turned back exactly:
// how far out a point is does not change as it turns)
vec2 turned(vec2 p, Film m) {
  if (m.full.y == 0.0 && m.twist.x == 0.0) return p;
  vec2 c = m.full.zw;
  vec2 d = p - c;
  float r = min(length(d) / max(m.twist.y, 1.0), 1.4);
  float a = m.full.y - m.twist.x * r * r;
  float cs = cos(a);
  float sn = sin(a);
  return c + vec2(d.x * cs + d.y * sn, d.y * cs - d.x * sn);
}
// the canvas of the film's page at p: 1 inside it (its sides bowed, drawn in
// with its scroll, as src/press.ts layerAt and src/ribbon.ts have it)
float filmWindow(vec2 p, Film m) {
  vec4 b = m.clip;
  vec2 hb = b.zw * 0.5;
  float sv = sin(3.14159 * clamp((p.y - b.y) / max(b.w, 1.0), 0.0, 1.0));
  vec2 sq = uSqueeze * m.clipK.y * vec2(b.z * 0.014 * (0.5 + 0.5 * sv), b.w * 0.006);
  vec2 q = abs(p - b.xy - hb - vec2(m.clipK.x * sv, 0.0)) - (hb - sq - 22.0);
  return clamp(0.5 - (length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 22.0) * uDpr, 0.0, 1.0);
}
// the film's own button and (round 106) its controls at p (px, y down): 1
// on them
float onFilmUi(vec2 p, Film m) {
  if (m.K.w <= 0.0) return 0.0;
  float u = max(clamp(1.0 - boxD(p, m.ui, 0.5 * min(m.ui.z, m.ui.w)), 0.0, 1.0), clamp(1.0 - boxD(p, m.bar, 0.5 * min(m.bar.z, m.bar.w)), 0.0, 1.0));
  return u * (m.full.x > 0.0 ? 1.0 : filmWindow(p, m));
}
float onFilmUi(vec2 p) { return max(onFilmUi(p, uFilm0), onFilmUi(p, uFilm1)); }
// (round 107) how much of the page's type shows at p (px, y down): all but
// the film's controls, faded here as they come and go (src/main.ts ctlStep:
// printed once, at their full)
// (round 108) how much of a box unrolling shows at p: full, all of it; vis,
// the part shown; a, how much of that
float shownIn(vec2 p, vec4 full, vec4 vis, float a) {
  if (full.z <= 0.0) return 1.0;
  float inside = clamp(1.5 - boxD(p, full, 0.5 * min(full.z, full.w)), 0.0, 1.0);
  if (inside <= 0.0) return 1.0;
  float v = vis.z > 0.0 ? clamp(0.5 - boxD(p, vis, 0.5 * min(vis.z, vis.w)) * uDpr, 0.0, 1.0) : 0.0;
  return mix(1.0, a * v, inside);
}
float uiShown(vec2 p) { return shownIn(p, uBar, uBarV, uBarA) * shownIn(p, uPill, uPillV, uPillA); }
// (round 112: a phone's, their fade already in their print's share, src:
// filmPx ui: only the part unrolled)
float uiUnrolled(vec2 p) { return shownIn(p, uBar, uBarV, 1.0) * shownIn(p, uPill, uPillV, 1.0); }
// (round 108) "Watch video" not shown on its page while its paper is away
// as the film's controls (src: morphOver)
float morphGone(vec2 p) { return uMorphOff > 0.0 ? uMorphOff * clamp(1.5 - boxD(p, uMorphAt, 0.5 * min(uMorphAt.z, uMorphAt.w)), 0.0, 1.0) : 0.0; }
// (and its edge as it unrolls, a line of its own border's ink drawn round
// the part shown, inside its own border only, so it unrolls a whole pill;
// gone as it is all out. pad: from the box's edge to its border, px)
float edgeOf(vec2 p, vec4 full, vec4 vis, float pad) {
  if (full.z <= 0.0 || vis.z <= 0.0) return 0.0;
  float k = clamp((1.0 - vis.z / full.z) * 8.0, 0.0, 1.0);
  if (k <= 0.0) return 0.0;
  float d = boxD(p, vis, 0.5 * min(vis.z, vis.w)) + pad + 0.5;
  float inner = -boxD(p, full, 0.5 * min(full.z, full.w)) - pad - 1.0;
  return clamp(1.0 - abs(d) * uDpr, 0.0, 1.0) * clamp(inner * uDpr, 0.0, 1.0) * k * 0.28;
}
vec4 uiEdge(vec2 p) {
  float e = max(edgeOf(p, uPill, uPillV, 2.0) * uPillA, edgeOf(p, uBar, uBarV, 1.0) * uBarA);
  return vec4(uScrubC * e, e);
}
// (round 108) whether p (px) is anywhere near the button's paper on its
// way, as far as it bends, its pieces and its shade reach: the rest of the
// screen does none of its work
bool nearMorph(vec2 p) {
  vec4 b = uMorph;
  float m = abs(uMorphK.y) + abs(uMorphK.z) + 1.2 * uMorphH + 24.0;
  return p.x > b.x - m && p.x < b.x + b.z + m && p.y > b.y - m && p.y < b.y + b.w + m;
}
// (round 108) the button's paper on its way, as it is bent: how far down
// its column at x (px) has gone (its middle lagging behind its ends, a
// ripple running along it), and how steeply it falls there
float morphLag(float x) {
  float u = clamp((x - uMorph.x) / max(uMorph.z, 1.0), 0.0, 1.0);
  float s = 2.0 * u - 1.0;
  return uMorphK.y * (1.0 - s * s) + uMorphK.z * sin(u * 9.4248 - uMorphK.w);
}
float morphSlope(float x) {
  float u = clamp((x - uMorph.x) / max(uMorph.z, 1.0), 0.0, 1.0);
  float s = 2.0 * u - 1.0;
  return (-4.0 * uMorphK.y * s + uMorphK.z * 9.4248 * cos(u * 9.4248 - uMorphK.w)) / max(uMorph.z, 1.0);
}
// (round 108, the owner's word: glossy, the light running over it as it
// opens) ITS GLOSS at p (px, on the paper laid flat): a band of light
// crossing it on its way, slanted as the light from the upper left falls,
// a dimmer band behind it (so it reads on white paper too), and a glint
// where it bends towards the light; most mid-way, none at either end
// (x: how much light, y: how much shade)
vec2 morphGloss(vec2 p) {
  vec4 b = uMorph;
  float k = clamp(uMorphK.w / 11.0, 0.0, 1.0);
  float on = sin(3.14159 * k);
  if (on <= 0.0) return vec2(0.0);
  float d = (p.x - b.x - mix(-0.25, 1.25, k) * b.z + (p.y - b.y - 0.5 * b.w) * 0.9) / max(b.w * 0.75, 18.0);
  float lit = exp(-d * d * 4.0) * 0.42 + clamp(-morphSlope(p.x) * 2.5, 0.0, 1.0) * 0.16;
  float dim = exp(-(d + 1.3) * (d + 1.3) * 3.0) * 0.07;
  return vec2(lit, dim) * on;
}
// (round 108) one of the button's pieces at p, premultiplied: its own print
// read across its box now, turning into its control's (the controls are
// printed on their paper: a disc is read inside its round, a word only as
// far as it is ink, not paper); a disc turns all at once, a word letter
// after letter from its start
vec4 pieceAt(vec2 p, vec4 r, vec4 s, vec4 d, float x, bool disc) {
  vec2 t = (p - r.xy) / max(r.zw, vec2(1e-3));
  if (t.x < 0.0 || t.y < 0.0 || t.x > 1.0 || t.y > 1.0) return vec4(0.0);
  float w = disc ? x : smoothstep(0.0, 1.0, clamp(x * 1.6 - t.x * 0.6, 0.0, 1.0));
  vec4 a = vec4(0.0);
  if (w < 1.0) {
    a = texture2D(tGlyph, vec2(s.x + t.x * s.z, 1.0 - s.y - t.y * s.w));
    a.rgb *= a.a;
  }
  vec4 b = vec4(0.0);
  if (w > 0.0) {
    vec2 q = d.xy + t * d.zw;
    vec4 c = texture2D(tInk, vec2(q.x / uRes.x, 1.0 - q.y / uRes.y));
    if (disc) {
      float m = clamp(0.5 - (length(t - 0.5) - 0.5) * min(r.z, r.w) * uDpr, 0.0, 1.0) * c.a;
      b = vec4(c.rgb * m, m);
    } else {
      vec3 k = uScrubC - vec3(uMorphP);
      float m = clamp(dot(c.rgb - vec3(uMorphP), k) / max(dot(k, k), 1e-4), 0.0, 1.0) * c.a;
      b = vec4(uScrubC * m, m);
    }
  }
  return mix(a, b, w);
}
// (round 108, the owner's word: they looked flat, to be bent as the paper
// is) all of them, on the paper as it is bent there, shaded where it bends
// and lit as its gloss runs over them
vec4 piecesAt(vec2 p) {
  if (uGlyA <= 0.0 || !nearMorph(p)) return vec4(0.0);
  vec2 q = vec2(p.x, p.y - morphLag(p.x));
  vec4 o = vec4(0.0);
  for (int i = 0; i < 5; i++) {
    vec4 g = pieceAt(q, uGlyR[i], uGlyS[i], uGlyD[i], uGlyK[i], i == 0 || i >= 3);
    o = g + o * (1.0 - g.a);
  }
  if (o.a <= 0.0) return o;
  vec2 g = morphGloss(q);
  o.rgb = mix(o.rgb * (1.0 - 0.18 * clamp(abs(morphSlope(p.x)), 0.0, 1.0)), vec3(o.a), g.x) * (1.0 - g.y);
  return o * uGlyA;
}
// (the line between its word's halves, on the paper too)
vec2 onMorph(vec2 uv) {
  if (uGlyA <= 0.0) return uv;
  return vec2(uv.x, uv.y + morphLag(uv.x * uRes.x) / uRes.y);
}
// (round 108) THE CONTROLS RUBBER as the film is run along them: each
// column of them drawn taller or narrower from their middle, most round
// the finger, src/main.ts ctlStep (px, y down)
// (round 108: turned along a phone, w 1, across its width)
// (and laid down as a leaf: still in the air just behind where it has been
// laid to, a little larger there, src: barLift)
float barLift(float a) {
  return uBarL.y > 0.0 ? smoothstep(uBarL.x - 0.35, uBarL.x, a) * (1.0 - smoothstep(uBarL.x, uBarL.x + 0.03, a)) : 0.0;
}
vec2 barWarp(vec2 px) {
  bool v = uBarJ.w > 0.5;
  vec2 q = v ? px.yx : px;
  vec4 b = v ? uBar.yxwz : uBar;
  float cy = b.y + 0.5 * b.w;
  if (b.z <= 0.0 || abs(q.y - cy) > b.w || q.x < b.x - 1.0 || q.x > b.x + b.z + 1.0) return px;
  float d = (q.x - uBarJ.y) / max(uBarJ.z, 1.0);
  float s = (1.0 + uBarJ.x * (0.35 + 0.65 * exp(-d * d))) * (1.0 + 0.2 * barLift((q.x - b.x) / max(b.z, 1.0)));
  q.y = cy + (q.y - cy) / s;
  return v ? q.yx : q;
}
// (round 114) THE CONTROLS GOING ROUND A CORNER: along the line they lie
// on (y), round a quarter circle where it meets the line they go up (x), and
// up it; p (px) in their own frame (along them from their play disc's end,
// and down across them), each part of them as far along the way as it is
// along them. (gStripBend: how far round the bend p is, 0..1; -1, on a
// straight: for its gloss)
float gStripBend = -1.0;
vec2 stripPath(vec2 p) {
  float R = max(uStripC.z, 0.5);
  vec2 C = vec2(uStripC.x + R, uStripC.y - R);
  vec2 d = p - C;
  float s;
  float n;
  gStripBend = -1.0;
  if (d.x < 0.0 && d.y > 0.0) {
    float t = atan(d.y, d.x) - 1.5708;
    s = t * R;
    n = R - length(d);
    gStripBend = t / 1.5708;
  } else if (d.x >= 0.0 && d.x >= -d.y) {
    s = uStripC.x + R - p.x;
    n = uStripC.y - p.y;
  } else {
    s = 1.5708 * R + uStripC.y - R - p.y;
    n = p.x - uStripC.x;
  }
  return uStripB.xy + vec2(uStripL.x - s, 0.5 * uStripB.w - n);
}
// (round 108) the controls on their way with the film: p (px) in their
// frame, and how far down their column there has gone
vec2 stripFrame(vec2 p) {
  vec2 q;
  if (uStripC.w > 0.0) q = stripPath(p);
  else {
    vec2 c = uStripA.zw;
    vec2 d = p - c;
    float cs = cos(uStripA.x);
    float sn = sin(uStripA.x);
    q = c + vec2(d.x * cs + d.y * sn, d.y * cs - d.x * sn);
  }
  float u = clamp((q.x - uStripB.x) / max(uStripB.z, 1.0), 0.0, 1.0);
  float x = 2.0 * u - 1.0;
  q.y -= uStripK.y * (1.0 - x * x) + uStripK.z * sin(u * 9.4248 - uStripK.w);
  // (round 110, the owner's word: flowing there, as the film does) drawn
  // out, their middle thinned as a stretched drop's is, their ends whole
  float cy = uStripB.y + 0.5 * uStripB.w;
  q.y = cy + (q.y - cy) / max(1.0 - uStripP * (1.0 - x * x), 0.3);
  return q;
}
// (whether p is anywhere near them, as far as they bend and their shade
// reaches: the rest of the screen does none of their work)
bool nearStrip(vec2 p) {
  vec2 d = p - uStripA.zw;
  float r = (uStripC.w > 0.0 ? uStripL.y : 0.5 * length(uStripB.zw)) + abs(uStripK.y) + abs(uStripK.z) + 1.2 * uStripK.x + 8.0;
  return dot(d, d) < r * r;
}
vec4 stripAt(vec2 p) {
  if (uStripA.y <= 0.0 || !nearStrip(p)) return vec4(0.0);
  vec4 b = uStripB;
  vec2 q = stripFrame(p);
  vec2 t = (q - b.xy) / max(b.zw, vec2(1.0));
  if (t.x < 0.0 || t.y < 0.0 || t.x > 1.0 || t.y > 1.0) return vec4(0.0);
  // (their ends as printed, the run between them drawn out)
  float x = t.x * b.z;
  float L = uStripS.z;
  float sx = x < uStripS.x ? x : x > b.z - uStripS.y ? L - (b.z - x) : uStripS.x + (x - uStripS.x) * (L - uStripS.x - uStripS.y) / max(b.z - uStripS.x - uStripS.y, 1.0);
  vec4 c = texture2D(tSnap, vec2(sx / L, 1.0 - t.y));
  // (round 114: glossy paper, matte on the straights: a sheen along their
  // middle as they bend round the corner, src: stripPath)
  if (gStripBend >= 0.0) c.rgb = mix(c.rgb, vec3(1.0), 0.22 * sin(3.14159 * gStripBend) * exp(-(t.y - 0.42) * (t.y - 0.42) * 14.0));
  return vec4(c.rgb * c.a, c.a) * uStripA.y;
}
vec3 stripShade(vec3 c, vec2 p) {
  if (uStripA.y <= 0.0 || uStripK.x <= 0.5 || !nearStrip(p)) return c;
  vec2 q = stripFrame(p) - vec2(0.15, 0.35) * uStripK.x - vec2(0.0, 1.0);
  float soft = 2.0 + uStripK.x * 0.6;
  float d = boxD(q, uStripB, 0.5 * min(uStripB.z, uStripB.w));
  return c * (1.0 - (1.0 - smoothstep(-soft, soft, d)) * clamp(uStripK.x / 16.0, 0.0, 1.0) * 0.16 * uStripA.y);
}
// its shade on the film under it where it is still in the air
vec3 barShade(vec3 c, vec2 p) {
  if (uBarL.y <= 0.0 || uBar.z <= 0.0) return c;
  bool v = uBarJ.w > 0.5;
  vec2 q = v ? p.yx : p;
  vec4 b = v ? uBar.yxwz : uBar;
  if (abs(q.y - b.y - 0.5 * b.w) > 0.5 * b.w + 32.0) return c;
  float lift = barLift(clamp((q.x - b.x) / max(b.z, 1.0), 0.0, 1.0));
  if (lift <= 0.0) return c;
  float soft = 3.0 + 9.0 * lift;
  float d = boxD(q - vec2(0.0, (v ? -1.0 : 1.0) * (2.0 + 7.0 * lift)), b, 0.5 * min(b.z, b.w));
  return c * (1.0 - (1.0 - smoothstep(-soft, soft, d)) * 0.32 * lift);
}
// where the sheet's own point q (-1..1 across it, y down) is drawn, moved
// from its place in the flat box as it flies, px
// (round 114, the owner's word: its coming out was not beautiful; simply
// convex, as a sheet of paper, and convex going back too) A CUSHION, either
// way: each edge bowed out at its middle, its corners where they are, most
// mid-way through its flight (round 105's arc, swing and running wave, and
// its going back pressed in, gone)
vec2 flight(vec2 q, vec2 hb, Film m) {
  float bend = sin(3.14159 * m.K.y);
  return bend * vec2(q.x * (1.0 - q.y * q.y) * hb.x * 0.07, q.y * (1.0 - q.x * q.x) * hb.y * 0.12);
}
// the film's place at p (px) before its flight bends it: turned with it
// and (round 106, the owner's word: it goes with its canvas) bowed with it
// as the page is held or turned, each row moved as the canvas's own is
vec2 filmPlace(vec2 p, Film m) {
  p = turned(p, m);
  if (m.clipK.x != 0.0) p.x -= m.clipK.x * sin(3.14159 * clamp((p.y - m.clip.y) / max(m.clip.w, 1.0), 0.0, 1.0));
  return p;
}
// (round 114, the owner's word: turning, the film as a sheet of glossy
// paper, matte here and there, curling as it turns, bending, rubbery) ITS
// CURL: as it turns it curls along its length as a sheet swung through the
// air does, its ends going away from the eye (m.curl.x: rad at its ends; a
// round bend, each point of it as far along it as it was), so its ends draw
// in and, further off, grow a little smaller; lit from the upper left as
// all the paper is: its slopes turned from the light falling into a soft
// shade (matte), a broad sheen and a narrow glint where they turn to it
// (gloss). q: its place (px, in its turned frame, src: filmPlace); back:
// the point of the flat sheet drawn there (xy), how far into its shade (z,
// as src: filmFlat's), and its gloss there (gl, 0..1)
vec3 uncurl(vec2 q, Film m, out float gl) {
  gl = 0.0;
  float th = m.curl.x;
  if (abs(th) < 1e-3) return vec3(q, 0.0);
  vec2 hb = max(m.box.zw * 0.5, vec2(1.0));
  vec2 c = m.box.xy + hb;
  float x = (q.x - c.x) / hb.x;
  float sx = x * th;
  // (past its curled ends: none of it)
  if (abs(sx) >= abs(sin(th))) return vec3(c.x + sign(x) * 3.0 * hb.x, q.y, 0.0);
  float ph = asin(sx);
  float z = (1.0 - cos(ph)) / th;
  float y = (q.y - c.y) * (1.0 + z / 2.6);
  // (its slope there, on the screen: its own length's way, turned with it)
  vec3 n = vec3(vec2(cos(m.full.y), sin(m.full.y)) * sin(ph), cos(ph));
  vec3 L = normalize(vec3(-0.45, -0.55, 0.7));
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float d = dot(n, L);
  float nh = max(dot(n, H), 0.0);
  gl = max(0.16 * (pow(nh, 6.0) - pow(H.z, 6.0)) + 0.34 * (pow(nh, 40.0) - pow(H.z, 40.0)), 0.0);
  return vec3(c.x + ph / th * hb.x, c.y + y, clamp((L.z - d) / L.z, 0.0, 1.0) * 0.3);
}
// the point of the flat sheet drawn at its place p (px, src: filmPlace), and
// how far into its shade it has bent there (z, as the flying card's: src/
// ribbon.ts vLag)
vec3 filmFlat(vec2 p, Film m) {
  // (round 105: lying in its place, or not yet off its work, it is flat: the
  // flight is nothing at either end, and is not worked out at every pixel
  // all the while the film plays)
  if (m.K.y <= 1e-4 || m.K.y >= 0.9999) return vec3(p, 0.0);
  vec2 hb = max(m.box.zw * 0.5, vec2(1.0));
  vec2 c = m.box.xy + hb;
  vec2 q = (p - c) / hb;
  q = (p - c - flight(q, hb, m)) / hb;
  q = (p - c - flight(q, hb, m)) / hb;
  // (convex: its rim turned away from the light, in a little shade)
  float lag = sin(3.14159 * m.K.y) * 0.11 * dot(q, q);
  return vec3(c + q * hb, lag);
}
// how much of the type at p the film's sheet covers, and (round 106) the
// page cleared round it: none of the page's close button, nor (ui 1: type
// printed with the film's own button, a computer's) of the film's own
// button and controls; (ui 0: a page's own type, a phone's) the page's type
// under those too
// (round 110) THE FILM AT THE PIXEL BEING DRAWN, worked out once for it and
// read by the type over it and by the film itself: its canvas there, the
// point of its sheet drawn there, how much of the sheet covers it, and its
// own controls there (each was worked out three or four times a pixel, for
// both places a film may be, and a phone paid for it every frame the film
// was out; src: filmAt, printAt, main)
struct FilmPx { float win; vec3 fl; float a; float ui; float gl; };
FilmPx filmPx(vec2 p, Film m) {
  FilmPx f = FilmPx(0.0, vec3(p, 0.0), 0.0, 0.0, 0.0);
  if (m.K.w <= 0.0) return f;
  f.win = filmWindow(p, m);
  // (round 108: going over all of a phone's screen, not cut by its canvas)
  float w = m.full.x > 0.0 ? 1.0 : f.win;
  // (round 112: on a phone, each as much as it is faded in: a fade alone,
  // its box all shown, is no move to be drawn in the passes for the film's
  // moves, src: Press render still, typeAt)
#ifdef LAYERS
  f.ui = max(clamp(1.0 - boxD(p, m.ui, 0.5 * min(m.ui.z, m.ui.w)), 0.0, 1.0) * uPillA, clamp(1.0 - boxD(p, m.bar, 0.5 * min(m.bar.z, m.bar.w)), 0.0, 1.0) * uBarA) * w;
#else
  f.ui = max(clamp(1.0 - boxD(p, m.ui, 0.5 * min(m.ui.z, m.ui.w)), 0.0, 1.0), clamp(1.0 - boxD(p, m.bar, 0.5 * min(m.bar.z, m.bar.w)), 0.0, 1.0)) * w;
#endif
  vec2 q = filmPlace(p, m);
  f.fl = vec3(q, 0.0);
  // (round 110) its flight bends the sheet at most so far out of its box
  // (src: flight; round 114: its edges bowed out a share of its half size):
  // beyond that none of it shows, and the flight is
  // not worked out (it was, for every pixel of the screen, all the while it
  // flew)
  vec2 hb = max(m.box.zw * 0.5, vec2(1.0));
  vec2 reach = hb * vec2(1.08, 1.13) + 4.0;
  if (all(lessThanEqual(abs(q - m.box.xy - hb), reach))) {
    // (round 114: curled as it turns, src: uncurl)
    vec3 cu = uncurl(q, m, f.gl);
    f.fl = filmFlat(cu.xy, m);
    f.fl.z += cu.z;
    // (round 113: round 110's edge running in waves as it turned, gone: on
    // its springs it keeps its own shape, src/main.ts SPRING)
    f.a = clamp(0.5 - boxD(f.fl.xy, m.box, m.K.x) * uDpr, 0.0, 1.0) * m.K.w * w;
  }
  return f;
}
FilmPx gF0;
FilmPx gF1;
// (set for the pixel at uv before its type and its film are read there)
void filmAt(vec2 uv) {
  vec2 p = vec2(uv.x, 1.0 - uv.y) * uRes;
  gF0 = filmPx(p, uFilm0);
  gF1 = filmPx(p, uFilm1);
}
float filmCover(vec2 p, float ui, Film m, FilmPx F) {
  if (m.K.w <= 0.0) return 0.0;
  // (round 108: going over all of a phone's screen, the page under it all
  // hidden at once, wherever its canvas has got to yet)
  float c = max(F.a, m.F.z * m.K.w * (m.full.x > 0.0 ? 1.0 : F.win));
  c = max(c, (1.0 - ui) * F.ui);
  float keep = max(clamp(1.0 - boxD(p, m.keep, 0.5 * min(m.keep.z, m.keep.w)), 0.0, 1.0), ui * F.ui);
  return c * (1.0 - keep);
}
float filmCover(vec2 p, float ui, FilmPx F0, FilmPx F1) { return max(filmCover(p, ui, uFilm0, F0), filmCover(p, ui, uFilm1, F1)); }
// the print with the film's sheet over it: (round 105) the work itself as
// it leaves its place (the page's print there, filling the sheet as it
// grows), the film coming up on it, bent with it and shaded where it bends;
// (a film that came in with its page: the page's paper till its first frame);
// (round 106, the owner's word) the page round it cleared to its paper (it
// lies whole on it, its margins the paper's); (round 107, the owner's word:
// nothing round the close button, and the work lifts off the bare paper,
// no dent, no shade left under it) its place the paper meanwhile
vec3 filmOver(vec3 c, vec2 p, Film m, sampler2D tex, FilmPx F) {
  if (m.K.w <= 0.0) return c;
  float win = F.win;
  c = mix(c, vec3(m.P.y), m.F.z * m.K.w * win);
  // (round 108, the owner's word: over all of the phone's screen, the page
  // round it lying still as it was, only the film and its controls
  // turning) going there, the film not cut by its canvas
  if (m.full.x > 0.0) win = 1.0;
  if (m.from.z > 0.0 && m.K.y < 0.9999) c = mix(c, vec3(m.P.y), clamp(0.5 - boxD(p, m.from, 3.0) * uDpr, 0.0, 1.0) * win * m.K.w);
  vec3 fl = F.fl;
  float a = F.a;
  if (a <= 0.0) return c;
  vec3 f = vec3(m.P.y);
  if (m.F.y > 0.5 && m.from.z > 0.0 && m.K.z < 1.0) {
    vec2 t = (fl.xy - m.box.xy) / max(m.box.zw, vec2(1.0));
    float fa = m.from.z / max(m.from.w, 1.0);
    float ba = m.box.z / max(m.box.w, 1.0);
    vec2 s = fa > ba ? vec2(ba / fa, 1.0) : vec2(1.0, fa / ba);
    vec2 q = m.from.xy + ((t - 0.5) * s + 0.5) * m.from.zw;
    f = texture2D(tScene, vec2(q.x / uRes.x, 1.0 - q.y / uRes.y)).rgb;
  }
  if (m.K.z > 0.0) {
    vec2 t = (fl.xy - m.V.xy) / max(m.V.zw, vec2(1.0));
    f = mix(f, texture2D(tex, vec2(t.x, 1.0 - t.y)).rgb * m.P.z, m.K.z);
  }
  f *= 1.0 - clamp(fl.z, 0.0, 0.3) * 0.5;
  // (round 114: its gloss as it curls, src: uncurl)
  f += (1.0 - f) * F.gl;
  vec3 o = mix(c, f, a);
  // (round 108, the owner's word: the page's close button on the film read
  // cut, its dark disc lost on a dark frame. A hair of its paper round it,
  // crisp, so it reads whole on any frame; round 106's soft fall of paper,
  // gone in 107, read as a glow)
  if (m.keep.z > 0.0) {
    float d = length(p - m.keep.xy - m.keep.zw * 0.5) - 0.5 * min(m.keep.z, m.keep.w);
    o = mix(o, vec3(m.P.y), clamp(0.5 - d * uDpr, 0.0, 1.0) * a);
  }
  return o;
}
// (round 108, the owner's word: the film's controls to come out of "Watch
// video" itself, laid down as a leaf of paper, bending as they go) THE
// BUTTON'S OWN PAPER, ITS WORD GONE FROM IT, lifted off the page and drawn
// out into the controls' strip where they lie: its middle lagging behind
// its ends as it goes, a ripple running along it, a little shade where it
// bends; under the type, so the controls unroll over it as it lands (back,
// the same way into the button)
vec3 morphOver(vec3 c, vec2 p) {
  if (uMorphK.x <= 0.0 || !nearMorph(p)) return c;
  vec4 b = uMorph;
  float lag = morphLag(p.x);
  // (round 108, the owner's word: on the white page it should be seen to be
  // lifted and to lie down over it) ITS SHADE on the page, the lightest: as
  // high as it is lifted, thrown away from the light (the upper left, as
  // the dent's) and softer the higher it is; gone as it lies down
  if (uMorphH > 0.5) {
    vec2 o = vec2(0.15, 0.35) * uMorphH + vec2(0.0, 1.0);
    float soft = 2.0 + uMorphH * 0.6;
    float sd = boxD(vec2(p.x, p.y - lag) - o, b, 0.5 * min(b.z, b.w));
    c *= 1.0 - (1.0 - smoothstep(-soft, soft, sd)) * clamp(uMorphH / 16.0, 0.0, 1.0) * 0.13 * uMorphK.x;
  }
  vec2 q = vec2(p.x, p.y - lag);
  float d = boxD(q, b, 0.5 * min(b.z, b.w));
  float fill = clamp(0.5 - d * uDpr, 0.0, 1.0) * uMorphK.x;
  if (fill <= 0.0) return c;
  vec3 paper = vec3(uMorphP) * (1.0 - 0.18 * clamp(abs(morphSlope(p.x)), 0.0, 1.0));
  float line = clamp(1.0 - abs(d + 0.5) * uDpr, 0.0, 1.0) * 0.26;
  vec2 g = morphGloss(q);
  return mix(c, mix(mix(paper, uScrubC, line), vec3(1.0), g.x) * (1.0 - g.y), fill);
}
// (round 109: the film and its controls only in the passes built for them,
// HAS_FILM; their moves, "Watch video"'s paper and pieces, the controls
// unrolling, laid, carried or run along as rubber, only in those built for
// the moment they move, HAS_FX: in the rest, not a line of either, src:
// Press render)
vec3 filmOver(vec3 c, vec2 uv) {
#ifdef FILM_REST
  // (round 111) a film over its page, the page round it cleared to its
  // paper as far as it is: away from the film, its controls, its buttons
  // and their moves all there is of it is that paper (they are drawn over
  // it in a pass of their own, only where they are, src: Press filmRects)
  return mix(c, vec3(uFilm0.P.y), uFilm0.F.z * uFilm0.K.w * filmWindow(vec2(uv.x, 1.0 - uv.y) * uRes, uFilm0));
#endif
#ifdef HAS_FILM
  vec2 p = vec2(uv.x, 1.0 - uv.y) * uRes;
  if (uFilm0.K.w > 0.0 || uFilm1.K.w > 0.0) c = filmOver(filmOver(c, p, uFilm0, tFilm0, gF0), p, uFilm1, tFilm1, gF1);
#ifdef HAS_FX
  if (fxIn(p)) {
#ifdef FX_STRIP
    c = stripShade(barShade(c, p), p);
#endif
#ifdef FX_MORPH
    c = morphOver(c, p);
#endif
  }
#endif
#endif
  return c;
}

// (round 106) the film's scrub line, premultiplied: a hairline, full where
// the film has played, a bead at its head that swells under the pointer
vec4 scrubAt(vec2 uv) {
  if (uScrubK.y <= 0.0) return vec4(0.0);
  vec2 p = vec2(uv.x, 1.0 - uv.y) * uRes;
  vec4 b = uScrub;
  // (round 108: turned along a phone, w 1, it runs down its length)
  bool v = uScrubK.w > 0.5;
  if (v) {
    p = p.yx;
    b = b.yxwz;
  }
  float cy = b.y + b.w * 0.5;
  // (round 111: the reel's half height, a little taller under the pointer)
  float rh = min(REEL_H + 1.5 * uScrubK.z, b.w * 0.5 - 2.0);
  float reach = max(9.0, rh + 4.0);
  if (abs(p.y - cy) > reach || p.x < b.x - 9.0 || p.x > b.x + b.z + 9.0) return vec4(0.0);
  float hx = b.x + b.z * uScrubK.x;
  float played = clamp((hx - p.x) * uDpr + 0.5, 0.0, 1.0);
  vec4 o = vec4(0.0);
  // (the line, full where the film has played, and its bead: till the reel is in)
  if (uReelK.z < 1.0) {
    float lw = mix(1.0, 1.5, uScrubK.z);
    float line = clamp(0.5 - (length(vec2(max(abs(p.x - b.x - b.z * 0.5) - b.z * 0.5, 0.0), p.y - cy)) - lw) * uDpr, 0.0, 1.0);
    float bead = clamp(0.5 - (length(p - vec2(hx, cy)) - mix(4.0, 6.0, uScrubK.z)) * uDpr, 0.0, 1.0);
    float a = max(line * mix(0.3, 1.0, played), bead) * (1.0 - uReelK.z);
    o = vec4(uScrubC * a, a);
  }
  if (uReelK.z > 0.0) {
    vec4 r = vec4(b.x, cy - rh, b.z, 2.0 * rh);
    float d = boxD(p, r, REEL_R);
    vec4 f = vec4(0.0);
    if (d < 1.0) {
      // (as many whole frames along it as fit at its height, each cut to
      // its share about its middle; the film's time at each share's middle)
      float n = max(1.0, floor(b.z / (r.w * uReelK.w) + 0.5));
      float cw = b.z / n;
      float x = p.x - b.x;
      float i = clamp(floor(x / cw), 0.0, n - 1.0);
      vec2 t = vec2((x - i * cw) / cw, (p.y - r.y) / r.w);
      // (turned with the controls, a quarter clockwise: its frames' tops to the right)
      if (v) t.y = 1.0 - t.y;
      float s = cw / r.w / uReelK.w;
      t = s < 1.0 ? vec2(0.5 + (t.x - 0.5) * s, t.y) : vec2(t.x, 0.5 + (t.y - 0.5) / s);
      // (a hair in from its frame's edges: nothing read from the next one)
      t = clamp(t, vec2(0.01), vec2(0.99));
      float nf = uReelK.x * uReelK.y;
      float j = min(floor((i + 0.5) / n * nf), nf - 1.0);
      vec2 cell = vec2(mod(j, uReelK.x), floor(j / uReelK.x));
      vec3 c = texture2D(tReel, vec2((cell.x + t.x) / uReelK.x, 1.0 - (cell.y + t.y) / uReelK.y)).rgb;
      // (what is still to play, dimmer; a hair of shade between two frames)
      float seam = min(i > 0.0 ? x - i * cw : 9.0, i < n - 1.0 ? (i + 1.0) * cw - x : 9.0);
      c *= mix(0.55, 1.0, played) * mix(0.5, 1.0, clamp(seam * uDpr, 0.0, 1.0));
      float a = clamp(0.5 - d * uDpr, 0.0, 1.0);
      f = vec4(c * a, a);
      // (its edge, a hairline of the controls' ink)
      float e = clamp(1.0 - abs(d + 0.5) * uDpr, 0.0, 1.0) * 0.3;
      f = vec4(uScrubC * e, e) + f * (1.0 - e);
    }
    // ITS HEAD: a bar across it standing out of it a little, white ringed
    // with the controls' ink (read on any frame), wider under the pointer
    float hw = mix(1.5, 2.25, uScrubK.z);
    float hd = boxD(p, vec4(hx - hw, cy - rh - 3.0, 2.0 * hw, 2.0 * rh + 6.0), hw);
    float head = clamp(0.5 - (hd - 1.0) * uDpr, 0.0, 1.0);
    vec3 hc = mix(uScrubC, vec3(1.0), clamp(0.5 - hd * uDpr, 0.0, 1.0));
    f = vec4(hc * head, head) + f * (1.0 - head);
    o = f * uReelK.z + o * (1.0 - f.a * uReelK.z);
  }
  return o * uScrubK.y;
}

float eqAt(vec2 uv) {
  vec2 p = vec2(uv.x, 1.0 - uv.y) * uRes;
  vec2 q = (p - uEq.xy) / max(uEq.zw, vec2(1.0)) * 24.0;
  if (q.x < -3.0 || q.x > 27.0 || q.y < -3.0 || q.y > 27.0) return 0.0;
  float k = uEq.z / 24.0;
  float a = 0.0;
  for (int i = 0; i < 5; i++) {
    float d = length(vec2(q.x - 3.0 - 4.5 * float(i), max(abs(q.y - 12.0) - uEqH[i], 0.0))) * k - uEqS * 0.5;
    a = max(a, clamp(0.5 - d * uDpr, 0.0, 1.0));
  }
  return a;
}

vec3 conicAt(float t) {
  t = fract(t) * 5.0;
  vec3 c0 = vec3(0.302, 1.0, 0.604), c1 = vec3(0.302, 0.776, 1.0), c2 = vec3(0.545, 0.361, 1.0);
  vec3 c3 = vec3(1.0, 0.302, 0.62), c4 = vec3(1.0, 0.722, 0.302);
  if (t < 1.0) return mix(c0, c1, t);
  if (t < 2.0) return mix(c1, c2, t - 1.0);
  if (t < 3.0) return mix(c2, c3, t - 2.0);
  if (t < 4.0) return mix(c3, c4, t - 3.0);
  return mix(c4, c0, t - 4.0);
}
// the running head: nothing all round but for a tail of colour ending in white
vec4 headAt(float t) {
  vec4 a = vec4(0.302, 0.776, 1.0, 0.0), b = vec4(0.302, 1.0, 0.604, 0.85), w = vec4(1.0);
  if (t < 0.62) return a;
  if (t < 0.86) return mix(a, b, (t - 0.62) / 0.24);
  if (t < 0.97) return mix(b, w, (t - 0.86) / 0.11);
  return mix(w, vec4(1.0, 1.0, 1.0, 0.0), (t - 0.97) / 0.03);
}
vec4 over(vec4 t, vec3 c, float a) { return vec4(c * a, a) + t * (1.0 - a); }
// the ring, premultiplied: its glow (the line and its head, wide and soft),
// the line itself, the head on it
vec4 neonAt(vec2 uv) {
  vec2 p = vec2(uv.x, 1.0 - uv.y) * uRes;
  float lw = uNeonP.x;
  float G = uNeonP.y;
  vec2 c = uNeon.xy + uNeon.zw * 0.5;
  vec2 hb = uNeon.zw * 0.5 - lw * 0.5;
  float r = hb.y;
  vec2 q = abs(p - c) - (hb - r);
  float d = abs(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r);
  float sg = max(7.0 * G, 0.5);
  float wd = lw * (1.0 + 3.0 * G);
  float se = sqrt(sg * sg + wd * wd / 12.0);
  float glow = min(1.0, wd / (sg * 2.5066)) * exp(-d * d / (2.0 * se * se));
  if (glow < 0.002 && d > lw * 2.0) return vec4(0.0);
  float ang = atan(p.y - c.y, p.x - c.x);
  vec3 g = conicAt((ang - uNeonP.z + 1.5708) / 6.28318);
  vec4 h = headAt(fract((ang - uNeonP.w + 1.5708) / 6.28318));
  float aa = 0.5 / uDpr;
  vec4 t = vec4(0.0);
  t = over(t, g, 0.55 * glow);
  t = over(t, h.rgb, 0.9 * glow * h.a);
  t = over(t, g, clamp((lw * 0.5 - d) / aa * 0.5 + 0.5, 0.0, 1.0));
  t = over(t, h.rgb, clamp((lw * 0.8 - d) / aa * 0.5 + 0.5, 0.0, 1.0) * h.a);
  return t * uNeonA;
}

float uncover() {
  if (uInkIn >= 1.0) return 1.0;
  float w = clamp((uInkIn * 1.5 - vUv.x * 0.5) * 2.0, 0.0, 1.0);
  return w * w * (3.0 - 2.0 * w);
}
float depthAt(vec2 uv) { return texture2D(tMap, uv).r; }
// how the type at uv comes in as its map has it (and goes: fade, lift; all:
// the whole layer goes, not only what the map holds): x how much of it
// shows, y how far it still is from its place (uv)
vec2 cameIn(sampler2D rev, vec2 uv, vec4 L, float pace, float all) {
  // (round 97) all of it in (src/core/unveil.ts: its time is 1e3 then), and
  // not going, or going all at once: what the map would say, without it
  // (it was read at every pixel of an open page, every frame)
  if (L.y > 500.0 && (all > 0.5 || (L.z >= 1.0 && L.w == 0.0))) return vec2(mix(1.0, L.z, all), L.w * all / uRes.y);
  vec4 m = texture2D(rev, vec2(uv.x, 1.0 - uv.y));
  float k = floor(m.a * 255.0 + 0.5);
  float on = max(step(0.5, k), all);
  float lift = L.w * on / uRes.y;
  if (k < 0.5) return vec2(mix(1.0, L.z, on), lift);
  float f = step(127.5, k);
  float rise = max((k - 128.0 * f) * 0.02, 0.001);
  float rp = clamp((L.y - m.g * 2.55) / rise, 0.0, 1.0);
  float left = (1.0 - rp) * (1.0 - rp) * mix(1.0, 1.0 - rp, f);
  float ap = clamp((L.y - m.r * 2.55) / mix(0.42 * pace, rise, f), 0.0, 1.0);
  float dy = m.b * 25.5 * left / uRes.y;
  // (round 90) a part rising into place shows only its own type: what lies
  // above its place, where it reads from, may be another's (a chip's foot
  // read by the chips below it as they rose, seen again under it, a dark
  // stripe)
  if (dy > 0.0) {
    vec4 s = texture2D(rev, vec2(uv.x, 1.0 - uv.y - dy));
    if (any(greaterThan(abs(s - m), vec4(0.5 / 255.0)))) return vec2(0.0, lift + dy);
  }
  return vec2((1.0 - (1.0 - ap) * (1.0 - ap) * mix(1.0, 1.0 - ap, f)) * L.z, lift + dy);
}
// a texture holding sub of the screen, read at uv (nothing outside it)
vec4 subAt(sampler2D tex, vec4 sub, vec2 uv) {
  vec2 q = (vec2(uv.x, 1.0 - uv.y) - sub.xy) / sub.zw;
  if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) return vec4(0.0);
  return texture2D(tex, vec2(q.x, 1.0 - q.y));
}
vec4 unveiled(sampler2D tex, vec4 sub, sampler2D rev, vec2 uv, vec4 L, float pace, float all) {
  vec2 a = cameIn(rev, uv, L, pace, all);
  vec4 c = subAt(tex, sub, uv + vec2(0.0, a.y));
  c.a *= a.x;
  return c;
}
// a page's progress ring at p (px, y down): the round, and the arc come so
// far, from the top, clockwise
vec4 ringAt(vec4 R, float k, vec2 p) {
  if (R.z <= 0.0) return vec4(0.0);
  vec2 d = p - R.xy;
  float band = clamp((R.w * 0.5 - abs(length(d) - R.z)) * uDpr + 0.5, 0.0, 1.0);
  if (band <= 0.0) return vec4(0.0);
  float t = fract(atan(d.x, -d.y) / 6.28318 + 1.0);
  return vec4(mix(uRingBg, uRingFg, step(t, k)), band);
}
vec4 layerAt(sampler2D tex, vec4 sub, sampler2D rev, vec4 L, vec4 clip, vec3 off, float pace, vec4 R, float rk, float bow, vec2 uv) {
  vec2 p = vec2(uv.x, 1.0 - uv.y) * uRes;
  vec2 hb = clip.zw * 0.5;
  // (its canvas's sides bowed as it turns: shown inside them, round 75)
  float sv = sin(3.14159 * clamp((p.y - clip.y) / max(clip.w, 1.0), 0.0, 1.0));
  // (round 86: and drawn in as the canvas is while its page scrolls, most
  // at the middle of its height, src/ribbon.ts uSqueeze: the type stood on
  // past its edges, over the gap beside it)
  vec2 sq = uSqueeze * vec2(clip.z * 0.014 * (0.5 + 0.5 * sv), clip.w * 0.006);
  vec2 q = abs(p - clip.xy - hb - vec2(bow * sv, 0.0)) - (hb - sq - off.z);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - off.z;
  float inside = clamp(0.5 - d * uDpr, 0.0, 1.0);
  if (inside <= 0.0) return vec4(0.0);
  vec2 luv = uv - vec2(off.x, -off.y) / uRes;
  vec2 a = cameIn(rev, luv, L, pace, 1.0);
  vec4 c = subAt(tex, sub, luv + vec2(0.0, a.y));
  c.a *= a.x;
  vec4 r = ringAt(R, rk, vec2(luv.x, 1.0 - luv.y - a.y) * uRes);
  r.a *= a.x;
  float o = r.a + c.a * (1.0 - r.a);
  c = vec4((r.rgb * r.a + c.rgb * c.a * (1.0 - r.a)) / max(o, 1e-4), o);
  c.a *= inside;
  return c;
}
// all the type over the print at uv, premultiplied
// (round 73: on a computer only its type as printed: the rest of this is a
// phone's or a tablet's, src/main.ts LAYERS; left in, every pixel of a
// computer's screen paid for it, unused)
vec4 typeAt(vec2 uv) {
#ifdef HAS_FILM
  // (the film there as worked out for the pixel; the type drawn out with
  // the controls as rubber is read elsewhere: the film there, then)
  FilmPx f0 = gF0;
  FilmPx f1 = gF1;
#endif
#ifdef HAS_FX
  bool fx = fxIn(vec2(uv.x, 1.0 - uv.y) * uRes);
#if defined(FX_RUBBER) || defined(FX_STRIP)
  if (fx && (uBarJ.x != 0.0 || uBarL.y > 0.0)) {
    vec2 w = barWarp(vec2(uv.x, 1.0 - uv.y) * uRes);
    uv = vec2(w.x / uRes.x, 1.0 - w.y / uRes.y);
    f0 = filmPx(w, uFilm0);
    f1 = filmPx(w, uFilm1);
  }
#endif
#endif
#ifndef LAYERS
  vec4 i = texture2D(tInk, uv);
#ifdef HAS_FILM
  vec2 px = vec2(uv.x, 1.0 - uv.y) * uRes;
  i.a *= uncover() * (1.0 - filmCover(px, 1.0, f0, f1));
  vec4 t = vec4(i.rgb * i.a, i.a);
  vec4 s;
#ifdef FX_MORPH
  if (fx) {
    t *= uiShown(px) * (1.0 - morphGone(px));
    s = scrubAt(onMorph(uv)) * shownIn(px, uBar, uBarV, 1.0);
    vec4 e = uiEdge(px);
    t = e + t * (1.0 - e.a);
    vec4 g = piecesAt(px);
    t = g + t * (1.0 - g.a);
  } else s = scrubAt(uv);
#else
  s = scrubAt(uv);
#endif
#ifdef FX_STRIP
  if (fx) {
    vec4 st = stripAt(px);
    t = st + t * (1.0 - st.a);
  }
#endif
  return s + t * (1.0 - s.a);
#else
  i.a *= uncover();
#ifdef HAS_HOLE
  // (round 117: a ring's pane held in its hole, src: paneHole)
  i.a *= paneHole(vec2(uv.x, 1.0 - uv.y) * uRes);
#endif
  return vec4(i.rgb * i.a, i.a);
#endif
#else
  vec2 iuv = uv;
  vec2 px = vec2(uv.x, 1.0 - uv.y) * uRes;
  // (the film's own button stays where it is, shown, as the corner labels
  // step aside and fade)
  // (round 108, the owner's word: the film's close button looked cut in
  // half. Just outside it and its controls the type stepping aside was
  // read from them, a copy of their edge beside them; what would be read
  // there from them is not read)
  float fu = 0.0;
  float ghost = 0.0;
#ifdef HAS_FILM
  fu = max(f0.ui, f1.ui);
#endif
  if (uUi.y > 0.0 && fu < 0.5) {
    iuv.y += (uv.y > 0.5 ? -1.0 : 1.0) * uUi.y / uRes.y;
#ifdef FX_MORPH
    if (fx) ghost = onFilmUi(vec2(iuv.x, 1.0 - iuv.y) * uRes);
#endif
  }
  // (round 73: and of that, only what the moment has: the ring's panes
  // coming in and the newsletter's ring (HAS_REV, HAS_NEON), the open
  // pages (HAS_LAY); src: Press render picks the pass built for it)
#ifdef HAS_REV
  vec4 i = uRev.x > 0.5 ? unveiled(tInk, vec4(0.0, 0.0, 1.0, 1.0), tRev, iuv, uRev, uPace.x, 0.0) : texture2D(tInk, iuv);
#else
  vec4 i = texture2D(tInk, iuv);
#endif
  // (round 109: the controls' and the labels' own coming and going, only
  // in the pass built for the moment they move: lying still, all of the
  // controls are shown and the labels are gone)
  // (round 117: and a ring's pane, its field's neon too, held in its
  // hole, src: paneHole)
#ifdef HAS_HOLE
  float hole = paneHole(px);
#else
  float hole = 1.0;
#endif
#ifdef FX_MORPH
  i.a *= uncover() * max(uUi.x, fu) * (fx ? uiUnrolled(px) * (1.0 - ghost) : 1.0) * hole;
#else
  i.a *= uncover() * max(uUi.x, fu) * hole;
#endif
  vec4 t = vec4(i.rgb * i.a, i.a);
#ifdef HAS_NEON
  if (uNeonA > 0.0) t += neonAt(uv) * hole * (1.0 - i.a);
#endif
  if (uEqC.a > 0.0) {
    float e = eqAt(iuv) * uEqC.a * uUi.x * uncover();
    t = vec4(uEqC.rgb * e, e) + t * (1.0 - e);
  }
#ifdef HAS_LAY
  // (under the film's sheet, but for its close button)
#ifdef HAS_FILM
  float fc = 1.0 - filmCover(px, 0.0, f0, f1);
#ifdef FX_MORPH
  if (fx) fc *= 1.0 - morphGone(px);
#endif
#elif defined(FILM_REST)
  // (round 111: away from the film and its controls, src: Press filmRects,
  // the page's type gone only as far as its page is cleared to its paper)
  float fc = 1.0 - uFilm0.F.z * uFilm0.K.w * filmWindow(px, uFilm0);
#else
  float fc = 1.0;
#endif
  // (round 110: not under the film where it covers the page wholly)
  if (uLay0.x > 0.5 && fc > 0.0) {
    vec4 l = layerAt(tLay0, uSub0, tRev0, uLay0, uClip0, uOff0, uPace.y, uRing0, uRingK.x, uBow.x, uv);
    l.a *= fc;
    t = vec4(l.rgb * l.a, l.a) + t * (1.0 - l.a);
  }
  if (uLay1.x > 0.5 && fc > 0.0) {
    vec4 l = layerAt(tLay1, uSub1, tRev1, uLay1, uClip1, uOff1, uPace.z, uRing1, uRingK.y, uBow.y, uv);
    l.a *= fc;
    t = vec4(l.rgb * l.a, l.a) + t * (1.0 - l.a);
  }
#endif
#ifdef HAS_FX
  vec4 s;
#ifdef FX_MORPH
  if (fx) {
    vec4 e = uiEdge(px);
    t = e + t * (1.0 - e.a);
    vec4 g = piecesAt(px);
    t = g + t * (1.0 - g.a);
    s = scrubAt(onMorph(uv)) * shownIn(px, uBar, uBarV, 1.0);
  } else s = scrubAt(uv);
#else
  s = scrubAt(uv);
#endif
#ifdef FX_STRIP
  if (fx) {
    vec4 st = stripAt(px);
    t = st + t * (1.0 - st.a);
  }
#endif
  return s + t * (1.0 - s.a);
#elif defined(HAS_FILM)
  vec4 s = scrubAt(uv);
  return s + t * (1.0 - s.a);
#else
  return t;
#endif
#endif
}
// (round 110) the scene under the print, but where the film covers it wholly
vec3 sceneAt(vec2 uv) {
#ifdef HAS_FILM
  if (gF0.a >= 1.0 || gF1.a >= 1.0) return vec3(0.0);
#endif
  return texture2D(tScene, uv).rgb;
}
vec3 printAt(vec2 uv) {
#ifdef HAS_FILM
  filmAt(uv);
#endif
  vec4 t = typeAt(uv);
  return filmOver(sceneAt(uv), uv) * (1.0 - t.a) + t.rgb;
}
void main() {
  // the flat sheet: the print as it is, and the faint sheen a flat sheet
  // takes (what the rest below comes to with no dip and no push, in two
  // reads instead of ten; most frames, on a phone)
  // (round 70: and wherever the sheet lies flat under a finger's swipe too,
  // away from its dip and its lane: there the rest below came to the same,
  // ten reads and more for each pixel of the screen while a finger is on it)
  // (round 116: the print read in one place for both, the flat sheet's and
  // the pressed one's, and each side's colours below in turn: each read of
  // it is all of the type's and the film's work, and a pass holding four
  // of them cost every pixel twice what its one read did, pressed or not)
  vec2 uv = vUv;
  float h = 0.0;
  vec3 n = vec3(0.0, 0.0, 1.0);
  vec2 v = vec2(0.0);
  vec4 m = uFlat > 0.5 ? vec4(0.0) : texture2D(tMap, vUv);
  bool level = uFlat > 0.5 || (abs(m.r) < 4e-4 && abs(m.g) < 0.02 && dot(m.ba, m.ba) * uGain * uGain < 0.04);
  if (!level) {
    h = m.r;
    // slope of the sheet (it sinks by depth\xB7uDeep), y up; taken over two
    // texels each way so it stays smooth between the map's points
    vec2 ex = vec2(uTexel.x, 0.0) * 1.5, ey = vec2(0.0, uTexel.y) * 1.5;
    vec2 k = vec2(1.0 / (2.0 * ex.x * uRes.x), 1.0 / (2.0 * ey.y * uRes.y)) * uDeep;
    vec2 g = vec2(depthAt(vUv + ex) - depthAt(vUv - ex), depthAt(vUv + ey) - depthAt(vUv - ey)) * k;
    n = normalize(vec3(g, 1.0));
    // the push, limited
    v = m.ba * uGain;
    float l = length(v);
    if (l > uMax) v *= uMax / l;
    // the print follows its sheet into the dip, and the hand drags it
    // (under half a pixel it is not moved at all: a print sampled between
    // its pixels is a blurred print)
    // (round 108, the owner's word: on the FULL page the finger is as it is
    // everywhere, its dent lit and shaded, but the names are not drawn into
    // it, smaller: they swell under it, src/list.ts lens; round 107 pushed
    // the whole sheet up there)
    vec2 off = g * uBend * (1.0 - uStill) + v;
    off *= smoothstep(0.3, 0.9, length(off));
    uv = clamp(vUv - off / uRes, 0.0, 1.0);
  }
  // (the print where it lands, read once: its picture and its type serve
  // the sheen below too; round 50)
#ifdef HAS_FILM
  filmAt(uv);
#endif
  vec4 ink = typeAt(uv);
  vec3 scene = filmOver(sceneAt(uv), uv);
  vec3 c = scene * (1.0 - ink.a) + ink.rgb;
  float lum = dot(scene, vec3(0.3, 0.59, 0.11));
  if (level) {
    c += vec3(1.0, 0.99, 0.97) * pow(normalize(vec3(-0.42, 0.5, 0.86)).z, 28.0) * uGloss * mix(0.05, 1.0, lum) * (1.0 - 0.9 * smoothstep(0.75, 0.95, lum)) * (1.0 - ink.a);
    gl_FragColor = vec4(c, 1.0);
    return;
  }
#ifndef CALM
  // (round 116: none of it in the passes for a sheet no pixel of which is
  // pushed so far, CALM, src: Press parting)
  vec2 sp = v * uSplit / uRes;
  if (dot(sp, sp) * dot(uRes, uRes) > 0.01) {
    // (red from one side, blue from the other; round 118: two plain reads,
    // not a loop bounded by a uniform, ANGLE's Metal translation of which
    // is one of the suspects of the owner's Chrome losing its GPU)
    c.r = printAt(clamp(uv + sp, 0.0, 1.0)).r;
    c.b = printAt(clamp(uv - sp, 0.0, 1.0)).b;
  }
#endif
  // light grazing from the upper left: one slope lit, the other in shade
  // (never past paper white: light above white would bloom over the type)
  vec3 L = normalize(vec3(-0.42, 0.5, 0.86));
  float lit = dot(n, L) - L.z;            // 0 on the flat sheet
  // (bare white paper takes the shade more lightly, as real paper does)
  float bright = smoothstep(0.85, 1.0, dot(c, vec3(0.3, 0.59, 0.11)));
  c = min(c * (1.0 + lit * uLight * mix(1.0, 0.7, bright)), max(c, vec3(1.0)));
  // the bottom of the dip sits a little in its own shade
  c *= 1.0 - max(h, 0.0) * 0.07;
  // a broad sheen on the pictures (on bare paper and on the type it would
  // only glare)
  vec3 R = reflect(vec3(0.0, 0.0, -1.0), n);
  float spec = pow(max(dot(R, L), 0.0), 28.0);
  float onType = ink.a;
  c += vec3(1.0, 0.99, 0.97) * spec * uGloss * mix(0.05, 1.0, lum) * (1.0 - 0.9 * smoothstep(0.75, 0.95, lum)) * (1.0 - onType);
  gl_FragColor = vec4(c, 1.0);
}
`,
  DENT_MAP_SIZE = 320,
  DENT_SIM_HZ = 120,
  DENT_PRESS_MIN = 0.85,
  DENT_FEELS = {
    soft: {
      depth: 0.4,
      light: 0.75,
      size: 0.085,
    },
    medium: {
      depth: 0.56,
      light: 0.85,
      size: 0.09,
    },
    deep: {
      depth: 0.72,
      light: 0.95,
      size: 0.095,
    },
  },
  DEEPEN_STILL_GAIN = 0.7,
  FILM_RECT_PAD = 52,
  FILM_SCISSOR_VARIANTS = [3, 6, 7, 8, 9],
  PageCompositor = class {
    constructor(e, t = !1) {
      this.renderer = e;
      this.layers = t;
      this.simScene = new THREE.Scene();
      this.postScene = new THREE.Scene();
      this.looks = [];
      this.calms = [];
      this.push = 0;
      this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      this.pointer = {
        x: 0,
        y: 0,
        px: 0,
        py: 0,
        on: !1,
        fresh: !0,
      };
      this.tip = {
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
      };
      this.depth = 0;
      this.kick = 0;
      this.clock = 0;
      this.carry = 0;
      this.quiet = 0;
      this.lifted = 0;
      this.asleep = !1;
      this.feel = DENT_FEELS.medium;
      this.W = 1;
      this.H = 1;
      this.deep0 = 0;
      this.rects = Array.from(
        {
          length: 12,
        },
        () => ({
          x: 0,
          y: 0,
          w: 0,
          h: 0,
        }),
      );
      this.nRects = 0;
      this.rest = Array.from(
        {
          length: 48,
        },
        () => ({
          x: 0,
          y: 0,
          w: 0,
          h: 0,
        }),
      );
      this.nRest = 0;
      this.ys = [];
      this.xs = [];
      this.calm = !1;
      let n = {
        type: THREE.HalfFloatType,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        depthBuffer: !1,
      };
      (this.a = new THREE.WebGLRenderTarget(DENT_MAP_SIZE, DENT_MAP_SIZE, n)),
        (this.b = new THREE.WebGLRenderTarget(DENT_MAP_SIZE, DENT_MAP_SIZE, n)),
        (this.su = {
          tPrev: {
            value: null,
          },
          uTexel: {
            value: new THREE.Vector2(1 / DENT_MAP_SIZE, 1 / DENT_MAP_SIZE),
          },
          uRes: {
            value: new THREE.Vector2(1, 1),
          },
          uP: {
            value: new THREE.Vector2(-1e4, -1e4),
          },
          uQ: {
            value: new THREE.Vector2(-1e4, -1e4),
          },
          uRadius: {
            value: 70,
          },
          uPress: {
            value: 0,
          },
          uDt: {
            value: 1 / DENT_SIM_HZ,
          },
          uC2: {
            value: 600,
          },
          uK0: {
            value: 22,
          },
          uKF: {
            value: 900,
          },
          uDamp: {
            value: 0.9,
          },
          uVel: {
            value: new THREE.Vector2(),
          },
          uRelaxV: {
            value: 0.92,
          },
        }),
        (this.pu = {
          tScene: {
            value: null,
          },
          tInk: {
            value: null,
          },
          tMap: {
            value: null,
          },
          uRes: {
            value: new THREE.Vector2(1, 1),
          },
          uTexel: {
            value: new THREE.Vector2(1 / DENT_MAP_SIZE, 1 / DENT_MAP_SIZE),
          },
          uDeep: {
            value: 20,
          },
          uBend: {
            value: 11,
          },
          uLight: {
            value: REDUCED ? 0 : 0.75,
          },
          uGloss: {
            value: REDUCED ? 0 : 0.55,
          },
          uGain: {
            value: REDUCED ? 0 : 9,
          },
          uMax: {
            value: 26,
          },
          uSplit: {
            value: REDUCED ? 0 : 0.22,
          },
          uFlat: {
            value: 0,
          },
          uStill: {
            value: 0,
          },
          uInkIn: {
            value: 1,
          },
          tRev: {
            value: null,
          },
          uRev: {
            value: new THREE.Vector4(0, 1e3, 1, 0),
          },
          tLay0: {
            value: null,
          },
          tRev0: {
            value: null,
          },
          uLay0: {
            value: new THREE.Vector4(0, 1e3, 1, 0),
          },
          uClip0: {
            value: new THREE.Vector4(-1e5, -1e5, 2e5, 2e5),
          },
          uOff0: {
            value: new THREE.Vector3(),
          },
          tLay1: {
            value: null,
          },
          tRev1: {
            value: null,
          },
          uLay1: {
            value: new THREE.Vector4(0, 1e3, 1, 0),
          },
          uClip1: {
            value: new THREE.Vector4(-1e5, -1e5, 2e5, 2e5),
          },
          uOff1: {
            value: new THREE.Vector3(),
          },
          uPace: {
            value: new THREE.Vector3(1, 1, 1),
          },
          uDpr: {
            value: 1,
          },
          uSub0: {
            value: new THREE.Vector4(0, 0, 1, 1),
          },
          uSub1: {
            value: new THREE.Vector4(0, 0, 1, 1),
          },
          uRing0: {
            value: new THREE.Vector4(),
          },
          uRing1: {
            value: new THREE.Vector4(),
          },
          uRingK: {
            value: new THREE.Vector2(),
          },
          uBow: {
            value: new THREE.Vector2(),
          },
          uSqueeze: {
            value: 0,
          },
          uRingFg: {
            value: new THREE.Vector3(),
          },
          uRingBg: {
            value: new THREE.Vector3(0.86, 0.86, 0.84),
          },
          uNeon: {
            value: new THREE.Vector4(),
          },
          uNeonP: {
            value: new THREE.Vector4(1.5, 1, 0, 0),
          },
          uNeonA: {
            value: 0,
          },
          uHole: {
            value: new THREE.Vector4(0, 0, -1, 0),
          },
          uHoleT: {
            value: 0,
          },
          uHoleBox: {
            value: new THREE.Vector4(),
          },
          uEq: {
            value: new THREE.Vector4(),
          },
          uEqH: {
            value: [0, 0, 0, 0, 0],
          },
          uEqS: {
            value: 2,
          },
          uEqC: {
            value: new THREE.Vector4(1, 1, 1, 0),
          },
          uUi: {
            value: new THREE.Vector2(1, 0),
          },
          tFilm0: {
            value: null,
          },
          tFilm1: {
            value: null,
          },
          uFilm0: {
            value: makeFilmLayerUniforms(),
          },
          uFilm1: {
            value: makeFilmLayerUniforms(),
          },
          uScrub: {
            value: new THREE.Vector4(),
          },
          uScrubK: {
            value: new THREE.Vector4(),
          },
          uScrubC: {
            value: new THREE.Vector3(1, 1, 1),
          },
          tReel: {
            value: null,
          },
          uReelK: {
            value: new THREE.Vector4(8, 4, 0, 16 / 9),
          },
          uBar: {
            value: new THREE.Vector4(),
          },
          uBarV: {
            value: new THREE.Vector4(),
          },
          uBarA: {
            value: 1,
          },
          uPill: {
            value: new THREE.Vector4(),
          },
          uPillV: {
            value: new THREE.Vector4(),
          },
          uPillA: {
            value: 1,
          },
          uMorph: {
            value: new THREE.Vector4(),
          },
          uMorphK: {
            value: new THREE.Vector4(),
          },
          uMorphP: {
            value: 1,
          },
          uMorphAt: {
            value: new THREE.Vector4(),
          },
          uMorphOff: {
            value: 0,
          },
          uMorphH: {
            value: 0,
          },
          tGlyph: {
            value: null,
          },
          uGlyR: {
            value: [0, 1, 2, 3, 4].map(() => new THREE.Vector4()),
          },
          uGlyS: {
            value: [0, 1, 2, 3, 4].map(() => new THREE.Vector4()),
          },
          uGlyD: {
            value: [0, 1, 2, 3, 4].map(() => new THREE.Vector4()),
          },
          uGlyK: {
            value: [0, 0, 0, 0, 0],
          },
          uGlyA: {
            value: 0,
          },
          uBarJ: {
            value: new THREE.Vector4(),
          },
          uBarL: {
            value: new THREE.Vector2(),
          },
          tSnap: {
            value: null,
          },
          uStripB: {
            value: new THREE.Vector4(),
          },
          uStripA: {
            value: new THREE.Vector4(),
          },
          uStripS: {
            value: new THREE.Vector3(0, 0, 1),
          },
          uStripK: {
            value: new THREE.Vector4(),
          },
          uFxR: {
            value: [0, 1, 2, 3].map(() => new THREE.Vector4(1, 1, 0, 0)),
          },
          uStripP: {
            value: 0,
          },
          uStripC: {
            value: new THREE.Vector4(),
          },
          uStripL: {
            value: new THREE.Vector2(),
          },
        });
      let s = (c, h, u = {}) => {
        let f = new THREE.Mesh(
          new THREE.PlaneGeometry(2, 2),
          new THREE.ShaderMaterial({
            vertexShader: fullscreenVert,
            fragmentShader: c,
            uniforms: h,
            defines: u,
            depthTest: !1,
            depthWrite: !1,
          }),
        );
        return (f.frustumCulled = !1), f;
      };
      this.simScene.add(s(dentFieldFrag, this.su));
      let r = {
        FX_MORPH: "",
        FX_STRIP: "",
        FX_RUBBER: "",
      };
      (this.post = s(
        pageCompositorFrag,
        this.pu,
        t
          ? {
              LAYERS: "",
              HAS_REV: "",
              HAS_NEON: "",
              HAS_LAY: "",
              HAS_FILM: "",
              HAS_HOLE: "",
              ...r,
            }
          : {},
      )),
        this.postScene.add(this.post);
      let a = (c) =>
        new THREE.ShaderMaterial({
          vertexShader: fullscreenVert,
          fragmentShader: pageCompositorFrag,
          uniforms: this.pu,
          defines: t
            ? {
                LAYERS: "",
                ...c,
              }
            : c,
          depthTest: !1,
          depthWrite: !1,
        });
      this.looks = t
        ? [
            a({}),
            a({
              HAS_REV: "",
              HAS_NEON: "",
              HAS_HOLE: "",
            }),
            a({
              HAS_LAY: "",
            }),
            a({
              HAS_LAY: "",
              HAS_FILM: "",
            }),
            this.post.material,
            a({
              HAS_FILM: "",
            }),
            a({
              HAS_LAY: "",
              HAS_FILM: "",
              ...r,
            }),
            a({
              HAS_LAY: "",
              HAS_FILM: "",
              FX_MORPH: "",
            }),
            a({
              HAS_LAY: "",
              HAS_FILM: "",
              FX_STRIP: "",
            }),
            a({
              HAS_LAY: "",
              HAS_FILM: "",
              FX_RUBBER: "",
            }),
            a({
              HAS_NEON: "",
              HAS_HOLE: "",
            }),
            a({
              FILM_REST: "",
            }),
            a({
              HAS_LAY: "",
              FILM_REST: "",
            }),
            a({
              HAS_FILM: "",
              FX_STRIP: "",
            }),
            a({
              HAS_FILM: "",
              ...r,
            }),
            a({
              HAS_HOLE: "",
            }),
          ]
        : [
            this.post.material,
            a({
              HAS_FILM: "",
            }),
            a({
              HAS_FILM: "",
              ...r,
            }),
            a({
              HAS_FILM: "",
              FX_MORPH: "",
            }),
            a({
              HAS_FILM: "",
              FX_RUBBER: "",
            }),
            a({
              HAS_HOLE: "",
            }),
          ];
      let o = (c) => "FX_MORPH" in c && "FX_STRIP" in c && "FX_RUBBER" in c;
      this.calms = this.looks.map((c) => {
        let h = c.defines;
        return CHROMIUM_DESK && o(h)
          ? c
          : a({
              ...h,
              CALM: "",
            });
      });
      for (let c of [this.a, this.b]) e.setRenderTarget(c), e.setClearColor(0, 0), e.clear();
      e.setRenderTarget(null),
        window.addEventListener(
          "pointermove",
          (c) => {
            let h = this.pointer;
            (h.x = c.clientX), (h.y = c.clientY), h.on || (h.fresh = !0), (h.on = !0);
          },
          {
            passive: !0,
          },
        );
      let l = () => (this.pointer.on = !1);
      document.addEventListener("pointerleave", l),
        window.addEventListener("pointerup", (c) => c.pointerType !== "mouse" && l()),
        window.addEventListener("blur", l);
    }
    get materials() {
      return [...sceneMaterials(this.simScene, this.postScene), ...this.looks, ...this.calms];
    }
    pass(e) {
      return this.parting() ? this.looks[e] : this.calms[e];
    }
    parting() {
      let e = this.pu,
        t = e.uRes.value,
        n = Math.min(this.push * 1.01 * e.uGain.value, e.uMax.value) * e.uSplit.value;
      return (n * n * (t.x * t.x + t.y * t.y)) / Math.min(t.x * t.x, t.y * t.y) > 0.005;
    }
    tap(e, t) {
      let n = this.pointer;
      n.on || ((n.x = n.px = e), (n.y = n.py = t), (n.on = !0), (n.fresh = !0)), (this.kick = 1);
    }
    feign(e, t) {
      let n = this.pointer;
      n.on || (n.fresh = !0), (n.x = e), (n.y = t), (n.on = !0);
    }
    lift() {
      this.pointer.on = !1;
    }
    get inkIn() {
      return this.pu.uInkIn.value;
    }
    set inkIn(e) {
      this.pu.uInkIn.value = e;
    }
    set still(e) {
      e !== this.pu.uStill.value && ((this.pu.uStill.value = e), this.deepen());
    }
    deepen() {
      if (REDUCED) return;
      let e = this.deep0 * (1 + DEEPEN_STILL_GAIN * this.pu.uStill.value);
      (this.pu.uDeep.value = e), (this.pu.uBend.value = e * 0.55);
    }
    setFeel(e) {
      (this.feel = DENT_FEELS[e]), this.size();
    }
    resize(e, t) {
      (this.W = e), (this.H = t);
      let n = Math.max(16, Math.round((DENT_MAP_SIZE * t) / e));
      this.a.setSize(DENT_MAP_SIZE, n),
        this.b.setSize(DENT_MAP_SIZE, n),
        this.su.uRes.value.set(e, t),
        this.su.uTexel.value.set(1 / DENT_MAP_SIZE, 1 / n),
        this.pu.uRes.value.set(e, t),
        this.pu.uTexel.value.set(1 / DENT_MAP_SIZE, 1 / n),
        (this.pu.uDpr.value = this.renderer.getPixelRatio()),
        this.size();
    }
    reveal(e) {
      (this.pu.tRev.value = e?.tex ?? null),
        e && (this.pu.uPace.value.x = e.pace),
        this.pu.uRev.value.set(e && e.laid ? 1 : 0, e?.t ?? 1e3, e?.fade ?? 1, e?.lift ?? 0);
    }
    neon(e, t = 1.5, n = 1, s = 0, r = 0, a = 1) {
      let o = this.pu;
      (o.uNeonA.value = e ? a : 0), e && (o.uNeon.value.set(e.x, e.y, e.w, e.h), o.uNeonP.value.set(t, n, s, r));
    }
    hole(e, t = 0, n = null, s = 0) {
      let r = this.pu;
      if (!e || !n) return void r.uHole.value.setZ(-1);
      r.uHole.value.set(e.c[0], e.c[1], e.r, e.blob),
        (r.uHoleT.value = t),
        r.uHoleBox.value.set(n.x, n.y + s, n.x + n.w, n.y + s + n.h);
    }
    eq(e, t = [], n = 2, s = [1, 1, 1], r = 1) {
      let a = this.pu;
      if ((a.uEqC.value.set(s[0], s[1], s[2], e ? r : 0), !!e)) {
        a.uEq.value.set(e.x, e.y, e.w, e.h);
        for (let o = 0; o < 5; o++) a.uEqH.value[o] = t[o] ?? 0;
        a.uEqS.value = n;
      }
    }
    eqTint(e) {
      this.pu.uEqC.value.set(e[0], e[1], e[2], this.pu.uEqC.value.w);
    }
    ui(e, t) {
      this.pu.uUi.value.set(e, t);
    }
    layer(e, t, n = null) {
      let s = this.pu,
        r = (e ? s.uLay1 : s.uLay0).value;
      if (!t) return void r.setX(0);
      (s[e ? "tLay1" : "tLay0"].value = t.tex),
        (s[e ? "tRev1" : "tRev0"].value = t.un.tex),
        r.set(1, t.un.laid ? t.un.t : 1e3, t.un.fade, t.un.lift);
      let a = t.clip ?? n;
      (e ? s.uClip1 : s.uClip0).value.set(a ? a.x : -1e5, a ? a.y : -1e5, a ? a.w : 2e5, a ? a.h : 2e5),
        (e ? s.uOff1 : s.uOff0).value.set(t.off[0], t.off[1], t.clip ? t.rad : a ? LAYER_CORNER_RADIUS : 0),
        s.uBow.value.setComponent(e, a?.bow ?? 0),
        s.uPace.value.setComponent(e ? 2 : 1, t.un.pace),
        (e ? s.uSub1 : s.uSub0).value.fromArray(t.sub);
      let o = (e ? s.uRing1 : s.uRing0).value;
      t.ring ? o.fromArray(t.ring) : o.set(0, 0, 0, 0), s.uRingK.value.setComponent(e, t.prog);
    }
    squeeze(e) {
      this.pu.uSqueeze.value = Math.max(0, e);
    }
    ringColours(e, t) {
      this.pu.uRingFg.value.fromArray(e), this.pu.uRingBg.value.fromArray(t);
    }
    film(e, t) {
      let n = this.pu,
        s = n[e ? "uFilm1" : "uFilm0"].value;
      if (((n[e ? "tFilm1" : "tFilm0"].value = t ? t.tex : null), !t)) return void s.K.set(0, 0, 0, 0);
      let r = (a, o) => a.set(o.x, o.y, o.w, o.h);
      r(s.box, t.box),
        s.K.set(Math.min(t.rad, t.box.w / 2, t.box.h / 2), t.fly, t.tex ? t.has : 0, t.a),
        s.F.set(0, t.work ? 1 : 0, t.hides, 0),
        r(s.V, t.film),
        s.P.set(t.filmRad, t.paper, t.light, 0),
        r(s.keep, t.keep),
        r(s.ui, t.ui),
        r(s.bar, t.bar),
        r(s.from, t.from),
        r(s.clip, t.clip),
        s.clipK.set(t.clip.bow ?? 0, t.squeeze ? 1 : 0),
        s.full.set(t.full ?? 0, t.turn ?? 0, t.pivot?.[0] ?? 0, t.pivot?.[1] ?? 0),
        s.twist.set(t.twist?.[0] ?? 0, t.twist?.[1] ?? 1),
        s.curl.set(t.curl ?? 0, 0);
    }
    filmRects() {
      let e = this.pu,
        t = e.uFilm0.value;
      if (e.uFilm1.value.K.w > 0 || t.K.w <= 0 || t.full.x > 0 || t.full.y !== 0 || t.twist.x !== 0 || t.clipK.x !== 0)
        return -1;
      let s = FILM_RECT_PAD,
        r = this.rects,
        a = 0,
        o = (p, v, _, T) => {
          if (_ <= p || T <= v) return;
          let y = r[a++];
          (y.x = Math.max(0, Math.floor(p - s))),
            (y.y = Math.max(0, Math.floor(v - s))),
            (y.w = Math.min(this.W, Math.ceil(_ + s)) - y.x),
            (y.h = Math.min(this.H, Math.ceil(T + s)) - y.y),
            (y.w <= 0 || y.h <= 0) && a--;
        },
        l = (p) => o(p.x, p.y, p.x + p.z, p.y + p.w),
        c = Math.max(t.box.z * 0.5, 1),
        h = Math.max(t.box.w * 0.5, 1),
        u = t.K.y > 1e-4 && t.K.y < 0.9999,
        f = u ? c * 1.08 + 4 : c + 2,
        d = u ? h * 1.13 + 4 : h + 2;
      o(t.box.x + c - f, t.box.y + h - d, t.box.x + c + f, t.box.y + h + d),
        t.from.z > 0 && t.K.y < 0.9999 && l(t.from),
        l(t.ui),
        l(t.bar),
        l(t.keep),
        l(e.uBar.value),
        l(e.uPill.value);
      let m = e.uScrub.value;
      e.uScrubK.value.y > 0 && o(m.x - 9, m.y - 9, m.x + m.z + 9, m.y + m.w + 9);
      for (let p of e.uFxR.value) o(p.x, p.y, p.z, p.w);
      for (let p = !0; p; ) {
        p = !1;
        for (let v = 0; v < a && !p; v++)
          for (let _ = v + 1; _ < a && !p; _++) {
            let T = r[v],
              y = r[_];
            if (T.x > y.x + y.w || y.x > T.x + T.w || T.y > y.y + y.h || y.y > T.y + T.h) continue;
            let b = Math.min(T.x, y.x),
              w = Math.min(T.y, y.y);
            (T.w = Math.max(T.x + T.w, y.x + y.w) - b),
              (T.h = Math.max(T.y + T.h, y.y + y.h) - w),
              (T.x = b),
              (T.y = w),
              (r[_] = r[a - 1]),
              (r[a - 1] = y),
              a--,
              (p = !0);
          }
      }
      let g = 0;
      for (let p = 0; p < a; p++) g += r[p].w * r[p].h;
      return (
        (this.nRects = a),
        !a || g > 0.9 * this.W * this.H
          ? -1
          : (this.restRects(), t.K.w >= 1 && t.F.z >= 1 && !u && !(t.from.z > 0 && t.K.y < 0.9999) ? 11 : 12)
      );
    }
    restRects() {
      let e = this.rects,
        t = this.nRects,
        n = this.ys;
      (n.length = 0), n.push(0, this.H);
      for (let l = 0; l < t; l++) n.push(e[l].y, e[l].y + e[l].h);
      n.sort((l, c) => l - c);
      let s = this.rest,
        r = 0,
        a = 0,
        o = this.xs;
      for (let l = 0; l + 1 < n.length; l++) {
        let c = n[l],
          h = n[l + 1];
        if (h <= c) continue;
        o.length = 0;
        for (let m = 0; m < t; m++) e[m].y <= c && e[m].y + e[m].h >= h && o.push(e[m].x, e[m].x + e[m].w);
        for (let m = 2; m < o.length; m += 2)
          for (let g = m; g >= 2 && o[g - 2] > o[g]; g -= 2) {
            let p = o[g - 2],
              v = o[g - 1];
            (o[g - 2] = o[g]), (o[g - 1] = o[g + 1]), (o[g] = p), (o[g + 1] = v);
          }
        let u = r,
          f = 0;
        for (let m = 0; m <= o.length; m += 2) {
          let g = m < o.length ? o[m] : this.W;
          if (g > f && r < s.length) {
            let p = s[r++];
            (p.x = f), (p.y = c), (p.w = g - f), (p.h = h - c);
          }
          m < o.length && (f = Math.max(f, o[m + 1]));
        }
        let d = r - u === u - a;
        for (let m = 0; d && m < r - u; m++)
          d = s[a + m].x === s[u + m].x && s[a + m].w === s[u + m].w && s[a + m].y + s[a + m].h === c;
        if (d && r > u) {
          for (let m = 0; m < r - u; m++) s[a + m].h += h - c;
          r = u;
        } else a = u;
      }
      this.nRest = r;
    }
    bar(e, t, n) {
      let s = this.pu;
      s.uBar.value.set(e ? e.x : 0, e ? e.y : 0, e ? e.w : 0, e ? e.h : 0),
        s.uBarV.value.set(t.x, t.y, t.w, t.h),
        (s.uBarA.value = n);
    }
    morph(e, t, n, s, r, a, o, l, c = 0) {
      let h = this.pu;
      (h.uMorphH.value = c),
        h.uMorph.value.set(e.x, e.y, e.w, e.h),
        h.uMorphK.value.set(t, n, s, r),
        (h.uMorphP.value = a),
        h.uMorphAt.value.set(o.x, o.y, o.w, o.h),
        (h.uMorphOff.value = l);
    }
    pieces(e, t, n, s, r, a) {
      let o = this.pu;
      if (((o.uGlyA.value = e ? a : 0), !e || a <= 0)) return;
      o.tGlyph.value = e;
      for (let c = 0; c < 5; c++) {
        let h = t[c],
          u = n[c],
          f = s[c];
        o.uGlyR.value[c].set(h.x, h.y, h.w, h.h),
          o.uGlyS.value[c].set(u.x, u.y, u.w, u.h),
          o.uGlyD.value[c].set(f.x, f.y, f.w, f.h);
      }
      let l = o.uGlyK.value;
      for (let c = 0; c < 5; c++) l[c] = r[c];
    }
    jelly(e, t, n, s = !1) {
      this.pu.uBarJ.value.set(e, t, n, s ? 1 : 0);
    }
    strip(e, t, n, s, r, a, o, l, c, h = 0, u = null) {
      let f = this.pu;
      f.uStripA.value.set(n, e ? s : 0, u ? u.c[0] : t.x + t.w / 2, u ? u.c[1] : t.y + t.h / 2),
        f.uStripC.value.set(u?.x ?? 0, u?.y ?? 0, u?.r ?? 0, u ? 1 : 0),
        !(!e || s <= 0) &&
          ((f.tSnap.value = e),
          f.uStripB.value.set(t.x, t.y, t.w, t.h),
          f.uStripS.value.set(r[0], r[1], Math.max(1, r[2])),
          f.uStripK.value.set(a, o, l, c),
          (f.uStripP.value = h),
          f.uStripL.value.set(u?.s ?? 0, u?.reach ?? 0));
    }
    lay(e) {
      this.pu.uBarL.value.set(e ?? 0, e === null ? 0 : 1);
    }
    pill(e, t, n) {
      let s = this.pu;
      s.uPill.value.set(e ? e.x : 0, e ? e.y : 0, e ? e.w : 0, e ? e.h : 0),
        s.uPillV.value.set(t.x, t.y, t.w, t.h),
        (s.uPillA.value = n);
    }
    reel(e) {
      let t = this.pu;
      (t.tReel.value = e), e || t.uReelK.value.setZ(0);
    }
    reelShown(e) {
      this.pu.uReelK.value.setZ(this.pu.tReel.value ? e : 0);
    }
    scrub(e, t, n, s, r, a = !1) {
      let o = this.pu;
      if ((o.uScrubC.value.setScalar(r), !e || n <= 0)) return void o.uScrubK.value.setY(0);
      o.uScrub.value.set(e.x, e.y, e.w, e.h), o.uScrubK.value.set(t, n, s, a ? 1 : 0);
    }
    size() {
      let e = Math.min(this.W, this.H),
        t = COARSE
          ? clamp(e * 0.2 * (this.feel.size / 0.09), 64, 120)
          : Math.max(52, Math.min(96, e * this.feel.size * 1.15)),
        n = this.feel.depth * (COARSE ? 1.3 : 1);
      (this.su.uRadius.value = t),
        (this.deep0 = t * n),
        this.deepen(),
        REDUCED || ((this.pu.uLight.value = this.feel.light), (this.pu.uMax.value = COARSE ? 34 : 26));
    }
    update(e) {
      let t = this.pointer,
        n = t.on && !this.calm,
        s = this.tip;
      t.fresh && ((t.px = t.x), (t.py = t.y), (s.x = t.x), (s.y = t.y), (s.vx = s.vy = 0), (t.fresh = !1)),
        (this.clock += e);
      let r = Math.max(e * 1e3, 1),
        a = Math.hypot(t.x - t.px, t.y - t.py) / r;
      this.lifted = n ? 0 : this.lifted + e;
      let o = n
          ? DENT_PRESS_MIN + (1 - DENT_PRESS_MIN) * Math.min(1, a / 0.8)
          : COARSE && this.lifted < 0.18 && !this.calm
            ? this.depth
            : 0,
        l = o > this.depth ? 0.12 : COARSE && this.depth > 0.1 ? 0.025 : 0.05;
      (this.depth += (o - this.depth) * (1 - Math.pow(1 - l, e * 60))),
        (this.kick *= Math.exp(-e * 6)),
        this.kick < 0.01 && (this.kick = 0);
      let c = 1 + 0.07 * Math.sin(this.clock * 1.3) + 0.03 * Math.sin(this.clock * 2.9 + 1),
        h = REDUCED ? 0 : Math.min(1.15, this.depth * c + this.kick * 0.3),
        u = this.su;
      if (((this.quiet = h < 0.001 ? this.quiet + e : 0), this.quiet > 2)) {
        this.asleep || ((this.asleep = !0), this.flatten()), (t.px = t.x), (t.py = t.y);
        return;
      }
      (this.asleep = !1),
        (u.uPress.value = h),
        n ? u.uVel.value.set((t.x - t.px) / r, -(t.y - t.py) / r) : u.uVel.value.set(0, 0);
      let f = Math.sin(this.clock * 0.7) * 3.5 + Math.sin(this.clock * 1.9 + 2) * 1.2,
        d = Math.cos(this.clock * 0.9) * 2.8 + Math.sin(this.clock * 1.5) * 0.9;
      for (this.carry = Math.min(this.carry + e, 4 / DENT_SIM_HZ); this.carry >= 1 / DENT_SIM_HZ; ) {
        this.carry -= 1 / DENT_SIM_HZ;
        let m = 1 / DENT_SIM_HZ,
          g = 260,
          p = 2 * 0.6 * Math.sqrt(g);
        (s.vx += (g * (t.x + f - s.x) - p * s.vx) * m),
          (s.vy += (g * (t.y + d - s.y) - p * s.vy) * m),
          (s.x += s.vx * m),
          (s.y += s.vy * m),
          u.uP.value.set(s.x, this.H - s.y),
          u.uQ.value.set(t.x, this.H - t.y),
          (u.tPrev.value = this.a.texture),
          this.renderer.setRenderTarget(this.b),
          this.renderer.render(this.simScene, this.cam),
          (this.push = Math.max(this.push * this.su.uRelaxV.value, u.uVel.value.length()));
        let v = this.a;
        (this.a = this.b), (this.b = v);
      }
      (t.px = t.x), (t.py = t.y);
    }
    fxRect() {
      let e = this.pu,
        t = e.uFxR.value;
      for (let c of t) c.set(1 / 0, 1 / 0, -1 / 0, -1 / 0);
      let n = (c, h, u) => {
          if (h.z <= 0 || h.w <= 0) return;
          let f = t[c];
          f.set(
            Math.min(f.x, h.x - u),
            Math.min(f.y, h.y - u),
            Math.max(f.z, h.x + h.z + u),
            Math.max(f.w, h.y + h.w + u),
          );
        },
        s = e.uMorphK.value,
        r = Math.abs(s.y) + Math.abs(s.z);
      (s.x > 0 || e.uGlyA.value > 0) && n(0, e.uMorph.value, r + 1.2 * e.uMorphH.value + 24),
        e.uMorphOff.value > 0 && n(0, e.uMorphAt.value, 4);
      let a = e.uBar.value;
      n(1, a, Math.min(a.z, a.w) + 40 + r), n(1, e.uScrub.value, r + 4), n(2, e.uPill.value, 4);
      let o = Math.abs(e.uUi.value.y) + 4;
      for (let c of [e.uFilm0.value, e.uFilm1.value]) c.K.w <= 0 || (n(2, c.ui, o), n(1, c.bar, o));
      let l = e.uStripA.value;
      if (l.y > 0) {
        let c = e.uStripB.value,
          h = e.uStripK.value,
          u =
            (e.uStripC.value.w > 0 ? e.uStripL.value.y : 0.5 * Math.hypot(c.z, c.w)) +
            Math.abs(h.y) +
            Math.abs(h.z) +
            1.2 * h.x +
            8;
        n(
          3,
          {
            x: l.z - u,
            y: l.w - u,
            z: 2 * u,
            w: 2 * u,
          },
          0,
        );
      }
    }
    flatten() {
      this.push = 0;
      let e = this.renderer,
        t = e.getClearColor(new THREE.Color()),
        n = e.getClearAlpha();
      e.setClearColor(0, 0);
      for (let s of [this.a, this.b]) e.setRenderTarget(s), e.clear();
      e.setClearColor(t, n);
    }
    warm(e, t, n, s) {
      let r = this.pu;
      (r.tScene.value = e), (r.tInk.value = t), (r.tMap.value = this.a.texture), this.renderer.setRenderTarget(n);
      for (let a of [...this.looks, ...this.calms])
        (this.post.material = a),
          this.renderer.render(this.postScene, this.cam),
          s?.(Object.keys(a.defines ?? {}).join("+") || "plain");
    }
    render(e, t, n = null, s, r) {
      let a = this.pu;
      (a.tScene.value = e), (a.tInk.value = t);
      let o = a.uFilm0.value.P,
        l = a.uFilm1.value.P,
        c = [o.y, l.y];
      r !== void 0 && (o.y = l.y = r);
      let h = s
        ? {
            l0: a.tLay0.value,
            l1: a.tLay1.value,
            s0: a.uSub0.value.toArray(),
            s1: a.uSub1.value.toArray(),
          }
        : null;
      s &&
        (s[0] && ((a.tLay0.value = s[0].tex), a.uSub0.value.fromArray(s[0].sub)),
        s[1] && ((a.tLay1.value = s[1].tex), a.uSub1.value.fromArray(s[1].sub))),
        (this.pu.tMap.value = this.a.texture),
        (this.pu.uFlat.value = this.asleep ? 1 : 0);
      let u = (M, x, E) => M.z <= 0 || E <= 0 || ((E >= 1 || this.layers) && x.z >= M.z && x.w >= M.w),
        f = a.uBar.value.z > 0,
        d = a.uPill.value.z > 0,
        m =
          a.uMorphK.value.x > 0 ||
          a.uMorphOff.value > 0 ||
          a.uGlyA.value > 0 ||
          !u(a.uBar.value, a.uBarV.value, a.uBarA.value) ||
          !u(a.uPill.value, a.uPillV.value, a.uPillA.value) ||
          ((f || d) && a.uUi.value.x > 0 && a.uUi.value.y > 0),
        g = a.uStripA.value.y > 0 || a.uBarL.value.y > 0,
        p = a.uBarJ.value.x !== 0,
        v = m || g || p,
        _ = +m + +g + +p == 1,
        T = v || f || d || a.uFilm0.value.K.w > 0 || a.uFilm1.value.K.w > 0 || a.uScrubK.value.y > 0;
      if (v) this.fxRect();
      else for (let M of a.uFxR.value) M.set(1, 1, 0, 0);
      let y = a.uHole.value.z >= 0,
        b;
      if (this.layers) {
        let M = a.uRev.value,
          x = M.x > 0.5 && !(M.y > 500 && M.z >= 1 && M.w === 0),
          E = a.uNeonA.value > 0,
          R = x || E || y,
          I = a.uLay0.value.x > 0.5 || a.uLay1.value.x > 0.5,
          L = (C) => C.K.w >= 1 && C.full.x >= 1,
          D = !R && (L(a.uFilm0.value) || L(a.uFilm1.value)),
          F = a.uFilm0.value,
          N = a.uFilm1.value,
          B = (C, G) => C.K.w >= 1 && C.F.z >= 1 && C.keep.z <= 0 && G.K.w <= 0,
          H = !R && a.uLay1.value.x < 0.5 && (B(F, N) || B(N, F));
        b = v
          ? R
            ? 4
            : H
              ? g && _
                ? 13
                : 14
              : _
                ? m
                  ? 7
                  : g
                    ? 8
                    : 9
                : 6
          : T
            ? D || H
              ? 5
              : R
                ? 4
                : 3
            : I
              ? R
                ? 4
                : 2
              : x
                ? 1
                : E
                  ? 10
                  : y
                    ? 15
                    : 0;
      } else b = v ? (!_ || g ? 2 : m ? 3 : 4) : T ? 1 : y ? 5 : 0;
      (this.post.material = this.pass(b)), this.renderer.setRenderTarget(n);
      let w = this.layers && FILM_SCISSOR_VARIANTS.includes(b) ? this.filmRects() : -1;
      if (w < 0) this.renderer.render(this.postScene, this.cam);
      else {
        let M = this.renderer.getScissorTest(),
          x = n ? n.width / this.W : 1;
        n ? (n.scissorTest = !0) : this.renderer.setScissorTest(!0);
        let E = (R, I) => {
          for (let L = 0; L < I; L++) {
            let D = R[L];
            n
              ? n.scissor.set(
                  Math.round(D.x * x),
                  Math.round((this.H - D.y - D.h) * x),
                  Math.round((D.x + D.w) * x) - Math.round(D.x * x),
                  Math.round((this.H - D.y) * x) - Math.round((this.H - D.y - D.h) * x),
                )
              : this.renderer.setScissor(D.x, this.H - D.y - D.h, D.w, D.h),
              this.renderer.setRenderTarget(n),
              this.renderer.render(this.postScene, this.cam);
          }
        };
        (this.post.material = this.pass(w)),
          E(this.rest, this.nRest),
          (this.post.material = this.pass(b)),
          E(this.rects, this.nRects),
          n
            ? ((n.scissorTest = !1), n.scissor.set(0, 0, n.width, n.height), this.renderer.setRenderTarget(n))
            : this.renderer.setScissorTest(M);
      }
      (o.y = c[0]),
        (l.y = c[1]),
        h &&
          ((a.tLay0.value = h.l0),
          (a.tLay1.value = h.l1),
          a.uSub0.value.fromArray(h.s0),
          a.uSub1.value.fromArray(h.s1));
    }
  };
/**
 * PART 5. Part 5: the ink printer class (InkPrinter: walks DOM roots and prints text, boxes, borders and svg into a canvas for ink textures) with its helpers; then the loader ring band physics (LoaderBand, harmonics, ripples, press, gulps) and its constants and GLSL pieces; then the Grade post-process (bloom shaders, final grade shader with grain, vignette, theme/tongue wave wipes and veil, and the Grade class).
 */
var INK_REUSE_ON = !0;
function traceBowedRoundRect(i, e, t, n) {
  let r = (l) => n * Math.sin(Math.PI * Math.min(1, Math.max(0, (l - e.y) / e.h))),
    a = e.y + t,
    o = e.y + e.h - t;
  i.moveTo(e.x + t, e.y), i.lineTo(e.x + e.w - t, e.y), i.quadraticCurveTo(e.x + e.w, e.y, e.x + e.w + r(a), a);
  for (let l = 1; l <= 20; l++) {
    let c = a + ((o - a) * l) / 20;
    i.lineTo(e.x + e.w + r(c), c);
  }
  i.quadraticCurveTo(e.x + e.w, e.y + e.h, e.x + e.w - t, e.y + e.h),
    i.lineTo(e.x + t, e.y + e.h),
    i.quadraticCurveTo(e.x, e.y + e.h, e.x + r(o), o);
  for (let l = 19; l >= 0; l--) {
    let c = a + ((o - a) * l) / 20;
    i.lineTo(e.x + r(c), c);
  }
  i.quadraticCurveTo(e.x, e.y, e.x + t, e.y), i.closePath();
}
var TRANSPARENT_COLOR_RE = /rgba\(\s*0,\s*0,\s*0,\s*0\s*\)|transparent/,
  round2 = (i) => Math.round(i * 100) / 100,
  EVERYWHERE_RECT = {
    x: -1e5,
    y: -1e5,
    w: 2e5,
    h: 2e5,
  },
  END_OP_KEY = JSON.stringify({
    k: "end",
  }),
  growRect = (i, e) => ({
    x: round2(i.x - e),
    y: round2(i.y - e),
    w: round2(i.w + 2 * e),
    h: round2(i.h + 2 * e),
  }),
  rectOfDomRect = (i) => ({
    x: round2(i.left),
    y: round2(i.top),
    w: round2(i.width),
    h: round2(i.height),
  }),
  applyTextTransform = (i, e) =>
    e === "uppercase"
      ? i.toUpperCase()
      : e === "lowercase"
        ? i.toLowerCase()
        : e === "capitalize"
          ? i.replace(/\b\w/g, (t) => t.toUpperCase())
          : i,
  textLookOf = (i) => ({
    font: `${i.fontStyle} ${i.fontWeight} ${i.fontSize} ${i.fontFamily}`,
    ls: i.letterSpacing === "normal" ? "0px" : i.letterSpacing,
    tt: i.textTransform,
    c: i.color,
  }),
  isSplitPiece = (i) => {
    let e = i.classList;
    return e.contains("ch") || e.contains("wd") || e.contains("ln");
  },
  NEON_RING_COLORS = ["#4dff9a", "#4dc6ff", "#8b5cff", "#ff4d9e", "#ffb84d", "#4dff9a"],
  QUIET_ATTR_RE = /^(inert|tabindex|role|title|aria-(?!pressed$|disabled$).*)$/,
  InkPrinter = class {
    constructor(e) {
      this.roots = e;
      this.canvas = document.createElement("canvas");
      this.range = document.createRange();
      this.metrics = new Map();
      this.spots = new WeakMap();
      this.last = "";
      this.stale = !0;
      this.lastKeys = [];
      this.lastAt = [];
      this.lastOps = [];
      this.clipOf = new WeakMap();
      this.renderer = null;
      this.sent = {
        full: 0,
        part: 0,
        px: 0,
      };
      this.scratch = document.createElement("canvas");
      this.ops = [];
      this.H = 1;
      this.dpr = 1;
      this.time = 0;
      this.clips = new Map();
      this.kept = new Map();
      this.dirty = new Set();
      this.reclipped = new Set();
      this.up = new Set();
      this.root = null;
      this.seen = null;
      this.moving = new Map();
      this.paths = new Map();
      this.dashes = new Map();
      this.budget = 1 / 0;
      this.neon = !0;
      this.due = [];
      this.reach = [[0, 0, 1e5, 1e5]];
      this.waits = new Set();
      this.standing = (e) => {
        let t = this.kept.get(e);
        return !!t && !t.live && !this.dirty.has(e) && !this.moving.get(e) && !this.reclipped.has(e);
      };
      this.turned = null;
      if (
        ((this.nests = e.filter((t) => e.some((n) => n !== t && n.contains(t)))),
        (this.nested = new Set(this.nests)),
        (this.outer = new Set(e.filter((t) => !this.nested.has(t)))),
        INK_REUSE_ON)
      ) {
        let t = () => this.kept.clear(),
          n = (this.seen = new MutationObserver((a) => {
            for (let o of a)
              (o.type !== "attributes" || !QUIET_ATTR_RE.test(o.attributeName ?? "")) && this.touched(o.target);
          }));
        for (let a of e) {
          n.observe(a, {
            subtree: !0,
            attributes: !0,
            childList: !0,
            characterData: !0,
          });
          let o = () => {
              this.moving.set(a, (this.moving.get(a) || 0) + 1), this.dirty.add(a);
            },
            l = () => {
              this.moving.set(a, Math.max(0, (this.moving.get(a) || 0) - 1)), this.dirty.add(a);
            };
          for (let c of ["transitionrun", "animationstart"]) a.addEventListener(c, o);
          for (let c of ["transitionend", "transitioncancel", "animationend", "animationcancel"])
            a.addEventListener(c, l);
        }
        n.observe(document.documentElement, {
          attributes: !0,
        }),
          n.observe(document.body, {
            attributes: !0,
          }),
          document.addEventListener("scroll", t, !0);
        let s = (a) => void (a.target instanceof Node && this.touched(a.target));
        for (let a of ["focusin", "focusout"]) document.addEventListener(a, s, !0);
        let r = (a) => void (a.target instanceof Node && this.touched(a.target));
        for (let a of ["pointerover", "pointerout"]) document.addEventListener(a, r, !0);
      }
      (this.ctx = this.canvas.getContext("2d")),
        (this.tex = new THREE.CanvasTexture(this.canvas)),
        (this.tex.minFilter = THREE.LinearFilter),
        (this.tex.magFilter = THREE.LinearFilter),
        (this.tex.generateMipmaps = !1),
        (this.tex.colorSpace = THREE.NoColorSpace),
        document.documentElement.classList.add("ink-gl");
    }
    refresh() {
      this.stale = !0;
    }
    draw(e, t) {
      this.paths.set(e, t), this.touched(e);
    }
    dash(e, t) {
      this.dashes.set(e, t), this.touched(e);
    }
    clipTo(e, t, n = 0, s = 0) {
      let r = this.clips.get(e),
        a = t
          ? {
              b: {
                x: round2(t.x),
                y: round2(t.y),
                w: round2(t.w),
                h: round2(t.h),
              },
              r: n,
              bow: round2(s),
            }
          : void 0;
      (r &&
        a &&
        r.r === a.r &&
        r.bow === a.bow &&
        r.b.x === a.b.x &&
        r.b.y === a.b.y &&
        r.b.w === a.b.w &&
        r.b.h === a.b.h) ||
        (!r && !a) ||
        (a ? this.clips.set(e, a) : this.clips.delete(e), this.reclipped.add(e));
    }
    touched(e) {
      for (let t of this.roots)
        e.contains(t)
          ? (this.dirty.add(t), e !== t && this.up.add(t))
          : t.contains(e) && !this.nests.some((n) => n !== t && t.contains(n) && n.contains(e)) && this.dirty.add(t);
    }
    alphaOf(e) {
      let t = 1;
      for (let n = e.parentElement; n && n !== document.body; n = n.parentElement) {
        let s = getComputedStyle(n);
        if (s.display === "none" || s.visibility === "hidden" || s.clipPath !== "none") return 0;
        t *= this.own(n, s);
      }
      return t;
    }
    own(e, t) {
      return this.outer.has(e) ? 1 : parseFloat(t.opacity || "1");
    }
    resize(e, t, n) {
      (this.H = t), (this.dpr = n);
      let s = Math.round(e * n),
        r = Math.round(t * n);
      (s !== this.canvas.width || r !== this.canvas.height) &&
        ((this.canvas.width = s), (this.canvas.height = r), this.tex.dispose(), (this.due = [])),
        this.metrics.clear(),
        (this.stale = !0);
    }
    patches() {
      let e = [];
      for (let t of this.ops) {
        if (t.k === "end" || t.k === "clip" || t.k === "turn") continue;
        let n = t.at;
        if (!n) return [[0, 0, 1e5, 1e5]];
        e.push([n.x, n.y, n.x + n.w, n.y + n.h]);
      }
      return this.join(e);
    }
    extent() {
      let e = [1 / 0, 1 / 0, -1 / 0, -1 / 0];
      for (let t of this.ops) {
        if (t.k === "end" || t.k === "clip" || t.k === "turn") continue;
        let n = t.at;
        if (!n) return [0, 0, 1e5, 1e5];
        e = [Math.min(e[0], n.x), Math.min(e[1], n.y), Math.max(e[2], n.x + n.w), Math.max(e[3], n.y + n.h)];
      }
      return e[0] === 1 / 0 ? [0, 0, 0, 0] : e;
    }
    sendable() {
      let e = this.renderer?.properties.get(this.tex);
      return !!e?.__webglTexture && e.__version === this.tex.version;
    }
    flush() {
      let e = this.budget;
      for (; this.due.length && e > 0; ) {
        let [t, n, s, r] = this.due[0],
          a = Math.max(1, Math.min(r, Math.floor(e / Math.max(s, 1))));
        if (!this.send([t, n, s, a])) {
          (this.due = []), (this.tex.needsUpdate = !0), this.sent.full++;
          return;
        }
        (e -= s * a), a >= r ? this.due.shift() : (this.due[0] = [t, n + a, s, r - a]);
      }
    }
    capture(e) {
      return (this.stale = !0), this.read(e), (this.due = []), this.region(this.extent());
    }
    update(e) {
      this.read(e), this.due.length && this.flush();
    }
    pump() {
      this.due.length && this.flush();
    }
    later(e) {
      this.waits.add(e);
    }
    quiet(e) {
      if (this.seen) for (let t of this.seen.takeRecords()) this.touched(t.target);
      return !this.stale && !this.due.length && !this.dirty.has(e) && !this.reclipped.has(e);
    }
    read(e) {
      if (((this.time = e), this.seen)) for (let u of this.seen.takeRecords()) this.touched(u.target);
      if (INK_REUSE_ON && !this.stale && this.roots.every(this.standing)) return;
      this.ops = [];
      let t = [],
        n = !1;
      for (let u of this.roots) {
        let f = INK_REUSE_ON && !this.stale ? this.kept.get(u) : void 0,
          d = !!f && !f.live && !this.dirty.has(u) && !this.moving.get(u);
        if (f && (this.waits.has(u) || (d && !this.reclipped.has(u)))) {
          for (let w = 0; w < f.ops.length; w++) this.ops.push(f.ops[w]), t.push(f.keys[w]);
          continue;
        }
        n = !0;
        let m = this.clips.get(u),
          g = this.ops.length;
        if (f && d) {
          let w = f.clipped ? f.ops.slice(1, -1) : f.ops,
            M = f.clipped ? f.keys.slice(1, -1) : f.keys;
          m &&
            this.ops.push(
              m.bow
                ? {
                    k: "clip",
                    b: m.b,
                    r: m.r,
                    bow: m.bow,
                  }
                : {
                    k: "clip",
                    b: m.b,
                    r: m.r,
                  },
            );
          for (let I of w) this.ops.push(I);
          m && this.close(g, u, !0);
          let x = this.ops.slice(g),
            E = x.length > w.length,
            R = E ? [JSON.stringify(x[0]), ...M, END_OP_KEY] : M;
          t.push(...R),
            this.kept.set(u, {
              ops: x,
              keys: R,
              live: !1,
              alpha: f.alpha,
              clipped: E,
            });
          continue;
        }
        (this.root = u),
          m &&
            this.ops.push(
              m.bow
                ? {
                    k: "clip",
                    b: m.b,
                    r: m.r,
                    bow: m.bow,
                  }
                : {
                    k: "clip",
                    b: m.b,
                    r: m.r,
                  },
            );
        let p = this.nested.has(u),
          v = f && !this.up.has(u) && !this.roots.some((w) => w !== u && w.contains(u) && this.moving.get(w)),
          _ = p ? (v ? f.alpha : this.alphaOf(u)) : 1;
        _ >= 0.004 && this.walk(u, _);
        let T = this.ops.length - g - (m ? 1 : 0);
        m && this.close(g, u, !0);
        let y = this.ops.slice(g),
          b = y.map((w) => JSON.stringify(w));
        if ((t.push(...b), INK_REUSE_ON)) {
          let w = document.activeElement,
            M =
              w instanceof HTMLInputElement &&
              u.contains(w) &&
              !this.nests.some((x) => x !== u && u.contains(x) && x.contains(w));
          this.kept.set(u, {
            ops: y,
            keys: b,
            live: y.some((x) => x.k === "conic") || M,
            alpha: _,
            clipped: y.length > T,
          });
        }
      }
      (this.root = null), this.dirty.clear(), this.reclipped.clear(), this.up.clear();
      for (let u of this.waits) this.dirty.add(u);
      if ((this.waits.clear(), !n && !this.stale)) return;
      let s = t.join("|");
      if (s === this.last && !this.stale) return;
      let r = this.stale;
      (this.stale = !1), (this.last = s);
      let a = [];
      if (!r) {
        let u = new Map();
        for (let p of this.lastKeys) u.set(p, (u.get(p) || 0) + 1);
        let f = (p) => void (p && a.push([p.x, p.y, p.x + p.w, p.y + p.h])),
          d = new Map(),
          m = [new Map(), new Map()],
          g = (p, v) => {
            let _ = this.clipOf.get(p);
            if (!_) return !1;
            let T = m[_.root ? 1 : 0],
              y = T.get(_.el) ?? [void 0, void 0];
            return (y[v] = p), T.set(_.el, y), !0;
          };
        t.forEach((p, v) => {
          let _ = u.get(p) || 0,
            T = this.ops[v];
          _ > 0 ? u.set(p, _ - 1) : T.k !== "end" && !g(T, 1) && f(T.at ?? EVERYWHERE_RECT),
            d.set(p, (d.get(p) || 0) + 1);
        }),
          this.lastKeys.forEach((p, v) => {
            let _ = d.get(p) || 0;
            _ > 0
              ? d.set(p, _ - 1)
              : p !== END_OP_KEY && !g(this.lastOps[v], 0) && f(this.lastAt[v] ?? EVERYWHERE_RECT);
          });
        for (let p of m) for (let [v, _] of p.values()) for (let T of this.cut(v, _)) a.push(T);
      }
      if (((this.lastKeys = t), (this.lastAt = this.ops.map((u) => u.at)), (this.lastOps = this.ops), !r && !a.length))
        return;
      let o = r ? [] : this.join(a),
        l = o.map((u) => this.region(u)),
        c = l.reduce((u, f) => u + f[2] * f[3], 0),
        h = this.canvas.width * this.canvas.height;
      if (r || c > h * 0.45) {
        if ((this.paint(), this.budget < 1 / 0 && this.sendable())) {
          let u = this.patches();
          (this.due = this.join([...u, ...this.reach])
            .map((f) => this.region(f))
            .filter((f) => f[2] > 0 && f[3] > 0)),
            (this.reach = u);
        } else (this.due = []), (this.tex.needsUpdate = !0), this.sent.full++;
        return;
      }
      l.forEach((u, f) => this.paint(u, o[f])),
        this.budget < 1 / 0
          ? ((this.reach = this.join([...this.reach, ...this.patches()])),
            this.due.push(...l),
            this.due.reduce((u, f) => u + f[2] * f[3], 0) > h &&
              (this.due = [[0, 0, this.canvas.width, this.canvas.height]]))
          : l.every((u) => this.send(u)) || ((this.tex.needsUpdate = !0), this.sent.full++);
    }
    join(e) {
      let t = [],
        n = (a, o) => a[0] <= o[2] + 24 && o[0] <= a[2] + 24 && a[1] <= o[3] + 24 && o[1] <= a[3] + 24,
        s = (a, o) => [Math.min(a[0], o[0]), Math.min(a[1], o[1]), Math.max(a[2], o[2]), Math.max(a[3], o[3])],
        r = (a) => (a[2] - a[0]) * (a[3] - a[1]);
      for (let a of e) {
        let o = a;
        for (let l = t.length - 1; l >= 0; l--) n(t[l], o) && ((o = s(t[l], o)), t.splice(l, 1), (l = t.length));
        t.push(o);
      }
      for (; t.length > 6; ) {
        let a = [0, 1],
          o = 1 / 0;
        for (let l = 0; l < t.length; l++)
          for (let c = l + 1; c < t.length; c++) {
            let h = r(s(t[l], t[c])) - r(t[l]) - r(t[c]);
            h < o && ([o, a] = [h, [l, c]]);
          }
        (t[a[0]] = s(t[a[0]], t[a[1]])), t.splice(a[1], 1);
      }
      return t;
    }
    region(e) {
      let t = this.dpr,
        n = Math.max(0, Math.floor(e[0] * t) - 2),
        s = Math.max(0, Math.floor(e[1] * t) - 2),
        r = Math.min(this.canvas.width, Math.ceil(e[2] * t) + 2),
        a = Math.min(this.canvas.height, Math.ceil(e[3] * t) + 2);
      return [n, s, Math.max(0, r - n), Math.max(0, a - s)];
    }
    send([e, t, n, s]) {
      let r = this.renderer;
      if (!r || !this.sendable()) return !1;
      let a = r.properties.get(this.tex),
        o = this.canvas.height;
      if (n <= 0 || s <= 0) return !0;
      let l = this.scratch;
      (l.width !== n || l.height !== s) && ((l.width = n), (l.height = s));
      let c = l.getContext("2d");
      (c.globalCompositeOperation = "copy"), c.drawImage(this.canvas, e, t, n, s, 0, 0, n, s);
      let h = r.getContext();
      r.state.bindTexture(h.TEXTURE_2D, a.__webglTexture);
      let u = r.state;
      return (
        u.pixelStorei(h.UNPACK_FLIP_Y_WEBGL, this.tex.flipY),
        u.pixelStorei(h.UNPACK_PREMULTIPLY_ALPHA_WEBGL, this.tex.premultiplyAlpha),
        u.pixelStorei(h.UNPACK_ALIGNMENT, this.tex.unpackAlignment),
        u.pixelStorei(h.UNPACK_COLORSPACE_CONVERSION_WEBGL, h.NONE),
        h.texSubImage2D(h.TEXTURE_2D, 0, e, this.tex.flipY ? o - t - s : t, h.RGBA, h.UNSIGNED_BYTE, l),
        this.sent.part++,
        (this.sent.px += n * s),
        !0
      );
    }
    local(e) {
      let t = this.turned;
      if (!t) return e;
      let n = e.x + e.w / 2 - t.cx,
        s = e.y + e.h / 2 - t.cy,
        [r, a] = t.q > 0 ? [t.cx + s, t.cy - n] : [t.cx - s, t.cy + n];
      return {
        x: round2(r - e.h / 2),
        y: round2(a - e.w / 2),
        w: e.h,
        h: e.w,
      };
    }
    screen(e) {
      let t = this.turned;
      if (!t) return e;
      let n = e.x + e.w / 2 - t.cx,
        s = e.y + e.h / 2 - t.cy,
        [r, a] = t.q > 0 ? [t.cx - s, t.cy + n] : [t.cx + s, t.cy - n];
      return {
        x: round2(r - e.h / 2),
        y: round2(a - e.w / 2),
        w: e.h,
        h: e.w,
      };
    }
    walk(e, t, n = null, s = null) {
      if (e !== this.root && this.nested.has(e)) return;
      if (n && isSplitPiece(e)) {
        let y = t * parseFloat(e.style.opacity || "1");
        if (y < 0.004 || (!s && ((s = e.getBoundingClientRect()), s.bottom < -40 || s.top > this.H + 40))) return;
        let b = e.childNodes;
        for (let w = 0; w < b.length; w++) {
          let M = b[w];
          M.nodeType === Node.TEXT_NODE
            ? this.text(M, n, y, s)
            : M.nodeType === Node.ELEMENT_NODE && this.walk(M, y, n, s);
        }
        return;
      }
      let r = getComputedStyle(e);
      if (r.display === "none" || r.visibility === "hidden" || r.clipPath !== "none") return;
      let a = t * this.own(e, r);
      if (a < 0.004) return;
      let o = this.ops;
      if (e instanceof SVGSVGElement) return this.svg(e, r, a);
      let l = e,
        c = e.getBoundingClientRect(),
        h = rectOfDomRect(c),
        u = !this.turned && l.classList.contains("turned") ? (parseFloat(r.transform.split(",")[1]) < 0 ? -1 : 1) : 0;
      u &&
        ((this.turned = {
          cx: round2(h.x + h.w / 2),
          cy: round2(h.y + h.h / 2),
          q: u,
        }),
        o.push({
          k: "turn",
          ...this.turned,
          at: growRect(h, 4),
        }));
      let f = this.local(h),
        d = Math.min(parseFloat(r.borderTopLeftRadius) || 0, f.w / 2, f.h / 2),
        m = growRect(h, 2);
      if (l.classList.contains("nl-field")) {
        let y = parseFloat(r.getPropertyValue("--ring-glow")) || 1;
        this.neon &&
          o.push({
            k: "conic",
            b: f,
            angle: round2(((this.time % 5) / 5) * Math.PI * 2),
            head: round2(((this.time % 2.4) / 2.4) * Math.PI * 2),
            a: a,
            lw: parseFloat(r.paddingTop) || 1.5,
            glow: y,
            at: growRect(f, 20 * y),
          });
      } else
        TRANSPARENT_COLOR_RE.test(r.backgroundColor) ||
          o.push({
            k: "rect",
            b: f,
            r: d,
            c: r.backgroundColor,
            a: a,
            at: m,
          });
      let g = parseFloat(r.borderBottomWidth) || 0;
      g > 0 &&
        !TRANSPARENT_COLOR_RE.test(r.borderBottomColor) &&
        r.borderBottomStyle !== "none" &&
        ((parseFloat(r.borderTopWidth) || 0) > 0
          ? o.push({
              k: "stroke",
              b: f,
              r: d,
              c: r.borderBottomColor,
              a: a,
              lw: g,
              at: m,
            })
          : o.push({
              k: "line",
              b: {
                x: f.x,
                y: round2(f.y + f.h - g),
                w: f.w,
                h: g,
              },
              c: r.borderBottomColor,
              a: a,
              at: m,
            })),
        l instanceof HTMLInputElement && this.input(l, r, f, a),
        l.matches(":focus-visible") &&
          !(l instanceof HTMLInputElement) &&
          o.push({
            k: "stroke",
            b: {
              x: f.x - 4,
              y: f.y - 4,
              w: f.w + 8,
              h: f.h + 8,
            },
            r: d ? d + 4 : 0,
            c: r.color,
            a: a,
            lw: 1,
            at: growRect(h, 7),
          });
      let p = r.overflowX !== "visible" || r.overflowY !== "visible",
        v = o.length;
      p &&
        o.push({
          k: "clip",
          b: f,
          r: d,
        });
      let _ = null,
        T = e.childNodes;
      for (let y = 0; y < T.length; y++) {
        let b = T[y];
        b.nodeType === Node.TEXT_NODE
          ? this.text(b, _ ?? (_ = textLookOf(r)), a)
          : b.nodeType === Node.ELEMENT_NODE && this.walk(b, a, isSplitPiece(b) ? (_ ?? (_ = textLookOf(r))) : null);
      }
      p && this.close(v, e),
        u &&
          (o.push({
            k: "end",
          }),
          (this.turned = null));
    }
    close(e, t, n = !1) {
      let s = this.ops;
      if (s.length === e + 1) {
        s.pop();
        return;
      }
      let r = null,
        a = !1,
        o = [];
      for (let l = e + 1; l < s.length; l++) {
        let c = s[l];
        if (c.k === "end") continue;
        if (!c.at) {
          a = !0;
          break;
        }
        let h = c.at;
        c.k !== "clip" && o.push([h.x, h.y, h.x + h.w, h.y + h.h]),
          (r = r
            ? [Math.min(r[0], h.x), Math.min(r[1], h.y), Math.max(r[2], h.x + h.w), Math.max(r[3], h.y + h.h)]
            : [h.x, h.y, h.x + h.w, h.y + h.h]);
      }
      !a &&
        r &&
        ((s[e].at = {
          x: round2(r[0]),
          y: round2(r[1]),
          w: round2(r[2] - r[0]),
          h: round2(r[3] - r[1]),
        }),
        this.clipOf.set(s[e], {
          el: t,
          root: n,
          inner: o,
        })),
        s.push({
          k: "end",
        });
    }
    cut(e, t) {
      let n = (r, a) => {
          if (!a || a.k !== "clip") return 2;
          let { b: o, r: l } = a,
            c = a.bow ?? 0;
          if (r[2] <= o.x + Math.min(0, c) || r[0] >= o.x + o.w + Math.max(0, c) || r[3] <= o.y || r[1] >= o.y + o.h)
            return 0;
          let h = o.x + Math.max(0, c),
            u = o.x + o.w + Math.min(0, c),
            f = r[0] >= h + l && r[2] <= u - l && r[1] >= o.y && r[3] <= o.y + o.h,
            d = r[0] >= h && r[2] <= u && r[1] >= o.y + l && r[3] <= o.y + o.h - l;
          return f || d ? 2 : 1;
        },
        s = [];
      for (let r of [e, t]) {
        let a = r && this.clipOf.get(r);
        if (a)
          for (let o of a.inner) {
            let l = n(o, e);
            (l === 1 || l !== n(o, t)) && s.push(o);
          }
      }
      return s;
    }
    text(e, t, n, s = null) {
      if (!e.data.trim()) return;
      let { font: r, ls: a } = t,
        o = s ? s.left : 0,
        l = s ? s.top : 0;
      for (let c of this.wordsOf(e, s)) {
        if (c.w === 0 || c.y + l + c.h < -40 || c.y + l > this.H + 40) continue;
        let h = this.turned
            ? this.local({
                x: c.x + o,
                y: c.y + l,
                w: c.w,
                h: c.h,
              })
            : c,
          u = this.turned ? h.x : c.x + o,
          f = this.turned ? h.y : c.y + l,
          [d, m] = this.metric(r),
          g = h.h / (d + m),
          p = Math.abs(g - 1) > 0.02 && g < 1,
          v = f + h.h / 2 - (d + m) / 2 + d;
        if (p && g < 0.02) continue;
        let _ = growRect(
          this.screen({
            x: u,
            y: Math.min(f, v - d),
            w: h.w,
            h: Math.max(h.h, d + m),
          }),
          8,
        );
        this.ops.push({
          k: "text",
          s: applyTextTransform(c.s, t.tt),
          x: round2(u),
          y: round2(v),
          font: r,
          ls: a,
          c: t.c,
          a: n,
          align: "left",
          ...(p
            ? {
                sy: round2(g),
              }
            : {}),
          at: _,
        });
      }
    }
    wordsOf(e, t) {
      let n = t && this.spots.get(e);
      if (n && Math.abs(n.w - t.width) < 0.01 && Math.abs(n.h - t.height) < 0.01) return n.at;
      let s = t ? t.left : 0,
        r = t ? t.top : 0,
        a = [],
        o = /\S+/g,
        l;
      for (; (l = o.exec(e.data)); ) {
        this.range.setStart(e, l.index), this.range.setEnd(e, l.index + l[0].length);
        let c = this.range.getClientRects();
        c.length &&
          a.push({
            s: l[0],
            x: c[0].left - s,
            y: c[0].top - r,
            w: c[0].width,
            h: c[0].height,
          });
      }
      return (
        t &&
          this.spots.set(e, {
            w: t.width,
            h: t.height,
            at: a,
          }),
        a
      );
    }
    metric(e) {
      let t = this.metrics.get(e);
      if (!t) {
        this.ctx.font = e;
        let n = this.ctx.measureText("Hg");
        (t = [
          n.fontBoundingBoxAscent ?? n.actualBoundingBoxAscent,
          n.fontBoundingBoxDescent ?? n.actualBoundingBoxDescent,
        ]),
          this.metrics.set(e, t);
      }
      return t;
    }
    input(e, t, n, s) {
      let r = t.getPropertyValue("--print-size").trim(),
        a = `${t.fontStyle} ${t.fontWeight} ${r || t.fontSize} ${t.fontFamily}`,
        o = e.value || e.placeholder,
        l = e.value ? t.color : getComputedStyle(e, "::placeholder").color,
        c = n.y + n.h / 2,
        [h, u] = this.metric(a),
        f = round2(c + (h - u) / 2),
        d = growRect(n, 2),
        m = Math.max(parseFloat(t.paddingLeft) || 0, n.h * 0.45),
        g = {
          x: round2(n.x + m),
          y: n.y,
          w: round2(Math.max(0, n.w - 2 * m)),
          h: n.h,
        };
      (this.ctx.font = a), (this.ctx.letterSpacing = "0px");
      let p = this.ctx.measureText(o).width,
        v = document.activeElement === e,
        _ = p <= g.w,
        T = _ ? n.x + n.w / 2 - p / 2 : v ? g.x + g.w - p : g.x;
      if (
        (this.ops.push({
          k: "clip",
          b: _ ? n : g,
          r: _ ? Math.min(n.h / 2, parseFloat(t.borderTopLeftRadius) || 0) : 0,
          at: d,
        }),
        this.ops.push({
          k: "text",
          s: o,
          x: round2(T),
          y: f,
          font: a,
          ls: "0px",
          c: l,
          a: s,
          align: "left",
          at: d,
        }),
        v && Math.floor(this.time * 1.9) % 2 === 0)
      ) {
        let y = this.ctx.measureText(e.value.slice(0, e.selectionStart ?? e.value.length)).width,
          b = round2(e.value ? T + y : n.x + n.w / 2);
        this.ops.push({
          k: "line",
          b: {
            x: b,
            y: round2(c - h * 0.62),
            w: 1,
            h: round2(h * 1.1),
          },
          c: t.color,
          a: s,
          at: d,
        });
      }
      this.ops.push({
        k: "end",
      });
    }
    svg(e, t, n) {
      let s = rectOfDomRect(e.getBoundingClientRect()),
        r = this.local(s);
      if (e.classList.contains("sh-ring")) {
        let [c, h] = Array.from(e.querySelectorAll("circle")),
          u = (parseFloat(t.strokeWidth) || 2) * (r.w / 36),
          f = 15 * (r.w / 36),
          d = r.x + r.w / 2,
          m = r.y + r.h / 2,
          g = this.dashes.get(h) ?? (parseFloat(getComputedStyle(h).strokeDashoffset) || 0),
          p = -Math.PI / 2,
          v = growRect(
            {
              x: d - f,
              y: m - f,
              w: 2 * f,
              h: 2 * f,
            },
            u + 3,
          );
        this.ops.push({
          k: "arc",
          cx: d,
          cy: m,
          r: f,
          from: 0,
          to: Math.PI * 2,
          c: getComputedStyle(c).stroke,
          a: n,
          lw: u,
          at: v,
        });
        let _ = Math.max(0, Math.min(1, 1 - g / 100));
        _ > 0.001 &&
          this.ops.push({
            k: "arc",
            cx: d,
            cy: m,
            r: f,
            from: p,
            to: round2(p + _ * Math.PI * 2),
            c: getComputedStyle(h).stroke,
            a: n,
            lw: u,
            at: v,
          });
        return;
      }
      let a = e.viewBox.baseVal,
        o = Array.from(e.querySelectorAll("path"));
      if (!o.length || !a || !a.width) return;
      let l = getComputedStyle(o[0]);
      this.ops.push({
        k: "path",
        b: r,
        vb: [a.width, a.height],
        d: o.map((c) => this.paths.get(c) ?? (c.getAttribute("d") || "")),
        c: l.stroke,
        a: n,
        lw: parseFloat(l.strokeWidth) || 2,
        ...(l.fill !== "none"
          ? {
              f: l.fill,
            }
          : {}),
        at: growRect(s, 4 + (parseFloat(l.strokeWidth) || 2) * Math.max(r.w / a.width, r.h / a.height)),
      });
    }
    paint(e = null, t = null) {
      let n = this.ctx,
        s = this.dpr;
      n.setTransform(1, 0, 0, 1, 0, 0),
        e
          ? (n.save(), n.beginPath(), n.rect(e[0], e[1], e[2], e[3]), n.clip(), n.clearRect(e[0], e[1], e[2], e[3]))
          : n.clearRect(0, 0, this.canvas.width, this.canvas.height),
        n.setTransform(s, 0, 0, s, 0, 0),
        (n.textBaseline = "alphabetic");
      let r = (a) =>
        !!e &&
        !!t &&
        !!a.at &&
        (a.at.x > t[2] + 4 || a.at.y > t[3] + 4 || a.at.x + a.at.w < t[0] - 4 || a.at.y + a.at.h < t[1] - 4);
      for (let a of this.ops)
        if (!(a.k !== "clip" && a.k !== "turn" && a.k !== "end" && r(a)))
          switch (a.k) {
            case "clip":
              n.save(),
                n.beginPath(),
                a.bow ? traceBowedRoundRect(n, a.b, a.r, a.bow) : n.roundRect(a.b.x, a.b.y, a.b.w, a.b.h, a.r),
                n.clip();
              break;
            case "end":
              n.restore();
              break;
            case "turn":
              n.save(), n.translate(a.cx, a.cy), n.rotate((a.q * Math.PI) / 2), n.translate(-a.cx, -a.cy);
              break;
            case "rect":
              (n.globalAlpha = a.a),
                (n.fillStyle = a.c),
                n.beginPath(),
                n.roundRect(a.b.x, a.b.y, a.b.w, a.b.h, a.r),
                n.fill();
              break;
            case "stroke":
              (n.globalAlpha = a.a),
                (n.strokeStyle = a.c),
                (n.lineWidth = a.lw),
                n.beginPath(),
                n.roundRect(
                  a.b.x + a.lw / 2,
                  a.b.y + a.lw / 2,
                  a.b.w - a.lw,
                  a.b.h - a.lw,
                  Math.max(0, a.r - a.lw / 2),
                ),
                n.stroke();
              break;
            case "line":
              (n.globalAlpha = a.a), (n.fillStyle = a.c), n.fillRect(a.b.x, a.b.y, a.b.w, a.b.h);
              break;
            case "text":
              if (
                ((n.globalAlpha = a.a),
                (n.fillStyle = a.c),
                (n.font = a.font),
                (n.letterSpacing = a.ls),
                (n.textAlign = a.align),
                a.sy !== void 0)
              ) {
                let [o, l] = this.metric(a.font),
                  c = a.y - o + (o + l) / 2;
                n.save(), n.translate(0, c), n.scale(1, a.sy), n.fillText(a.s, a.x, a.y - c), n.restore();
              } else n.fillText(a.s, a.x, a.y);
              break;
            case "path": {
              n.save(),
                (n.globalAlpha = a.a),
                n.translate(a.b.x, a.b.y),
                n.scale(a.b.w / a.vb[0], a.b.h / a.vb[1]),
                (n.strokeStyle = a.c),
                (n.lineWidth = a.lw),
                (n.lineCap = "round"),
                (n.lineJoin = "round"),
                a.f && (n.fillStyle = a.f);
              for (let o of a.d) {
                let l = new Path2D(o);
                a.f && n.fill(l), n.stroke(l);
              }
              n.restore();
              break;
            }
            case "arc":
              (n.globalAlpha = a.a),
                (n.strokeStyle = a.c),
                (n.lineWidth = a.lw),
                n.beginPath(),
                n.arc(a.cx, a.cy, a.r, a.from, a.to),
                n.stroke();
              break;
            case "conic": {
              let o = a.b.x + a.b.w / 2,
                l = a.b.y + a.b.h / 2,
                c = n.createConicGradient(a.angle - Math.PI / 2, o, l);
              NEON_RING_COLORS.forEach((d, m) => c.addColorStop(m / (NEON_RING_COLORS.length - 1), d));
              let h = n.createConicGradient(a.head - Math.PI / 2, o, l);
              h.addColorStop(0, "rgba(77, 198, 255, 0)"),
                h.addColorStop(0.62, "rgba(77, 198, 255, 0)"),
                h.addColorStop(0.86, "rgba(77, 255, 154, 0.85)"),
                h.addColorStop(0.97, "rgba(255, 255, 255, 1)"),
                h.addColorStop(1, "rgba(255, 255, 255, 0)");
              let u = a.b.h,
                f = () => {
                  n.beginPath(),
                    n.roundRect(a.b.x + a.lw / 2, a.b.y + a.lw / 2, a.b.w - a.lw, u - a.lw, (u - a.lw) / 2);
                };
              (n.filter = `blur(${7 * a.glow}px)`),
                (n.lineWidth = a.lw * (1 + 3 * a.glow)),
                (n.globalAlpha = a.a * 0.55),
                (n.strokeStyle = c),
                f(),
                n.stroke(),
                (n.globalAlpha = a.a * 0.9),
                (n.strokeStyle = h),
                f(),
                n.stroke(),
                (n.filter = "none"),
                (n.lineWidth = a.lw),
                (n.globalAlpha = a.a),
                (n.strokeStyle = c),
                f(),
                n.stroke(),
                (n.lineWidth = a.lw * 1.6),
                (n.strokeStyle = h),
                f(),
                n.stroke();
              break;
            }
          }
      (n.globalAlpha = 1), e && n.restore();
    }
  };
var BAND_BURST_SECONDS = 0.45,
  VEIL_RIDE_SECONDS = 0.35,
  BAND_HARMONICS = 8,
  VEIL_RING_REST_RADIUS = 0.4,
  BAND_HEIGHT = 0.16,
  BAND_BLOW_GAIN = 0.6,
  DENT_FLOOR_DEPTH = 0.3,
  DENT_BROADEN = 1.5,
  glslFloat = (i) => i.toFixed(4),
  BAND_HEAD_SPEED = 1.5,
  BAND_HEAD_BURST_SPEED = 2.5,
  BAND_SPAN_BASE = 0.6,
  BAND_SPAN_PROGRESS = 0.4,
  BAND_HEAD_FORCE = 15,
  BAND_STIFFNESS_BASE = 6,
  BAND_STIFFNESS_GROWTH = 2.4,
  BAND_DAMPING = 2.2,
  GULP_STRENGTH = 7.5,
  GULP_WIDTH = 0.45,
  GULP_INTERVAL = [0.3, 0.8],
  GULP_SECONDS = 0.16,
  RIPPLE_COUNT = 4,
  RIPPLE_SHAPE = {
    C: 1,
    W: 0.24,
    LIFE: 0.9,
    AMP: 0.06,
  },
  PROGRESS_KICK = 18,
  PRESS_FORCE = 26,
  PRESS_WIDTH = 0.45,
  LINE_FOLLOW = 0.11,
  LINE_STIFFNESS = 40,
  LINE_DAMPING = 6,
  LINE_WOBBLE_AMP = 0.05,
  bandHarmonicGlsl = (i) =>
    `o += vec4(dot(uBH[${i}], en), ${i}.0 * (uBH[${i}].y * en.x - uBH[${i}].x * en.y), dot(uBL[${i}], en), ${i}.0 * (uBL[${i}].y * en.x - uBL[${i}].x * en.y));`,
  bandAtGlsl = `
uniform vec2 uBH[${BAND_HARMONICS + 1}];
uniform vec2 uBL[${BAND_HARMONICS + 1}];
vec4 bandAt(float a) {
  vec2 e1 = vec2(cos(a), sin(a));
  vec2 en = e1;
  vec4 o = vec4(0.0);
  ${Array.from(
    {
      length: BAND_HARMONICS,
    },
    (i, e) => bandHarmonicGlsl(e + 1),
  ).join(`
  en = vec2(en.x * e1.x - en.y * e1.y, en.x * e1.y + en.y * e1.x);
  `)}
  return o;
}
`,
  ripplesGlsl = `
uniform vec4 uImp[${RIPPLE_COUNT}];
vec3 ripples(vec2 p, float rad) {
  vec3 S = vec3(0.0);
  for (int i = 0; i < ${RIPPLE_COUNT}; i++) {
    vec4 I = uImp[i];
    float life = exp(-I.y / ${glslFloat(RIPPLE_SHAPE.LIFE)});
    if (life < 0.02) continue;
    vec2 o = vec2(cos(I.x), sin(I.x));
    vec2 dv = p - rad * o;
    float d = max(length(dv), 1e-3);
    vec2 n = dv / d;
    float f = max(dot(n, o), 0.0);
    float x = d - ${glslFloat(RIPPLE_SHAPE.C)} * I.y;
    float a = ${glslFloat(RIPPLE_SHAPE.AMP)} * I.z * life * exp(-x * x / ${glslFloat(RIPPLE_SHAPE.W * RIPPLE_SHAPE.W)});
    S += vec3(a * f * f, n * (a * f * f * -2.0 * x / ${glslFloat(RIPPLE_SHAPE.W * RIPPLE_SHAPE.W)}) + (o - n * f) * (a * 2.0 * f / d));
  }
  return S;
}
`,
  softReliefFinishGlsl = `
// (round 104, the owner's word: round 103's matte dyed paper not at all,
// round 102's much better; more expressive as soft relief is, neumorphism)
// (round 105, the owner's word: the colours do not sit right on it, too
// many or simply not it; plain soft relief, black on the dark page and
// light on the light one, no colours, as it was, but expressive) NO FILM
// ON IT ANY MORE: the sheet is the page's own colour, its relief alone
// drawn, as soft relief (neumorphism) draws a form pressed up out of its
// ground and into it, lit from the upper left: the slopes facing the light
// a soft light face (on the light page eased to nearly white; on the dark
// one a pale grey, as a raised form's lit side on black), those turned away
// a soft shade (deeper on both: the dark page's down to black), so each
// swell and each dent stands out clearly; matte: a faint soft sheen at the
// lit shoulders, no shine.
// (n: the sheet's normal; bg: the page; light: 1 the light page)
vec3 finish(vec3 bg, vec3 n, float light) {
  vec3 L = normalize(vec3(-0.45, 0.55, 0.7));
  float d = dot(n, L);
  // (the light from above as on the flat sheet: 1; its lit and its shaded
  // slopes, 0..1 each)
  float lit = (0.38 + 0.62 * max(d, 0.0)) / (0.38 + 0.62 * L.z);
  float lf = clamp((lit - 1.0) / 0.23, 0.0, 1.0);
  float sf = clamp((1.0 - lit) / 0.45, 0.0, 1.0);
  // (the sheen: soft, broad, where the slope turns to the light)
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float gl = max(pow(max(dot(n, H), 0.0), 8.0) - pow(H.z, 8.0), 0.0);
  if (light > 0.5) {
    // (paper: its light eased to nearly white, never burnt out; its shade a
    // soft grey as it falls, deepest in the steepest slopes)
    vec3 T = bg + (1.0 - bg) * 0.94 * (1.0 - exp(-3.0 * lf));
    T *= 1.0 - 0.56 * sf * (0.55 + 0.45 * sf);
    return T + gl * 0.02;
  }
  // (the dark sheet: its shade down to black; the slopes facing the light a
  // pale grey face, softly, the sheen on their shoulders)
  vec3 face = vec3(0.86, 0.87, 0.89);
  return bg * (1.0 - 0.92 * sf) + face * (0.34 * (1.0 - exp(-2.2 * lf)) + 0.07 * gl);
}
// (round 114, the owner's word: on the dark page the preloader's dents too
// deep and too sharp, no way over from them to the swells) THE PRELOADER'S
// SHEET'S FINISH (src/orb.ts, and its rim as the site opens, src/grade.ts):
// as the finish above, but on the dark page its shade no longer full at a
// slope barely turned away (a flat black there, its edge hard): eased in
// from the flat and on over the whole turn of the slope, never quite black,
// so a hollow reads as a soft slope down and up again into the swell beside
// it. (The language's waves keep the finish above.)
vec3 sheetFinish(vec3 bg, vec3 n, float light) {
  if (light > 0.5) return finish(bg, n, light);
  vec3 L = normalize(vec3(-0.45, 0.55, 0.7));
  float d = dot(n, L);
  float lit = (0.38 + 0.62 * max(d, 0.0)) / (0.38 + 0.62 * L.z);
  float lf = clamp((lit - 1.0) / 0.23, 0.0, 1.0);
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float gl = max(pow(max(dot(n, H), 0.0), 8.0) - pow(H.z, 8.0), 0.0);
  float sd = smoothstep(0.0, 1.0, (L.z - d) / (L.z + 0.6));
  vec3 face = vec3(0.86, 0.87, 0.89);
  return bg * (1.0 - 0.65 * sd) + face * (0.34 * (1.0 - exp(-2.2 * lf)) + 0.07 * gl);
}
`;
function seededRandom(i) {
  let e = i >>> 0;
  return () => {
    e = (e + 1831565813) >>> 0;
    let t = e;
    return (
      (t = Math.imul(t ^ (t >>> 15), t | 1)),
      (t ^= t + Math.imul(t ^ (t >>> 7), t | 61)),
      ((t ^ (t >>> 14)) >>> 0) / 4294967296
    );
  };
}
var LoaderBand = class {
  constructor(e = !1) {
    this.still = e;
    this.blown = new Float32Array(2 * (BAND_HARMONICS + 1));
    this.line = new Float32Array(2 * (BAND_HARMONICS + 1));
    this.blownV = new Float32Array(2 * (BAND_HARMONICS + 1));
    this.lineV = new Float32Array(2 * (BAND_HARMONICS + 1));
    this.force = new Float32Array(2 * (BAND_HARMONICS + 1));
    this.head = 0;
    this.t = 0;
    this.progress = 0;
    this.was = 0;
    this.out = -1;
    this.rand = seededRandom(9);
    this.gulp = 0.6;
    this.gulpA = 0;
    this.gulpS = 0;
    this.gulpLeft = 0;
    this.imp = new Float32Array(4 * RIPPLE_COUNT).fill(0).map((e, t) => (t % 4 === 1 ? 1e3 : 0));
    this.impAt = 0;
    this.pressA = 0;
    this.pressF = 0;
    e &&
      addBump(
        this.blown,
        this.head,
        this.span,
        BAND_HEAD_FORCE / (BAND_STIFFNESS_BASE + BAND_STIFFNESS_GROWTH * BAND_STIFFNESS_GROWTH),
      );
  }
  get quick() {
    return this.out >= 0 ? smooth(clamp01(this.out / BAND_BURST_SECONDS)) : 0;
  }
  get span() {
    return BAND_SPAN_BASE + BAND_SPAN_PROGRESS * this.progress;
  }
  burst() {
    this.out = 0;
  }
  touch(e, t) {
    t > 0.3 && this.pressF <= 0.3 && !this.still && this.pulse(e, -0.8 * t), (this.pressA = e), (this.pressF = t);
  }
  pulse(e, t) {
    let n = 4 * (this.impAt++ % RIPPLE_COUNT);
    (this.imp[n] = e), (this.imp[n + 1] = 0), (this.imp[n + 2] = t);
  }
  step(e) {
    if (this.still) return;
    let t = Math.min(e, 0.1);
    for (; t > 1e-6; ) {
      let n = Math.min(t, 0.008333333333333333);
      (t -= n), this.sub(n);
    }
  }
  sub(e) {
    (this.t += e), this.out >= 0 && (this.out += e);
    let t = this.quick;
    this.head += e * (BAND_HEAD_SPEED + 0.4 * Math.sin(this.t * 1.3) * (1 - t) + BAND_HEAD_BURST_SPEED * t);
    let n = this.blown,
      s = this.blownV,
      r = this.line,
      a = this.lineV,
      o = this.force;
    if (
      (o.fill(0),
      addBump(o, this.head, this.span, BAND_HEAD_FORCE),
      this.pressF > 0 && addBump(o, this.pressA, PRESS_WIDTH, -PRESS_FORCE * this.pressF),
      (this.gulp -= e),
      this.gulp <= 0 &&
        ((this.gulp = GULP_INTERVAL[0] + (GULP_INTERVAL[1] - GULP_INTERVAL[0]) * this.rand()),
        (this.gulpA = this.rand() * 2 * Math.PI),
        (this.gulpS = this.rand() < 0.6 ? 1 : -1),
        (this.gulpLeft = GULP_SECONDS),
        this.pulse(this.gulpA, this.gulpS)),
      this.gulpLeft > 0)
    ) {
      let h = Math.min(e, this.gulpLeft);
      this.gulpLeft -= h;
      let u = 1 - this.gulpLeft / GULP_SECONDS;
      addBump(
        o,
        this.gulpA,
        GULP_WIDTH,
        ((GULP_STRENGTH * this.gulpS) / GULP_SECONDS) * 2 * Math.sin(Math.PI * u) ** 2 * (h / e),
      );
    }
    for (let h = 1; h < 4 * RIPPLE_COUNT; h += 4) this.imp[h] += e;
    this.progress > this.was && addBump(s, this.head, this.span, PROGRESS_KICK * (this.progress - this.was)),
      (this.was = this.progress);
    let l = LINE_WOBBLE_AMP * Math.sin(0.9 * this.t),
      c = LINE_WOBBLE_AMP * Math.cos(0.9 * this.t);
    for (let h = 0; h <= BAND_HARMONICS; h++) {
      let u = BAND_STIFFNESS_BASE + (BAND_STIFFNESS_GROWTH * h) ** 2;
      for (let f = 2 * h; f < 2 * h + 2; f++) {
        if (((s[f] += (o[f] - u * n[f] - BAND_DAMPING * s[f]) * e), (n[f] += s[f] * e), h < 2)) continue;
        let d = LINE_FOLLOW * n[f] + (h === 3 ? (f & 1 ? c : l) : 0);
        (a[f] += (LINE_STIFFNESS * (d - r[f]) - LINE_DAMPING * a[f]) * e), (r[f] += a[f] * e);
      }
    }
  }
};
function addBump(i, e, t, n) {
  let s = (n * t) / Math.sqrt(Math.PI);
  for (let r = 1; r <= BAND_HARMONICS; r++) {
    let a = s * Math.exp(-(((r * t) / 2) ** 2));
    (i[2 * r] += a * Math.cos(r * e)), (i[2 * r + 1] += a * Math.sin(r * e));
  }
}
var fullscreenVert2 = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`,
  brightPassFrag = `
uniform sampler2D tSrc;
uniform float uThreshold;
uniform float uKnee;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb;
  float l = max(c.r, max(c.g, c.b));
  float soft = clamp(l - uThreshold + uKnee, 0.0, 2.0 * uKnee);
  soft = soft * soft / (4.0 * uKnee + 1e-4);
  float w = max(soft, l - uThreshold) / max(l, 1e-4);
  gl_FragColor = vec4(c * w, 1.0);
}
`,
  bloomDownFrag = `
uniform sampler2D tSrc;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  vec2 o = uTexel * 0.5;
  vec3 c = texture2D(tSrc, vUv).rgb * 4.0;
  c += texture2D(tSrc, vUv + vec2(-o.x, -o.y)).rgb;
  c += texture2D(tSrc, vUv + vec2( o.x, -o.y)).rgb;
  c += texture2D(tSrc, vUv + vec2(-o.x,  o.y)).rgb;
  c += texture2D(tSrc, vUv + vec2( o.x,  o.y)).rgb;
  gl_FragColor = vec4(c / 8.0, 1.0);
}
`,
  bloomUpFrag = `
uniform sampler2D tSrc;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  vec2 o = uTexel * 0.5;
  vec3 c = texture2D(tSrc, vUv + vec2(-o.x * 2.0, 0.0)).rgb;
  c += texture2D(tSrc, vUv + vec2(-o.x, o.y)).rgb * 2.0;
  c += texture2D(tSrc, vUv + vec2(0.0, o.y * 2.0)).rgb;
  c += texture2D(tSrc, vUv + vec2(o.x, o.y)).rgb * 2.0;
  c += texture2D(tSrc, vUv + vec2(o.x * 2.0, 0.0)).rgb;
  c += texture2D(tSrc, vUv + vec2(o.x, -o.y)).rgb * 2.0;
  c += texture2D(tSrc, vUv + vec2(0.0, -o.y * 2.0)).rgb;
  c += texture2D(tSrc, vUv + vec2(-o.x, -o.y)).rgb * 2.0;
  gl_FragColor = vec4(c / 12.0, 1.0);
}
`,
  gradeFinalFrag = `
uniform sampler2D tSrc;
uniform sampler2D tBloom;
uniform vec2  uRes;
uniform float uBloom;    // glow strength
uniform float uSplit;    // colour split at the corners (share of the frame)
uniform float uGrain;
uniform float uVignette;
uniform float uFrame;    // the grain's frame number
uniform sampler2D tOld;  // the theme switch: the page in the look it is leaving (drawn live)...
uniform float uWipe;     // ...giving way to the new one (0..1, 1 = gone)
uniform vec3  uWipeC;    // where it opens from (uv), and the aspect
uniform vec3  uWipeTo;   // the new look's paper (its light, or its shade, spills ahead of the edge)
uniform vec2  uWipeT;    // (round 70) its clock (s), and its own seed (a new shape each time)
uniform float uVeil;     // (round 85) 1: what gives way is the preloader, the flat page...
uniform vec3  uVeilBg;   // ...of this colour (the veil's own, as the page shows it)
uniform float uLip;      // (round 92) how far outside its edge its lip stands (a share of the height: the preloader's ring's radius)
uniform float uNeon;     // (round 109) in relief: the site's neon shimmering in it (1), or none (0)
// (round 109) THE TONGUE'S WAVE, built into a pass of its own for the one
// the site shows (src: Grade tongue), known as it compiles, so the theme's
// wave and the way in carry not a line of it, nor one wave another's:
// TONGUE_BAND, round 107's raised band of the page's own paper (uWipeTo);
// TONGUE_RELIEF, the theme's wave, its swell the page's own paper raised in
// soft relief; TONGUE_NEON, the theme's wave as glass, the site's neon going
// round its edge
#ifdef TONGUE_BAND
const float RIM = 1.0;
#else
const float RIM = 0.0;
#endif
#ifdef TONGUE_RELIEF
const float RELIEF = 1.0;
#else
const float RELIEF = 0.0;
#endif
// (round 110) what of the theme's own edge a tongue's wave keeps: its light
// and shade (LIT), its colours parting (FRINGE); and how soft its seam is
// (SOFT): the theme's and the neon's all of the first two, a hard seam
#if defined(TONGUE_BAND) || defined(TONGUE_RELIEF) || defined(TONGUE_EMBOSS) || defined(TONGUE_WATER)
const float LIT = 0.0;
#else
const float LIT = 1.0;
#endif
#if defined(TONGUE_BAND) || defined(TONGUE_RELIEF) || defined(TONGUE_EMBOSS)
const float FRINGE = 0.0;
#else
const float FRINGE = 1.0;
#endif
#if defined(TONGUE_RELIEF) || defined(TONGUE_EMBOSS) || defined(TONGUE_WATER)
const float SOFT = 1.0;
#else
const float SOFT = 0.0;
#endif
// (round 110) a dent rolled out, not a swell: the page bends through it the
// other way; and clear water, bending it half as far again
#ifdef TONGUE_DENT
const float BULGE = -1.0;
#else
const float BULGE = 1.0;
#endif
#ifdef TONGUE_WATER
const float WATER = 1.0;
#else
const float WATER = 0.0;
#endif
// (round 112, the owner's word: the language's waves liked, but not so
// sharp) the pressed words' wave calmer: its edge without its fine ripple,
// its lobes a little lower, the page bent through it less and over a wider
// swell, the words going over across a wider seam
#ifdef TONGUE_EMBOSS
const float CALM = 1.0;
#else
const float CALM = 0.0;
#endif
varying vec2 vUv;
// (round 95) the preloader's band, its swing (src/band.ts), going on; its
// sheet's finish
${bandAtGlsl}
${softReliefFinishGlsl}
// (round 70) the edge is never round, as the portal's horizon
// (src/portal.ts wob): lobes running round it at their own speeds, and
// finer ripples over them, so it opens out as a living blot, not a circle
// (round 109) the site's neon going round (the newsletter's ring's,
// src/press.ts conicAt): mint, sky, violet, pink, amber
vec3 neonRim(float t) {
  t = fract(t) * 5.0;
  vec3 c0 = vec3(0.302, 1.0, 0.604), c1 = vec3(0.302, 0.776, 1.0), c2 = vec3(0.545, 0.361, 1.0);
  vec3 c3 = vec3(1.0, 0.302, 0.62), c4 = vec3(1.0, 0.722, 0.302);
  if (t < 1.0) return mix(c0, c1, t);
  if (t < 2.0) return mix(c1, c2, t - 1.0);
  if (t < 3.0) return mix(c2, c3, t - 2.0);
  if (t < 4.0) return mix(c3, c4, t - 3.0);
  return mix(c4, c0, t - 4.0);
}
#ifdef TONGUE_EMBOSS
// (round 110) how high a word stands in the paper here: how far its ink is
// from it
float inkH(vec3 c) { return clamp(length(c - uWipeTo) * 1.6, 0.0, 1.0); }
float satOf(vec3 c) { return max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)); }
#endif
float lobes(float a, float t) {
  return 0.42 * sin(3.0 * a + t * 1.3) + 0.3 * sin(5.0 * a - t * 1.7 + 1.0)
       + 0.18 * sin(2.0 * a + t * 0.9 + 2.0) + 0.1 * sin(7.0 * a + t * 2.3 + 4.0)
       + 0.07 * sin(11.0 * a - t * 3.1 + 0.5) + 0.05 * sin(17.0 * a + t * 3.7 + 2.5);
}

float hash(vec2 p) {
  p = fract(p * vec2(443.897, 441.423));
  p += dot(p, p.yx + 19.19);
  return fract((p.x + p.y) * p.x);
}
// a soft filmic S-curve: a little more contrast in the middle, paper white
// stays white, light above white rolls off instead of clipping, the blacks
// are lifted a hair (soft, not crushed)
vec3 film(vec3 x) {
  x = max(x, 0.0);
  vec3 over = max(x - 1.0, 0.0);
  x = min(x, 1.0) + over / (1.0 + over * 4.0);
  vec3 s = clamp(x, 0.0, 1.0);
  vec3 y = mix(x, s * s * (3.0 - 2.0 * s), 0.16);
  return y * 0.992 + 0.008;
}
void main() {
  vec2 d = vUv - 0.5;
  float r2 = dot(d, d);
  // THE THEME SWITCH: the new page opens out of the switch in a circle,
  // the old one giving way at its edge (round 63: both drawn as they are
  // now, every frame: the old one stood still, src/main.ts). (Round 64) its
  // edge is a lens: a wave runs out with it, the page bending as it passes
  // through it; the edge itself parts the two looks with a hairline of
  // colour, as glass does, and the new look's paper spills on ahead of it
  // (light running out over the dark, shade over the light)
  vec2 uv = vUv;
  float x = 1.0;     // how far outside the edge (> 0: the old look)
  float live = 0.0;  // the switch under way (it thins out at its end)
  float swell = 0.0; // the wave's rise (0..1) and its slope, outwards
  float slope = 0.0;
  float veil = 0.0;  // (round 85) wholly the preloader's here, past the edge's light
  vec3 lip = vec3(0.0); // (round 91) the preloader's paper raised at the edge: its height, its slope
  float pit = 0.0;      // (round 93) the site in the sheet's shade, inside the opening's edge
  vec3 band = vec3(0.0); // (round 94) the preloader's band, the opening's rim: its height, its slope (as they are, uv)
  float rel = 0.0;      // (round 94) 1: the preloader's sheet in relief here (lit and shaded)
  vec2 rimN = vec2(0.0); // (round 107) the tongue's band: its slope (uv)...
  float rimA = 0.0;      // ...how much of it covers the page here (its crest)...
  float rimR = 0.0;      // ...and how much its relief is drawn (the sheet about it too)
  vec3 rimL = vec3(0.0, 0.0, 0.0); // (round 109) where across it (its half widths, + outside), round it (rad), how swollen
  float wA = 0.0;        // (round 109) where round the wave's edge (rad, turning with it)
  float wR = 0.0;        // (round 110) how far it has opened out
  vec2 relG = vec2(0.0);  // (round 109) the tongue's wave in relief: its slope (uv)...
  float relK = 0.0;       // ...how much of it is drawn here...
  float relX = 0.0;       // ...and where across it (its half widths, + outside)
#ifdef HAS_WIPE
  if (uWipe < 1.0) {
    vec2 w = (vUv - uWipeC.xy) * vec2(uWipeC.z, 1.0);
    float L = length(w);
    // (out to the farthest corner, and its spill past it, as it ends)
    float far = length(max(uWipeC.xy, 1.0 - uWipeC.xy) * vec2(uWipeC.z, 1.0));
    // (round 92: the way in sets out from a point again, the owner's word;
    // rounds 86 - 91 set it out from a small round, the preloader's)
    float R = uWipe * (far + 0.25);
    // (the lobes, a share of its size: they swell as it opens out, turn
    // as it grows, a swirl, and calm as it ends, so every corner is
    // reached; nearer the middle the edge is wound a little further round)
    float amp = 0.3 * smoothstep(0.0, 0.12, uWipe) * (1.0 - smoothstep(0.55, 0.95, uWipe)) * (1.0 - 0.6 * RIM) * (1.0 - 0.25 * CALM);
    // (round 86: the way in's edge lobed from the start)
    amp = max(amp, 0.06 * uVeil * (1.0 - smoothstep(0.55, 0.95, uWipe)));
    float a = atan(w.y, w.x) + uWipeT.y - 1.4 * uWipe + 0.35 * sin(L * 7.0 - uWipeT.x * 1.5);
    wA = a;
    wR = R;
    // (round 74) and a wave along it, slight: the edge ripples finely as it
    // runs (whole turns round, so it meets itself), and the page just
    // inside it rocks after it, a few low ripples dying away, as water
    // does behind a wave
    float rip = 0.011 * sin(19.0 * a - uWipeT.x * 4.2) + 0.006 * sin(31.0 * a + uWipeT.x * 5.7 + 1.7);
    // (round 87: the way in's edge all waves, broad ones running round it)
    rip = mix(rip, 0.032 * sin(7.0 * a - uWipeT.x * 3.2) + 0.02 * sin(12.0 * a + uWipeT.x * 4.4 + 1.0) + 0.01 * sin(19.0 * a - uWipeT.x * 5.1), uVeil);
    // (round 107: the tongue's band's edge left without its fine ripple:
    // under the band it read as sharp kinks)
    rip *= smoothstep(0.0, 0.1, uWipe) * (1.0 - 0.85 * RIM) * (1.0 - 0.8 * CALM);
    x = L - R * (1.0 + amp * lobes(a, uWipeT.x * 1.6 + uWipeT.y) + rip);
    live = (1.0 - smoothstep(0.85, 1.0, uWipe)) * smoothstep(0.0, 0.08, uWipe);
    float q = x / mix(0.075, 0.105, CALM);
    float wake = sin(min(x, 0.0) * 70.0 + uWipeT.x * 6.0) * exp(min(x, 0.0) / 0.06) * step(x, 0.0) * 0.0025;
    // (round 86) THE WAY IN, a wave to be seen: the page bent far harder as
    // the edge passes, and behind it the rings it leaves, dying away towards
    // the middle, as water's after a stone (the theme switch keeps its own,
    // slight). (Round 87: more of them, and further in: broad slow rings
    // and finer quick ones over them; waves only, nothing lit or shaded.)
    float k = (1.0 + 1.6 * uVeil - 0.3 * RIM + 0.5 * WATER) * (1.0 - 0.4 * CALM);
    float xi = min(x, 0.0);
    float rings = (sin(xi * 26.0 + uWipeT.x * 7.0) * exp(xi / 0.3) * 0.016 + sin(xi * 58.0 + uWipeT.x * 11.0) * exp(xi / 0.12) * 0.006) * step(x, 0.0);
    // (round 107: the tongue's wave leaves them too, lower)
    wake = mix(wake, rings * (1.0 - 0.45 * RIM), max(uVeil, RIM));
    // (round 75) the wave raised, convex: a swell running just inside the
    // edge, the page under it seen as through its rise (drawn out where it
    // swells, as a lens does), lit on its front, shaded behind
    // (round 76: read as a glow at the edge, not a wave: raised higher and
    // wider, the page under it drawn out twice as far as then; round 77:
    // wider still, and drawn out a third further again)
    float sw = (x + mix(0.035, 0.05, CALM)) / mix(0.1, 0.15, CALM);
    swell = exp(-sw * sw) * live;
    slope = -2.0 * sw * swell;
    uv -= w / max(L, 1e-4) / vec2(uWipeC.z, 1.0) * (q * exp(-q * q) * 0.03 * k + wake - BULGE * slope * 0.034 * k) * live;
    // (round 93: its edge cut clean, a few pixels, not a soft fade: the
    // sheet and the site no longer run into each other; round 94: cut at
    // the edge itself, the sheet's relief right up to it, no strip of
    // plain paper between)
    veil = uVeil * smoothstep(-0.002, 0.003, x);
    // (round 109, the owner's word: the tongue's wave the theme's own, only
    // neumorphic, one with the site, not a thing laid over it) THE THEME'S
    // WAVE IN RELIEF: the same living blot running out from the switch, the
    // page bending through it as through a lens; its swell is the page's
    // own paper pushed up from under it, lit and shaded as the preloader's
    // sheet is (src/band.ts finish), its lumps going round it (two sets
    // against each other, as the band's), drawn tight at first and growing
    // as it opens out
#ifdef TONGUE_RELIEF
    {
      vec2 rd = w / max(L, 1e-4);
      vec2 tg = vec2(-rd.y, rd.x);
      float ab = atan(w.y, w.x);
      float gr = smoothstep(0.0, 0.2, R);
      float a6 = 4.0 * ab + uWipeT.x * 1.7 + uWipeT.y;
      float a11 = 7.0 * ab - uWipeT.x * 2.4 + 1.3;
      float I = 0.8 + gr * (0.3 * sin(a6) + 0.15 * sin(a11));
      float dI = gr * (1.2 * cos(a6) + 1.05 * cos(a11));
      // (its half width; its crest a little inside the edge, where the
      // theme's swell is; its slope at most about I, 45 degrees at 1)
      float wr = 0.035 + 0.025 * smoothstep(0.0, 0.5, R);
      float sr = (x + 0.6 * wr) / wr;
      float e = exp(-sr * sr) / 0.858;
      relG = rd * (-2.0 * sr * e * I) + tg * (e * dI * wr / max(L, wr));
      relK = live * (1.0 - smoothstep(0.75, 0.97, uWipe));
      relX = sr;
    }
#endif
    // (round 107, the owner's word) THE TONGUE'S WAVE AS THE PRELOADER'S
    // BAND: the page changes its words under a raised band of its own paper
    // running out from the switch, convex, matte, lit and shaded as the
    // preloader's sheet is (src/band.ts finish), the seam between the words
    // as they were and as they are under its crest. Lumps go round it, two
    // sets against each other (the preloader's opening's, round 92), blowing
    // it up here and letting it down there, broadening it as they pass; it
    // is drawn in tight at first, a bump on the page, and grows as it opens
    // out; its outer slope is the longer, the page rising ahead of it; the
    // page inside rocks after it in low rings. (Round 106 ran the theme's
    // wave, the other look's paper spilt ahead of a lit edge.)
#ifdef TONGUE_BAND
    {
      vec2 rd = w / max(L, 1e-4);
      vec2 tg = vec2(-rd.y, rd.x);
      float ab = atan(w.y, w.x);
      float gr = smoothstep(0.0, 0.2, R);
      // (the owner's word, seen: convex, but sharp; the waves wider. Its
      // lumps broad, four and seven round it, and the band itself wider
      // and its slopes gentler)
      float a6 = 4.0 * ab + uWipeT.x * 1.7 + uWipeT.y;
      float a11 = 7.0 * ab - uWipeT.x * 2.4 + 1.3;
      float I = gr * (0.35 * sin(a6) + 0.18 * sin(a11));
      float dI = gr * (1.4 * cos(a6) + 1.26 * cos(a11));
      // (its half width; the sheet drawn up about it, a skirt three times
      // as wide outside it, as narrow inside)
      float bw0 = 0.018 + 0.02 * smoothstep(0.0, 0.5, R);
      float bw = bw0 * (1.0 + 0.35 * I);
      float bx = x / bw;
      float be = exp(-bx * bx);
      float sk = x > 0.0 ? 2.8 : 1.0;
      float bx2 = bx / sk;
      float be2 = 0.3 * exp(-bx2 * bx2);
      float H = 1.25 * bw0 * live;
      float h = 0.7 + I;
      rimN = rd * (H * h * (be * (-2.0 * bx) + be2 * (-2.0 * bx2 / sk)) / bw) + tg * (H * dI * (be + be2) / max(L, bw0));
      rimA = (1.0 - smoothstep(1.0, 1.5, abs(bx))) * live;
      rimR = (1.0 - smoothstep(2.0, 3.0, abs(bx2))) * live;
      rimL = vec3(bx, ab, I);
    }
#endif
    // (round 91) THE WAY IN'S EDGE A RAISED LIP of the preloader's sheet,
    // bulges along it going round: the sheet pushed up from under it as the
    // site opens out of it (lit and shaded below, as the cursor's dent is;
    // the site itself still waves alone). (Round 92: higher and wider, its
    // bulges bigger, two sets of them going round against each other, and a
    // low swell running out before it, the sheet rising ahead of the
    // opening.)
    if (uVeil > 0.5) {
      float env = (1.0 - smoothstep(0.6, 0.95, uWipe)) * smoothstep(0.0, 0.025, uWipe);
      float sx = (x - 3.0 * uLip) / (1.3 * uLip);
      float sw = 0.2 * exp(-sx * sx) * env;
      vec2 rd = w / max(L, 1e-4);
      vec2 tg = vec2(-rd.y, rd.x);
      lip = vec3(sw, rd * (-2.0 * sx / (1.3 * uLip)) * sw) * (0.055 / uLip);
      // (round 94) THE PRELOADER'S BAND THE OPENING'S RIM from the first:
      // drawn in tight as the site began to come in, it rides out on the
      // edge just outside its cut, blown up and let down as it was (round
      // 95: the same ring, src/band.ts, still swinging; this one comes in
      // as the preloader's gives way, so the two are one), the sheet drawn
      // up and down about it. As the opening grows the band grows with it,
      // higher and wider, and lumpier: round 92's bulges, two sets going
      // round against each other, come up in it (in round 93 they stood
      // apart, outside a plain rim)
      float ab = atan(w.y, w.x);
      vec4 B = bandAt(ab);
      vec2 I = B.xy;
      float gr = smoothstep(0.0, 3.0 * uLip, R);
      float a6 = 6.0 * ab + uWipeT.x * 2.0;
      float a11 = 11.0 * ab - uWipeT.x * 3.1 + 1.3;
      I += gr * vec2(0.35 * sin(a6) + 0.2 * sin(a11), 2.1 * cos(a6) + 2.2 * cos(a11));
      float sc = uLip * (1.0 + 2.5 * gr);
      float rs = min(R / uLip + ${glslFloat(VEIL_RING_REST_RADIUS)}, 1.0);
      // (round 114: its dents on the dark page as the preloader's, src/orb.ts,
      // eased and broadened)
      float bv = 0.4 + I.x;
      float bs = dot(uVeilBg, vec3(0.299, 0.587, 0.114)) < 0.5 ? min(bv, 0.0) : 0.0;
      float bea = 1.0 - bs / ${glslFloat(DENT_FLOOR_DEPTH)};
      float bA = ${glslFloat(BAND_HEIGHT * (1 + BAND_BLOW_GAIN))} * bv / bea * sc;
      float bdA = ${glslFloat(BAND_HEIGHT * (1 + BAND_BLOW_GAIN))} * I.y / (bea * bea) * sc;
      float bo = sc * rs * B.z;
      float dbo = sc * rs * B.w;
      float bw0 = ${glslFloat(0.19 * (0.6 + 0.4 * (1 + BAND_BLOW_GAIN)))} * (0.4 + 0.6 * rs) * sc;
      float bw = bw0 * (1.0 + 0.35 * I.x - ${glslFloat(DENT_BROADEN)} * bs);
      float dbw = bw0 * (0.35 - (bs < 0.0 ? ${glslFloat(DENT_BROADEN)} : 0.0)) * I.y;
      float bx = (x - ${glslFloat(VEIL_RING_REST_RADIUS)} * sc - bo) / bw;
      float be = exp(-bx * bx);
      float sk = bx > 0.0 ? 2.6 : 1.0;
      float bx2 = bx / sk;
      float be2 = 0.3 * exp(-bx2 * bx2);
      float bde = be * (-2.0 * bx) + be2 * (-2.0 * bx2 / sk);
      // (as the preloader's, none of it at the very middle)
      float rr = L / uLip;
      float cm = rr * rr / (rr * rr + 0.05);
      float dcm = 0.1 * rr / ((rr * rr + 0.05) * (rr * rr + 0.05)) / uLip;
      float benv = (1.0 - smoothstep(0.6, 0.95, uWipe)) * smoothstep(0.0, ${glslFloat(VEIL_RIDE_SECONDS)}, uWipeT.x);
      float hb = bA * (be + be2);
      band = vec3(cm * hb, rd * (cm * bA * bde / bw + dcm * hb) + tg * cm * (bdA * (be + be2) - bA * bde * (dbo + bx * dbw) / bw) / max(L, 1e-4)) * benv;
      rel = 1.0;
      // (the site under the sheet: in its shade just inside the cut, the
      // deeper where the rim stands against the light)
      // (round 96: its exponent kept at or below 0: outside the cut, far
      // out on a wide screen, it overflowed, and 0 x infinity left those
      // pixels black, half the page, as the site began to open)
      pit = env * step(x, 0.0) * exp(min(x, 0.0) / (0.008 * (1.0 + 0.9 * max(dot(rd, normalize(vec2(-0.45, 0.55))), 0.0))));
    }
  }
#endif
  // (no split at rest: one read, not three)
  vec3 c = texture2D(tSrc, uv).rgb;
  if (uSplit > 0.0) {
    vec2 k = d * r2 * uSplit;
    c.r = texture2D(tSrc, uv - k).r;
    c.b = texture2D(tSrc, uv + k).b;
  }
  if (uBloom > 0.0) c += texture2D(tBloom, uv).rgb * uBloom;
#ifdef HAS_WIPE
  if (uWipe < 1.0) {
    vec3 o = uVeil > 0.5 ? uVeilBg : texture2D(tOld, uv).rgb;
    o = mix(o, uWipeTo, exp(-max(x, 0.0) / 0.1) * 0.16 * live);
    // (each colour parts at a hair's different radius: a thin cool fringe,
    // the blue reaching out, the red holding back; round 87: not on the way
    // in, waves alone; round 107: nor under the tongue's band)
    float fr = 0.0035 * (1.0 - uVeil) * FRINGE;
    // (round 109: in relief the words as they were melt into the words as
    // they are across the swell's front, no seam cut through them)
    float sm = mix(0.006, 0.022, SOFT) + 0.014 * CALM;
    vec3 m = smoothstep(vec3(-sm), vec3(sm), vec3(x + fr, x, x - fr));
    m *= 1.0 - smoothstep(0.85, 1.0, uWipe);
#ifdef TONGUE_EMBOSS
    // (round 110, a tongue of my own: the owner asked for mine) THE WORDS
    // PRESSED: the site is paper the pointer presses; as the wave passes,
    // the words it leaves are pressed into the paper, going, and the words
    // it brings are pressed up out of it behind, coming, the one fading
    // into the other across it. Only what changes is pressed: the pictures,
    // the same in both tongues, lie as they are; the page bends through the
    // wave's swell as through the theme's, no colour, no light of its own.
    {
      float pl = step(0.5, dot(uWipeTo, vec3(0.299, 0.587, 0.114)));
      vec2 ex = vec2(1.5 / uRes.x, 0.0);
      vec2 ey = vec2(0.0, 1.5 / uRes.y);
      vec3 o1 = texture2D(tOld, uv + ex).rgb;
      vec3 o2 = texture2D(tOld, uv + ey).rgb;
      vec3 c1 = texture2D(tSrc, uv + ex).rgb;
      vec3 c2 = texture2D(tSrc, uv + ey).rgb;
      // (what changed, where both are colourless, as type is: a colour on a
      // picture is no word)
      float chg = smoothstep(0.03, 0.15, max(length(c - o), max(length(c1 - o1), length(c2 - o2)))) * live;
      chg *= (1.0 - smoothstep(0.08, 0.16, satOf(o))) * (1.0 - smoothstep(0.08, 0.16, satOf(c)));
      // (each word's height: how far from the paper its ink is; its slope,
      // a pixel and a half across)
      float h0 = inkH(o), h1 = inkH(c);
      vec2 g0 = vec2(inkH(o1) - h0, inkH(o2) - h0);
      vec2 g1 = vec2(inkH(c1) - h1, inkH(c2) - h1);
      float wb = (0.07 + 0.03 * smoothstep(0.0, 0.5, wR)) * (1.0 + 0.35 * CALM);
      // (the word going over across the wave: the one it leaves fading into
      // the one it brings, wherever it lies, on the paper or on a picture,
      // its print's shade too; pressed in ahead of the edge, deepest a
      // little ahead of it, and pressed up behind it, highest a little
      // behind, flat at the edge where the two meet)
      float t = smoothstep(wb, -1.5 * wb, x);
      float d0 = smoothstep(wb, 0.35 * wb, x) * smoothstep(0.0, 0.35 * wb, x);
      float d1 = smoothstep(0.0, 0.35 * wb, -x) * (1.0 - smoothstep(0.6 * wb, 1.5 * wb, -x));
      vec3 n = normalize(vec3(1.3 * (d0 * g0 - d1 * g1), 1.0));
      vec3 wd = mix(o, c, t) + finish(uWipeTo, n, pl) - uWipeTo;
      o = mix(o, wd, chg);
      c = mix(c, wd, chg);
    }
#endif
    c = mix(c, o, m);
    // (its front, facing the way it runs, catches the light; its back
    // falls a little into shade; a soft sheen along its crest)
    // (round 76: the back's shade deeper, seen on the light page; a bright
    // line where the front faces the light most, seen on the dark one)
    // (round 87: the theme switch's only: the way in is waves alone, no
    // light, no shade, no line of light at its edge)
    float plain = (1.0 - uVeil) * LIT;
    float lit = clamp(-slope, -1.0, 1.0) * plain;
    float front = max(lit, 0.0);
    c += (1.0 - c) * exp(-x * x / 0.00002) * 0.12 * live * plain;
    // (round 77: both a third stronger)
    c *= 1.0 + 0.16 * front - 0.28 * max(-lit, 0.0);
    c += (1.0 - c) * (front * 0.16 + pow(front * 1.16, 6.0) * 0.3 + swell * 0.06 * plain);
    // (round 109, the owner's word: the tongue's wave as the theme's, at
    // home on the page's own paper; a variant, src/main.ts TONGUE) ITS NEON:
    // the site's (as the band's, below), going round the theme's wave and on
    // in time: a cool thread hugging its edge, a softer light running out
    // ahead of it over the words it leaves, a warm one on the back of its
    // swell. On the dark page it glows; the light page's paper takes its
    // colour, as white paper takes a coloured light.
    // (round 109) the theme's wave in relief: the page itself drawn up into
    // the swell's light and shade, words and pictures and all, as the
    // preloader's sheet is; and, ITS SHIMMER, the site's neon in its light:
    // its slopes facing the light take a cool colour, those turned away a
    // warm one, the colours going round it and on in time and changing
    // across it, as light does in a thin film; nothing of it on the flat
#ifdef TONGUE_RELIEF
    if (relK > 0.0) {
      float pl = step(0.5, dot(uWipeTo, vec3(0.299, 0.587, 0.114)));
      // (round 110, a tongue of my own: the pointer's dent, src/press.ts,
      // rolled out over the page as the theme's wave: the paper pressed in
      // along it, the words changing at its foot; no colours)
      vec3 n = normalize(vec3(-BULGE * relG, 1.0));
      vec3 f = finish(c, n, pl);
#ifndef TONGUE_DENT
      if (uNeon > 0.0) {
        vec3 Ls = normalize(vec3(-0.45, 0.55, 0.7));
        float lt = (0.38 + 0.62 * max(dot(n, Ls), 0.0)) / (0.38 + 0.62 * Ls.z);
        float lf = clamp((lt - 1.0) / 0.23, 0.0, 1.0);
        float sf = clamp((1.0 - lt) / 0.45, 0.0, 1.0);
        float hue = wA / 6.28318 + uWipeT.x * 0.11 + relX * 0.09;
        vec3 cool = neonRim(hue);
        vec3 warm = neonRim(hue + 0.42);
        if (pl < 0.5) f += (cool * lf * 0.34 + warm * sf * 0.05) * uNeon;
        else f *= mix(vec3(1.0), cool, lf * 0.34 * uNeon) * mix(vec3(1.0), warm, sf * 0.28 * uNeon);
      }
#endif
      // (the page's bare paper takes the relief whole; its words and
      // pictures bend through it and take its light and shade softly, not
      // washed out under its lit slope; round 110: the dent's, more softly)
      float bare = 1.0 - smoothstep(0.03, 0.18, length(c - uWipeTo));
      c = mix(c, f, relK * mix(mix(0.5, 0.3, step(BULGE, 0.0)), 0.95, bare));
    }
#endif
#ifdef TONGUE_WATER
    // (round 110, a tongue of my own) THE THEME'S WAVE AS CLEAR WATER: no
    // colour runs out with it, the page is the same paper; it only bends the
    // page through its swell and the rings it leaves, half as far again as the
    // theme's, its colours parting at the edge as glass parts them; under
    // its crest the light it gathers (a bright line on the dark page), on
    // its flanks the light it spreads (a soft shade on the light one)
    {
      float k = live * (1.0 - smoothstep(0.75, 0.97, uWipe));
      float pl = step(0.5, dot(uWipeTo, vec3(0.299, 0.587, 0.114)));
      float s2 = slope * slope / (4.0 * max(swell * swell, 1e-6));
      float gather = exp(-10.0 * s2) * swell;
      float spread = min(max(2.0 * s2 - 1.0, 0.0), 1.0) * swell;
      if (pl < 0.5) c = (c + (1.0 - c) * gather * 0.16 * k) * (1.0 - spread * 0.06 * k);
      else c *= 1.0 - spread * 0.09 * k;
    }
#endif
#ifdef TONGUE_NEON
    {
      float hue = wA / 6.28318 + uWipeT.x * 0.11;
      vec3 cool = neonRim(hue);
      vec3 warm = neonRim(hue + 0.42);
      float xo = max(x, 0.0);
      float thread = exp(-(x - 0.004) * (x - 0.004) / 0.00007);
      float ahead = exp(-xo / 0.045) * step(0.0, x) * 0.3;
      float back = exp(-(x + 0.07) * (x + 0.07) / 0.0016);
      float k = live * (1.0 - smoothstep(0.75, 0.97, uWipe));
      float pl = step(0.5, dot(uWipeTo, vec3(0.299, 0.587, 0.114)));
      if (pl < 0.5) c += (cool * (thread * 0.6 + ahead * 0.35) + warm * back * 0.3) * k;
      else c = mix(c, c * mix(vec3(1.0), cool, 0.9), min(thread * 0.6 + ahead * 0.3, 1.0) * k) + (c * warm - c) * min(back * 0.25, 1.0) * k;
    }
#endif
    // (round 107) the tongue's band over it, its relief in its own light:
    // its crest the page's paper, hiding the seam; the sheet about it the
    // page itself, words and all, drawn up into its light and its shade
    // (on white paper its light cannot show, only its shade: softer there,
    // or the band reads as a grey smudge)
#ifdef TONGUE_BAND
    if (rimR > 0.0) {
      float pl = step(0.5, dot(uWipeTo, vec3(0.299, 0.587, 0.114)));
      vec3 f = finish(uWipeTo, normalize(vec3(-rimN * (1.0 - 0.45 * pl), 1.0)), pl);
      c = mix(c, uWipeTo, rimA) + (f - uWipeTo) * rimR;
      // (round 109, the owner's word: colours in it, as the theme's wave
      // has its own at its edge, only neon, so the two read as one family)
      // ITS NEON: the site's own (the newsletter's ring, src/press.ts
      // conicAt), a cool light running out ahead of the band and a warm one
      // behind it, as the theme's wave parts its colours, each going round
      // it and on in time; brightest where the band swells, a thread of it
      // along its crest. On the dark page it glows; on the light one the
      // paper takes its colour, as white paper takes a coloured light.
      float hue = rimL.y / 6.28318 + uWipeT.x * 0.11 + uWipeT.y * 0.16;
      vec3 cool = neonRim(hue);
      vec3 warm = neonRim(hue + 0.42);
      float sw = 0.75 + 0.6 * max(rimL.z, 0.0);
      float ahead = exp(-(rimL.x - 1.7) * (rimL.x - 1.7) / 0.7) * sw;
      float behind = exp(-(rimL.x + 1.45) * (rimL.x + 1.45) / 0.45) * sw;
      float crest = exp(-(rimL.x - 0.35) * (rimL.x - 0.35) * 3.0) * 0.35;
      float k = live * (1.0 - smoothstep(0.75, 0.97, uWipe));
      if (pl < 0.5) c += (cool * (ahead * 0.62 + crest) + warm * behind * 0.48) * k;
      else c = mix(c, c * mix(vec3(1.0), cool * 1.08, 0.85), min(ahead * 0.62 + crest, 1.0) * k) + (mix(c, c * warm, 0.8) - c) * min(behind * 0.5, 1.0) * k;
    }
#endif
  }
#endif
  c = film(c);
  // the vignette falls on the dark; paper stays clean white to its corners
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c *= 1.0 - uVignette * smoothstep(0.18, 0.62, r2 * 2.0) * mix(1.0, 0.15, smoothstep(0.35, 0.9, l));
  // grain: stronger in the mid-tones, almost none on paper white or black
  float g = hash(vUv * uRes + uFrame * 13.17) - 0.5;
  c += g * uGrain * (0.35 + 0.65 * (1.0 - abs(l * 2.0 - 1.0)));
  // (the preloader's page past the edge, its own colour exactly: no film,
  // no vignette, no grain on it, as the veil itself had none; round 91: its
  // lip at the edge lit from the upper left, as the preloader's sheet is
  // (src/orb.ts): round 92, a broad satin sheen on it, more matte than
  // gloss)
#ifdef HAS_WIPE
  vec3 vp = uVeilBg;
  // (round 93) matte as the preloader's sheet is, its light eased towards
  // white and its shade a grey, neither burnt out nor black; the site in
  // its shade inside the cut
  c *= 1.0 - 0.24 * pit;
  if (rel > 0.5) {
    vec3 n = normalize(vec3(-lip.yz * 0.04 - band.yz, 1.0));
    // (round 102: its finish as the preloader's, src/band.ts; round 114:
    // the preloader's own, its shade on the dark page eased)
    vp = sheetFinish(vp, n, step(0.5, dot(uVeilBg, vec3(0.299, 0.587, 0.114))));
  }
  c = mix(c, vp, veil);
#endif
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}
`,
  copyFrag = `
uniform sampler2D tSrc;
varying vec2 vUv;
void main() { gl_FragColor = texture2D(tSrc, vUv); }
`,
  BLOOM_LEVELS = 4,
  GRADE_TARGET_OPTIONS = {
    type: COARSE ? THREE.UnsignedByteType : THREE.HalfFloatType,
    depthBuffer: !1,
  },
  TONGUE_DEFINES = {
    emboss: {
      HAS_WIPE: "",
      TONGUE_EMBOSS: "",
    },
    water: {
      HAS_WIPE: "",
      TONGUE_WATER: "",
    },
    dent: {
      HAS_WIPE: "",
      TONGUE_RELIEF: "",
      TONGUE_DENT: "",
    },
    relief: {
      HAS_WIPE: "",
      TONGUE_RELIEF: "",
    },
    matte: {
      HAS_WIPE: "",
      TONGUE_RELIEF: "",
    },
    neon: {
      HAS_WIPE: "",
      TONGUE_NEON: "",
    },
    band: {
      HAS_WIPE: "",
      TONGUE_BAND: "",
    },
  },
  Grade = class {
    constructor(e) {
      this.renderer = e;
      this.target = new THREE.WebGLRenderTarget(4, 4, GRADE_TARGET_OPTIONS);
      this.energy = 0;
      this.glow = 1;
      this.unseen = !1;
      this.chain = [];
      this.scene = new THREE.Scene();
      this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      this.mats = {};
      this.frame = 0;
      this.clock = 0;
      this.tongueKind = "emboss";
      this.tongueOn = !1;
      this.old = new THREE.WebGLRenderTarget(4, 4, GRADE_TARGET_OPTIONS);
      this.wipe = 1;
      this.glowOff = !1;
      this.lensOff = !1;
      this.lite = !1;
      let t = (n, s, r = {}) =>
        new THREE.ShaderMaterial({
          vertexShader: fullscreenVert2,
          fragmentShader: n,
          uniforms: s,
          defines: r,
          depthTest: !1,
          depthWrite: !1,
        });
      (this.mats.bright = t(brightPassFrag, {
        tSrc: {
          value: null,
        },
        uThreshold: {
          value: 0.97,
        },
        uKnee: {
          value: 0.08,
        },
      })),
        (this.mats.down = t(bloomDownFrag, {
          tSrc: {
            value: null,
          },
          uTexel: {
            value: new THREE.Vector2(),
          },
        })),
        (this.mats.up = t(bloomUpFrag, {
          tSrc: {
            value: null,
          },
          uTexel: {
            value: new THREE.Vector2(),
          },
        })),
        (this.mats.final = t(gradeFinalFrag, {
          tSrc: {
            value: null,
          },
          tBloom: {
            value: null,
          },
          uRes: {
            value: new THREE.Vector2(1, 1),
          },
          uBloom: {
            value: 0.5,
          },
          uSplit: {
            value: 0.006,
          },
          uGrain: {
            value: 0.022,
          },
          uVignette: {
            value: 0.22,
          },
          uFrame: {
            value: 0,
          },
          tOld: {
            value: null,
          },
          uWipe: {
            value: 1,
          },
          uWipeC: {
            value: new THREE.Vector3(0.5, 0, 1),
          },
          uWipeTo: {
            value: new THREE.Vector3(1, 1, 1),
          },
          uWipeT: {
            value: new THREE.Vector2(),
          },
          uVeil: {
            value: 0,
          },
          uVeilBg: {
            value: new THREE.Vector3(),
          },
          uLip: {
            value: 0.055,
          },
          uNeon: {
            value: 1,
          },
          uBH: {
            value: new Float32Array(2 * (BAND_HARMONICS + 1)),
          },
          uBL: {
            value: new Float32Array(2 * (BAND_HARMONICS + 1)),
          },
        })),
        (this.mats.wiping = t(gradeFinalFrag, this.mats.final.uniforms, {
          HAS_WIPE: "",
        })),
        (this.mk = t),
        (this.mats.tongue = t(gradeFinalFrag, this.mats.final.uniforms, TONGUE_DEFINES[this.tongueKind])),
        (this.mats.copy = t(copyFrag, {
          tSrc: {
            value: null,
          },
        })),
        (this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mats.final)),
        (this.quad.frustumCulled = !1),
        this.scene.add(this.quad);
      for (let n = 0; n <= BLOOM_LEVELS; n++) this.chain.push(new THREE.WebGLRenderTarget(4, 4, GRADE_TARGET_OPTIONS));
    }
    setLight(e) {
      this.glow = 1 + (0.18 - 1) * e;
      let t = 0.97 + (1.02 - 0.97) * e;
      this.mats.bright.uniforms.uThreshold.value = t;
      let n = this.mats.bright.uniforms.uKnee.value,
        s = Math.min(Math.max(1 - t + n, 0), 2 * n);
      (this.unseen = COARSE && Math.max((s * s) / (4 * n + 1e-4), 1 - t) * (0.38 + 0.3) * this.glow < 0.5 / 255),
        (this.mats.final.uniforms.uVignette.value = 0.22 + (0.1 - 0.22) * e);
    }
    get materials() {
      let { final: e, wiping: t, tongue: n, ...s } = this.mats;
      return {
        toTarget: Object.values(s),
        toScreen: [e, t, n],
      };
    }
    get tongueNow() {
      return this.tongueKind;
    }
    tongue(e) {
      this.mats.final.uniforms.uNeon.value = e === "matte" ? 0 : 1;
      let t = this.mats.tongue,
        n = JSON.stringify(TONGUE_DEFINES[e]) === JSON.stringify(TONGUE_DEFINES[this.tongueKind]);
      return (
        (this.tongueKind = e),
        n
          ? null
          : ((this.mats.tongue = this.mk(gradeFinalFrag, this.mats.final.uniforms, TONGUE_DEFINES[e])),
            this.quad.material !== t ? t.dispose() : (this.quad.material = this.mats.tongue),
            this.mats.tongue)
      );
    }
    resize(e, t, n) {
      this.target.setSize(Math.round(e * n), Math.round(t * n));
      let s = Math.max(1, Math.round(e / 2)),
        r = Math.max(1, Math.round(t / 2));
      for (let a of this.chain) a.setSize(s, r), (s = Math.max(1, s >> 1)), (r = Math.max(1, r >> 1));
      this.mats.final.uniforms.uRes.value.set(e * n, t * n);
    }
    pass(e, t, n, s) {
      (e.uniforms.tSrc.value = t),
        s && e.uniforms.uTexel.value.set(1 / s.width, 1 / s.height),
        (this.quad.material = e),
        this.renderer.setRenderTarget(n),
        this.renderer.render(this.scene, this.cam);
    }
    readyOld() {
      let e = this.target;
      if (this.old.width === e.width && this.old.height === e.height) return !1;
      let t = this.renderer.getRenderTarget();
      return (
        this.old.setSize(e.width, e.height),
        this.renderer.setRenderTarget(this.old),
        this.renderer.clear(),
        this.renderer.setRenderTarget(t),
        !0
      );
    }
    startWipe(e, t, n, s, r = !1) {
      let a = this.target;
      (this.old.width !== a.width || this.old.height !== a.height) && this.old.setSize(a.width, a.height);
      let o = this.mats.final.uniforms;
      (o.tOld.value = this.old.texture),
        o.uWipeC.value.set(e, t, n),
        o.uWipeTo.value.fromArray(s),
        o.uWipeT.value.set(0, Math.random() * 6.2832),
        (o.uVeil.value = 0),
        (this.tongueOn = r),
        (this.wipe = 0);
    }
    openVeil(e, t, n, s) {
      let r = this.mats.final.uniforms;
      (r.uLip.value = n),
        (r.uBH.value = s.blown),
        (r.uBL.value = s.line),
        (r.tOld.value = this.old.texture),
        r.uWipeC.value.set(0.5, 0.5, e),
        r.uWipeTo.value.fromArray(t),
        r.uWipeT.value.set(0, Math.random() * 6.2832),
        (r.uVeil.value = 1),
        (this.tongueOn = !1),
        r.uVeilBg.value.fromArray(t),
        (this.wipe = 0);
    }
    veilOpened() {
      this.mats.final.uniforms.uVeil.value = 0;
    }
    copy(e, t) {
      this.pass(this.mats.copy, e, t);
    }
    step(e) {
      this.wipe < 1 && (this.mats.final.uniforms.uWipeT.value.x += e);
    }
    render(e) {
      let t = this.chain,
        n = !this.glowOff && !this.lite && !this.unseen;
      if (n) {
        this.pass(this.mats.bright, this.target.texture, t[0]);
        for (let l = 1; l <= BLOOM_LEVELS; l++) this.pass(this.mats.down, t[l - 1].texture, t[l], t[l - 1]);
        for (let l = BLOOM_LEVELS - 1; l >= 0; l--) this.pass(this.mats.up, t[l + 1].texture, t[l], t[l + 1]);
      }
      let s = REDUCED ? 0 : this.energy,
        r = this.mats.final.uniforms;
      (r.tSrc.value = this.target.texture),
        (r.tBloom.value = t[0].texture),
        (r.uBloom.value = n ? (0.38 + 0.3 * s) * this.glow : 0);
      let a = 0.0085 * s * s,
        o = r.uRes.value;
      (r.uSplit.value = this.lensOff || this.lite || 0.25 * a * Math.max(o.x, o.y) < 1 / 512 ? 0 : a),
        (this.clock += e),
        this.clock > 1 / 24 && ((this.clock = 0), (this.frame = (this.frame + 1) % 997)),
        (r.uFrame.value = this.frame),
        (r.uWipe.value = REDUCED ? 1 : this.wipe),
        (this.quad.material =
          r.uWipe.value < 1 ? (this.tongueOn ? this.mats.tongue : this.mats.wiping) : this.mats.final),
        this.renderer.setRenderTarget(null),
        this.renderer.render(this.scene, this.cam);
    }
  };
/**
 * PART 6. Veil orb (loader band/ring) class and its shader; theme storage helpers; ink reveal map (text rising from below); renderer creation, pixel-ratio budget, GL-loss and film-sparing recovery with reload; render targets, warm-up of all programs, sheet/ink slots and pre-printed page cache; sheet buttons reveal; theme state, theme wipe, theme icon and switch; language switch; sound button bars.
 */
var flipTimelines = new WeakMap();
function setFlipLabel(i, e) {
  i.setAttribute("aria-label", e);
  let t = i.querySelector(".flip");
  if (!t) {
    (i.textContent = ""),
      (t = document.createElement("span")),
      (t.className = "flip"),
      t.setAttribute("aria-hidden", "true"),
      (t.textContent = e),
      i.appendChild(t),
      (i.dataset.word = e);
    return;
  }
  if (i.dataset.word === e) return;
  if (((i.dataset.word = e), flipTimelines.get(i)?.kill(), REDUCED)) {
    (t.textContent = e),
      gsap.set(t, {
        scaleY: 1,
      });
    return;
  }
  let n = t;
  flipTimelines.set(
    i,
    gsap
      .timeline()
      .to(n, {
        scaleY: 0,
        duration: 0.11,
        ease: "hc.in",
      })
      .call(() => void (n.textContent = i.dataset.word ?? e))
      .to(n, {
        scaleY: 1,
        duration: 0.26,
        ease: "hc.out",
      }),
  );
}
var ORB_RISE_TIME = 0.9,
  ORB_RADIUS_PER_MIN_SIDE = 0.12,
  ORB_RADIUS_MIN = 44,
  ORB_RADIUS_MAX = 72,
  ORB_CANVAS_PER_RADIUS = 5,
  orbQuadVert = `
attribute vec2 aQ;
void main() {
  gl_Position = vec4(aQ, 0.0, 1.0);
}
`,
  orbBandSheetFrag =
    `
precision highp float;
uniform vec2 uC;       // its middle (the canvas's px, y up)
uniform float uR;      // the band's radius at rest (px)
uniform float uHalf;   // half the square (px)
uniform vec3 uBg;      // the sheet
uniform float uLight;  // 1: the light page; 0: the dark
uniform float uRad;    // where the band is now (its radius at rest 1)
uniform float uBlow;   // how blown up it is (1: at rest)
uniform float uAmp;    // how high it all stands (0: a flat sheet)
uniform float uFade;   // all of it (going)
uniform vec2 uHole;    // the opening in its middle (px; 0: none), and what is left inside it
` +
    bandAtGlsl +
    softReliefFinishGlsl +
    ripplesGlsl +
    `
// the sheet at p (the band's radius at rest 1): x its height, yz its slope
// (worked out with it, not read again a pixel to each side: four times the
// work)
vec3 sheet(vec2 p) {
  float r = length(p);
  float a = atan(p.y, p.x);
  vec2 rd = p / max(r, 1e-4);
  vec2 tg = vec2(-rd.y, rd.x);
  vec4 B = bandAt(a);
  // (its height along it, from below the sheet to well above; its line bent
  // out and in; fatter where it swells)
  // (round 114, the owner's word: on the dark page its dents too deep and too
  // sharp, not running into its swells) where it sinks below the sheet, on
  // the dark page, not as deep (its depth eased off towards a floor: v as it
  // is above the sheet, below it v / (1 - v / DENT)) and broader the deeper
  // it sinks, not narrower as a swell narrows going down: a sloping hollow,
  // its sides as soft as a swell's
  float v = 0.4 + B.x;
  float sink = uLight < 0.5 ? min(v, 0.0) : 0.0;
  float ease = 1.0 - sink / ${glslFloat(DENT_FLOOR_DEPTH)};
  float A = ${glslFloat(BAND_HEIGHT)} * v / ease * uBlow;
  float dA = ${glslFloat(BAND_HEIGHT)} * B.y / (ease * ease) * uBlow;
  float rs = min(uRad, 1.0);
  float r0 = uRad + rs * B.z;
  float dr0 = rs * B.w;
  float w0 = 0.19 * (0.6 + 0.4 * uBlow) * (0.4 + 0.6 * rs);
  // (broader from where it goes below the sheet: no kink in the sheet for it,
  // its height nought there)
  float w = w0 * (1.0 + 0.35 * B.x - ${glslFloat(DENT_BROADEN)} * sink);
  float dw = w0 * (0.35 - (sink < 0.0 ? ${glslFloat(DENT_BROADEN)} : 0.0)) * B.y;
  float x = (r - r0) / w;
  float e = exp(-x * x);
  // (and the sheet about it drawn with it, broadly, outwards only: up about
  // a swell, down about a sag; inside, the middle stays flat)
  float sk = x > 0.0 ? 2.6 : 1.0;
  float x2 = x / sk;
  float e2 = 0.3 * exp(-x2 * x2);
  float h = A * (e + e2);
  float de = e * (-2.0 * x) + e2 * (-2.0 * x2 / sk);
  float dhda = dA * (e + e2) - A * de * (dr0 + x * dw) / w;
  // (none of it at the very middle, where the angle's ways meet)
  float c = r * r / (r * r + 0.05);
  float dc = 0.1 * r / ((r * r + 0.05) * (r * r + 0.05));
  vec3 S = vec3(c * h, rd * (c * A * de / w + dc * h) + tg * c * dhda / max(r, 1e-3));
  // (round 100) and its own impulses running out over it beyond the band
  // (coming out from under its swell; gone softly at the square's reach)
  S += ripples(p, uRad) * c * smoothstep(uRad - 0.05, uRad + 0.35, r) * (1.0 - smoothstep(uRad + 1.5, uRad + 1.95, r));
  return S * uAmp;
}
void main() {
  vec2 px = gl_FragCoord.xy - uC;
  vec2 p = px / uR;
  // (far out from the band, and well inside it, the sheet lies flat:
  // nothing drawn)
  float lp = length(p);
  if (lp > uRad + 1.95 || lp < uRad - 0.65) {
    gl_FragColor = vec4(0.0);
    return;
  }
  vec3 s = sheet(p);
  vec3 n = normalize(vec3(-s.yz, 1.0));
  // its finish, src/band.ts: (round 105) soft relief, no colours; (round
  // 114) its shade on the dark page eased
  vec3 T = sheetFinish(uBg, n, uLight);
  // (a little noise against banding in its soft shading)
  T += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  T = clamp(T, 0.0, 1.0);
  // onto the page: the least cover that gives this colour over it (the
  // sheet itself left clear: the veil's own shows through, and the site,
  // as it opens)
  vec3 up = max(T - uBg, 0.0) / max(1.0 - uBg, 0.004);
  vec3 dn = max(uBg - T, 0.0) / max(uBg, 0.004);
  float al = clamp(max(max(max(up.r, up.g), up.b), max(max(dn.r, dn.g), dn.b)), 0.0, 1.0);
  // (the opening in its middle, its edge a little soft; what was in it not
  // gone at once; and nothing reaching the square's edge)
  float m = uFade * (1.0 - smoothstep(0.82, 0.98, length(px) / uHalf));
  if (uHole.x > 0.0) m *= mix(uHole.y, 1.0, smoothstep(uHole.x, uHole.x + 0.25 * uR, length(px)));
  gl_FragColor = vec4(T - uBg * (1.0 - al), al) * m;
}
`,
  VeilOrb = class {
    constructor(e, t, n) {
      this.band = n;
      this.bg = [0, 0, 0];
      this.prog = null;
      this.u = {};
      this.W = 1;
      this.H = 1;
      this.R = ORB_RADIUS_MIN;
      this.k = 1;
      this.t = 0;
      this.rode = -1;
      this.done = !1;
      (this.el = e), (this.light = t);
      let s = e.getContext("webgl", {
        alpha: !0,
        premultipliedAlpha: !0,
        antialias: !1,
        depth: !1,
        stencil: !1,
      });
      if (((this.gl = s), !s)) {
        this.done = !0;
        return;
      }
      e.addEventListener("webglcontextlost", (l) => {
        l.preventDefault(), (this.done = !0);
      });
      let r = getComputedStyle(e.parentElement ?? e).backgroundColor.match(/[\d.]+/g) ?? ["0", "0", "0"];
      this.bg = r.slice(0, 3).map((l) => parseFloat(l) / 255);
      let a = s.createProgram();
      for (let [l, c] of [
        [s.VERTEX_SHADER, orbQuadVert],
        [s.FRAGMENT_SHADER, orbBandSheetFrag],
      ]) {
        let h = s.createShader(l);
        s.shaderSource(h, c), s.compileShader(h), s.attachShader(a, h);
      }
      s.linkProgram(a), (this.prog = a);
      for (let l of [
        "uC",
        "uR",
        "uHalf",
        "uBg",
        "uLight",
        "uBH",
        "uBL",
        "uRad",
        "uBlow",
        "uAmp",
        "uFade",
        "uHole",
        "uImp",
      ])
        this.u[l] = s.getUniformLocation(a, l);
      s.bindBuffer(s.ARRAY_BUFFER, s.createBuffer()),
        s.bufferData(s.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), s.STATIC_DRAW);
      let o = s.getAttribLocation(a, "aQ");
      s.enableVertexAttribArray(o), s.vertexAttribPointer(o, 2, s.FLOAT, !1, 0, 0);
    }
    resize(e, t) {
      if (!this.gl || this.done) return;
      (this.W = e),
        (this.H = t),
        (this.R = Math.round(
          Math.min(Math.max(Math.min(e, t) * ORB_RADIUS_PER_MIN_SIDE, ORB_RADIUS_MIN), ORB_RADIUS_MAX),
        )),
        (this.k = Math.min(window.devicePixelRatio || 1, 2));
      let n = Math.round(this.R * ORB_CANVAS_PER_RADIUS),
        s = this.el.style;
      (s.width = s.height = `${n}px`),
        (s.left = `${Math.round((e - n) / 2)}px`),
        (s.top = `${Math.round((t - n) / 2)}px`),
        (this.el.width = this.el.height = Math.round(n * this.k));
    }
    get lip() {
      return this.R;
    }
    ride() {
      this.rode = 0;
    }
    update(e, t) {
      let n = this.gl;
      if (this.done || !n || !this.prog) return;
      if (this.rode >= 0 && ((this.rode += e), this.rode > VEIL_RIDE_SECONDS)) {
        this.done = !0;
        return;
      }
      REDUCED || (this.t += e);
      let s = this.band.quick,
        r = REDUCED ? 1 : smooth(clamp01(this.t / ORB_RISE_TIME)),
        a = 1 + (VEIL_RING_REST_RADIUS - 1) * s,
        o = 1,
        l = 0,
        c = 1;
      this.rode >= 0 &&
        ((l = t * (Math.hypot(this.W, this.H) / 2 + 0.25 * this.H)),
        (a = l / this.R + VEIL_RING_REST_RADIUS),
        (c = 1 - smooth(clamp01(this.rode / 0.25))),
        (o = 1 - smooth(clamp01(this.rode / VEIL_RIDE_SECONDS))));
      let h = this.el.width,
        u = this.k,
        f = this.u;
      n.viewport(0, 0, h, h),
        n.useProgram(this.prog),
        n.uniform2f(f.uC, h / 2, h / 2),
        n.uniform1f(f.uR, this.R * u),
        n.uniform1f(f.uHalf, h / 2),
        n.uniform3f(f.uBg, this.bg[0], this.bg[1], this.bg[2]),
        n.uniform1f(f.uLight, this.light ? 1 : 0),
        n.uniform2fv(f.uBH, this.band.blown),
        n.uniform2fv(f.uBL, this.band.line),
        n.uniform4fv(f.uImp, this.band.imp),
        n.uniform1f(f.uRad, a),
        n.uniform1f(f.uBlow, 1 + BAND_BLOW_GAIN * s),
        n.uniform1f(f.uAmp, r),
        n.uniform1f(f.uFade, o),
        n.uniform2f(f.uHole, l * u, c),
        n.drawArrays(n.TRIANGLE_STRIP, 0, 4);
    }
    free() {
      this.el.remove(), (this.gl = null);
    }
  };
var THEME_STORAGE_KEY = "theme",
  LIGHT_SCHEME_QUERY = "(prefers-color-scheme: light)",
  themeWord = (i) => (i ? "light" : "dark"),
  systemPrefersLight = () => window.matchMedia(LIGHT_SCHEME_QUERY).matches;
function rememberThemeChoice(i) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, `${themeWord(i)}/${themeWord(systemPrefersLight())}`);
  } catch {}
}
function onSystemThemeChange(i) {
  window.matchMedia(LIGHT_SCHEME_QUERY).addEventListener("change", (e) => {
    try {
      localStorage.removeItem(THEME_STORAGE_KEY);
    } catch {}
    i(e.matches);
  });
}
var REVEAL_CELL_PX = 2,
  REVEAL_TIME_SCALE = 100,
  revealTimeToByte = (i) => Math.max(0, Math.min(255, Math.round(i * REVEAL_TIME_SCALE))),
  InkRevealMap = class {
    constructor() {
      this.data = new Uint8Array(4);
      this.w = 1;
      this.h = 1;
      this.t = 1e3;
      this.fade = 1;
      this.lift = 0;
      this.pace = 1;
      this.laid = !1;
      this.end = 0;
      this.tex = this.make();
    }
    make() {
      let e = new THREE.DataTexture(this.data, this.w, this.h, THREE.RGBAFormat, THREE.UnsignedByteType);
      return (
        (e.minFilter = e.magFilter = THREE.NearestFilter),
        (e.generateMipmaps = !1),
        (e.colorSpace = THREE.NoColorSpace),
        (e.flipY = !1),
        (e.needsUpdate = !0),
        e
      );
    }
    resize(e, t) {
      let n = Math.max(1, Math.ceil(e / REVEAL_CELL_PX)),
        s = Math.max(1, Math.ceil(t / REVEAL_CELL_PX));
      (n === this.w && s === this.h) ||
        ((this.w = n),
        (this.h = s),
        (this.data = new Uint8Array(n * s * 4)),
        this.tex.dispose(),
        (this.tex = this.make()),
        (this.laid = !1),
        (this.t = 1e3));
    }
    clear() {
      gsap.killTweensOf(this),
        (this.t = 1e3),
        (this.fade = 1),
        (this.lift = 0),
        this.laid && (this.data.fill(0), (this.tex.needsUpdate = !0), (this.laid = !1));
    }
    put(e, t, n, s, r, a, o, l, c) {
      let { w: h, h: u, data: f } = this,
        d = Math.max(0, Math.floor(e / REVEAL_CELL_PX)),
        m = Math.min(h, Math.ceil(n / REVEAL_CELL_PX)),
        g = Math.max(0, Math.floor(t / REVEAL_CELL_PX)),
        p = Math.min(u, Math.ceil(s / REVEAL_CELL_PX)),
        v = revealTimeToByte(o),
        _ = Math.max(0, Math.min(255, Math.round(l * 10))),
        T = Math.max(1, n - e);
      for (let y = d; y < m; y++) {
        let b = revealTimeToByte(r + (a * Math.max(0, (y + 0.5) * REVEAL_CELL_PX - e)) / T);
        for (let w = g; w < p; w++) {
          let M = (w * h + y) * 4;
          (f[M] = b), (f[M + 1] = v), (f[M + 2] = _), (f[M + 3] = c);
        }
      }
    }
    lay(e, t = 75, n = 0, s = 1, r = !1, a = []) {
      if ((this.clear(), (this.t = -1e3), (this.pace = s), (this.laid = !0), r)) {
        let m = e.getBoundingClientRect();
        this.put(m.left - 24, m.top - 24, m.right + 24, m.bottom + 24, 0, 0, 0, 0, 129);
      }
      let o = 0,
        l = 0,
        c = document.createRange(),
        h = [...(e.matches("[data-split]") ? [e] : []), ...e.querySelectorAll("[data-split]")];
      for (let m of h) {
        let g = parseFloat(getComputedStyle(m).fontSize) || 16,
          p = 0.18 * g;
        c.selectNodeContents(m);
        let v = [];
        for (let y of c.getClientRects()) {
          if (y.width < 0.5 || y.height < 0.5) continue;
          let b = v.find((w) => Math.abs(w[1] - y.top) < g * 0.4);
          b
            ? ((b[0] = Math.min(b[0], y.left)), (b[2] = Math.max(b[2], y.right)), (b[3] = Math.max(b[3], y.bottom)))
            : v.push([y.left, y.top, y.right, y.bottom]);
        }
        v.sort((y, b) => y[1] - b[1]);
        let _ = (m.textContent || "").replace(/\s+/g, "").length,
          T = v.reduce((y, b) => y + (b[2] - b[0]), 0) || 1;
        v.forEach((y, b) => {
          let w = (o * t + (o > 0 ? n : 0)) / 1e3,
            M = Math.max(1, Math.round((_ * (y[2] - y[0])) / T)),
            E = Math.min(0.022, 0.6 / M) * s * Math.max(0, M - 1),
            R = E + 0.5 * s,
            I = v[b + 1]?.[1] ?? 1 / 0;
          this.put(
            y[0] - 2,
            y[1] - 1,
            y[2] + 2,
            Math.min(y[3] + p + 1, I),
            w,
            E,
            w,
            p,
            Math.max(1, Math.min(127, Math.round(R / 0.02))),
          ),
            (l = Math.max(l, w + E + 0.42 * s, w + R)),
            o++;
        });
      }
      let u = [...e.querySelectorAll("[data-fade]")],
        f = (o * t + (o > 1 ? n : 0)) / 1e3,
        d = 0.7 * s;
      u.forEach((m, g) => {
        g > 0 && (f += (parseFloat(m.dataset.fade || "") || 0.06) * s);
        let p = m.getBoundingClientRect();
        p.width < 0.5 ||
          p.height < 0.5 ||
          (this.put(
            p.left - 3,
            p.top - 3,
            p.right + 3,
            p.bottom + 9,
            f,
            0,
            f,
            6,
            128 + Math.min(127, Math.round(d / 0.02)),
          ),
          (l = Math.max(l, f + d)));
      });
      for (let m of a) {
        let g = m.el.getBoundingClientRect();
        g.width < 0.5 ||
          g.height < 0.5 ||
          (this.put(
            g.left - 3,
            g.top - 3,
            g.right + 3,
            g.bottom + m.rise + 3,
            m.at,
            0,
            m.at,
            m.rise,
            128 + Math.min(127, Math.round(m.dur / 0.02)),
          ),
          (l = Math.max(l, m.at + m.dur)));
      }
      return (this.tex.needsUpdate = !0), (this.end = l);
    }
    play(e = 0) {
      if ((gsap.killTweensOf(this), REDUCED)) {
        (this.t = 1e3),
          gsap.fromTo(
            this,
            {
              fade: 0,
            },
            {
              fade: 1,
              duration: 0.2,
              delay: e,
              ease: "none",
            },
          );
        return;
      }
      (this.t = -e),
        gsap.to(this, {
          t: this.end + 0.05,
          duration: this.end + 0.05 + e,
          ease: "none",
          onComplete: () => void (this.t = 1e3),
        });
    }
    go(e = 260) {
      gsap.killTweensOf(this),
        gsap.to(this, {
          fade: 0,
          lift: -4,
          duration: (REDUCED ? 120 : e) / 1e3,
          ease: "power2.in",
        });
    }
  };
var queryOne = (i) => document.querySelector(i);
setLanguage(language);
translateDom();
var DEBUG_GL = !1,
  report = null,
  renderer = (() => {
    try {
      return new THREE.WebGLRenderer({
        antialias: !1,
        alpha: !1,
        depth: !1,
        powerPreference: "high-performance",
      });
    } catch (i) {
      if (report) {
        let e = "no reason given",
          t = document.createElement("canvas");
        t.addEventListener("webglcontextcreationerror", (s) => (e = s.statusMessage || e));
        let n = t.getContext("webgl2") ? "webgl2 ok" : t.getContext("webgl") ? "webgl1 only" : "no webgl";
        report.note("no 3D", 0, `${String(i?.message ?? i)} \xB7 ${n} \xB7 ${e}`), report.start();
      }
      throw i;
    }
  })();
renderer.autoClear = !1;
renderer.debug.checkShaderErrors = DEBUG_GL;
renderer.capabilities.getMaxAnisotropy();
var screenPixels = Math.max(1, window.innerWidth * window.innerHeight || screen.width * screen.height),
  dprForPixelBudget = (i) => Math.max(1, Math.floor(Math.sqrt(i / screenPixels) * 4) / 4),
  dprInitial = Math.min(window.devicePixelRatio || 1, 2, COARSE ? Math.max(1.5, Math.sqrt(32e5 / screenPixels)) : 2),
  dprDevice = Math.min(window.devicePixelRatio || 1, 2),
  dprMin = COARSE ? 1 : Math.max(1, dprDevice * 0.75),
  dprMax = COARSE ? Math.min(dprDevice, 1.75, dprForPixelBudget(24e5)) : dprDevice,
  DPR_STORAGE_KEY = "holm-dpr-105",
  dprRemembered = 0;
if (COARSE && !DEBUG_GL)
  try {
    let i = parseFloat(localStorage.getItem(DPR_STORAGE_KEY) || "");
    i >= dprMin && i <= dprMax && ((dprRemembered = i), (dprMax = Math.min(dprMax, i + 0.25))),
      localStorage.removeItem("holm-dpr-78"),
      localStorage.removeItem("holm-dpr-83");
  } catch {}
var rememberDprMax = () => {
  if (COARSE)
    try {
      localStorage.setItem(DPR_STORAGE_KEY, String(dprMax));
    } catch {}
};
renderer.setPixelRatio(dprInitial);
renderer.domElement.setAttribute("aria-hidden", "true");
queryOne("#gl").appendChild(renderer.domElement);
setUploadRenderer(renderer);
var GL_LOST = {
    key: "holm-gl-lost",
    wait: 1.5,
    most: 1,
    within: 6e5,
    settled: 8,
  },
  glLostNow = !1,
  SPARE = {
    key: "holm-films-spare-3",
    for: 864e5,
    most: 2,
  },
  spared = (() => {
    try {
      // (round 118) for this visit only (the reloads it makes keep it): a new visit starts with every film
      let i = JSON.parse(sessionStorage.getItem(SPARE.key) || "null");
      return i && Date.now() - i.at < SPARE.for ? Math.min(SPARE.most, i.n) : 0;
    } catch {
      return 0;
    }
  })(),
  sparing = !1;
function spareFilms() {
  if (spared >= SPARE.most || sparing) return sparing;
  try {
    sessionStorage.setItem(
      SPARE.key,
      JSON.stringify({
        n: spared + 1,
        at: Date.now(),
      }),
    ),
      (sparing = !0);
  } catch {}
  return sparing;
}
if (report) {
  let i = renderer.getContext(),
    e = i.getExtension("WEBGL_debug_renderer_info");
  (report.gpu = String(i.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : i.RENDERER))),
    spared && report.note("films spared", spared);
}
var glBox = report
    ? blackBox(renderer.getContext(), `r114-46-g536571f-dirty chromium-desk ${CHROMIUM_DESK} spare ${spared}`)
    : null,
  glSettledSince = 0;
function reload() {
  if (!report) return location.reload();
  report.note("reload", 0, sparing ? `films spared ${spared + 1}` : ""),
    Promise.race([report.start().then(() => report.flushNow()), new Promise((i) => setTimeout(i, 4e3))]).finally(() =>
      location.reload(),
    );
}
var reloadStarted = !1;
function afterGlLost() {
  if (reloadStarted) return;
  if (sparing) return (reloadStarted = !0), void reload();
  if (!glSettledSince || performance.now() - glSettledSince < GL_LOST.settled * 1e3) return;
  let i = [];
  try {
    if (
      ((i = JSON.parse(sessionStorage.getItem(GL_LOST.key) || "[]").filter((e) => Date.now() - e < GL_LOST.within)),
      i.length >= GL_LOST.most)
    )
      return;
    sessionStorage.setItem(GL_LOST.key, JSON.stringify([...i, Date.now()]));
  } catch {}
  (reloadStarted = !0), reload();
}
renderer.domElement.addEventListener("webglcontextlost", (i) => {
  i.preventDefault(),
    (glLostNow = !0),
    report?.note("gl lost", 0),
    glBox && report?.note("gl box", 0, glBox.dump()),
    report?.start(),
    !document.hidden &&
      cardFilms.some((e) => e && !e.video.paused) &&
      spareFilms() &&
      report?.note("films spared", spared + 1),
    document.hidden || setTimeout(() => glLostNow && afterGlLost(), GL_LOST.wait * 1e3);
});
renderer.domElement.addEventListener("webglcontextrestored", () => afterGlLost());
document.addEventListener("visibilitychange", () => {
  !document.hidden && glLostNow && setTimeout(() => glLostNow && afterGlLost(), GL_LOST.wait * 1e3);
});
var W = window.innerWidth,
  H4 = window.innerHeight,
  orbBand = new LoaderBand(REDUCED),
  veilOrb = new VeilOrb(queryOne(".v-orb"), document.documentElement.dataset.look === "light", orbBand);
queryOne(".v-orb").addEventListener("webglcontextlost", () => {
  report?.note("orb lost", 0), report?.start();
});
report && setTimeout(() => !unveiled && void report.start(), 8e3);
var sceneTarget = new THREE.WebGLRenderTarget(4, 4, {
    samples: COARSE ? 0 : dprDevice >= 1.75 ? 2 : 4,
  }),
  compositeTarget = new THREE.WebGLRenderTarget(4, 4, {
    samples: COARSE ? 0 : 2,
    depthBuffer: !1,
  }),
  compositeTargetPlain = COARSE
    ? new THREE.WebGLRenderTarget(4, 4, {
        samples: 0,
        depthBuffer: !1,
      })
    : compositeTarget,
  currentCompositeTarget = () => (listOpen ? compositeTargetPlain : compositeTarget),
  warmedUp = !1,
  veilFrames = 0,
  picturesSettled = !COARSE || DEBUG_GL,
  picturesAllReady = () => !1,
  pictureWaitSeconds = 0,
  ribbon = new RibbonScene(
    renderer,
    () =>
      void warmUpAll().then(() => {
        (warmedUp = !0), picturesSettled || loadPictures(), DEBUG_GL && unveil();
      }),
  ),
  nextFrame = () => new Promise((i) => requestAnimationFrame(() => i()));
async function warmUpAll() {
  await whenUploadsDrained();
  let i = themeWipe.materials;
  await compileShaderVariants(
    renderer,
    compositeTarget,
    [
      ...ribbon.materials,
      ...list.materials,
      ...compositor.materials,
      ...press.materials,
      ...sheet.materials,
      ...sheet2.materials,
      uploadMaterial(),
      ...i.toTarget,
    ],
    i.toScreen,
  ),
    glBox?.mark("compiled");
  let e = 0;
  for (let t of [
    () => list.render(),
    () => COARSE && ribbon.warm(sceneTarget),
    () => ribbon.warmPick(),
    () => compositor.render(renderer, W, H4, 0, compositeTarget, !0),
    () => compositor.render(renderer, W, H4, 0, compositeTarget, !1),
    () => compositeTargetPlain !== compositeTarget && compositor.render(renderer, W, H4, 0, compositeTargetPlain, !0),
    () => compositeTargetPlain !== compositeTarget && compositor.render(renderer, W, H4, 0, compositeTargetPlain, !1),
    () => sheet.warm(compositeTarget),
    () => COARSE && sheet.warm(sceneTarget),
    () =>
      press.warm(sceneTarget.texture, uiInk.tex, themeWipe.target, glBox ? (n) => glBox.mark(`press ${n}`) : void 0),
    () => themeWipe.copy(uiInk.tex, themeWipe.old),
    () => allocateTargetStep(),
    () => allocateTargetStep(),
    () => allocateTargetStep(),
    () => allocateTargetStep(),
    () => allocateTargetStep(),
    () => allocateTargetStep(),
    () => {
      for (let n of sheetSlots) {
        n.ink.update(0);
        for (let s of [n.ink.tex, n.un.tex]) renderer.initTexture(s), drawTextureOnce(s);
      }
      inkSheets && (renderer.initTexture(uiReveal.tex), drawTextureOnce(uiReveal.tex));
    },
    () => void soundtrack.prepare(),
  ])
    await nextFrame(), t(), glBox?.mark(`warm ${e++}`);
  if ((await Promise.race([soundtrack.prepare(), new Promise((t) => setTimeout(t, 4e3))]), inkSheets)) {
    await document.fonts?.ready;
    let t = Math.max(
        0,
        PROJECTS.findIndex((r) => r.slug === initialHash),
      ),
      n = PROJECTS.length,
      s = (r) => Math.min((((r - t) % n) + n) % n, (((t - r) % n) + n) % n);
    for (let r of [...PROJECTS].sort((a, o) => s(PROJECTS.indexOf(a)) - s(PROJECTS.indexOf(o))))
      await nextFrame(), preprintProject(r);
  }
}
var list = new FullListView(
    renderer,
    (i, e, t) => afterDrive(() => closeFullList(i, e, t))(),
    (i) => soundtrack.note(i),
  ),
  sheet = new SheetPage(renderer),
  sheet2 = new SheetPage(renderer, "sheet2"),
  pageTurning = !1,
  compositor = new PortalPass(sceneTarget.texture, list.rt.texture),
  press = new PageCompositor(renderer, COARSE),
  introEnabled = !REDUCED && (!DEBUG_GL || /[?&]intro\b/.test(location.search)),
  introInkHidden = introEnabled && COARSE;
introInkHidden && (press.inkIn = 0);
var themeWipe = new Grade(renderer),
  sheetRingEls = [...document.querySelectorAll(".sheet .sh-ring")],
  inkSheets = COARSE,
  uiInk = new InkPrinter(
    inkSheets
      ? [
          queryOne("#ring"),
          queryOne(".nl-field"),
          queryOne("#ui"),
          queryOne("#ui-look"),
          queryOne("#ui-sound"),
          queryOne("#film-ui"),
        ]
      : [
          queryOne("#ring"),
          queryOne("#sheet"),
          queryOne("#sheet2"),
          queryOne("#ui"),
          queryOne("#ui-sound"),
          ...sheetRingEls,
          queryOne("#film-ui"),
        ],
  ),
  sheetSlots = inkSheets
    ? [queryOne("#sheet"), queryOne("#sheet2")].map((i) => {
        let e = new InkPrinter([i, i.querySelector(".sh-ring")]);
        return (
          (e.budget = 3e5),
          {
            el: i,
            ink: e,
            tex: e.tex,
            un: new InkRevealMap(),
            clip: null,
            rad: 0,
            off: [0, 0],
            sub: [0, 0, 1, 1],
            ring: null,
            prog: 0,
            live: !0,
          }
        );
      })
    : [],
  slotOfSheet = (i) => sheetSlots.find((e) => e.el === i),
  uiReveal = new InkRevealMap(),
  allInks = [uiInk, ...sheetSlots.map((i) => i.ink)];
inkSheets && (uiInk.budget = 4e4);
uiInk.neon = !inkSheets;
var newsletterField = queryOne(".nl-field"),
  dashStyle = {
    lw: 1.5,
    glow: 1,
  };
if (!inkSheets) for (let i of [sheet, sheet2]) i.printRing = (e, t) => uiInk.dash(e, t);
for (let i of allInks) i.renderer = renderer;
function clipInkTo(i, e, t = 0, n = [0, 0]) {
  let s = slotOfSheet(i);
  if (!s) return uiInk.clipTo(i, e, t, e?.bow ?? 0);
  (s.clip = e), (s.rad = t), (s.off = n);
}
var BUTTONS = {
  in: 0.95,
  step: 0.1,
  out: 0.42,
};
function showSheetButtons(i, e, t = !0) {
  gsap.fromTo(
    i.querySelector(".sh-close"),
    {
      scale: 0.5,
      rotate: -45,
      opacity: 0,
    },
    {
      scale: 1,
      rotate: 0,
      opacity: 1,
      duration: BUTTONS.in,
      delay: e[0],
      ease: "power3.out",
    },
  ),
    gsap.fromTo(
      i.querySelector(".sh-ring"),
      {
        opacity: 0,
        scale: 0.7,
      },
      {
        opacity: 1,
        scale: 1,
        duration: BUTTONS.in,
        delay: e[1],
        ease: "power3.out",
      },
    ),
    gsap.fromTo(
      i.querySelectorAll(t ? ".sh-nav button, .sh-play" : ".sh-nav button"),
      {
        opacity: 0,
        y: 10,
      },
      {
        opacity: 1,
        y: 0,
        duration: BUTTONS.in,
        delay: e[2],
        stagger: BUTTONS.step,
        ease: "power3.out",
      },
    );
}
function hideSheetButtons(i) {
  for (let e of gsap.getTweensOf(i.querySelectorAll(".sh-close, .sh-ring, .sh-nav button, .sh-play"))) e.kill();
  for (let e of [".sh-close", ".sh-ring", ".sh-nav", ".sh-play"]) fadeOutText(i.querySelector(e), BUTTONS.out * 1e3);
}
function layoutSheetReveal(i, e, t = [0.32, 0.44, 0.5]) {
  let n = slotOfSheet(i);
  if (!n) return prepareTextReveal(e, REVEAL.step, REVEAL.lead, REVEAL.pace);
  let s = [
    {
      el: i.querySelector(".sh-close"),
      at: t[0],
      dur: BUTTONS.in,
      rise: 8,
    },
    {
      el: i.querySelector(".sh-ring"),
      at: t[1],
      dur: BUTTONS.in,
      rise: 4,
    },
    ...[...i.querySelectorAll(".sh-nav button, .sh-play")].map((r, a) => ({
      el: r,
      at: t[2] + BUTTONS.step * a,
      dur: BUTTONS.in,
      rise: 10,
    })),
  ];
  n.un.lay(e, REVEAL.step, REVEAL.lead, REVEAL.pace, !1, s);
}
function playSheetReveal(i, e) {
  let t = slotOfSheet(i);
  t ? t.un.play() : playTextReveal(e, 0, REVEAL.step, REVEAL.lead, REVEAL.pace);
}
var pagePrints = new Map(),
  stalePrintTextures = [],
  lastIdleCheckAt = 0,
  markedAt = 0,
  printKey = () => `${W}x${H4} ${isLight} ${language}`,
  printSheetEl = inkSheets ? queryOne("#sheet").cloneNode(!0) : null;
printSheetEl &&
  ((printSheetEl.id = "sheet3"),
  printSheetEl.setAttribute("aria-hidden", "true"),
  (printSheetEl.inert = !0),
  (printSheetEl.style.pointerEvents = "none"),
  document.body.appendChild(printSheetEl));
var printSheet = printSheetEl ? new SheetPage(renderer, "sheet3") : null,
  printSheetInk = printSheetEl ? new InkPrinter([printSheetEl, printSheetEl.querySelector(".sh-ring")]) : null,
  pendingPrint = null;
function preprintProject(i) {
  pendingPrint = null;
  let e = capturePrint(i);
  e && storePrint(i, e, printKey());
}
function capturePrint(i) {
  if (!printSheetEl || !printSheet || !printSheetInk) return null;
  (printSheetEl.hidden = !1), printSheetEl.classList.add("in"), printSheet.typeset(i);
  let [e, t, n, s] = printSheetInk.capture(now);
  return (printSheetEl.hidden = !0), n < 1 || s < 1 ? null : [e, t, n, s];
}
function storePrint(i, [e, t, n, s], r) {
  if (!printSheetInk) return;
  let a = printSheetInk.canvas,
    o = document.createElement("canvas");
  (o.width = n), (o.height = s), o.getContext("2d").drawImage(a, e, t, n, s, 0, 0, n, s);
  let l = new THREE.CanvasTexture(o);
  (l.minFilter = l.magFilter = THREE.LinearFilter),
    (l.generateMipmaps = !1),
    (l.colorSpace = THREE.NoColorSpace),
    renderer.initTexture(l),
    drawTextureOnce(l),
    (o.width = o.height = 1);
  let c = pagePrints.get(i.slug)?.tex;
  c && stalePrintTextures.push(c),
    pagePrints.set(i.slug, {
      tex: l,
      sub: [e / a.width, t / a.height, n / a.width, s / a.height],
      key: r,
    });
}
function usePrintOrLive(i, e) {
  let t = slotOfSheet(i);
  if (!t) return;
  let n = pagePrints.get(e.slug);
  n && n.key === printKey()
    ? Object.assign(t, {
        tex: n.tex,
        sub: n.sub,
        live: !1,
      })
    : Object.assign(t, {
        tex: t.ink.tex,
        sub: [0, 0, 1, 1],
        live: !0,
      });
}
var ringColours = {
    key: "",
    fg: [0, 0, 0],
    bg: [0.86, 0.86, 0.84],
  },
  parseRgbCss = (i) => {
    let e = /rgba?\(([^)]+)\)/.exec(i);
    return e
      ? e[1]
          .split(",")
          .slice(0, 3)
          .map((t) => parseFloat(t) / 255)
      : [0, 0, 0];
  };
function ringGeometry(i) {
  let e = i.querySelector(".sh-ring"),
    t = e.getBoundingClientRect();
  return t.width < 1
    ? null
    : (ringColours.key !== `${isLight}` &&
        ((ringColours.key = `${isLight}`),
        (ringColours.fg = parseRgbCss(getComputedStyle(e.querySelector("circle:not(.bg)")).stroke)),
        (ringColours.bg = parseRgbCss(getComputedStyle(e.querySelector("circle.bg")).stroke)),
        press.ringColours(ringColours.fg, ringColours.bg)),
      [t.left + t.width / 2, t.top + t.height / 2, (t.width * 15) / 36, (t.width * 2) / 36]);
}
function nextProjectToPrint() {
  let i = pageOpen && sheet.project ? PROJECTS.indexOf(sheet.project) : ribbon.active,
    e = PROJECTS.length,
    t = null,
    n = 1 / 0;
  return (
    PROJECTS.forEach((s, r) => {
      if (pagePrints.get(s.slug)?.key === printKey()) return;
      let a = Math.min((((r - i) % e) + e) % e, (((i - r) % e) + e) % e);
      a < n && ([n, t] = [a, s]);
    }),
    t
  );
}
var compositorState = compositor.s,
  soundtrack = new SoundEngine(),
  stopSerial = 0;
function markStop(i) {
  gsap.ticker.lagSmoothing(40, 1e3 / 60), (cadence.skip = 4), frameProbe?.mark(i), report?.note("stop", 0, i);
  let e = ++stopSerial,
    t = 0,
    n = () => (++t < 4 ? requestAnimationFrame(n) : e === stopSerial && gsap.ticker.lagSmoothing(500, 33));
  requestAnimationFrame(n);
}
soundtrack.onStart = () => markStop("music");
var THEME_COLOURS = {
    dark: BACKGROUND.light ? [0.02, 0.02, 0.02] : BACKGROUND.rgb,
    light: [1, 1, 1],
  },
  isLight = document.documentElement.dataset.look === "light";
function applyThemeColours(i) {
  let e = i ? THEME_COLOURS.light : THEME_COLOURS.dark;
  ribbon.setBackground(e, i),
    list.setTheme(e, i),
    compositor.setTheme(e, i),
    themeWipe.setLight(i),
    sheet.setPaper(i),
    sheet2.setPaper(i);
}
var wipeCapture = {
    from: 0,
    ink: null,
    lay: [],
    old: [],
    scene: null,
    kept: !1,
    now: null,
    nowKept: !1,
    frozen: !1,
    turn: !1,
    tongue: !1,
  },
  hasFramebuffer = (i) => renderer.properties.get(i).__webglFramebuffer !== void 0;
function allocateTargetStep() {
  var t;
  if (themeWipe.readyOld()) return !0;
  let i = (n, s = n.width, r = n.height) => {
    if (n.width === s && n.height === r && hasFramebuffer(n)) return !1;
    let a = renderer.getRenderTarget();
    return n.setSize(s, r), renderer.setRenderTarget(n), renderer.clear(), renderer.setRenderTarget(a), !0;
  };
  if (i(compositeTarget) || (compositeTargetPlain !== compositeTarget && i(compositeTargetPlain))) return !0;
  let e = uiInk.canvas;
  if (
    (wipeCapture.ink ??
      (wipeCapture.ink = new THREE.WebGLRenderTarget(4, 4, {
        depthBuffer: !1,
      })),
    i(wipeCapture.ink, e.width, e.height))
  )
    return !0;
  if (inkSheets) {
    for (let n = 0; n < sheetSlots.length; n++)
      if (
        i(
          (t = wipeCapture.lay)[n] ??
            (t[n] = new THREE.WebGLRenderTarget(4, 4, {
              depthBuffer: !1,
            })),
          e.width,
          e.height,
        )
      )
        return !0;
  }
  return COARSE &&
    i(
      wipeCapture.scene ??
        (wipeCapture.scene = new THREE.WebGLRenderTarget(4, 4, {
          depthBuffer: !1,
        })),
      sceneTarget.width,
      sceneTarget.height,
    )
    ? !0
    : COARSE
      ? i(
          wipeCapture.now ??
            (wipeCapture.now = new THREE.WebGLRenderTarget(4, 4, {
              depthBuffer: !1,
            })),
          sceneTarget.width,
          sceneTarget.height,
        )
      : !1;
}
function startThemeWipe(i, e, t = !1) {
  markStop("theme"), (soundIconBox.was = [...soundIconBox.c]), (wipeCapture.kept = wipeCapture.nowKept = !1);
  let n = uiInk.canvas;
  wipeCapture.ink ??
    (wipeCapture.ink = new THREE.WebGLRenderTarget(4, 4, {
      depthBuffer: !1,
    })),
    (wipeCapture.ink.width !== n.width || wipeCapture.ink.height !== n.height) &&
      wipeCapture.ink.setSize(n.width, n.height),
    themeWipe.copy(uiInk.tex, wipeCapture.ink),
    (wipeCapture.old = sheetSlots.map((s, r) => {
      var o;
      if (s.el.hidden) return null;
      if (!s.live)
        return {
          tex: s.tex,
          sub: s.sub,
        };
      let a =
        (o = wipeCapture.lay)[r] ??
        (o[r] = new THREE.WebGLRenderTarget(4, 4, {
          depthBuffer: !1,
        }));
      return (
        (a.width !== n.width || a.height !== n.height) && a.setSize(n.width, n.height),
        themeWipe.copy(s.ink.tex, a),
        {
          tex: a.texture,
          sub: [0, 0, 1, 1],
        }
      );
    })),
    (wipeCapture.from = isLight ? 1 : 0),
    (wipeCapture.tongue = t),
    themeWipe.startWipe(i.x / W, 1 - i.y / H4, W / H4, e, t),
    gsap.killTweensOf(themeWipe),
    gsap.to(themeWipe, {
      wipe: 1,
      duration: 1.4,
      ease: "power1.inOut",
      onComplete: () => list.letGo(),
    });
}
function setTheme(i, e) {
  e && unveiled && !REDUCED && i !== isLight && startThemeWipe(e, i ? THEME_COLOURS.light : THEME_COLOURS.dark),
    (isLight = i),
    (document.documentElement.dataset.look = i ? "light" : "dark"),
    applyThemeColours(i ? 1 : 0);
  for (let t of sheetSlots)
    if (!t.el.hidden && !t.live) {
      let n = t.el === sheet.el ? sheet : sheet2;
      n.project && (preprintProject(n.project), usePrintOrLive(t.el, n.project));
    }
  queryOne("#ui-dark").classList.toggle("on", !i),
    queryOne("#ui-light").classList.toggle("on", i),
    queryOne("#ui-dark").setAttribute("aria-pressed", String(!i)),
    queryOne("#ui-light").setAttribute("aria-pressed", String(i)),
    animateThemeIcon(i, !!e);
}
var themeButton = queryOne("#ui-look"),
  themeIconSvg = themeButton.querySelector("svg"),
  themeIconPaths = Array.from(
    {
      length: 9,
    },
    () => document.createElementNS("http://www.w3.org/2000/svg", "path"),
  );
themeIconSvg.replaceChildren(...themeIconPaths);
var themeIconAnim = {
    t: isLight ? 1 : 0,
    n: 0,
  },
  fmt2 = (i) => i.toFixed(2);
function moonSunPath(i) {
  let e = smooth(clamp01(i / 0.6)),
    t = mix(8, 4.2, e),
    n = 6.6,
    s = mix(4.4, t + n + 1, e),
    r = Math.SQRT1_2,
    a = -Math.SQRT1_2,
    o = `M${fmt2(12 - t)} 12a${fmt2(t)} ${fmt2(t)} 0 1 0 ${fmt2(2 * t)} 0a${fmt2(t)} ${fmt2(t)} 0 1 0 ${fmt2(-2 * t)} 0`;
  if (s >= t + n) return o;
  let l = (t * t - n * n + s * s) / (2 * s),
    c = Math.sqrt(Math.max(0, t * t - l * l)),
    h = [12 + l * r - c * a, 12 + l * a + c * r],
    u = [12 + l * r + c * a, 12 + l * a - c * r],
    f = l > 0 ? 1 : 0,
    d = Math.atan2(c, s - l) > Math.PI / 2 ? 1 : 0;
  return `M${fmt2(h[0])} ${fmt2(h[1])}A${fmt2(t)} ${fmt2(t)} 0 ${f} 1 ${fmt2(u[0])} ${fmt2(u[1])}A${n} ${n} 0 ${d} 0 ${fmt2(h[0])} ${fmt2(h[1])}z`;
}
function drawThemeIcon() {
  let i = themeIconAnim.t,
    e = [moonSunPath(i)],
    t = (1 - smooth(clamp01((i - 0.25) / 0.75))) * -0.6;
  for (let n = 0; n < 8; n++) {
    let s = smooth(clamp01((i - 0.28 - n * 0.06) / 0.3));
    if (s < 0.02) {
      e.push("");
      continue;
    }
    let r = -Math.PI / 2 + (n * Math.PI) / 4 + t,
      a = 7.4,
      o = a + 2 * s;
    e.push(
      `M${fmt2(12 + a * Math.cos(r))} ${fmt2(12 + a * Math.sin(r))}L${fmt2(12 + o * Math.cos(r))} ${fmt2(12 + o * Math.sin(r))}`,
    );
  }
  themeIconPaths.forEach((n, s) => (COARSE ? uiInk.draw(n, e[s]) : n.setAttribute("d", e[s])));
}
function animateThemeIcon(i, e) {
  if (
    (themeButton.setAttribute("aria-label", textFor(i ? "toDark" : "toLight")),
    gsap.killTweensOf(themeIconAnim),
    !e || REDUCED)
  )
    return (themeIconAnim.t = i ? 1 : 0), drawThemeIcon();
  gsap.to(themeIconAnim, {
    t: i ? 1 : 0,
    duration: 0.8,
    ease: "none",
    onUpdate: () => void (themeIconAnim.n++ % 2 === 0 && drawThemeIcon()),
    onComplete: drawThemeIcon,
  });
}
setTheme(isLight);
function switchTheme(i, e) {
  if (i === isLight) return;
  soundtrack.lamp(i);
  let t = e.getBoundingClientRect();
  setTheme(i, {
    x: t.left + t.width / 2,
    y: t.top + t.height / 2,
  }),
    rememberThemeChoice(i);
}
onSystemThemeChange(
  (i) =>
    i !== isLight &&
    setTheme(i, {
      x: W / 2,
      y: H4 / 2,
    }),
);
var langButtons = [...document.querySelectorAll(".tc-lang [data-lang]")],
  langSwitch = queryOne("#ui-lang");
function markActiveLang() {
  for (let i of langButtons) {
    let e = i.dataset.lang === language;
    i.classList.toggle("on", e),
      i.setAttribute("aria-pressed", String(e)),
      i.hasAttribute("title") && (i.title = textFor("soon"));
  }
  langSwitch.querySelector(".ui-lang-id").textContent = language.toUpperCase();
}
function switchLanguage(i, e) {
  if (i === language || !TONGUES.some((s) => s.id === i && s.ready)) return;
  soundtrack.tongue(i);
  let t = unveiled && !REDUCED;
  if (t) {
    let s = e.getBoundingClientRect();
    startThemeWipe(
      {
        x: s.left + s.width / 2,
        y: s.top + s.height / 2,
      },
      isLight ? THEME_COLOURS.light : THEME_COLOURS.dark,
      !0,
    );
  }
  setLanguage(i),
    translateDom(),
    syncNavLabels(),
    themeButton.setAttribute("aria-label", textFor(isLight ? "toDark" : "toLight")),
    fillPaneTexts(),
    (state === "newsletter" || state === "profile") && fitPane(state),
    relabelProjectButtons(),
    list.rename(t && listOpen),
    markActiveLang();
  for (let [s, r] of [
    [sheet, sheetEl],
    [sheet2, sheetSpareEl],
  ]) {
    if (r.hidden || !s.project) continue;
    s.typeset(s.project);
    let a = slotOfSheet(r);
    a && !a.live && (preprintProject(s.project), usePrintOrLive(r, s.project));
  }
  let n = activeFilm();
  n && syncFilmButtons(n);
}
var soundIconBox = {
    box: null,
    now: {
      x: 0,
      y: 0,
      w: 0,
      h: 0,
    },
    dy: 0,
    lw: 2,
    c: [1, 1, 1],
    was: [1, 1, 1],
    h: [0, 0, 0, 0, 0],
    at: {
      w: 0,
      h: 0,
      light: !1,
      on: !1,
      state: "",
    },
    moving: 0,
  },
  soundSvg = queryOne("#ui-sound svg"),
  soundLabel = soundSvg.closest(".lbl"),
  uiBar = queryOne("#ui");
{
  let i = queryOne("#ui-sound");
  i.addEventListener("transitionrun", () => void soundIconBox.moving++);
  let e = () => {
    (soundIconBox.moving = Math.max(0, soundIconBox.moving - 1)), (soundIconBox.box = null);
  };
  i.addEventListener("transitionend", e), i.addEventListener("transitioncancel", e);
}
function measureSoundIcon(i = !0) {
  let e = getComputedStyle(soundSvg);
  if (i || !soundIconBox.box) {
    let n = soundSvg.getBoundingClientRect();
    (soundIconBox.box = {
      x: n.left,
      y: n.top,
      w: n.width,
      h: n.height,
    }),
      (soundIconBox.lw = ((parseFloat(e.strokeWidth) || 2) * n.width) / 24);
  }
  let t = /rgba?\(([^)]+)\)/.exec(e.color);
  t &&
    (soundIconBox.c = t[1]
      .split(",")
      .slice(0, 3)
      .map((n) => parseFloat(n) / 255));
}
function syncSoundButton() {
  let i = queryOne("#ui-sound");
  i.classList.toggle("on", soundtrack.on),
    i.setAttribute("aria-pressed", String(soundtrack.on)),
    (soundIconBox.box = null);
}
syncSoundButton();
var soundBars = {
  x: [3, 7.5, 12, 16.5, 21],
  rest: [2, 5, 8, 4, 1.5],
  on: [0, 0, 0, 0, 0],
  from: [0, 0, 0, 0, 0],
  to: soundtrack.on ? 1 : 0,
  flip: -10,
  live: 0,
  t: 0,
  wait: 0,
  d: "",
};
soundBars.on.fill(soundBars.to);
var SOUND_BAR_TIMING = {
    T: 0.42,
    step: 0.065,
  },
  soundPath = queryOne("#ui-sound path");
COARSE && uiInk.draw(soundPath, "");
function soundBarHeight(i) {
  let e = soundBars,
    t = 0.5 + 0.3 * Math.sin(e.t * (5.1 + i * 1.7) + i * 2.3) + 0.2 * Math.sin(e.t * (8.3 - i * 0.9) + i * 0.7);
  return 0.5 + e.on[i] * (e.rest[i] + e.live * (1 + 7 * t - e.rest[i]));
}
function updateSoundBars(i) {
  let e = soundBars;
  (e.live += ((REDUCED ? 0 : soundtrack.playing ? 1 : soundtrack.on ? 0.3 : 0) - e.live) * damp(3, i)), (e.t += i);
  let t = soundtrack.on ? 1 : 0;
  if (t !== e.to) {
    (e.to = t), (e.flip = e.t);
    for (let a = 0; a < 5; a++) e.from[a] = e.on[a];
  }
  let n = e.t - e.flip,
    s = n < SOUND_BAR_TIMING.T + 4 * SOUND_BAR_TIMING.step + 0.05;
  for (let a = 0; a < 5; a++) {
    let o = REDUCED ? 1 : clamp01((n - a * SOUND_BAR_TIMING.step) / SOUND_BAR_TIMING.T);
    e.on[a] = e.from[a] + (e.to - e.from[a]) * easeInOut(o);
  }
  if (COARSE) {
    let a = soundIconBox.at,
      o = gsap.getProperty(soundLabel, "y") + gsap.getProperty(uiBar, "y");
    !soundIconBox.box || a.w !== W || a.h !== H4 || a.light !== isLight || a.on !== soundtrack.on || a.state !== state
      ? ((a.w = W),
        (a.h = H4),
        (a.light = isLight),
        (a.on = soundtrack.on),
        (a.state = state),
        measureSoundIcon(),
        (soundIconBox.dy = o))
      : soundIconBox.moving && measureSoundIcon(!1);
    for (let u = 0; u < 5; u++) soundIconBox.h[u] = soundBarHeight(u);
    let l = clamp01(parseFloat(soundLabel.style.opacity || "1")) * clamp01(parseFloat(uiBar.style.opacity || "1")),
      c = soundIconBox.box,
      h = soundIconBox.now;
    return (
      c && ((h.x = c.x), (h.y = c.y + o - soundIconBox.dy), (h.w = c.w), (h.h = c.h)),
      press.eq(c ? h : null, soundIconBox.h, soundIconBox.lw, soundIconBox.c, l)
    );
  }
  if (((e.wait -= i), e.wait > 0 && !s)) return;
  e.wait = 1 / 30;
  let r = "";
  for (let a = 0; a < 5; a++) {
    let o = soundBarHeight(a);
    r += `M${e.x[a]} ${(12 - o).toFixed(1)}V${(12 + o).toFixed(1)}`;
  }
  r !== e.d && ((e.d = r), soundPath.setAttribute("d", r));
}
/**
 * PART 7. Page-state and transition driver: setState, drive tween, url sync, nav buttons.
 * Card to page flight (openProject, turnPage, closeProject) and card ribbon layout.
 * FULL list open/close and the newsletter/profile ring portal (open, swap, close).
 * Film player: reel textures, film slots, bar, fullscreen turn with strip print, filmstrip scrubber.
 * Film lifecycle (start, open, close, end) and the per-frame film update and reel plan.
 */
queryOne("#ui-sound").addEventListener("click", () => {
  soundtrack.set(!soundtrack.on), syncSoundButton();
});
var hoveredControl = null;
document.addEventListener("pointerover", (i) => {
  if (i.pointerType !== "mouse") return;
  let e = i.target.closest?.("button, a, input") ?? null;
  e !== hoveredControl && e && !e.classList.contains("full-name") && soundtrack.hover(), (hoveredControl = e);
});
document.addEventListener(
  "click",
  (i) => {
    i.target.closest?.("button, a") && soundtrack.press();
  },
  !0,
);
queryOne("#ui-dark").addEventListener("click", (i) => switchTheme(!1, i.currentTarget));
queryOne("#ui-light").addEventListener("click", (i) => switchTheme(!0, i.currentTarget));
themeButton.addEventListener("click", () => switchTheme(!isLight, themeButton));
queryOne("#stage").addEventListener("focus", () => (ribbon.focused = !0));
queryOne("#stage").addEventListener("blur", () => (ribbon.focused = !1));
ribbon.syncPick = DEBUG_GL;
var state = "featured",
  ribbonLive = !0,
  frozenTime = 0,
  listOpen = !1,
  stillSmooth = 0,
  pageOpen = !1,
  activeDrive = null,
  driveWeight = 0,
  driveTag = "",
  isDriving = () => activeDrive !== null,
  ribbonLayoutStamp = {
    w: 0,
    h: 0,
    card: -1,
  },
  driveWaiters = [],
  whenDriveDone = () => (isDriving() ? new Promise((i) => driveWaiters.push(i)) : Promise.resolve());
setUploadHold(whenDriveDone);
setUploadPaused(
  () =>
    unveiled &&
    (isDriving() ||
      !!ribbon.drag ||
      ribbon.sc.speed > 0.02 ||
      (pageOpen && (sheet.sc.touchY !== null || Math.abs(sheet.sc.vel) > 2)) ||
      (listOpen && list.moving())),
);
var queuedAction = null,
  afterDrive = (i) => () => {
    isDriving() ? (queuedAction = i) : i();
  },
  durationScale = 1,
  DURATION = {
    open: 0.9,
    close: 0.8,
    full: 1.4,
    fullIn: 3,
    ring: 1.2,
    swap: 0.7,
    unring: 1,
  };
function drive(i, e, t, n = 0.7, s = "") {
  (i *= durationScale), (ribbonLayoutStamp.card = -1);
  let r = {
    k: 0,
  };
  e(0),
    (driveWeight = n),
    (driveTag = s),
    (activeDrive = gsap.to(r, {
      k: 1,
      duration: REDUCED ? i * 0.45 : i,
      ease: "none",
      onUpdate: () => e(r.k),
      onComplete: () => {
        (activeDrive = null), (driveTag = ""), t?.();
        let a = queuedAction;
        if (((queuedAction = null), a && !isDriving() && a(), !isDriving())) for (let o of driveWaiters.splice(0)) o();
      },
    }));
}
var rectToClip = (i) => [(i.x / W) * 2 - 1, 1 - ((i.y + i.h) / H4) * 2, ((i.x + i.w) / W) * 2 - 1, 1 - (i.y / H4) * 2],
  rectCentre = (i) => [i.x + i.w / 2, i.y + i.h / 2],
  navButtons = {
    root: queryOne("#ui"),
    profile: queryOne("#ui-profile"),
    news: queryOne("#ui-news"),
    featured: queryOne("#ui-featured"),
    full: queryOne("#ui-full"),
    logo: queryOne("#ui-logo"),
  },
  initialHash = location.hash.slice(1),
  STATE_HASH = {
    featured: "",
    sheet: "",
    full: "full",
    newsletter: "newsletter",
    profile: "profile",
  },
  ribbonLabels = [...document.querySelectorAll("#ui .lbl:not(.bc)")],
  arrowsEl = queryOne("#arrows"),
  arrowsEnabled = SITE_CONFIG.arrows.show !== "never";
arrowsEnabled || (arrowsEl.hidden = !0);
var ribbonLabelFade = {
  a: 1,
  lift: 0,
};
function syncNavLabels(i = state) {
  setFlipLabel(navButtons.profile, textFor(i === "profile" ? "close" : "profile")),
    setFlipLabel(navButtons.news, textFor(i === "newsletter" ? "close" : "newsletter")),
    setFlipLabel(navButtons.featured, textFor("featured")),
    setFlipLabel(navButtons.full, textFor("full"));
}
function setState(i, e = "") {
  let t = state;
  (state = i), (document.body.dataset.state = i);
  let n = (i === "sheet") != (t === "sheet");
  if (
    (n && soundtrack.space(i === "sheet"),
    n && inkSheets
      ? (gsap.killTweensOf(ribbonLabelFade),
        i === "sheet"
          ? gsap.to(ribbonLabelFade, {
              a: 0,
              lift: 10,
              duration: BUTTONS.out,
              ease: "power2.in",
            })
          : (gsap.to(ribbonLabelFade, {
              a: 1,
              duration: BUTTONS.in,
              delay: 0.25,
              ease: "power3.out",
            }),
            gsap.to(ribbonLabelFade, {
              lift: 0,
              duration: BUTTONS.in + 0.2,
              delay: 0.25,
              ease: "expo.out",
            })))
      : n &&
        gsap.to(
          ribbonLabels,
          i === "sheet"
            ? {
                opacity: 0,
                duration: BUTTONS.out,
                ease: "power2.in",
                overwrite: "auto",
              }
            : {
                opacity: 1,
                duration: BUTTONS.in,
                delay: 0.25,
                ease: "power3.out",
                overwrite: "auto",
              },
        ),
    arrowsEnabled && (i === "featured") != (t === "featured"))
  ) {
    let r = i === "featured";
    (arrowsEl.style.pointerEvents = r ? "" : "none"),
      (inkSheets && n) ||
        gsap.to(
          arrowsEl,
          r
            ? {
                opacity: 1,
                duration: BUTTONS.in,
                delay: 0.25,
                ease: "power3.out",
                overwrite: "auto",
              }
            : {
                opacity: 0,
                duration: BUTTONS.out,
                ease: "power2.in",
                overwrite: "auto",
              },
        );
  }
  syncNavLabels(i),
    navButtons.featured.classList.toggle("on", i !== "full"),
    navButtons.full.classList.toggle("on", i === "full"),
    navButtons.featured.setAttribute("aria-pressed", String(i !== "full")),
    navButtons.full.setAttribute("aria-pressed", String(i === "full"));
  let s = i === "sheet" ? e : STATE_HASH[i];
  (urlSync.want = s ? `#${s}` : location.pathname + location.search), (urlSync.at = now);
}
var urlSync = {
  want: null,
  at: 0,
  due: !1,
};
function flushUrl() {
  let i = urlSync.want;
  if (((urlSync.want = null), (urlSync.due = !1), i !== null))
    try {
      history.replaceState(null, "", i);
    } catch {}
}
var sheetEl = queryOne("#sheet"),
  sheetSpareEl = queryOne("#sheet2"),
  lerpRect = (i, e, t) => ({
    x: mix(i.x, e.x, t),
    y: mix(i.y, e.y, t),
    w: mix(i.w, e.w, t),
    h: mix(i.h, e.h, t),
  });
function clipSheetTo(i) {
  let e = pageBox(W, H4),
    t = i ? [i.x - e.x, i.y - e.y] : [0, 0];
  if (slotOfSheet(sheetEl)) return clipInkTo(sheetEl, i, 20, t);
  (sheetEl.style.translate = i ? `${t[0].toFixed(2)}px ${t[1].toFixed(2)}px` : ""), uiInk.clipTo(sheetEl, i, 20);
}
function openProject(i) {
  if (isDriving() || state !== "featured") return;
  markStop("open");
  let e = PROJECTS[i];
  setState("sheet", e.slug),
    soundtrack.shutter(),
    (ribbon.input = !1),
    (ribbon.drag = null),
    forcePictures(e.takes.map((o) => o.src)),
    sheet.load(e),
    usePrintOrLive(sheetEl, e),
    wakePictureLoader(),
    clearTextReveal(sheetEl.querySelector(".sh-col")),
    (sheetEl.hidden = !1),
    sheetEl.classList.remove("in"),
    slotOfSheet(sheetEl) && sheetEl.classList.add("in"),
    (pageOpen = !0);
  let t = pageBox(W, H4),
    n = ribbon.pushFor(t),
    s = ribbon.fly;
  (s.card = i),
    Object.assign(ribbon.row, {
      pos: i,
      stretch: 0,
    }),
    sheet.layout(),
    layoutSheetReveal(sheetEl, sheetEl.querySelector(".sh-col")),
    (sheet.hero = null),
    (sheet.contentAlpha = 1);
  let r = !1,
    a = ribbon.vert ? easeOpenUpright : easeOpen;
  drive(
    DURATION.open * (ribbon.vert ? 1.4 : 1),
    (o) => {
      let l = a(ramp(o, 0, 0.82));
      (s.e = l),
        (s.rect = rectToClip(t)),
        ribbon.setFlyRadius(i, l, t.w, t.h, 22),
        clipSheetTo(l < 1 ? lerpRect(ribbon.cardRect(i), t, l) : null),
        (s.white = 0.8 * smooth(ramp(o, 0.04, 0.26)) + 0.2 * smooth(ramp(o, 0.34, 0.2))),
        (s.wob = REDUCED ? 0 : Math.sin(Math.PI * l) * 0.8),
        (s.dim = smooth(ramp(o, 0.04, 0.36))),
        (s.push = n * a(ramp(o, 0.03, 0.82))),
        (s.dolly = a(ramp(o, 0.02, 0.86))),
        (ribbon.row.on = l),
        (sheet.wob = REDUCED ? 0 : wobble(ramp(o, 0.78, 0.22)) * 0.6),
        !r &&
          o > (ribbon.vert ? REVEAL.upOpen : REVEAL.open) &&
          ((r = !0),
          sheetEl.classList.add("in"),
          playSheetReveal(sheetEl, sheetEl.querySelector(".sh-col")),
          revealPageContent(sheet),
          inkSheets || showSheetButtons(sheetEl, [0.32, 0.44, 0.5]));
    },
    () => {
      clipSheetTo(null),
        (sheet.hero = null),
        (sheet.wob = 0),
        sheetEl.querySelector(".sh-close").focus({
          preventScroll: !0,
        });
    },
    0.55,
  );
}
var REVEAL = {
  step: 55,
  lead: 110,
  pace: 0.8,
  open: 0.62,
  turn: 0.42,
  upOpen: 0.45,
  upTurn: 0.28,
  works: 0.06,
};
function revealPageContent(i) {
  if (!i.stacked) return i.scrollIn();
  let e = i.project;
  gsap.delayedCall(REVEAL.works, () => void (i.project === e && i.scrollIn()));
}
var ribbonGap = {
  gap: 14,
};
function layoutRibbon() {
  let i = pageBox(W, H4);
  (ribbonGap.gap = Math.min(14, Math.max(4, i.x * 0.4))),
    Object.assign(ribbon.row, {
      pitch: ((i.w + ribbonGap.gap) / W) * 2,
      box: [i.w, i.h],
      radPx: 22,
      peekPx: ribbonGap.gap * 0.12,
    });
}
var neighbourPageRect = (i) => {
  let e = pageBox(W, H4);
  return {
    x: e.x + (ribbon.rowDx(i) * W) / 2,
    y: e.y,
    w: e.w,
    h: e.h,
  };
};
function turnPage(i, e = 0, t = 0) {
  if (isDriving() || state !== "sheet" || isTurning()) return;
  markStop("turn"), (swipe.on = swipe.back = !1), (swipe.px = swipe.to = swipe.v = swipe.bow = 0);
  let n = takeOverEdgeStretch();
  e === 0 && !n ? (bow.x = bow.v = 0) : ((bow.x *= -i), (bow.v *= -i));
  let s = ribbon.fly,
    r = ribbon.row,
    a = s.card,
    o = (a + i + PROJECTS.length) % PROJECTS.length,
    l = PROJECTS[o],
    c = ribbon.sc.current,
    h = c - i * ribbon.pitch,
    u = sheet,
    f = sheetEl,
    d = sheet2,
    m = sheetSpareEl;
  (s.card = o),
    (r.pos = a),
    soundtrack.wind(i),
    (ribbon.forceSpeed = 0),
    setState("sheet", l.slug),
    forcePictures(l.takes.map((R) => R.src)),
    d.load(l),
    usePrintOrLive(m, l);
  for (let R of [".sh-col", ".sh-close", ".sh-ring", ".sh-nav", ".sh-play"]) clearTextReveal(m.querySelector(R));
  (m.hidden = !1), m.classList.add("in"), (m.style.translate = ""), d.layout();
  let g = m.querySelector(".sh-col");
  layoutSheetReveal(m, g, [0.25, 0.35, 0.4]),
    inkSheets ||
      (gsap.set(g, {
        opacity: 0,
      }),
      gsap.set(m.querySelector(".sh-close"), {
        scale: 0,
      }),
      gsap.set(m.querySelector(".sh-ring"), {
        opacity: 0,
      }),
      gsap.set(m.querySelectorAll(".sh-nav button, .sh-play"), {
        opacity: 0,
      })),
    (d.heroIndex = 0),
    (d.hero = null),
    (d.contentAlpha = 1),
    inkSheets || hideSheetButtons(f),
    (u.hero = null);
  let p = activeFilm(),
    v = p ? films.find((R) => !R.on) : void 0;
  p && leaveFilm(p), v && startFilm(v, d, m, l, !1), (pageTurning = !0);
  let _ = !1,
    T = !1,
    y = NEIGHBOUR_FLIGHT.dur * durationScale * (REDUCED ? 0.45 : 1),
    b = {
      m: e,
      v: t,
    },
    w = 0,
    M = !1,
    x = !1,
    E = Math.max(0, bow.x);
  drive(
    NEIGHBOUR_FLIGHT.dur,
    (R) => {
      let I = Math.max((R - w) * y, 1e-4);
      if (((w = R), REDUCED)) b.m = easeInOut(R);
      else {
        let B = Math.ceil(I * 120);
        for (let H = 0; H < B; H++)
          (b.v +=
            (NEIGHBOUR_FLIGHT.w * NEIGHBOUR_FLIGHT.w * (1 - b.m) - 2 * NEIGHBOUR_FLIGHT.z * NEIGHBOUR_FLIGHT.w * b.v) *
            (I / B)),
            (b.m += b.v * (I / B));
      }
      R >= 1 && (b.m = 1);
      let L = b.m;
      (r.pos = a + i * L), (ribbon.sc.current = ribbon.sc.target = mix(c, h, L));
      let D = Math.max(NEIGHBOUR_FLIGHT.bow * b.v, E * (1 - smooth(clamp01((L - e) / (0.6 * (1 - e))))));
      L >= 1 && (M = !0),
        M && !x && bow.x < 0 && bow.v >= 0 && (x = !0),
        (r.stretch =
          -i *
          (x
            ? stepBow(0, I, EDGE_STRETCH_SPRING.z, EDGE_STRETCH_SPRING.w)
            : stepBow(clamp(D, -0.6, 1.4), I, mix(BOW_SPRING.land, BOW_SPRING.z, clamp01(Math.abs(b.v) / 2)))));
      let F = bowedClipRect(neighbourPageRect(-i * L), r.stretch),
        N = bowedClipRect(neighbourPageRect(i * (1 - L)), r.stretch);
      (u.clip = F),
        (d.clip = N),
        clipInkTo(f, F, 22),
        clipInkTo(m, N, 22),
        !T && R > (d.stacked ? REVEAL.upTurn : 0.3) && ((T = !0), revealPageContent(d)),
        !_ &&
          R > (d.stacked ? REVEAL.upTurn : REVEAL.turn) &&
          ((_ = !0), playSheetReveal(m, g), inkSheets || showSheetButtons(m, [0.25, 0.35, 0.4], !v));
    },
    () => {
      (r.pos = o),
        (ribbon.forceSpeed = null),
        (u.clip = null),
        clipInkTo(f, null),
        (f.hidden = !0),
        f.classList.remove("in");
      for (let R of [".sh-col", ".sh-close", ".sh-ring", ".sh-nav", ".sh-play"]) clearTextReveal(f.querySelector(R));
      (d.hero = null),
        (sheet = d),
        (sheetEl = m),
        (sheet2 = u),
        (sheetSpareEl = f),
        (pageTurning = !1),
        (edgeStretch.on = !0),
        (edgeStretch.dir = i),
        stepEdgeStretch(0);
      for (let R of films) R.on && R.leaving && endFilm(R);
      wakePictureLoader(),
        sheetEl.querySelector(".sh-close").focus({
          preventScroll: !0,
        });
    },
    0.6,
  );
}
function closeProject(i) {
  if (isDriving() || state !== "sheet") return;
  markStop("close");
  let e = ribbon.fly.card,
    t = ribbon.fly,
    n = slotOfSheet(sheetEl);
  n
    ? n.un.go(BUTTONS.out * 1e3)
    : (fadeOutText(sheetEl.querySelector(".sh-col"), BUTTONS.out * 1e3), hideSheetButtons(sheetEl));
  let s = pageBox(W, H4),
    r = t.push;
  sheet.pickHero();
  let a = activeFilm();
  a && leaveFilm(a),
    setState("featured"),
    soundtrack.close(),
    (ribbon.shared.uClose.value = 1),
    drive(
      DURATION.close * (ribbon.vert ? 1.3 : 1),
      (o) => {
        let l = 1 - smooth(ramp(o, 0, 0.22));
        (sheet.contentAlpha = l),
          (sheet.hero = {
            rect: sheet.heroSlot(),
            alpha: l,
          });
        let c = 1 - easeClose(ramp(o, 0.06, 0.86));
        (t.e = c), (t.rect = rectToClip(s)), ribbon.setFlyRadius(e, c, s.w, s.h, 22);
        let h = lerpRect(ribbon.cardRect(e), s, c);
        clipSheetTo(h),
          a && ((a.page = h), (a.a = l)),
          (t.white = 1 - smooth(ramp(o, 0.03, 0.34))),
          (t.wob = REDUCED ? 0 : Math.sin(Math.PI * c) * 0.8),
          (t.dim = 1 - smooth(ramp(o, 0.3, 0.6)));
        let u = 1 - easeClose(ramp(o, 0.1, 0.88));
        (t.push = r * u), (t.dolly = u), (ribbon.row.on = c);
      },
      () => {
        (t.card = -1),
          (ribbon.shared.uClose.value = 0),
          (t.e = t.white = t.wob = t.dim = t.push = t.dolly = t.peekL = t.peekR = t.squeeze = 0),
          (ribbon.row.on = 0),
          endEdgeStretch(),
          ribbon.setFlyRadius(e, 0, 1, 1, 0),
          clipSheetTo(null),
          (sheet.hero = null),
          a && endFilm(a),
          (pageOpen = !1),
          wakePictureLoader(),
          (sheetEl.hidden = !0);
        for (let o of [".sh-col", ".sh-close", ".sh-ring", ".sh-nav", ".sh-play"])
          clearTextReveal(sheetEl.querySelector(o));
        n?.un.clear(), (ribbon.input = !0), i?.();
      },
      0.45,
    );
}
var viewDiagonal = () => Math.hypot(W, H4);
function setFullPortal(i) {
  let e = easeOutExpo(ramp(i, 0, 0.12)),
    t = easeOpen(ramp(i, 0.06, 0.9));
  (compositorState.r = Math.min(W, H4) * 0.075 * e + viewDiagonal() * 1.15 * t),
    (compositorState.mass = 1.12 * (1 - smooth(ramp(i, 0.14, 0.3)))),
    (compositorState.spin = 3.4 * Math.sin(Math.PI * smooth(ramp(i, 0, 0.95)))),
    (compositorState.blob = mix(0.3, 0.06, smooth(ramp(i, 0.08, 0.7)))),
    (compositorState.glow = smooth(ramp(i, 0, 0.12)) * (1 - smooth(ramp(i, 0.76, 0.22)))),
    (compositorState.zoom = mix(0.5, 1, easeOutCubic(ramp(i, 0.04, 0.4)))),
    (compositorState.shade = mix(Math.min(W, H4) * 0.12, 0, smooth(ramp(i, 0.1, 0.35)))),
    (compositorState.ripple = 1.6 * Math.sin(Math.PI * smooth(ramp(i, 0.02, 0.9))));
}
function openFullList() {
  if (isDriving()) return;
  if (state === "newsletter" || state === "profile") return closeRing(() => openFullList());
  if (state === "sheet") return closeProject(() => openFullList());
  if (state !== "featured") return;
  setState("full"),
    soundtrack.portal(DURATION.fullIn, !0, "full"),
    (ribbon.input = !1),
    (listOpen = !0),
    (list.open = 0);
  let i = rectCentre(ribbon.cardRect(ribbon.active));
  Object.assign(compositorState, makePortalState(), {
    on: 1,
    a: 0,
    b: 1,
    c: i,
    chroma: 0.08,
  }),
    drive(
      DURATION.fullIn,
      (e) => {
        let t = e * e * (3 - 2 * e),
          n = 0.55 * (1 - Math.pow(1 - e, 1.7)) + 0.45 * t;
        setFullPortal(n),
          (list.open = ramp(n, 0.26, 0.74)),
          list.open > 0.35 && !list.el.classList.contains("on") && list.setInteractive(!0);
      },
      () => {
        (compositorState.on = 0),
          (compositorState.a = 1),
          (ribbonLive = !1),
          list.setInteractive(!0),
          list.el.querySelector(".full-name")?.focus({
            preventScroll: !0,
          });
      },
      0.9,
    );
}
function closeFullList(i, e, t, n) {
  isDriving() ||
    state !== "full" ||
    (i >= 0 && ribbon.centreOn(i, !0),
    (ribbonLive = !0),
    list.setInteractive(!1),
    setState("featured"),
    soundtrack.portal(DURATION.full, !1, "full"),
    Object.assign(compositorState, makePortalState(), {
      on: 1,
      a: 1,
      b: 0,
      c: [e, t],
      chroma: 0.08,
    }),
    drive(
      DURATION.full,
      setFullPortal,
      () => {
        (compositorState.on = 0), (compositorState.a = 0), (listOpen = !1), (ribbon.input = !0), n?.();
      },
      0.9,
      "fromFull",
    ));
}
var ringEl = queryOne("#ring"),
  ringPanes = {
    newsletter: queryOne("#pane-news"),
    profile: queryOne("#pane-profile"),
  },
  emailInput = queryOne("#nl-email"),
  blurEmail = () => void (document.activeElement === emailInput && emailInput.blur());
window.addEventListener("pointerdown", (i) => void (!i.target.closest?.(".nl-field, .nl-go") && blurEmail()), {
  capture: !0,
  passive: !0,
});
var ringGeometryCache = {
  w: 0,
  h: 0,
  g: {
    c: [0, 0],
    rout: 0,
    rin: 0,
  },
};
function ringGeometry2() {
  if (ringGeometryCache.w === W && ringGeometryCache.h === H4) return ringGeometryCache.g;
  let i = Math.min(H4 * 0.47, W * (W < 700 ? (H4 > W ? 0.54 : 0.48) : 0.44));
  return (
    Object.assign(ringGeometryCache, {
      w: W,
      h: H4,
      g: {
        c: [W / 2, H4 * 0.5],
        rout: i,
        rin: i * (W < 700 ? 0.84 : 0.82),
      },
    }),
    ringGeometryCache.g
  );
}
var RING_REST = {
    mass: 0.58,
    spin: 0.9,
    wave: 0.6,
    blob: 0.045,
  },
  ringBreath = (i) => 0.018 * Math.sin(i * 1.1) + 0.008 * Math.sin(i * 2.7 + 1),
  paneBox = {
    x: 0,
    y: 0,
    w: 0,
    h: 0,
  };
function fitPane(i) {
  let e = ringPanes[i];
  if (e.hidden) return;
  let t = ringGeometry2().rin * (1 - RING_REST.blob * 1.7 - 0.06),
    n = 1,
    s = e.getBoundingClientRect();
  for (let r = 0; r < 6; r++) {
    e.style.setProperty("--fit", n.toFixed(3)), (s = e.getBoundingClientRect());
    let a = Math.hypot(s.width / 2, s.height / 2);
    if (a <= t) break;
    n = Math.max(0.33, n * (t / a) * 0.97);
  }
  Object.assign(paneBox, {
    x: s.left - 30,
    y: s.top - 30,
    w: s.width + 60,
    h: s.height + 60,
  });
}
function showRingPane(i, e = 0) {
  ringEl.hidden = !1;
  for (let t of Object.keys(ringPanes))
    (ringPanes[t].hidden = t !== i), ringPanes[t].setAttribute("aria-hidden", String(t !== i));
  if ((fitPane(i), inkSheets && i === "newsletter")) {
    let t = getComputedStyle(newsletterField);
    (dashStyle.lw = parseFloat(t.paddingTop) || 1.5),
      (dashStyle.glow = parseFloat(t.getPropertyValue("--ring-glow")) || 1);
  }
  inkSheets
    ? (uiReveal.lay(ringPanes[i], 75, 0, 1, !0), uiReveal.play(e / 1e3), uiInk.later(ringEl))
    : playTextReveal(ringPanes[i], e, 75);
}
function openRing(i) {
  if (isDriving()) return;
  if (state === "full") return closeFullList(-1, W / 2, H4 / 2, () => openRing(i));
  if (state === "sheet") return closeProject(() => openRing(i));
  if (state === "newsletter" || state === "profile") return swapRingPane(i);
  setState(i),
    soundtrack.portal(DURATION.ring, !0, i === "profile" ? "pink" : "cold"),
    (ribbon.input = !1),
    (ribbon.drag = null);
  let e = ribbon.active;
  ribbon.centreOn(e),
    Object.assign(compositorState, makePortalState(), {
      on: 1,
      a: 0,
      b: 2,
      tint: i === "profile" ? PORTAL_TINTS.pink : PORTAL_TINTS.cold,
      iris: i === "profile" ? 0.25 : 0.7,
      voidFade: 0,
      reach: 1.1,
    }),
    markStop("ring");
  let t = !1;
  drive(
    DURATION.ring,
    (n) => {
      let s = ringGeometry2(),
        r = rectCentre(ribbon.cardRect(e)),
        a = easeOpen(ramp(n, 0.03, 0.5));
      compositorState.c = [mix(r[0], s.c[0], a), mix(r[1], s.c[1], a)];
      let o = easeOutExpo(ramp(n, 0, 0.1)) * Math.min(W, H4) * 0.06,
        l = easeOpen(ramp(n, 0.06, 0.62));
      (compositorState.r =
        mix(o, s.rin, l) *
        (1 + 0.022 * Math.sin(Math.PI * smooth(ramp(n, 0.42, 0.58))) + ringBreath(now) * smooth(ramp(n, 0.5, 0.5)))),
        (compositorState.mass = mix(1.15, RING_REST.mass, smooth(ramp(n, 0.2, 0.45)))),
        (compositorState.spin = RING_REST.spin + 3.2 * Math.sin(Math.PI * smooth(ramp(n, 0, 0.85)))),
        (compositorState.wave = RING_REST.wave * smooth(ramp(n, 0.5, 0.5))),
        (compositorState.ripple = 1 + 1.6 * (1 - smooth(ramp(n, 0.25, 0.75))) * smooth(ramp(n, 0, 0.15))),
        (compositorState.blob = mix(0.32, RING_REST.blob, smooth(ramp(n, 0.1, 0.65)))),
        (compositorState.glow = smooth(ramp(n, 0, 0.14)) * (1 + 0.8 * Math.sin(Math.PI * ramp(n, 0.55, 0.35)))),
        (compositorState.voidFade = smooth(ramp(n, 0.2, 0.4))),
        (compositorState.warp = 0.03 + 0.55 * (1 - smooth(ramp(n, 0.15, 0.85)))),
        !t && n > 0.3 && ((t = !0), showRingPane(i));
    },
    () => focusRingPane(i),
    0.8,
  );
}
function focusRingPane(i) {
  ringPanes[i].querySelector("input, a, button")?.focus({
    preventScroll: !0,
  });
}
var pendingRingPane = null,
  ringJustClosed = !1;
function swapRingPane(i) {
  if (isDriving() || state === i) return;
  let e = state;
  soundtrack.swap(i === "profile" ? "pink" : "cold");
  let t = [...compositorState.tint],
    n = i === "profile" ? PORTAL_TINTS.pink : PORTAL_TINTS.cold,
    s = compositorState.iris,
    r = i === "profile" ? 0.25 : 0.7;
  setState(i), inkSheets ? uiReveal.go(260) : fadeOutText(ringPanes[e], 260);
  let a = !1;
  drive(
    DURATION.swap,
    (o) => {
      let l = ringGeometry2(),
        c = smooth(ramp(o, 0.08, 0.35));
      (compositorState.tint = [0, 1, 2].map((h) => mix(t[h], n[h], c))),
        (compositorState.iris = mix(s, r, c)),
        (compositorState.warp = 0.03 + 0.3 * Math.sin(Math.PI * smooth(ramp(o, 0, 0.9)))),
        (compositorState.spin = RING_REST.spin + 2.6 * Math.sin(Math.PI * smooth(o))),
        (compositorState.ripple = 1 + Math.sin(Math.PI * smooth(o))),
        (compositorState.glow = 1 + 1.1 * Math.sin(Math.PI * smooth(ramp(o, 0.08, 0.64)))),
        (compositorState.r =
          l.rin *
          (1 -
            0.06 * Math.sin(Math.PI * smooth(ramp(o, 0, 0.5))) +
            0.02 * Math.sin(Math.PI * smooth(ramp(o, 0.42, 0.58))) +
            ringBreath(now))),
        !a && o > 0.35 && ((a = !0), clearTextReveal(ringPanes[e]), (ringPanes[e].hidden = !0), (pendingRingPane = i));
    },
    () => {
      (compositorState.glow = 1), (compositorState.spin = RING_REST.spin), focusRingPane(i);
    },
    0.6,
  );
}
function closeRing(i) {
  if (isDriving() || (state !== "newsletter" && state !== "profile")) return;
  let e = state;
  blurEmail(),
    inkSheets ? uiReveal.go(260) : fadeOutText(ringPanes[e], 260),
    setState("featured"),
    soundtrack.portal(DURATION.unring, !1, e === "profile" ? "pink" : "cold");
  let t = {
      r: compositorState.r,
      c: [...compositorState.c],
      spin: compositorState.spin,
      blob: compositorState.blob,
    },
    n = ribbon.active;
  drive(
    DURATION.unring,
    (s) => {
      let r = rectCentre(ribbon.cardRect(n)),
        a = easeOpen(ramp(s, 0.04, 0.62));
      (compositorState.r = t.r * (1 - a)),
        (compositorState.c = [mix(t.c[0], r[0], smooth(a)), mix(t.c[1], r[1], smooth(a))]),
        (compositorState.spin = t.spin + 4.5 * Math.pow(ramp(s, 0, 0.7), 2) * (1 - smooth(ramp(s, 0.68, 0.32)))),
        (compositorState.wave = RING_REST.wave * (1 - smooth(ramp(s, 0, 0.4)))),
        (compositorState.ripple = (1 + 1.2 * Math.sin(Math.PI * ramp(s, 0, 0.5))) * (1 - smooth(ramp(s, 0.55, 0.35)))),
        (compositorState.mass = (RING_REST.mass + 0.3 * a) * (1 - smooth(ramp(s, 0.55, 0.35)))),
        (compositorState.blob = t.blob + 0.22 * Math.sin(Math.PI * ramp(s, 0.1, 0.6))),
        (compositorState.glow =
          (1 + 1.3 * Math.exp(-Math.pow((s - 0.46) / 0.07, 2))) * (1 - smooth(ramp(s, 0.5, 0.3)))),
        (compositorState.voidFade = 1 - smooth(ramp(s, 0, 0.3)));
    },
    () => {
      (compositorState.on = 0), (ringEl.hidden = !0);
      for (let s of Object.values(ringPanes)) clearTextReveal(s);
      (ringJustClosed = !0), (ribbon.input = !0), i?.();
    },
    0.7,
    "unring",
  );
}
function closeAnything(i) {
  state === "sheet"
    ? closeProject(i)
    : state === "full"
      ? closeFullList(-1, W / 2, H4 / 2, i)
      : state === "newsletter" || state === "profile"
        ? closeRing(i)
        : i?.();
}
window.addEventListener("hashchange", () => {
  let i = location.hash.slice(1),
    e = PROJECTS.findIndex((n) => n.slug === i),
    t = () => {
      i === "full"
        ? openFullList()
        : i === "newsletter" || i === "profile"
          ? openRing(i)
          : e >= 0 && (ribbon.centreOn(e, !0), openProject(e));
    };
  afterDrive(() => (state === "featured" ? t() : closeAnything(t)))();
});
navButtons.logo.addEventListener(
  "click",
  afterDrive(() => closeAnything()),
);
navButtons.profile.addEventListener(
  "click",
  afterDrive(() => (state === "profile" ? closeRing() : openRing("profile"))),
);
navButtons.news.addEventListener(
  "click",
  afterDrive(() => (state === "newsletter" ? closeRing() : openRing("newsletter"))),
);
navButtons.full.addEventListener(
  "click",
  afterDrive(() => state !== "full" && openFullList()),
);
navButtons.featured.addEventListener(
  "click",
  afterDrive(() => {
    state === "full"
      ? closeFullList(-1, W / 2, H4 / 2)
      : (state === "newsletter" || state === "profile") && closeRing();
  }),
);
setFlipLabel(navButtons.logo, "VLADYONE");
syncNavLabels();
for (let i of langButtons)
  i.addEventListener(
    "click",
    afterDrive(() => switchLanguage(i.dataset.lang, i)),
  );
langSwitch.addEventListener(
  "click",
  afterDrive(() => {
    let i = TONGUES.filter((e) => e.ready);
    switchLanguage(i[(i.findIndex((e) => e.id === language) + 1) % i.length].id, langSwitch);
  }),
);
markActiveLang();
for (let i of [sheetEl, sheetSpareEl])
  i.querySelector(".sh-close").addEventListener(
    "click",
    afterDrive(() => closeProject()),
  ),
    i.querySelector(".sh-prev").addEventListener(
      "click",
      afterDrive(() => turnPage(-1)),
    ),
    i.querySelector(".sh-next").addEventListener(
      "click",
      afterDrive(() => turnPage(1)),
    ),
    i.querySelector(".sh-play").addEventListener("click", () => openFilm());
var filmUiEl = queryOne("#film-ui"),
  filmCloseButton = filmUiEl.querySelector("button"),
  hasCloseTag = !inkSheets && !window.matchMedia("(hover: none), (pointer: coarse)").matches;
filmUiEl.classList.toggle("tagged", hasCloseTag);
var reels = new Map(),
  reelState = {
    up: "",
    a: 0,
  };
function loadReel(i) {
  let e = reels.get(i);
  if (e) return e;
  let t = new Image();
  (t.decoding = "async"), (t.src = i);
  let n = {
    img: t,
    ready: !1,
    tex: null,
  };
  return (
    reels.set(i, n),
    t.decode().then(
      () => void (n.ready = !0),
      () => {},
    ),
    n
  );
}
function uploadReel(i) {
  if (i.tex) return !0;
  if (!i.ready) return !1;
  let e = new THREE.Texture(i.img);
  return (
    (e.colorSpace = THREE.NoColorSpace),
    (e.generateMipmaps = !1),
    (e.minFilter = THREE.LinearFilter),
    (e.needsUpdate = !0),
    renderer.initTexture(e),
    (i.tex = e),
    !0
  );
}
function showReel(i) {
  if (reelState.up === i) return !0;
  let e = loadReel(i);
  return uploadReel(e) ? (press.reel(e.tex), reelState.up || (reelState.a = 0), (reelState.up = i), !0) : !1;
}
var FILM_BOX = {
    work: 3,
    rad: 22,
    edge: 8,
  },
  MORPH_SPAN = {
    morph: [0.5, 1.4],
  },
  FILM_FADE = {
    out: 0.3,
    in: 0.5,
  },
  FILM_BAR = {
    h: 44,
    max: 520,
    gap: 12,
  },
  EMPTY_RECT = {
    x: 0,
    y: 0,
    w: 0,
    h: 0,
  },
  films = [0, 1].map((i) => ({
    i: i,
    video: queryOne(i ? "#film-video2" : "#film-video"),
    on: !1,
    going: !1,
    leaving: !1,
    came: !1,
    e: 0,
    hides: 0,
    shown: 0,
    a: 1,
    fade: 1,
    light: 1,
    tex: null,
    pump: !1,
    mark: 0,
    vt: 0,
    still: 0,
    va: 16 / 9,
    keepAt: EMPTY_RECT,
    sh: null,
    el: null,
    reel: "",
    page: null,
    primed: "",
  })),
  filmUi = {
    ui: EMPTY_RECT,
    on: !1,
    at: "",
    bar: EMPTY_RECT,
    track: EMPTY_RECT,
    va: 0,
    parts: [EMPTY_RECT, EMPTY_RECT, EMPTY_RECT, EMPTY_RECT, EMPTY_RECT],
  },
  filmBar = {
    bar: filmUiEl.querySelector(".fv-bar"),
    play: filmUiEl.querySelector(".fv-play"),
    sound: filmUiEl.querySelector(".fv-sound"),
    land: filmUiEl.querySelector(".fv-land"),
    track: filmUiEl.querySelector(".fv-track"),
    time: filmUiEl.querySelector(".fv-time"),
    dur: filmUiEl.querySelector(".fv-dur"),
    of: null,
    a: 0,
    t: 0,
    shown: !1,
    through: !1,
    over: !1,
    run: null,
    grow: 0,
    sec: -1,
    jelly: {
      s: 0,
      v: 0,
      rate: 0,
      push: 0,
    },
  },
  BAR_JELLY = {
    k: 0.06,
    max: 0.16,
    reach: 0.3,
    stiff: 300,
    damp: 13,
  },
  activeFilm = () => films.find((i) => i.on && i.sh === sheet && !i.leaving) ?? null,
  anyFilm = () => films.some((i) => i.on),
  PAGE_PARTS = [".sh-col", ".sh-nav", ".sh-play", ".sh-ring"],
  elementRect = (i, e = 0) => {
    let t = i.getBoundingClientRect();
    return {
      x: t.left - e,
      y: t.top - e,
      w: t.width + 2 * e,
      h: t.height + 2 * e,
    };
  },
  FIT_TOLERANCE = 1.12;
function filmBoxIn(i, e) {
  let t = FILM_BOX.edge,
    n = Math.max(1, i.w - 2 * t);
  if (!sheet.stacked) {
    let c = Math.max(1, i.h - 3 * t - FILM_BAR.h);
    if ((!COARSE && n > c) || Math.abs(Math.log((e * c) / n)) < Math.log(FIT_TOLERANCE))
      return {
        x: i.x + t,
        y: i.y + t,
        w: n,
        h: c,
        bar: "foot",
      };
  }
  let s = Math.max(1, i.h - 2 * t),
    r = Math.min(n, s * e),
    a = r / e,
    o = s - a >= 2 * (FILM_BAR.h + FILM_BAR.gap),
    l = o ? (FILM_BAR.h + FILM_BAR.gap) / 2 : 0;
  return {
    x: i.x + t + (n - r) / 2,
    y: i.y + t + (s - a) / 2 - l,
    w: r,
    h: a,
    bar: o ? "under" : "over",
  };
}
var EMPTY_BAR_BOX = {
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    a: 0,
  },
  landscape = {
    on: !1,
    phase: null,
    k: 0,
    a: 0,
    t: 0,
    g: 0,
    v: 0,
    lay: 0,
    held: !1,
    wide: !1,
    want: null,
    flow: 0,
    mid: {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
    },
    strip: !1,
    B0: EMPTY_BAR_BOX,
    B1: EMPTY_BAR_BOX,
    ends: [0, 0, 1],
  },
  TURN_TUNING = {
    turn: 1.6,
    lay: 0.6,
    edge: 12,
    small: 0.82,
    lift: 18,
    in: 8,
    on: {
      small: [0, 0.2],
      lead: [0.06, 0.46],
      tail: [0.18, 0.46],
      down: [0.56, 0.3],
    },
    off: {
      small: [0, 0.2],
      lead: [0.2, 0.42],
      tail: [0.3, 0.4],
      down: [0.56, 0.3],
    },
    bare: {
      time: 0.75,
    },
  },
  STRIP_PINCH = {
    pinch: 0.25,
  },
  TURN_SPRING = {
    spin: {
      w: 6.8,
      z: 0.92,
    },
    size: {
      w: 6.6,
      z: 0.62,
      lag: 0.07,
    },
    stretch: [0.07, 0.05],
    lag: 0.08,
    round: 16,
    settle: 0.85,
    curl: 1.15,
  },
  STRIP_CURL = {
    r: 90,
    share: 0.24,
    when: [0.04, 0.78],
    ripple: 0.35,
  };
function pointOnCurl(i, e, t, n) {
  if (i < 0) return [e + n - i, t];
  let s = (Math.PI / 2) * n;
  if (i < s) {
    let r = Math.PI / 2 + i / Math.max(n, 0.001);
    return [e + n + n * Math.cos(r), t - n + n * Math.sin(r)];
  }
  return [e, t - n - (i - s)];
}
function dampedStep(i, e, t) {
  if (i <= 0) return 0;
  let n = e * Math.sqrt(1 - t * t);
  return 1 - Math.exp(-t * e * i) * (Math.cos(n * i) + ((t * e) / n) * Math.sin(n * i));
}
var MID_SPRING = {
    mid: {
      w: 12,
      z: 0.68,
      most: 38,
      share: 0.14,
    },
  },
  isTurning = () => landscape.on || landscape.phase !== null,
  isPhoneLandscape = () => inkSheets && W > H4 && Math.min(W, H4) < 600,
  isTurnedPortrait = () => landscape.on && H4 > W,
  landscapeFrame = () =>
    H4 > W
      ? {
          x: W / 2 - H4 / 2,
          y: H4 / 2 - W / 2,
          w: H4,
          h: W,
        }
      : {
          x: 0,
          y: 0,
          w: W,
          h: H4,
        };
function landscapeBarRect() {
  let i = landscapeFrame(),
    e = TURN_TUNING.edge;
  return {
    x: i.x + e,
    y: i.y + i.h - e - FILM_BAR.h,
    w: i.w - 2 * e,
    h: FILM_BAR.h,
  };
}
function fitRectToScreen(i, e, t) {
  let [n, s] = [i.x + i.w / 2, i.y + i.h / 2],
    [r, a] = [Math.abs(Math.cos(e)), Math.abs(Math.sin(e))],
    o = (i.w / 2) * r + (i.h / 2) * a,
    l = (i.w / 2) * a + (i.h / 2) * r,
    c = clamp(Math.min((Math.min(n, W - n) - t) / Math.max(o, 1), (Math.min(s, H4 - s) - t) / Math.max(l, 1)), 0.2, 1);
  return c >= 1
    ? i
    : {
        x: n - (i.w * c) / 2,
        y: s - (i.h * c) / 2,
        w: i.w * c,
        h: i.h * c,
      };
}
function blendRects(i, e, t, n) {
  let s = clamp01(t),
    r = mix(i.x + i.w / 2, e.x + e.w / 2, s),
    a = mix(i.y + i.h / 2, e.y + e.h / 2, s),
    o = Math.exp(mix(Math.log(Math.max(i.w, 1)), Math.log(e.w), t)) * (1 + TURN_SPRING.stretch[0] * n),
    l = Math.exp(mix(Math.log(Math.max(i.h, 1)), Math.log(e.h), t)) * (1 - TURN_SPRING.stretch[1] * n);
  return {
    x: r - o / 2,
    y: a - l / 2,
    w: o,
    h: l,
  };
}
var rectToBox = (i, e) => ({
    x: i.x + i.w / 2,
    y: i.y + i.h / 2,
    w: e ? i.h : i.w,
    h: e ? i.w : i.h,
    a: e ? Math.PI / 2 : 0,
  }),
  boxEnds = (i) => {
    let [e, t] = [(Math.cos(i.a) * i.w) / 2, (Math.sin(i.a) * i.w) / 2];
    return [i.x - e, i.y - t, i.x + e, i.y + t];
  };
function rayToScreenEdge(i, e, t, n) {
  let s = [t > 1e-6 ? (W - i) / t : t < -1e-6 ? -i / t : 1 / 0, n > 1e-6 ? (H4 - e) / n : n < -1e-6 ? -e / n : 1 / 0];
  return Math.max(0, Math.min(s[0], s[1]));
}
function stepStripMid(i, e, t) {
  let { w: n, z: s } = MID_SPRING.mid,
    r = landscape.mid,
    a = Math.max(1, Math.ceil(i * 240));
  for (let o = 0; o < a; o++)
    (r.vx += (n * n * (e - r.x) - 2 * s * n * r.vx) * (i / a)),
      (r.vy += (n * n * (t - r.y) - 2 * s * n * r.vy) * (i / a)),
      (r.x += r.vx * (i / a)),
      (r.y += r.vy * (i / a));
}
var toLandscapePoint = (i, e) => [W / 2 - (e - H4 / 2), H4 / 2 + (i - W / 2)];
function syncTurnButton() {
  filmBar.land.classList.toggle("off", landscape.on),
    setAttr(filmBar.land, "aria-label", textFor(landscape.on ? "smallScreen" : "fullScreen"));
}
function resetTurn() {
  Object.assign(landscape, {
    on: !1,
    phase: null,
    k: 0,
    a: 0,
    g: 0,
    v: 0,
    t: 0,
    lay: 0,
    held: !1,
    want: null,
    flow: 0,
    strip: !1,
  }),
    press.strip(null, EMPTY_RECT, 0, 0, landscape.ends, 0, 0, 0, 0),
    filmUiEl.classList.remove("land"),
    filmBar.bar.classList.remove("turned"),
    syncTurnButton();
}
function growRect2(i, e) {
  let t = i.h > i.w,
    n = t ? i.w : i.h,
    s = (t ? i.h : i.w) * Math.min(1, e);
  return s < n * 0.5
    ? EMPTY_RECT
    : t
      ? {
          x: i.x,
          y: i.y,
          w: i.w,
          h: s,
        }
      : {
          x: i.x,
          y: i.y,
          w: s,
          h: i.h,
        };
}
var stripInk = {
  canvas: document.createElement("canvas"),
  tex: null,
};
function printBarStrip() {
  let i = activeFilm(),
    e = elementRect(filmBar.bar),
    t = elementRect(filmBar.track);
  if (!i || !e.w || !e.h || filmBar.a < 1) return null;
  let n = isTurnedPortrait(),
    s = dprInitial,
    [r, a] = n ? [e.h, e.w] : [e.w, e.h],
    o = n ? [t.y - e.y, e.y + e.h - t.y - t.h, r] : [t.x - e.x, e.x + e.w - t.x - t.w, r],
    l = stripInk.canvas,
    [c, h] = [Math.max(1, Math.round(r * s)), Math.max(1, Math.round(a * s))];
  (l.width !== c || l.height !== h) && (([l.width, l.height] = [c, h]), stripInk.tex?.dispose(), (stripInk.tex = null));
  let u = l.getContext("2d");
  u.setTransform(1, 0, 0, 1, 0, 0),
    u.clearRect(0, 0, c, h),
    n ? u.setTransform(0, -1, 1, 0, -e.y * s, (e.x + e.w) * s) : u.setTransform(1, 0, 0, 1, -e.x * s, -e.y * s),
    u.drawImage(uiInk.canvas, 0, 0);
  let f = Number.isFinite(i.video.duration) && i.video.duration > 0 ? i.video.currentTime / i.video.duration : 0,
    [d, m, g] = [o[0], r - o[1], a / 2];
  u.setTransform(s, 0, 0, s, 0, 0), (u.strokeStyle = u.fillStyle = getComputedStyle(filmBar.bar).color);
  let p = reels.get(i.reel);
  if (p?.ready) drawFilmstrip(u, p.img, d, g, m - d, f);
  else {
    (u.lineWidth = 2), (u.lineCap = "round");
    for (let [v, _] of [
      [0.3, m],
      [1, d + (m - d) * f],
    ])
      (u.globalAlpha = v), u.beginPath(), u.moveTo(d, g), u.lineTo(_, g), u.stroke();
    u.beginPath(), u.arc(d + (m - d) * f, g, 4, 0, Math.PI * 2), u.fill(), (u.globalAlpha = 1);
  }
  return (
    stripInk.tex ||
      ((stripInk.tex = new THREE.CanvasTexture(l)),
      (stripInk.tex.minFilter = stripInk.tex.magFilter = THREE.LinearFilter),
      (stripInk.tex.generateMipmaps = !1),
      (stripInk.tex.colorSpace = THREE.NoColorSpace)),
    (stripInk.tex.needsUpdate = !0),
    o
  );
}
var FILMSTRIP = {
  h: 13,
  r: 6,
  cols: 8,
  rows: 4,
  cw: 96,
  ch: 54,
};
function drawFilmstrip(i, e, t, n, s, r) {
  let a = i.strokeStyle,
    o = 2 * FILMSTRIP.h,
    l = n - FILMSTRIP.h,
    c = Math.max(1, Math.floor(s / (o * (FILMSTRIP.cw / FILMSTRIP.ch)) + 0.5)),
    h = s / c,
    u = FILMSTRIP.cols * FILMSTRIP.rows;
  i.save(), i.beginPath(), i.roundRect(t, l, s, o, FILMSTRIP.r), i.clip();
  for (let d = 0; d < c; d++) {
    let m = Math.min(Math.floor(((d + 0.5) / c) * u), u - 1),
      g = h / o / (FILMSTRIP.cw / FILMSTRIP.ch),
      [p, v] = g < 1 ? [FILMSTRIP.cw * g, FILMSTRIP.ch] : [FILMSTRIP.cw, FILMSTRIP.ch / g];
    i.drawImage(
      e,
      (m % FILMSTRIP.cols) * FILMSTRIP.cw + (FILMSTRIP.cw - p) / 2,
      Math.floor(m / FILMSTRIP.cols) * FILMSTRIP.ch + (FILMSTRIP.ch - v) / 2,
      p,
      v,
      t + d * h,
      l,
      h,
      o,
    );
  }
  (i.fillStyle = "rgba(0, 0, 0, 0.45)"), i.fillRect(t + s * r, l, s * (1 - r), o), (i.fillStyle = "rgba(0, 0, 0, 0.5)");
  for (let d = 1; d < c; d++) i.fillRect(t + d * h - 0.5, l, 1, o);
  i.restore(),
    (i.globalAlpha = 0.3),
    (i.lineWidth = 1),
    (i.strokeStyle = a),
    i.beginPath(),
    i.roundRect(t + 0.5, l + 0.5, s - 1, o - 1, FILMSTRIP.r),
    i.stroke(),
    (i.globalAlpha = 1);
  let f = t + s * r;
  i.beginPath(), i.roundRect(f - 1.5, l - 3, 3, o + 6, 1.5), (i.fillStyle = "#fff"), i.fill(), i.stroke();
}
function setFilmFullscreen(i) {
  let e = activeFilm();
  if (!e) return;
  if (landscape.phase) return void (landscape.want = i === landscape.on ? null : i);
  let t = printBarStrip(),
    n = rectToBox(elementRect(filmBar.bar), isTurnedPortrait());
  Object.assign(landscape, {
    on: i,
    phase: "turn",
    t: 0,
    strip: !!t,
    held: !i && isPhoneLandscape(),
  }),
    t && (landscape.ends = t),
    syncTurnButton(),
    layoutFilmUi(e),
    Object.assign(landscape, {
      B0: n,
      B1: rectToBox(elementRect(filmBar.bar), isTurnedPortrait()),
      mid: {
        x: n.x,
        y: n.y,
        vx: 0,
        vy: 0,
      },
    }),
    t || (filmBar.t = 0);
}
function stepTurn(i) {
  if (!landscape.phase) return;
  if (!activeFilm()) return resetTurn();
  let t = PILL_TIMING.dot + PILL_TIMING.run;
  if (((landscape.t += i), landscape.phase === "turn")) {
    let n = clamp01(landscape.t / (TURN_TUNING.turn * (landscape.strip ? 1 : TURN_TUNING.bare.time))),
      s = (m) => ramp(n, m[0], m[1]),
      { spin: r, size: a, settle: o } = TURN_SPRING,
      l = landscape.t,
      c = 1 - smoothBetween(o, 1, n),
      h = 1 + (dampedStep(l, r.w, r.z) - 1) * c,
      u = 1 + (dampedStep(l - a.lag, a.w, a.z) - 1) * c;
    (landscape.a = landscape.on ? h : 1 - h),
      (landscape.g = landscape.on ? u : 1 - u),
      (landscape.k = clamp01(landscape.g));
    let f = 1 / 240,
      d = (dampedStep(l + f, r.w, r.z) - dampedStep(l - f, r.w, r.z)) / (2 * f);
    if (
      ((landscape.v = H4 > W ? clamp01(d / (0.4 * r.w)) * c : 0),
      (landscape.flow = TURN_SPRING.lag * landscape.v * (landscape.on ? 1 : -1)),
      landscape.strip && landscape.B0.a !== landscape.B1.a)
    ) {
      let m = easeOpenUpright(s(STRIP_CURL.when)),
        g = landscape.on ? m : 1 - m,
        [p, v] = landscape.B0.a === 0 ? [landscape.B0, landscape.B1] : [landscape.B1, landscape.B0],
        _ = Math.min(STRIP_CURL.r, STRIP_CURL.share * Math.min(W, H4)) * Math.sin(Math.PI * g),
        T = mix(p.x - p.w / 2, v.x, smoothBetween(0, 0.3, g)),
        y = mix(p.y, v.y + v.w / 2, smooth(g)),
        b = mix(p.w, v.w, smooth(g)),
        w = mix(p.h, v.h, g),
        M = (Math.PI / 2) * _ + v.w * smooth(g),
        x = pointOnCurl(M - b / 2, T, y, _),
        E = Math.sin(Math.PI * g);
      press.strip(
        stripInk.tex,
        {
          x: 0,
          y: 0,
          w: b,
          h: w,
        },
        0,
        1,
        landscape.ends,
        E * TURN_TUNING.lift,
        0,
        E * STRIP_CURL.ripple * PLAY_MORPH_ARC.ripple,
        M * 0.02,
        0,
        {
          x: T,
          y: y,
          r: _,
          s: M,
          c: x,
          reach: b / 2 + w,
        },
      );
    } else if (landscape.strip) {
      let m = landscape.on ? TURN_TUNING.on : TURN_TUNING.off,
        [g, p, v] = [easeOpenUpright(s(m.lead)), easeOpenUpright(s(m.tail)), s(m.down)],
        _ = easeOpenUpright(s(m.small)) * (1 - easeClose(v)),
        T = 1 - (1 - TURN_TUNING.small) * _,
        [y, b, w, M] = boxEnds(landscape.B0),
        [x, E, R, I] = boxEnds(landscape.B1),
        [L, D, F, N] = [mix(y, x, p), mix(b, E, p), mix(w, R, g), mix(M, I, g)],
        [B, H] = [(L + F) / 2, (D + N) / 2],
        Z = Math.atan2(N - D, F - L),
        C = landscape.ends,
        G = Math.max(Math.hypot(F - L, N - D), C[0] + C[1] + 24) * T,
        $ = mix(landscape.B0.h, landscape.B1.h, (g + p) / 2) * T;
      stepStripMid(i, B, H);
      let [ae, le] = [-Math.sin(Z), Math.cos(Z)],
        He = Math.min(MID_SPRING.mid.most, MID_SPRING.mid.share * G),
        Ye = clamp(
          (landscape.mid.x - B) * ae + (landscape.mid.y - H) * le,
          -Math.min(He, Math.max(0, rayToScreenEdge(B, H, -ae, -le) - $ / 2 - 6)),
          Math.min(He, Math.max(0, rayToScreenEdge(B, H, ae, le) - $ / 2 - 6)),
        ),
        ot = Math.sin(Math.PI * Math.min(1, (g + p) / 2)),
        J = fitRectToScreen(
          {
            x: B - G / 2,
            y: H - $ / 2,
            w: G,
            h: $,
          },
          Z,
          _ * TURN_TUNING.in + ot * PLAY_MORPH_ARC.ripple,
        ),
        Q = (T * J.w) / Math.max(G, 1),
        ge = STRIP_PINCH.pinch * clamp01(Math.abs(g - p) * 3) * (1 - easeClose(v));
      press.strip(
        stripInk.tex,
        J,
        Z,
        1,
        [C[0] * Q, C[1] * Q, C[2] * Q],
        _ * TURN_TUNING.lift,
        (Ye * J.w) / Math.max(G, 1),
        ot * PLAY_MORPH_ARC.ripple,
        g * 7 + p * 4 + v * 5,
        ge,
      );
    }
    return n < 1
      ? void 0
      : landscape.strip
        ? (Object.assign(landscape, {
            phase: null,
            flow: 0,
            v: 0,
            strip: !1,
          }),
          press.strip(null, EMPTY_RECT, 0, 0, landscape.ends, 0, 0, 0, 0),
          (filmBar.t = t),
          applyWantedTurn())
        : void Object.assign(landscape, {
            phase: "lay",
            t: 0,
            lay: 0,
            flow: 0,
            v: 0,
          });
  }
  (landscape.lay = clamp01(landscape.t / TURN_TUNING.lay)),
    !(landscape.lay < 1) && ((landscape.phase = null), (filmBar.t = t), applyWantedTurn());
}
function applyWantedTurn() {
  let i = landscape.want;
  (landscape.want = null), i !== null && i !== landscape.on && setFilmFullscreen(i);
}
function layoutFilmUi(i) {
  (filmUi.at = `${W}x${H4}`), (landscape.wide = isPhoneLandscape());
  let e = sheet.rect,
    t = landscape.on
      ? {
          x: 0,
          y: 0,
          w: W,
          h: H4,
        }
      : e;
  Object.assign(filmUiEl.style, {
    left: `${t.x}px`,
    top: `${t.y}px`,
    width: `${t.w}px`,
    height: `${t.h}px`,
  }),
    filmUiEl.classList.toggle("narrow", sheet.stacked),
    filmUiEl.classList.toggle("land", landscape.on),
    filmBar.bar.classList.toggle("turned", isTurnedPortrait());
  let n = [i.el, sheetEl].map((h) => h?.querySelector(".sh-close")).find((h) => !!h?.offsetWidth);
  n &&
    (i.keepAt = {
      x: n.offsetLeft,
      y: n.offsetTop,
      w: n.offsetWidth,
      h: n.offsetHeight,
    }),
    (filmUi.ui = hasCloseTag ? EMPTY_RECT : elementRect(filmCloseButton, 2));
  let s = filmAspect(i),
    r = filmBoxIn(e, s),
    a = FILM_BOX.edge,
    o = r.bar === "foot" ? e.w - 2 * a : Math.min(FILM_BAR.max, r.bar === "under" ? r.w : r.w - 2 * FILM_BAR.gap),
    l = r.bar === "foot" ? a : r.x - e.x + (r.w - o) / 2,
    c =
      r.bar === "foot"
        ? e.h - a - FILM_BAR.h
        : r.bar === "under"
          ? r.y - e.y + r.h + FILM_BAR.gap
          : r.y - e.y + r.h - FILM_BAR.gap - FILM_BAR.h;
  if (landscape.on) {
    let h = landscapeBarRect(),
      [u, f] = isTurnedPortrait() ? toLandscapePoint(h.x + h.w / 2, h.y + h.h / 2) : [h.x + h.w / 2, h.y + h.h / 2];
    Object.assign(filmBar.bar.style, {
      left: `${u - h.w / 2}px`,
      top: `${f - h.h / 2}px`,
      width: `${h.w}px`,
    });
  } else
    Object.assign(filmBar.bar.style, {
      left: `${l}px`,
      top: `${c}px`,
      width: `${o}px`,
    });
  (filmUi.bar = elementRect(filmBar.bar, 1)),
    (filmUi.track = elementRect(filmBar.track)),
    (filmUi.parts = [filmBar.play, filmBar.time, filmBar.dur, filmBar.sound, filmBar.land].map((h) => elementRect(h))),
    (filmUi.va = s);
}
var filmAspect = (i) => (i.video.videoWidth && i.video.videoHeight ? i.video.videoWidth / i.video.videoHeight : 16 / 9),
  duckMusic = () =>
    soundtrack.duck(
      films.some(
        (i) => i.on && !i.leaving && !i.video.muted && (!i.video.paused || (!!filmBar.run && i === activeFilm())),
      ),
    ),
  resumeTimes = new Map(),
  rememberTime = (i) =>
    void (i.primed && Number.isFinite(i.video.currentTime) && resumeTimes.set(i.primed, i.video.currentTime)),
  onGithubPages = !COARSE && /\.github\.io$/.test(location.hostname),
  videoSources = (i) => (onGithubPages ? [...i.video.map((e) => e.replace(/\.mp4$/, "-hd.mp4")), ...i.video] : i.video);
function setFilmSources(i, e) {
  i.video.replaceChildren(
    ...videoSources(e).map((n) => {
      let s = document.createElement("source");
      return (s.src = n), (s.type = `video/${n.split(".").pop()}`), s;
    }),
  ),
    (i.primed = e.video[0]),
    i.video.load();
  let t = resumeTimes.get(i.primed) ?? 0;
  t > 0 && (i.video.currentTime = t);
}
function primeFilm() {
  let i = films[0];
  if (state !== "sheet" && i.primed && !i.on && !isDriving()) {
    i.video.replaceChildren(), i.video.load(), (i.primed = "");
    return;
  }
  if (state !== "sheet" || isDriving() || pageTurning || swipe.on || idle.t < 0.6 || films.some((t) => t.on)) return;
  let e = PROJECTS[ribbon.fly.card];
  !e || i.primed === e.video[0] || ((i.video.preload = "auto"), setFilmSources(i, e));
}
function startFilm(i, e, t, n, s) {
  (i.on = !0),
    (i.going = i.leaving = !1),
    (i.came = !s),
    (i.page = null),
    (i.sh = e),
    (i.el = t),
    Object.assign(i, {
      e: s ? 0 : 1,
      hides: s ? 0 : 1,
      shown: 0,
      a: 1,
      fade: s ? 1 : 0,
      light: 1,
      pump: !1,
      mark: 0,
      vt: 0,
      still: 0,
      va: 16 / 9,
      keepAt: EMPTY_RECT,
    }),
    i.primed !== n.video[0] && setFilmSources(i, n),
    i.video.play().catch(() => {}),
    (i.tex = new THREE.VideoTexture(i.video)),
    (i.tex.colorSpace = THREE.NoColorSpace),
    s && i.video.readyState >= 2 && ((i.tex.needsUpdate = !0), (i.shown = 1));
  for (let r of PAGE_PARTS) t.querySelector(r).inert = !0;
  inkSheets ||
    gsap.to(t.querySelector(".sh-play"), {
      opacity: 0,
      duration: s && !playMorph.on ? 0.2 : 0,
      ease: "hc.in",
      overwrite: "auto",
    }),
    (filmUiEl.hidden = !1),
    (i.reel = n.reel),
    s && showReel(n.reel),
    layoutFilmUi(i),
    duckMusic();
}
function openFilm() {
  if (activeFilm() || state !== "sheet" || isDriving() || swipe.on) return;
  let i = films.find((l) => !l.on);
  if (!i) return;
  markStop("film");
  let e = sheet.toFirst() * 0.8,
    t = sheetEl.querySelector(".sh-play");
  Object.assign(playMorph, {
    at: elementRect(t),
    k: 0,
    a: 1,
    on: !REDUCED && !!t.offsetWidth,
    back: !1,
    done: !1,
  }),
    playMorph.on &&
      (playGlyphPieces.key !== playGlyphKey() && capturePlayGlyph(),
      Object.assign(glyphFlight, {
        at: measureGlyphPieces(t),
        ready: 0,
        clear: 0,
        bar: !1,
      })),
    startFilm(i, sheet, sheetEl, PROJECTS[ribbon.fly.card], !0);
  let n = DURATION.open * (ribbon.vert ? 1.4 : 1),
    s = ribbon.vert ? easeOpenUpright : easeOpen,
    [r, a] = inkSheets ? MORPH_SPAN.morph : [0, 0.82],
    o = e + n * Math.max(1, a);
  drive(
    o,
    (l) => {
      let c = l * o,
        h = clamp01((c - e) / n);
      (i.e = s(ramp(h, 0, 0.82))),
        (i.hides = smooth(ramp(h, 0.06, 0.4))),
        (playMorph.k = clamp01((c - (inkSheets ? e + n * r : 0)) / (inkSheets ? n * (a - r) : e + n * a)));
    },
    () =>
      void (
        hasCloseTag ||
        filmCloseButton.focus({
          preventScroll: !0,
        })
      ),
    0.55,
    "film",
  );
}
function invertEaseOpen(i) {
  let e = 0,
    t = 1;
  for (let n = 0; n < 20; n++) {
    let s = (e + t) / 2;
    easeOpenUpright(s) < i ? (e = s) : (t = s);
  }
  return (e + t) / 2;
}
function closeFilm() {
  let i = activeFilm();
  if (!i || i.going || state !== "sheet") return;
  if (landscape.on || landscape.phase) return setFilmFullscreen(!1);
  (i.going = !0), i.video.pause(), rememberTime(i), duckMusic();
  let e = i.el?.querySelector(".sh-nav");
  e && (e.inert = !1);
  let t = sheetEl.querySelector(".sh-play"),
    n = playMorph.on && !playMorph.back && !playMorph.done,
    s = !REDUCED && !!t.offsetWidth && (filmBar.a > 0 || n),
    r = n ? invertEaseOpen(1 - easeOpenUpright(playMorph.k)) : 0;
  playMorph.on &&
    !s &&
    (press.pieces(null, glyphFlight.now, playGlyphPieces.from, filmUi.parts, glyphFlight.turned, 0),
    press.morph(EMPTY_RECT, 0, 0, 0, 0, 1, EMPTY_RECT, 0)),
    Object.assign(playMorph, {
      at: elementRect(t),
      k: r,
      a: 1,
      on: s,
      back: !0,
      done: !1,
    }),
    s &&
      (playGlyphPieces.key !== playGlyphKey() && capturePlayGlyph(),
      n ||
        Object.assign(glyphFlight, {
          at: measureGlyphPieces(t),
          ready: 1,
          clear: 1,
          bar: !0,
        }),
      (filmBar.a = 0),
      inkSheets ||
        gsap.set(t, {
          opacity: 1,
          overwrite: "auto",
        })),
    drive(
      DURATION.close * (ribbon.vert ? 1.3 : 1),
      (a) => {
        (i.e = 1 - easeClose(ramp(a, 0.06, 0.86))),
          (i.hides = smooth(ramp(i.e, 0.2, 0.5))),
          (playMorph.k = r + (1 - r) * ramp(a, 0.04, 0.8));
      },
      () => {
        (playMorph.done = !0),
          endFilm(i),
          !inkSheets &&
            !s &&
            gsap.to(t, {
              opacity: 1,
              duration: 0.35,
              ease: "hc.out",
              overwrite: "auto",
            }),
          t.focus({
            preventScroll: !0,
          });
      },
      0.45,
      "film",
    );
}
function leaveFilm(i) {
  (i.leaving = !0), i.video.pause(), rememberTime(i), duckMusic();
}
function endFilm(i) {
  (i.on = i.going = i.leaving = i.came = !1), (i.page = null), i.video.pause();
  let e = i.video;
  if (
    (setTimeout(() => {
      i.on || (e.replaceChildren(), e.load(), (i.primed = ""));
    }),
    i.tex?.dispose(),
    (i.tex = null),
    i.el)
  )
    for (let t of PAGE_PARTS) i.el.querySelector(t).inert = !1;
  (i.sh = i.el = null),
    press.film(i.i, null),
    !anyFilm() &&
      ((filmUiEl.hidden = !0),
      (filmUi.on = !1),
      Object.assign(playPill, {
        t: 0,
        a: 0,
      }),
      Object.assign(filmBar, {
        a: 0,
        t: 0,
        through: !1,
      }),
      press.pill(null, EMPTY_RECT, 0),
      press.bar(null, EMPTY_RECT, 0),
      Object.assign(filmBar.jelly, {
        s: 0,
        v: 0,
        rate: 0,
        push: 0,
      }),
      press.jelly(0, 0, 0),
      (press.calm = !1),
      resetTurn(),
      inkSheets || uiInk.clipTo(filmUiEl, null),
      (filmBar.of = null));
}
var filmCovering = () =>
  films.some((i) => i.on && i.sh === sheet && !i.going && !i.leaving && i.e >= 1 && i.shown >= 1 && i.fade >= 1);
function updateFilms(i) {
  if (anyFilm()) {
    stepTurn(i);
    for (let e of films) {
      if (!e.on || !e.sh) continue;
      let t = e.sh === sheet && !e.leaving;
      if (t && filmUi.at !== `${W}x${H4}` && inkSheets) {
        let w = isPhoneLandscape(),
          M = w !== landscape.wide && w !== landscape.on;
        (M || landscape.on) && press.strip(null, EMPTY_RECT, 0, 0, landscape.ends, 0, 0, 0, 0),
          M
            ? Object.assign(landscape, {
                on: w,
                phase: "turn",
                t: 0,
                k: w ? 0 : 1,
                a: w ? 0 : 1,
                g: w ? 0 : 1,
                held: !1,
                strip: !1,
              })
            : landscape.on &&
              Object.assign(landscape, {
                phase: "lay",
                t: 0,
                k: 1,
                a: 1,
                g: 1,
                lay: 0,
                held: !1,
                strip: !1,
              }),
          (landscape.held = !1),
          (filmBar.t = 0),
          syncTurnButton();
      }
      t &&
        isPhoneLandscape() &&
        !landscape.on &&
        !landscape.phase &&
        !landscape.held &&
        e.e >= 1 &&
        !e.going &&
        filmBar.a >= 1 &&
        !playMorph.on &&
        setFilmFullscreen(!0),
        t && (filmUi.at !== `${W}x${H4}` || !e.keepAt.w) && !isDriving() && layoutFilmUi(e);
      let n = e.video,
        s = e.tex;
      if (s && !n.paused && n.readyState >= 2) {
        let w = n.currentTime !== e.vt;
        (e.vt = n.currentTime),
          (e.still = s.version === e.mark ? e.still + i : 0),
          e.still > 0.25 && (e.pump = !0),
          e.pump && w && (s.needsUpdate = !0),
          (e.mark = s.version);
      }
      let r = !!s && s.version > 0 && n.readyState >= 2;
      (e.shown = r ? Math.min(1, e.shown + i / 0.35) : s && s.version > 0 ? e.shown : 0),
        (e.light += ((n.paused && !e.going && !e.leaving ? 0.8 : 1) - e.light) * damp(8, i)),
        e.leaving && !e.page
          ? (e.fade = REDUCED ? 0 : Math.max(0, e.fade - i / FILM_FADE.out))
          : !e.leaving && e.fade < 1 && (e.fade = REDUCED ? 1 : Math.min(1, e.fade + i / FILM_FADE.in));
      let a = e.page ? 1 : e.e,
        o = e.page ?? e.sh.clip ?? e.sh.rect;
      e.va += (filmAspect(e) - e.va) * damp(10, i);
      let l = t ? landscape.k : 0,
        c = t && H4 > W ? (landscape.a * Math.PI) / 2 : 0,
        h = t && landscape.phase === "turn",
        u = l > 0 || c > 0 || h,
        f = e.page || e.leaving || u ? EMPTY_RECT : e.sh.heroSlot(),
        d = t ? landscape.flow : 0,
        m = filmBoxIn(o, e.va),
        g = u ? blendRects(m, landscapeFrame(), t ? landscape.g : 0, t ? landscape.v : 0) : m,
        p = lerpRect(f, g, a),
        v = p.w,
        _ = p.h;
      e.va > p.w / Math.max(1, p.h) ? (v = _ * e.va) : (_ = v / e.va);
      let T = e.page ? 20 : mix(mix(FILM_BOX.work, FILM_BOX.rad, a), 0, l) + (t ? TURN_SPRING.round * landscape.v : 0);
      t && !inkSheets && uiInk.clipTo(filmUiEl, e.sh.clip ? o : null, 22, o.bow ?? 0), t && (tag.box = p);
      let y = e.keepAt,
        b = e.sh.rect;
      press.film(e.i, {
        tex: e.tex,
        box: p,
        rad: T,
        fly: h ? 0 : a,
        has: e.shown * smooth(e.fade) * (e.going && !e.page ? smoothBetween(0.02, 0.16, a) : 1),
        a: smooth(e.a),
        hides: e.hides,
        film: {
          x: p.x + (p.w - v) / 2,
          y: p.y + (p.h - _) / 2,
          w: v,
          h: _,
        },
        filmRad: T,
        paper: inkSheets ? 1 : paperLevel(isLight ? 1 : 0),
        light: e.light,
        keep:
          e.page || e.leaving || !y.w || u || (t && landscape.phase === "turn")
            ? EMPTY_RECT
            : {
                x: b.x + y.x - 2,
                y: b.y + y.y - 2,
                w: y.w + 4,
                h: y.h + 4,
              },
        ui: t && filmUi.on && !e.page && !u ? filmUi.ui : EMPTY_RECT,
        bar: t && filmBar.a > 0 && !e.page && !landscape.strip ? filmUi.bar : EMPTY_RECT,
        from: f,
        work: !e.came || e.shown >= 1 || e.going,
        clip: o,
        squeeze: e.sh === sheet && !pageTurning && !e.page && !u,
        full: u ? Math.max(l, 0.001) : 0,
        turn: c,
        pivot: [p.x + p.w / 2, p.y + p.h / 2],
        twist: [d, Math.hypot(p.w, p.h) / 2],
        curl: h ? TURN_SPRING.curl * landscape.v : 0,
      });
    }
    stepFilmPlayer(i);
  }
}
var keepReels = new Set(),
  reelPlan = {
    page: "",
    a: "",
    b: "",
    at: -1,
    out: !1,
    owed: !1,
  };
function planReels() {
  if (!pageOpen) return;
  let i = activeFilm(),
    e = reelPlan,
    t = sheet.project ? sheet.project.reel : "",
    n = films[0].on ? films[0].reel : "",
    s = films[1].on ? films[1].reel : "",
    r = ribbon.fly.card;
  if (t !== e.page || n !== e.a || s !== e.b || r !== e.at || !!i !== e.out) {
    Object.assign(e, {
      page: t,
      a: n,
      b: s,
      at: r,
      out: !!i,
      owed: !!i,
    });
    let o = PROJECTS.length;
    keepReels.clear();
    for (let l of [t, n, s, i ? PROJECTS[(r + 1) % o].reel : "", i ? PROJECTS[(r + o - 1) % o].reel : ""])
      l && keepReels.add(l);
    for (let [l, c] of reels)
      keepReels.has(l) ||
        (reelState.up === l && ((reelState.up = ""), press.reel(null)), c.tex?.dispose(), reels.delete(l));
    for (let l of keepReels) loadReel(l);
  }
  if (
    !e.owed ||
    !i ||
    isDriving() ||
    pageTurning ||
    swipe.on ||
    swipe.back ||
    landscape.phase ||
    filmBar.a < 1 ||
    idle.t <= 0.4
  )
    return;
  let a = !1;
  e.owed = !1;
  for (let o of keepReels) {
    let l = reels.get(o);
    !l || l.tex || (l.ready && !a ? (a = uploadReel(l)) : (e.owed = !0));
  }
}
/**
 * PART 8. Loader end and input. 1) Film player: play-button glyph morph into the film bar, film pill, bar and scrub, seek and key/tap controls. 2) Pane buttons, links and credits, the DOM cursor, magnet and film tag, card film textures and device tilt. 3) Sheet swipe with bow and edge stretch, mouse/touch/wheel/key input. 4) Resize, quality cadence and trial, loader veil, picture loader and unveil. 5) Frame regulator and the main frame function, ticker.
 */
var formatClock = (i) => {
    let e = Math.max(0, Math.floor(i || 0));
    return `${Math.floor(e / 60)}:${String(e % 60).padStart(2, "0")}`;
  },
  setText = (i, e) => void (i.textContent !== e && (i.textContent = e)),
  setAttr = (i, e, t) => void (i.getAttribute(e) !== t && i.setAttribute(e, t));
function syncFilmButtons(i) {
  let e = i.video;
  filmBar.play.classList.toggle("off", e.paused),
    setAttr(filmBar.play, "aria-label", textFor(e.paused ? "play" : "pause")),
    filmBar.sound.classList.toggle("off", e.muted),
    setAttr(filmBar.sound, "aria-label", textFor(e.muted ? "unmute" : "mute"));
  let t = Number.isFinite(e.duration) ? e.duration : 0;
  setText(filmBar.dur, formatClock(t)), setAttr(filmBar.track, "aria-valuemax", String(Math.floor(t)));
}
var PILL_TIMING = {
    dot: 0.16,
    run: 0.5,
    at: 0.7,
  },
  playPill = {
    t: 0,
    a: 0,
  },
  playMorph = {
    at: EMPTY_RECT,
    k: 0,
    a: 0,
    on: !1,
    back: !1,
    done: !1,
  },
  PLAY_MORPH_ARC = {
    lift: [16, 0.3, 40],
    lag: [0.12, 6, 22],
    sag: [0.03, 6, 14],
    ripple: 3,
  },
  playGlyphEl = queryOne("#film-glyph"),
  playGlyphCapture = new InkPrinter([playGlyphEl]),
  playGlyphPieces = {
    key: "",
    from: [EMPTY_RECT, EMPTY_RECT, EMPTY_RECT, EMPTY_RECT, EMPTY_RECT],
  },
  playGlyphPieceCount = () => (sheet.stacked ? 5 : 4),
  playGlyphKey = () => `${isLight} ${language} ${dprInitial} ${playGlyphPieceCount()}`,
  GLYPH_PIECE_TIMING = {
    at: [0, 0.06, 0.12, 0.18, 0.24],
    run: 0.76,
    turn: [0.25, 0.85],
    back: [0.45, 0.95],
  },
  glyphFlight = {
    at: [EMPTY_RECT, EMPTY_RECT, EMPTY_RECT, EMPTY_RECT, EMPTY_RECT],
    now: [0, 1, 2, 3, 4].map(() => ({
      ...EMPTY_RECT,
    })),
    e: [0, 0, 0, 0, 0],
    turned: [0, 0, 0, 0, 0],
    ready: 0,
    clear: 0,
    bar: !1,
    line: {
      ...EMPTY_RECT,
    },
    lineA: 0,
  },
  glyphRange = document.createRange();
function measureGlyphPieces(i, e = playGlyphPieceCount()) {
  let t = elementRect(i.querySelector(".sh-play-ic")),
    n = i.querySelector("[data-t]"),
    s = n.firstChild,
    r = [];
  if (s instanceof Text)
    for (let u = 0; u < s.length; u++) {
      if (!s.data[u].trim()) continue;
      glyphRange.setStart(s, u), glyphRange.setEnd(s, u + 1);
      let f = glyphRange.getBoundingClientRect();
      f.width > 0 &&
        r.push({
          x: f.left,
          y: f.top,
          w: f.width,
          h: f.height,
        });
    }
  r.sort((u, f) => u.x - f.x);
  let a = r.length,
    o = (u) => ({
      x: u.x + u.w / 2,
      y: u.y + u.h / 2,
      w: 0,
      h: 0,
    });
  if (a < 3) {
    let u = elementRect(n),
      f = u.w / 3,
      d = {
        ...u,
        x: u.x + 2 * f,
        w: f,
      };
    return [
      t,
      {
        ...u,
        w: f,
      },
      {
        ...u,
        x: u.x + f,
        w: f,
      },
      d,
      e > 4 ? d : o(d),
    ];
  }
  let l = Math.ceil((a - 1) / 2),
    c = 1.5;
  for (let u = 1; u < a - 1; u++) {
    let f = r[u].x - (r[u - 1].x + r[u - 1].w);
    f > c && ([c, l] = [f, u]);
  }
  let h = (u, f) => {
    let [d, m] = [1 / 0, -1 / 0];
    for (let g = u; g < f; g++) [d, m] = [Math.min(d, r[g].y), Math.max(m, r[g].y + r[g].h)];
    return {
      x: r[u].x,
      y: d,
      w: r[f - 1].x + r[f - 1].w - r[u].x,
      h: m - d,
    };
  };
  return e > 4 && a - l >= 3
    ? [t, h(0, l), h(l, a - 2), r[a - 2], r[a - 1]]
    : [t, h(0, l), h(l, a - 1), r[a - 1], e > 4 ? r[a - 1] : o(r[a - 1])];
}
function capturePlayGlyph() {
  playGlyphEl.hidden = !1;
  let i = playGlyphEl.firstElementChild,
    e = i.getBoundingClientRect(),
    t = Math.ceil(e.right) + 2,
    n = Math.ceil(e.bottom) + 2;
  playGlyphCapture.resize(t, n, dprInitial),
    playGlyphCapture.capture(now),
    measureGlyphPieces(i).forEach(
      (s, r) =>
        (playGlyphPieces.from[r] = {
          x: s.x / t,
          y: s.y / n,
          w: s.w / t,
          h: s.h / n,
        }),
    ),
    (playGlyphEl.hidden = !0),
    (playGlyphCapture.tex.needsUpdate = !0),
    renderer.initTexture(playGlyphCapture.tex),
    (playGlyphPieces.key = playGlyphKey());
}
function stepPlayMorph(i) {
  if (!playMorph.on) return;
  let e = activeFilm();
  !playMorph.done &&
    (playMorph.k >= 1 || (!playMorph.back && (!e || e.going))) &&
    ((playMorph.done = !0),
    !playMorph.back &&
      playMorph.k >= 1 &&
      e &&
      !pageTurning &&
      !swipe.on &&
      ((filmBar.a = 1), (filmBar.t = PILL_TIMING.dot + PILL_TIMING.run)));
  let t = filmUi.bar,
    n = {
      x: t.x + 1,
      y: t.y + 1,
      w: t.w - 2,
      h: t.h - 2,
    },
    [s, r] = playMorph.back ? [n, playMorph.at] : [playMorph.at, n],
    a = easeOpenUpright(playMorph.k),
    o = lerpRect(s, r, a),
    l = Math.sin(Math.PI * playMorph.k),
    c = r.y + r.h / 2 - (s.y + s.h / 2),
    h = Math.hypot(r.x + r.w / 2 - (s.x + s.w / 2), c) + Math.abs(r.w - s.w) / 2,
    u = l * Math.min(PLAY_MORPH_ARC.lift[2], PLAY_MORPH_ARC.lift[0] + Math.abs(c) * PLAY_MORPH_ARC.lift[1]);
  o.y -= u;
  let f =
      l *
      (Math.abs(c) > 40
        ? -Math.sign(c) * clamp(Math.abs(c) * PLAY_MORPH_ARC.lag[0], PLAY_MORPH_ARC.lag[1], PLAY_MORPH_ARC.lag[2])
        : clamp(h * PLAY_MORPH_ARC.sag[0], PLAY_MORPH_ARC.sag[1], PLAY_MORPH_ARC.sag[2])),
    d = l * PLAY_MORPH_ARC.ripple,
    m = playMorph.k * 11;
  if (((playMorph.a = playMorph.done ? playMorph.a * (1 - damp(10, i)) : 1), playMorph.done && playMorph.a < 0.01))
    return (
      (playMorph.on = !1),
      press.pieces(null, glyphFlight.now, playGlyphPieces.from, filmUi.parts, glyphFlight.turned, 0),
      press.morph(EMPTY_RECT, 0, 0, 0, 0, 1, EMPTY_RECT, 0)
    );
  if (!t.w) return;
  let g = playMorph.at,
    p = filmUi.parts,
    v = playMorph.back ? GLYPH_PIECE_TIMING.back : GLYPH_PIECE_TIMING.turn,
    _ = !playMorph.back;
  for (let M = 0; M < 5; M++) {
    let x = glyphFlight.at[M],
      E = p[M],
      R = easeOpenUpright(ramp(playMorph.k, GLYPH_PIECE_TIMING.at[M], GLYPH_PIECE_TIMING.run)),
      I = playMorph.back ? 1 - R : R,
      L = mix((x.x + x.w / 2 - g.x) / g.w, (E.x + E.w / 2 - n.x) / n.w, I),
      D = mix((x.y + x.h / 2 - g.y) / g.h, (E.y + E.h / 2 - n.y) / n.h, I),
      F = mix(x.w, E.w, I),
      N = mix(x.h, E.h, I),
      B = glyphFlight.now[M];
    (B.x = o.x + L * o.w - F / 2), (B.y = o.y + D * o.h - N / 2), (B.w = F), (B.h = N);
    let H = smoothBetween(v[0], v[1], I);
    (glyphFlight.e[M] = I), (glyphFlight.turned[M] = H * glyphFlight.ready), H > 0 && (_ = !0);
  }
  let T = glyphFlight.now[1],
    y = glyphFlight.now[2],
    b = mix(3, 10, Math.min(glyphFlight.e[1], glyphFlight.e[2])),
    w = glyphFlight.line;
  (w.x = T.x + T.w + b),
    (w.w = Math.max(0, y.x - b - w.x)),
    (w.h = filmUi.track.h),
    (w.y = (T.y + T.h / 2 + y.y + y.h / 2) / 2 - w.h / 2),
    (glyphFlight.lineA = smoothBetween(2, 24, w.w)),
    (glyphFlight.clear =
      !playMorph.done && _ ? Math.min(1, glyphFlight.clear + i / 0.12) : Math.max(0, glyphFlight.clear - i / 0.12)),
    (glyphFlight.bar = !playMorph.done && _ && glyphFlight.clear >= 1),
    glyphFlight.bar &&
      filmBar.shown &&
      uiInk.quiet(filmUiEl) &&
      (glyphFlight.ready = Math.min(1, glyphFlight.ready + i / 0.12)),
    press.morph(o, playMorph.a, f, d, m, paperLevel(isLight ? 1 : 0), playMorph.at, playMorph.done ? 0 : 1, u),
    press.pieces(
      playGlyphCapture.tex,
      glyphFlight.now,
      playGlyphPieces.from,
      p,
      glyphFlight.turned,
      playMorph.done ? 0 : 1,
    );
}
function pillRect(i, e, t) {
  let n = easeOutCubic(clamp01(e / PILL_TIMING.dot)),
    s = easeOpenUpright(clamp01((e - PILL_TIMING.dot * 0.6) / PILL_TIMING.run)),
    r = i.h * n,
    a = r + Math.max(0, i.w - i.h) * s;
  return {
    x: t === "left" ? i.x + ((i.h - r) / 2) * (1 - s) : i.x + (i.w - a) / 2,
    y: i.y + (i.h - r) / 2,
    w: a,
    h: r,
  };
}
function stepFilmPlayer(i) {
  let e = activeFilm(),
    t = pageTurning || swipe.on || swipe.back,
    n =
      films.some((m) => m.on && !m.going && !m.page && !m.leaving && m.e >= PILL_TIMING.at) &&
      !landscape.on &&
      (!landscape.phase || (landscape.phase === "turn" && landscape.t > TURN_TUNING.turn * 0.55)) &&
      !t;
  t && (filmBar.a > 0 || playPill.a > 0) && (filmBar.through = !0),
    (playPill.a =
      landscape.on && landscape.phase
        ? 0
        : Math.abs(+n - playPill.a) < 0.004
          ? +n
          : playPill.a + (+n - playPill.a) * damp(n ? 14 : 18, i)),
    (playPill.t = n
      ? playPill.t + i
      : playPill.a > 0 || filmBar.through || landscape.on || landscape.phase
        ? playPill.t
        : 0),
    (filmUi.on = playPill.a > 0),
    press.pill(filmUiEl.hidden || hasCloseTag ? null : filmUi.ui, pillRect(filmUi.ui, playPill.t, "left"), playPill.a);
  let s = playMorph.on && !playMorph.done,
    r =
      !!e &&
      e.e >= 0.96 &&
      !e.going &&
      !e.page &&
      !pageTurning &&
      !swipe.on &&
      !swipe.back &&
      (!isDriving() || driveTag === "film"),
    a = r && !s ? 1 : 0;
  (filmBar.a = s ? 0 : Math.abs(a - filmBar.a) < 0.004 ? a : filmBar.a + (a - filmBar.a) * damp(r ? 14 : 16, i)),
    r && filmBar.a >= 1 && playPill.a >= 1 && (filmBar.through = !1),
    landscape.phase || (filmBar.t = r ? filmBar.t + i : filmBar.a > 0 || filmBar.through ? filmBar.t : 0);
  let o = filmBar.a > 0 || (s && glyphFlight.bar) || (inkSheets && filmBar.through && anyFilm());
  if (
    (o !== filmBar.shown &&
      ((filmBar.shown = o),
      (filmBar.bar.style.opacity = o ? "1" : "0"),
      (filmBar.bar.style.visibility = o ? "visible" : "hidden")),
    filmBar.bar.inert === filmBar.a > 0 && (filmBar.bar.inert = !(filmBar.a > 0)),
    s
      ? press.bar(glyphFlight.clear > 0 ? filmUi.bar : null, filmUi.bar, 1 - glyphFlight.clear)
      : press.bar(
          filmBar.a > 0 && !landscape.strip ? filmUi.bar : null,
          landscape.phase === "lay"
            ? growRect2(filmUi.bar, easeOpenUpright(landscape.lay) * 1.35)
            : pillRect(filmUi.bar, filmBar.t, "mid"),
          filmBar.a,
        ),
    press.lay(landscape.phase === "lay" ? easeOpenUpright(landscape.lay) * 1.35 : null),
    (filmBar.grow += ((filmBar.over || filmBar.run ? 1 : 0) - filmBar.grow) * damp(14, i)),
    !e)
  )
    return press.scrub(null, 0, 0, 0, isLight ? 0.949 : 0.071);
  filmBar.of !== e && ((filmBar.of = e), (filmBar.sec = -1), syncFilmButtons(e)),
    (reelState.a = showReel(e.reel) ? Math.min(1, reelState.a + i / 0.35) : 0),
    press.reelShown(smooth(reelState.a));
  let l = e.video,
    c = Number.isFinite(l.duration) && l.duration > 0 ? l.duration : 0,
    h = Math.floor(l.currentTime);
  h !== filmBar.sec &&
    ((filmBar.sec = h), setText(filmBar.time, formatClock(h)), setAttr(filmBar.track, "aria-valuenow", String(h))),
    s
      ? press.scrub(glyphFlight.line, c ? l.currentTime / c : 0, glyphFlight.lineA, 0, isLight ? 0.949 : 0.071)
      : press.scrub(
          filmUi.track,
          c ? l.currentTime / c : 0,
          landscape.strip ? 0 : filmBar.a,
          filmBar.grow,
          isLight ? 0.949 : 0.071,
          isTurnedPortrait(),
        );
  let u = filmBar.jelly;
  (u.rate += (u.push / Math.max(i, 0.001) - u.rate) * damp(20, i)),
    (u.push = 0),
    (u.v +=
      ((clamp(u.rate * BAR_JELLY.k, -BAR_JELLY.max, BAR_JELLY.max) - u.s) * BAR_JELLY.stiff - u.v * BAR_JELLY.damp) *
      i),
    (u.s += u.v * i),
    Math.abs(u.s) < 2e-4 && Math.abs(u.v) < 0.002 && Math.abs(u.rate) < 0.01 && (u.s = u.v = u.rate = 0);
  let f = filmUi.track,
    d = c ? l.currentTime / c : 0;
  isTurnedPortrait()
    ? press.jelly(filmBar.a > 0 ? u.s : 0, f.y + f.h * d, filmUi.bar.h * BAR_JELLY.reach, !0)
    : press.jelly(filmBar.a > 0 ? u.s : 0, f.x + f.w * d, filmUi.bar.w * BAR_JELLY.reach);
}
function scrubFilmToPointer(i, e) {
  let t = activeFilm(),
    n = t?.video,
    s = filmUi.track;
  if (!n || !Number.isFinite(n.duration) || !s.w) return;
  let r = clamp01(isTurnedPortrait() ? (e - s.y) / s.h : (i - s.x) / s.w);
  (filmBar.jelly.push += r - n.currentTime / n.duration),
    (n.currentTime = r * n.duration),
    t.tex && (t.tex.needsUpdate = !0);
}
filmBar.play.addEventListener("click", () => {
  let i = activeFilm();
  i && (i.video.paused ? i.video.play().catch(() => {}) : i.video.pause(), syncFilmButtons(i));
});
filmBar.land.addEventListener("click", () => {
  !activeFilm() || landscape.phase || filmBar.a < 1 || setFilmFullscreen(!landscape.on);
});
filmBar.sound.addEventListener("click", () => {
  let i = activeFilm();
  i && ((i.video.muted = !i.video.muted), syncFilmButtons(i), duckMusic());
});
filmBar.track.addEventListener("pointerenter", () => void (filmBar.over = !0));
filmBar.track.addEventListener("pointerleave", () => void (filmBar.over = !1));
filmBar.track.addEventListener("pointerdown", (i) => {
  let e = activeFilm()?.video;
  !e ||
    filmBar.a < 0.5 ||
    (i.stopPropagation(),
    filmBar.track.setPointerCapture(i.pointerId),
    (filmBar.run = {
      id: i.pointerId,
      play: !e.paused,
    }),
    (press.calm = !0),
    e.pause(),
    scrubFilmToPointer(i.clientX, i.clientY));
});
filmBar.track.addEventListener("pointermove", (i) => {
  filmBar.run?.id === i.pointerId && scrubFilmToPointer(i.clientX, i.clientY);
});
for (let i of ["pointerup", "pointercancel"])
  filmBar.track.addEventListener(i, (e) => {
    let t = filmBar.run;
    if (t?.id !== e.pointerId) return;
    (filmBar.run = null), (press.calm = !1);
    let n = activeFilm()?.video;
    n && t.play && n.play().catch(() => {});
  });
filmBar.track.addEventListener("keydown", (i) => {
  let e = activeFilm()?.video;
  if (!e || !Number.isFinite(e.duration)) return;
  let t = {
    ArrowLeft: e.currentTime - 5,
    ArrowRight: e.currentTime + 5,
    Home: 0,
    End: e.duration,
  }[i.key];
  t !== void 0 &&
    (i.preventDefault(),
    i.stopPropagation(),
    (filmBar.jelly.push += (clamp(t, 0, e.duration) - e.currentTime) / e.duration),
    (e.currentTime = clamp(t, 0, e.duration)));
});
for (let i of films) {
  for (let e of ["play", "pause", "volumechange", "durationchange"])
    i.video.addEventListener(e, () => {
      i === activeFilm() && syncFilmButtons(i), duckMusic();
    });
  i.video.addEventListener("loadedmetadata", () => {
    i === activeFilm() && Math.abs(filmAspect(i) - filmUi.va) > 0.001 && layoutFilmUi(i);
    let e = resumeTimes.get(i.primed) ?? 0;
    e > 0 && i.video.currentTime < 0.05 && e < i.video.duration && (i.video.currentTime = e);
  });
}
filmCloseButton.addEventListener("click", afterDrive(closeFilm));
for (let i of films) i.video.addEventListener("loadeddata", () => void (i.tex && (i.tex.needsUpdate = !0)));
window.addEventListener(
  "keydown",
  (i) => {
    !activeFilm() || i.key !== "Escape" || (i.stopImmediatePropagation(), afterDrive(closeFilm)());
  },
  !0,
);
var filmTapStart = null;
window.addEventListener("pointerdown", (i) => {
  let e = activeFilm();
  filmTapStart =
    e && !e.going && !isDriving() && !i.target.closest?.("button, a, .fv-bar")
      ? {
          x: i.clientX,
          y: i.clientY,
        }
      : null;
});
window.addEventListener("pointerup", (i) => {
  let e = filmTapStart;
  filmTapStart = null;
  let t = activeFilm(),
    n = sheet.rect;
  !e ||
    !t ||
    t.going ||
    isDriving() ||
    Math.hypot(i.clientX - e.x, i.clientY - e.y) > 8 ||
    i.clientX < n.x ||
    i.clientX > n.x + n.w ||
    i.clientY < n.y ||
    i.clientY > n.y + n.h ||
    (t.video.paused ? t.video.play().catch(() => {}) : t.video.pause());
});
function stepRibbonBy(i) {
  state !== "featured" ||
    (isDriving() && !isLeavingPane()) ||
    (ribbon.halt(), (ribbon.sc.target -= i * ribbon.pitch), (ribbon.intro.t = 1), (ribbon.last = performance.now()));
}
queryOne("#ui-prev").addEventListener("click", () => stepRibbonBy(-1));
queryOne("#ui-next").addEventListener("click", () => stepRibbonBy(1));
function fillPaneTexts() {
  for (let [i, e] of [
    [ringPanes.newsletter, "newsText"],
    [ringPanes.profile, "profileText"],
  ])
    revertSplitsIn(i), (i.querySelector(".pane-text").textContent = textFor(e));
  (ringPanes.profile.querySelector(".pane-tags").textContent = textFor("profileTags")),
    (ringPanes.newsletter.querySelector(".pane-note").textContent = "");
  for (let i of document.querySelectorAll(".pane-credit span")) i.textContent = textFor("madeBy");
  for (let i of document.querySelectorAll(".pane-credit a"))
    i.setAttribute("aria-label", `${textFor("madeBy")} VLADYONE, Instagram`);
}
(function () {
  let e = ringPanes.newsletter,
    t = e.querySelector("form"),
    n = e.querySelector(".pane-note");
  t.addEventListener("submit", (a) => {
    a.preventDefault();
    let o = t.querySelector("input");
    if (!o.value || !o.checkValidity()) {
      (n.textContent = textFor("badEmail")), fitPane("newsletter"), soundtrack.form(!1), o.focus();
      return;
    }
    (n.textContent = textFor("demoForm")), fitPane("newsletter"), soundtrack.form(!0);
  });
  let s = ringPanes.profile;
  fillPaneTexts();
  let r = s.querySelector(".pane-links");
  for (let a of CONTACT_LINKS) {
    let o = makeLink(a.href, `${a.name}: ${a.handle}`);
    (o.innerHTML = `${svgIcon(ICON_PATHS[a.icon])}<span>${a.icon === "mail" ? a.handle : `${a.name} / ${a.handle}`}</span>`),
      o.setAttribute("data-fade", ""),
      r.appendChild(o);
  }
  for (let a of Object.values(ringPanes)) {
    let o = makeCredit();
    o.setAttribute("data-fade", ""), a.appendChild(o);
  }
  for (let a of document.querySelectorAll(".sh-social"))
    for (let o of CONTACT_LINKS) {
      let l = makeLink(o.href, o.name);
      (l.dataset.fade = "0.2"), (l.innerHTML = svgIcon(ICON_PATHS[o.icon])), a.appendChild(l);
    }
})();
function makeCredit() {
  let i = CONTACT_LINKS.find((n) => n.icon === "instagram"),
    e = document.createElement("p");
  (e.className = "pane-credit"), (e.innerHTML = `${svgIcon(ICON_PATHS.screen)}<span>${textFor("madeBy")}</span>`);
  let t = makeLink(i.href, `${textFor("madeBy")} VLADYONE, Instagram`);
  return (t.textContent = "VLADYONE"), e.appendChild(t), e;
}
function makeLink(i, e) {
  let t = document.createElement("a");
  return (
    (t.href = i),
    i.startsWith("mailto:") || ((t.target = "_blank"), (t.rel = "noopener")),
    t.setAttribute("aria-label", e),
    t
  );
}
function svgIcon(i, e = "") {
  return `<svg${e && ` class="${e}"`} viewBox="0 0 24 24" aria-hidden="true">${i.map((t) => `<path d="${t}" />`).join("")}</svg>`;
}
var relabelProjectButtons = () =>
  queryOne("#sr-projects")
    .querySelectorAll("button")
    .forEach((i, e) => {
      let t = localizedProject(PROJECTS[e]);
      i.textContent = `${t.title}, ${t.place}`;
    });
(function () {
  let e = queryOne("#sr-projects");
  PROJECTS.forEach((t, n) => {
    let s = document.createElement("button");
    (s.type = "button"),
      (s.textContent = `${localizedProject(t).title}, ${localizedProject(t).place}`),
      s.addEventListener("focus", () => state === "featured" && !isDriving() && ribbon.centreOn(n)),
      s.addEventListener("click", () => openProject(n)),
      e.appendChild(s);
  });
})();
var stageEl = queryOne("#stage"),
  cursor = {
    el: queryOne("#cursor"),
    x: -100,
    y: -100,
    tx: -100,
    ty: -100,
    wx: NaN,
    wy: NaN,
    seen: !1,
    out: !1,
  },
  magnetEnabled = !COARSE && !REDUCED,
  magnetTargets = [navButtons.logo, navButtons.profile, navButtons.news, navButtons.featured.parentElement].map(
    (i) => ({
      el: i,
      x: gsap.quickTo(i, "x", {
        duration: 0.55,
        ease: "power3",
      }),
      y: gsap.quickTo(i, "y", {
        duration: 0.55,
        ease: "power3",
      }),
      gx: 0,
      gy: 0,
    }),
  ),
  magnetLast = {
    x: NaN,
    y: NaN,
    seen: !1,
    state: "",
    w: 0,
    h: 0,
  };
function stepMagnet() {
  if (!magnetEnabled) return;
  let i = magnetLast;
  if (
    !(i.x === cursor.tx && i.y === cursor.ty && i.seen === cursor.seen && i.state === state && i.w === W && i.h === H4)
  ) {
    (i.x = cursor.tx), (i.y = cursor.ty), (i.seen = cursor.seen), (i.state = state), (i.w = W), (i.h = H4);
    for (let e of magnetTargets) {
      let t = 0,
        n = 0;
      if (cursor.seen && state !== "sheet") {
        let s = e.el.getBoundingClientRect(),
          r = cursor.tx - (s.left + s.width / 2 - Number(gsap.getProperty(e.el, "x"))),
          a = cursor.ty - (s.top + s.height / 2 - Number(gsap.getProperty(e.el, "y"))),
          o = Math.max(s.width, s.height) / 2 + 64,
          l = smooth(clamp01((o - Math.hypot(r, a)) / (o * 0.5)));
        (t = clamp(r * 0.24 * l, -8, 8)), (n = clamp(a * 0.34 * l, -6, 6));
      }
      Math.abs(t - e.gx) > 0.05 && e.x((e.gx = t)), Math.abs(n - e.gy) > 0.05 && e.y((e.gy = n));
    }
  }
}
window.addEventListener(
  "pointermove",
  (i) => {
    (cursor.tx = i.clientX),
      (cursor.ty = i.clientY),
      (cursor.out = !1),
      cursor.seen || ((cursor.seen = !0), (cursor.x = cursor.tx), (cursor.y = cursor.ty)),
      ribbon.move(i);
  },
  {
    passive: !0,
  },
);
window.addEventListener("pointerdown", (i) => i.button === 0 && press.tap(i.clientX, i.clientY), {
  passive: !0,
});
var TAG_SPRING = {
    stiff: 240,
    damp: 15,
    stretch: 1 / 2200,
    most: 0.3,
    wob: 1050,
    wobDamp: 6.5,
    kick: 0.022,
  },
  tag = {
    el: queryOne("#film-tag"),
    box: EMPTY_RECT,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    w: 0,
    wv: 0,
    e: 0,
    a: 0,
    hw: 0,
    hh: 0,
    shown: !1,
    last: "",
    bare: !1,
  };
function isOverFilmTag(i, e) {
  let t = activeFilm();
  if (!hasCloseTag || !t || t.going || t.e < 0.96 || state !== "sheet" || playMorph.on || filmBar.run) return !1;
  let n = tag.box;
  if (i < n.x || e < n.y || i > n.x + n.w || e > n.y + n.h) return !1;
  let s = (o, l) => o.w > 0 && i > o.x - l && e > o.y - l && i < o.x + o.w + l && e < o.y + o.h + l,
    r = t.keepAt,
    a = t.sh?.rect;
  return (
    !s(filmUi.bar, 10) &&
    !(
      a &&
      s(
        {
          x: a.x + r.x,
          y: a.y + r.y,
          w: r.w,
          h: r.h,
        },
        10,
      )
    )
  );
}
function tagStep(i) {
  if (!hasCloseTag) return;
  let e = cursor.seen && !cursor.out && isOverFilmTag(cursor.tx, cursor.ty),
    t = tag.el;
  if (
    (e &&
      !tag.shown &&
      ((tag.shown = !0),
      (t.style.visibility = "visible"),
      (tag.hw = t.offsetWidth / 2),
      (tag.hh = t.offsetHeight / 2),
      tag.a <= 0 && ((tag.x = cursor.tx), (tag.y = cursor.ty), (tag.vx = tag.vy = tag.w = tag.wv = 0))),
    e !== tag.bare && ((tag.bare = e), document.documentElement.classList.toggle("on-film", e)),
    (tag.a = REDUCED || Math.abs(+e - tag.a) < 0.004 ? +e : tag.a + (+e - tag.a) * damp(e ? 12 : 16, i)),
    !tag.shown)
  )
    return;
  let n = cursor.tx,
    s = cursor.ty;
  if (REDUCED) (tag.x = n), (tag.y = s);
  else {
    for (let c = Math.min(i, 0.1); c > 1e-6; ) {
      let h = Math.min(c, 0.008333333333333333);
      (c -= h),
        (tag.vx += ((n - tag.x) * TAG_SPRING.stiff - tag.vx * TAG_SPRING.damp) * h),
        (tag.vy += ((s - tag.y) * TAG_SPRING.stiff - tag.vy * TAG_SPRING.damp) * h),
        (tag.x += tag.vx * h),
        (tag.y += tag.vy * h);
      let u = Math.min(TAG_SPRING.most, Math.hypot(tag.vx, tag.vy) * TAG_SPRING.stretch);
      (tag.wv +=
        (-tag.w * TAG_SPRING.wob - tag.wv * TAG_SPRING.wobDamp) * h - (u - tag.e) * TAG_SPRING.kick * TAG_SPRING.wob),
        (tag.w += tag.wv * h),
        (tag.e = u);
    }
    tag.w = clamp(tag.w, -0.14, 0.14);
  }
  let r = Math.atan2(tag.vy, tag.vx),
    a = 0.25 + 0.75 * smooth(tag.a),
    o = `translate3d(${(tag.x - tag.hw).toFixed(1)}px, ${(tag.y - tag.hh).toFixed(1)}px, 0) rotate(${r.toFixed(3)}rad) scale(${(1 + tag.e).toFixed(3)}, ${(1 - 0.45 * tag.e).toFixed(3)}) rotate(${(-r).toFixed(3)}rad) scale(${(a * (1 + tag.w)).toFixed(3)}, ${(a * (1 - tag.w)).toFixed(3)})`;
  o !== tag.last && ((tag.last = o), (t.style.transform = o));
  let l = tag.a.toFixed(3);
  t.style.opacity !== l && (t.style.opacity = l),
    tag.a <= 0 && !e && ((tag.shown = !1), (t.style.visibility = "hidden"));
}
var FilmTexture = class extends THREE.VideoTexture {
    constructor() {
      super(...arguments);
      this.fresh = !1;
    }
    set needsUpdate(t) {
      t && (this.fresh = !0);
    }
    send() {
      (this.fresh = !1), (super.needsUpdate = !0);
    }
  },
  FILM_UPLOADS_PER_FRAME = COARSE ? 2 : 3,
  FILM_UPLOAD_ORDER = [0, 1, -1, 2, -2],
  cardFilms = PROJECTS.map(() => null),
  FILM_KEEP_RANGE = 2,
  filmUploadTick = 0,
  renderCount = 0,
  autoplayBlocked = !1,
  openFilmShownIndex = -1,
  anyCardFilmPlaying = () => cardFilms.some((i) => !!i?.tex && !i.video.paused),
  playCardFilm = (i) =>
    void i.play().catch((e) => {
      e?.name === "NotAllowedError" && (autoplayBlocked = !0);
    });
window.addEventListener("pointerdown", () => (autoplayBlocked = !1), !0);
// (round 118) a film the browser would not start (power saving, some Android browsers) is started inside the
// tap itself (touchend, pointerup, click, a key): from the frame after it the browser refuses it again
for (const type of ["touchend", "pointerup", "click", "keydown"])
  window.addEventListener(
    type,
    () => {
      autoplayBlocked = !1;
      for (const f of cardFilms) f && f.want && !f.video.error && f.video.paused && playCardFilm(f.video);
    },
    !0,
  );
document.addEventListener("visibilitychange", () => !document.hidden && (autoplayBlocked = !1));
addEventListener("pagehide", () => {
  for (let i of cardFilms) i && (i.video.pause(), i.video.removeAttribute("src"), i.video.load());
});
function makeCardFilm(i) {
  let e = document.createElement("video"),
    t = {
      video: e,
      tex: null,
      shown: !1,
      sentAt: 0,
    };
  (e.muted = !0), (e.loop = !0), (e.playsInline = !0), (e.preload = "auto");
  for (let s of ["muted", "playsinline", "webkit-playsinline"]) e.setAttribute(s, "");
  e.addEventListener(
    "loadedmetadata",
    () => (e.currentTime = Math.min(PROJECTS[i].loopAt, Math.max(0, e.duration - 0.5))),
    {
      once: !0,
    },
  );
  let n = () => {
    if (t.tex || !e.videoWidth) return;
    let s = new FilmTexture(e);
    (s.colorSpace = THREE.NoColorSpace), (s.fresh = !0), (t.tex = s);
  };
  return (
    e.addEventListener("playing", () => {
      (autoplayBlocked = !1), "requestVideoFrameCallback" in e ? e.requestVideoFrameCallback(n) : n();
    }),
    (e.src = PROJECTS[i].loop),
    (cardFilms[i] = t)
  );
}
function updateCardFilms() {
  if (!ribbon.ready) return;
  let i = PROJECTS.length,
    e = pageOpen && sheet.project ? PROJECTS.indexOf(sheet.project) : -1,
    t = e >= 0 ? e : listOpen && list.hovered >= 0 ? list.hovered : ribbon.active,
    // (round 118) spared: the active film and its neighbours, then the active film only; never none
    n = spared ? FILM_KEEP_RANGE - spared : FILM_KEEP_RANGE;
  for (let o = 0; o < i; o++) {
    let l = Math.abs(o - t),
      c = Math.min(l, i - l) <= n,
      h = cardFilms[o] ?? (c ? makeCardFilm(o) : null);
    !h ||
      ((h.want = c), h.video.error) ||
      c !== h.video.paused ||
      (c ? autoplayBlocked || playCardFilm(h.video) : h.video.pause());
  }
  let s = cadence.half ? 2 * FILM_UPLOADS_PER_FRAME : FILM_UPLOADS_PER_FRAME;
  for (filmUploadTick++; s-- > 0; ) {
    let o = -1;
    for (let c of FILM_UPLOAD_ORDER) {
      let h = (((t + c) % i) + i) % i,
        u = cardFilms[h];
      if (u?.tex?.fresh && ((o < 0 || u.sentAt < cardFilms[o].sentAt) && (o = h), c === 0)) break;
    }
    if (o < 0) break;
    let l = cardFilms[o];
    l.tex.send(), (l.sentAt = filmUploadTick), l.shown || ((l.shown = !0), ribbon.picture(o, l.tex));
  }
  if (listOpen && list.hovered >= 0) {
    let o = cardFilms[list.hovered];
    o?.tex && o.shown && list.film(list.hovered, o.tex);
  }
  let r = e >= 0 ? cardFilms[e] : null,
    a = r?.tex && r.shown ? e : -1;
  a !== openFilmShownIndex &&
    ((openFilmShownIndex = a),
    (sheet.film0 = sheet2.film0 =
      r?.tex && r.shown
        ? {
            slug: PROJECTS[e].slug,
            tex: r.tex,
          }
        : null));
}
var TILT = {
    lean: 0.7,
    span: 20,
    rest: 4,
    roll: 1,
    across: 30,
    follow: 6,
    shake: 2.2,
    kick: 0.9,
    ring: 4.5,
  },
  tilt = {
    on: !1,
    a: NaN,
    rest: 0,
    lean: 0,
    x: 0,
    xRest: NaN,
    roll: 0,
    kick: 0,
  };
if (COARSE && !REDUCED && typeof DeviceOrientationEvent < "u") {
  let i = () => {
      tilt.on ||
        ((tilt.on = !0),
        addEventListener("deviceorientation", (t) => {
          let n = ribbon.vert ? t.beta : t.gamma,
            s = ribbon.vert ? t.gamma : t.beta;
          n === null || s === null || (Number.isNaN(tilt.a) && (tilt.rest = n), (tilt.a = n), (tilt.x = s));
        }),
        addEventListener("devicemotion", (t) => {
          let n = t.acceleration;
          if (!n || n.x === null) return;
          let s = Math.hypot(n.x, n.y ?? 0, n.z ?? 0);
          s > TILT.shake &&
            (tilt.kick =
              Math.max(Math.abs(tilt.kick), Math.min(1.5, (s - TILT.shake) / 8)) *
              ((ribbon.vert ? (n.y ?? 0) : n.x) < 0 ? -1 : 1));
        }));
    },
    e = DeviceOrientationEvent.requestPermission;
  if (typeof e == "function") {
    let t = !1,
      n = () => {
        removeEventListener("touchend", s, !0), removeEventListener("click", s, !0);
      },
      s = () => {
        if (t || tilt.on) return;
        (t = !0),
          e.call(DeviceOrientationEvent).then(
            (a) => {
              (t = !1), a === "granted" && i(), n();
            },
            () => (t = !1),
          );
        let r = DeviceMotionEvent.requestPermission;
        typeof r == "function" && r.call(DeviceMotionEvent).catch(() => {});
      };
    addEventListener("touchend", s, !0), addEventListener("click", s, !0);
  } else i();
}
function stepTilt(i) {
  if (!tilt.on || Number.isNaN(tilt.a)) return;
  tilt.rest += (tilt.a - tilt.rest) * (1 - Math.exp(-i / TILT.rest));
  let e = Math.max(-1, Math.min(1, (tilt.a - tilt.rest) / TILT.span));
  (tilt.lean += (e - tilt.lean) * damp(TILT.follow, i)),
    Number.isNaN(tilt.xRest) && (tilt.xRest = ribbon.vert ? 0 : tilt.x),
    ribbon.vert || (tilt.xRest += (tilt.x - tilt.xRest) * (1 - Math.exp(-i / TILT.rest)));
  let t = Math.max(-1, Math.min(1, (tilt.x - (ribbon.vert ? 0 : tilt.xRest)) / TILT.across));
  (tilt.roll += (t - tilt.roll) * damp(TILT.follow, i)),
    (tilt.kick *= Math.exp(-i * TILT.ring)),
    ribbon.held(tilt.lean * TILT.lean, tilt.kick * TILT.kick, tilt.roll * TILT.roll);
}
window.addEventListener("click", (i) => {
  i.button === 0 && isOverFilmTag(i.clientX, i.clientY) && afterDrive(closeFilm)();
});
var isPaneOpen = () => state === "newsletter" || state === "profile" || state === "full",
  isLeavingPane = () => driveTag === "unring" || driveTag === "fromFull";
function leavePane() {
  isDriving() ||
    (state === "full"
      ? closeFullList(-1, W / 2, H4 / 2)
      : (state === "newsletter" || state === "profile") && closeRing());
}
var paneDrag = null;
function startPaneDrag(i) {
  i.button === 0 &&
    isPaneOpen() &&
    !isDriving() &&
    (paneDrag = {
      id: i.pointerId,
      x: i.clientX,
      y: i.clientY,
    });
}
list.el.addEventListener("pointerdown", startPaneDrag);
window.addEventListener(
  "pointermove",
  (i) => {
    let e = paneDrag;
    !e ||
      e.id !== i.pointerId ||
      Math.hypot(i.clientX - e.x, i.clientY - e.y) < 10 ||
      ((paneDrag = null),
      leavePane(),
      state === "featured" && (ribbon.down(i), stageEl.setPointerCapture?.(i.pointerId)));
  },
  {
    passive: !0,
  },
);
window.addEventListener("pointerup", () => (paneDrag = null));
stageEl.addEventListener("pointerdown", (i) => {
  startPaneDrag(i),
    !(isDriving() || i.button !== 0) &&
      state === "featured" &&
      (ribbon.down(i), stageEl.setPointerCapture?.(i.pointerId));
});
var SWIPE = {
    reach: 125,
    at: 200,
    tension: 1.2,
    follow: 30,
    followZ: 0.8,
    back: 16,
    backZ: 0.36,
  },
  swipe = {
    px: 0,
    to: 0,
    v: 0,
    on: !1,
    back: !1,
    bow: 0,
  },
  BOW_SPRING = {
    w: 16,
    z: 0.25,
    land: 0.42,
  },
  EDGE_STRETCH_SPRING = {
    w: 10.5,
    z: 0.15,
    px: 0.35,
  },
  NEIGHBOUR_FLIGHT = {
    w: 12.5,
    z: 0.64,
    dur: 0.85,
    bow: 0.2,
  },
  bow = {
    x: 0,
    v: 0,
  };
function stepBow(i, e, t = BOW_SPRING.z, n = BOW_SPRING.w) {
  if (REDUCED) return (bow.x = bow.v = 0);
  let s = Math.max(1, Math.ceil(e * 120));
  for (let r = 0; r < s; r++)
    (bow.v += (n * n * (i - bow.x) - 2 * t * n * bow.v) * (e / s)), (bow.x += bow.v * (e / s));
  return bow.x;
}
function swipeSheet(i) {
  if (!(state !== "sheet" || isDriving() || isTurning())) {
    if ((takeOverEdgeStretch() && (swipe.bow = bow.x), (swipe.on = !0), (swipe.back = !1), Math.abs(i) >= SWIPE.at))
      return commitSwipe(i < 0 ? 1 : -1);
    swipe.to = Math.sign(i) * SWIPE.reach * (1 - Math.exp(-Math.abs(i) / SWIPE.reach));
  }
}
var edgeStretch = {
  on: !1,
  dir: 1,
};
function stepEdgeStretch(i) {
  if (!edgeStretch.on) return;
  let e = ribbon.row,
    t = neighbourPageRect(0);
  e.stretch = -edgeStretch.dir * (i > 0 ? stepBow(0, i, EDGE_STRETCH_SPRING.z, EDGE_STRETCH_SPRING.w) : bow.x);
  let n = t.w * 0.085 * 0.65;
  if (Math.abs(e.stretch) * n < EDGE_STRETCH_SPRING.px && Math.abs(bow.v) * n < 20 * EDGE_STRETCH_SPRING.px)
    return endEdgeStretch();
  if (state !== "sheet") {
    sheet.clip && ((sheet.clip = null), clipInkTo(sheetEl, null));
    return;
  }
  let s = bowedClipRect(t, e.stretch);
  (sheet.clip = s), clipInkTo(sheetEl, s, 22);
}
function endEdgeStretch() {
  edgeStretch.on &&
    ((edgeStretch.on = !1),
    (bow.x = bow.v = 0),
    (ribbon.row.stretch = 0),
    (sheet.clip = null),
    clipInkTo(sheetEl, null));
}
function takeOverEdgeStretch() {
  return edgeStretch.on ? ((edgeStretch.on = !1), (bow.x *= -edgeStretch.dir), (bow.v *= -edgeStretch.dir), !0) : !1;
}
function stepSwipe(i) {
  if (!swipe.on && !swipe.back) return;
  if (state !== "sheet" || isDriving()) return void (swipe.on = swipe.back = !1);
  let e = swipe.back ? SWIPE.back : SWIPE.follow,
    t = swipe.back ? SWIPE.backZ : SWIPE.followZ,
    n = Math.ceil(i * 120);
  for (let s = 0; s < n; s++)
    (swipe.v += (e * e * (swipe.to - swipe.px) - 2 * t * e * swipe.v) * (i / n)), (swipe.px += swipe.v * (i / n));
  if (
    swipe.back &&
    Math.abs(swipe.px) < 0.25 &&
    Math.abs(swipe.v) < 8 &&
    Math.abs(bow.x) < 0.01 &&
    Math.abs(bow.v) < 0.2
  ) {
    (swipe.back = !1),
      (swipe.px = swipe.v = swipe.bow = bow.x = bow.v = 0),
      (sheet.clip = null),
      clipInkTo(sheetEl, null),
      (ribbon.row.pos = ribbon.fly.card),
      (ribbon.row.stretch = 0);
    return;
  }
  followSwipe(i);
}
var bowedClipRect = (i, e) => ({
  x: i.x + 1,
  y: i.y,
  w: Math.max(0, i.w - 2),
  h: i.h,
  bow: e * i.w * 0.085 * 0.65,
});
function followSwipe(i) {
  let e = -swipe.px / (pageBox(W, H4).w + ribbonGap.gap);
  ribbon.row.pos = ribbon.fly.card + e;
  let t = Math.min(1, Math.abs(swipe.px) / SWIPE.reach);
  (swipe.bow = stepBow(Math.sign(swipe.px) * SWIPE.tension * (1 - (1 - t) ** 2), i)), (ribbon.row.stretch = swipe.bow);
  let n = bowedClipRect(neighbourPageRect(-e), swipe.bow);
  (sheet.clip = n), clipInkTo(sheetEl, n, 22);
}
function commitSwipe(i) {
  let e = pageBox(W, H4).w + ribbonGap.gap,
    t = Math.abs(swipe.px) / e;
  turnPage(i, t, Math.max(0, -i * swipe.v) / e);
}
function releaseSwipe() {
  swipe.on && ((swipe.on = !1), (swipe.back = !0), (swipe.to = 0));
}
var mouseSwipe = null,
  swipeEndedRecently = !1;
window.addEventListener("pointerdown", (i) => {
  (swipeEndedRecently = !1),
    !(state !== "sheet" || isDriving() || i.button !== 0 || i.pointerType !== "mouse") &&
      (i.target.closest?.("button, a, input, .fv-bar") ||
        ((mouseSwipe = {
          x: i.clientX,
          y: i.clientY,
          axis: "",
        }),
        sheet.touchStart(i.clientY, i.timeStamp)));
});
window.addEventListener("pointermove", (i) => {
  let e = mouseSwipe;
  if (!e) return;
  let t = i.clientX - e.x,
    n = i.clientY - e.y;
  !e.axis &&
    Math.hypot(t, n) > 6 &&
    ((e.axis = Math.abs(t) > Math.abs(n) ? "x" : "y"), document.documentElement.classList.add("grabbing")),
    e.axis === "y" ? activeFilm() || sheet.touchMove(i.clientY, i.timeStamp) : e.axis === "x" && swipeSheet(t);
});
window.addEventListener(
  "click",
  (i) => {
    !swipeEndedRecently || i.detail === 0 || ((swipeEndedRecently = !1), i.stopPropagation(), i.preventDefault());
  },
  !0,
);
var sideOfSheet = (i) => {
  let e = sheet.rect;
  return i < e.x ? -1 : i > e.x + e.w ? 1 : 0;
};
window.addEventListener("pointerup", (i) => {
  let e = mouseSwipe;
  if (
    ((mouseSwipe = null),
    !e ||
      (sheet.touchEnd(i.timeStamp),
      document.documentElement.classList.remove("grabbing"),
      (swipeEndedRecently = !!e.axis),
      state !== "sheet" || isDriving() || e.axis === "y"))
  )
    return;
  let t = i.clientX - e.x,
    n = i.clientY - e.y;
  swipe.on
    ? Math.abs(t) > 70 && Math.abs(t) > 1.5 * Math.abs(n)
      ? commitSwipe(t < 0 ? 1 : -1)
      : releaseSwipe()
    : Math.hypot(t, n) < 8 && sideOfSheet(i.clientX) !== 0 && turnPage(sideOfSheet(i.clientX));
});
var wheelSwipeSum = 0,
  wheelLastAt = 0,
  wheelLockUntil = 0,
  wheelReleaseTimer = 0;
window.addEventListener("pointerup", (i) => {
  if (!ribbon.drag) return;
  let e = ribbon.up(i);
  e >= 0 && state === "featured" && !isDriving() && openProject(e);
});
window.addEventListener("pointercancel", (i) => ribbon.up(i));
document.addEventListener("pointerleave", () => {
  ribbon.leave(), (cursor.out = !0);
});
window.addEventListener(
  "wheel",
  (i) => {
    if ((i.preventDefault(), !!veil.hidden)) {
      if ((isPaneOpen() && leavePane(), state === "featured" && (!isDriving() || isLeavingPane())))
        return ribbon.wheel(i);
      if (!isDriving() && state === "sheet")
        if (Math.abs(i.deltaX) > Math.abs(i.deltaY)) {
          let e = performance.now();
          if ((e - wheelLastAt > 300 && (wheelSwipeSum = 0), (wheelLastAt = e), e < wheelLockUntil)) return;
          (wheelSwipeSum += i.deltaX * (i.deltaMode === 1 ? 16 : 1)),
            swipeSheet(-wheelSwipeSum),
            swipe.on || ((wheelSwipeSum = 0), (wheelLockUntil = e + 450)),
            clearTimeout(wheelReleaseTimer),
            (wheelReleaseTimer = window.setTimeout(releaseSwipe, 160));
        } else activeFilm() || sheet.wheel(i);
    }
  },
  {
    passive: !1,
  },
);
var touchSwipe = null;
window.addEventListener(
  "touchstart",
  (i) => {
    if (((touchSwipe = null), state !== "sheet" || isDriving() || i.target.closest?.(".fv-bar"))) return;
    let e = i.touches[0];
    (touchSwipe = {
      x: e.clientX,
      y: e.clientY,
      axis: "",
    }),
      sheet.touchStart(e.clientY, i.timeStamp, !0);
  },
  {
    passive: !0,
  },
);
window.addEventListener(
  "touchmove",
  (i) => {
    if (!touchSwipe) return;
    let e = i.touches[0],
      t = e.clientX - touchSwipe.x,
      n = e.clientY - touchSwipe.y;
    !touchSwipe.axis && Math.hypot(t, n) > 14 && (touchSwipe.axis = Math.abs(t) > 1.6 * Math.abs(n) ? "x" : "y"),
      touchSwipe.axis === "y"
        ? activeFilm() || sheet.touchMove(e.clientY, i.timeStamp)
        : touchSwipe.axis === "x" && swipeSheet(t);
  },
  {
    passive: !0,
  },
);
window.addEventListener("touchend", (i) => {
  if (!touchSwipe) return;
  let e = i.changedTouches[0],
    t = e.clientX - touchSwipe.x,
    n = e.clientY - touchSwipe.y;
  swipe.on
    ? Math.abs(t) > 50 && Math.abs(t) > 1.5 * Math.abs(n)
      ? commitSwipe(t < 0 ? 1 : -1)
      : releaseSwipe()
    : !touchSwipe.axis && sideOfSheet(e.clientX) !== 0 && turnPage(sideOfSheet(e.clientX)),
    sheet.touchEnd(i.timeStamp),
    (touchSwipe = null);
});
window.addEventListener("touchcancel", (i) => {
  touchSwipe && (swipe.on && releaseSwipe(), sheet.touchEnd(i.timeStamp), (touchSwipe = null));
});
window.addEventListener("keydown", (i) => {
  let e = i.target?.matches?.("input, textarea");
  if (i.key === "Escape") return afterDrive(closeAnything)();
  if (!e && state === "sheet" && !isDriving()) {
    i.key === "ArrowRight" && turnPage(1), i.key === "ArrowLeft" && turnPage(-1);
    return;
  }
  let t = {
    ArrowRight: 1,
    ArrowLeft: -1,
    ...(ribbon.vert && {
      ArrowDown: 1,
      ArrowUp: -1,
    }),
  }[i.key];
  !e && isPaneOpen() && t && leavePane(),
    !(e || state !== "featured" || (isDriving() && !isLeavingPane())) &&
      (t && stepRibbonBy(t),
      i.key === "Enter" && document.activeElement === document.body && openProject(ribbon.active));
});
var lastWidth = 0,
  lastHeight = 0;
function resizeRenderTargets() {
  sceneTarget.setSize(Math.round(W * dprMax), Math.round(H4 * dprMax)),
    compositeTarget.setSize(Math.round(W * dprMax), Math.round(H4 * dprMax)),
    compositeTargetPlain !== compositeTarget &&
      compositeTargetPlain.setSize(Math.round(W * dprInitial), Math.round(H4 * dprInitial));
}
function applySize(i = !1) {
  if (
    (!i && lastWidth === window.innerWidth && lastHeight === window.innerHeight) ||
    !window.innerWidth ||
    !window.innerHeight
  )
    return;
  (W = window.innerWidth),
    (H4 = window.innerHeight),
    lastWidth && W !== lastWidth && !isDriving() && revertSplitsIn(sheetEl),
    lastWidth && (W !== lastWidth || H4 !== lastHeight) && revertSplitsIn(ringEl),
    (lastWidth = W),
    (lastHeight = H4),
    renderer.setPixelRatio(dprInitial),
    renderer.setSize(W, H4),
    resizeRenderTargets(),
    press.resize(W, H4),
    themeWipe.resize(W, H4, dprInitial),
    veilOrb?.resize(W, H4);
  for (let t of allInks) t.resize(W, H4, dprInitial);
  printSheetInk?.resize(W, H4, dprInitial), printSheet?.resize(W, H4);
  for (let t of [uiReveal, ...sheetSlots.map((n) => n.un)]) t.resize(W, H4);
  ribbon.resize(W, H4);
  let e = document.documentElement.classList.contains("upright");
  document.documentElement.classList.toggle("upright", ribbon.vert),
    unveiled && e !== ribbon.vert && !REDUCED && playTextReveal(navButtons.root, 60, 0),
    list.resize(W, H4, dprInitial),
    sheet.resize(W, H4),
    sheet2.resize(W, H4),
    layoutRibbon(),
    (compositor.u.uQuality.value = COARSE || Math.min(W, H4) < 600 ? 0 : 1),
    ringEl.style.setProperty("--ring", `${Math.round(2 * ringGeometry2().rin)}px`),
    (state === "newsletter" || state === "profile") && fitPane(state);
}
var resizeRafId = 0,
  lastResizeAt = 0,
  resizeTimer = 0,
  settleResize = () => {
    (lastResizeAt = performance.now()), applySize(), unveiled && frame(0, !0);
  };
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer),
    (resizeTimer = window.setTimeout(settleResize, 140)),
    !(resizeRafId || performance.now() - lastResizeAt < 90) &&
      (resizeRafId = requestAnimationFrame(() => {
        (resizeRafId = 0), settleResize();
      }));
});
applySize(!0);
var cadence = {
    t: 0,
    n: 0,
    sum: 0,
    ups: 0,
    wait: COARSE ? 2.5 : 3.5,
    step: 0,
    down: !1,
    beat: 1 / 60,
    last: -1,
    was: !1,
    bad: 0,
    held: !1,
    on: 0,
    half: !1,
    skip: 0,
    halfAt: 0,
    halfFor: 6,
  },
  MAX_RATIO_UPS = COARSE ? 0 : 2,
  trial = {
    done: !COARSE || DEBUG_GL,
    n: 0,
    sum: 0,
    worst: 0,
    last: -1,
    appear: -1,
    again: !1,
    films: 0,
  },
  TRIAL_FILM_WAIT = 3,
  trialFilmWaiting = () => cardFilms.some((i) => !!i && !i.video.paused && !i.shown);
function trialStep(i) {
  let e = trial,
    t = e.last < 0 ? 0 : now - e.last;
  if (
    ((e.last = now),
    (ribbon.forceSpeed = 0.7 * Math.sin(now * 2.1)),
    e.appear < 0 && (e.appear = ribbon.appear),
    (ribbon.appear = 1),
    press.feign(W * (0.5 + 0.12 * Math.sin(now * 1.3)), H4 * (0.5 + 0.3 * Math.sin(now * 6.5))),
    ++e.n <= 8)
  )
    return;
  let n = t / (cadence.beat * i);
  // (round 118, from the watches site's V49.74) a trial that plainly fails (13 of its first 14 judged frames over
  // 1.1 of the beat) is decided at once, by the same rule as at the end of its 20: a near miss is still tried again
  if (
    ((e.sum += n),
    (e.worst = Math.max(e.worst, n)),
    n > 1.1 && (e.late = (e.late || 0) + 1),
    !(e.n < 28) || (e.n >= 22 && e.late >= 13))
  ) {
    if ((e.sum / (e.n - 8) < 1.025 && e.worst < 1.4) || dprMax <= dprMin) {
      (e.done = !0), (ribbon.forceSpeed = null), (ribbon.appear = e.appear), press.lift(), rememberDprMax();
      return;
    }
    if (!e.again && e.sum / (e.n - 8) < 1.25)
      return (
        (e.again = !0),
        void Object.assign(e, {
          n: 0,
          sum: 0,
          worst: 0,
          last: -1,
          late: 0,
        })
      );
    (e.again = !1),
      (dprMax = Math.max(dprMin, dprMax - 0.25)),
      resizeRenderTargets(),
      Object.assign(e, {
        n: 0,
        sum: 0,
        worst: 0,
        last: -1,
        late: 0,
      });
  }
}
function endTrial() {
  (trial.done = !0),
    trial.appear >= 0 && ((ribbon.forceSpeed = null), (ribbon.appear = trial.appear), press.lift()),
    (dprMax = restDpr()),
    resizeRenderTargets();
}
var restDpr = () => dprRemembered || Math.min(dprMax, 1.5),
  frameGaps = [],
  lastFrameDrew = !0,
  displayLooksCapped = () =>
    frameGaps.length < 20 ? !1 : [...frameGaps].sort((e, t) => e - t)[Math.floor(frameGaps.length * 0.2)] > 1.6 / 60;
function cadenceStep(i, e) {
  if (DEBUG_GL || !unveiled || !veil.hidden || cadence.held) return;
  if (cadence.wait > 0) return void (cadence.wait -= Math.min(i, 0.1));
  if (cadence.skip > 0) return void cadence.skip--;
  let t = i / (cadence.beat * e);
  if (t > 4) return;
  (cadence.t += i), cadence.n++, (cadence.sum += t);
  let n = cadence.sum / cadence.n,
    s = cadence.t > (COARSE ? 0.6 : 0.8) && n > (COARSE ? 1.1 : 1.18) && dprMax > dprMin;
  if (cadence.t > 0.8 && n > 1.18 && !COARSE && !cadence.half && cadence.beat < 1 / 100) {
    (cadence.half = !0),
      Object.assign(cadence, {
        t: 0,
        n: 0,
        sum: 0,
      });
    return;
  }
  let r = COARSE && cadence.t > 0.6 && n > 1.1 && dprMax <= dprMin && !themeWipe.lite;
  if (r && ++cadence.bad >= 2)
    return (
      (themeWipe.lite = !0),
      markStop("lite"),
      void Object.assign(cadence, {
        t: 0,
        n: 0,
        sum: 0,
        bad: 0,
      })
    );
  if (r)
    return void Object.assign(cadence, {
      t: 0,
      n: 0,
      sum: 0,
    });
  let a =
    COARSE &&
    !cadence.half &&
    cadence.beat > 1 / 100 &&
    cadence.t > 0.6 &&
    n > 1.1 &&
    dprMax <= dprMin &&
    themeWipe.lite;
  if (a && ++cadence.bad >= 2)
    return (
      Object.assign(cadence, {
        half: !0,
        halfAt: now,
      }),
      report?.note("rate", 0, "half"),
      void Object.assign(cadence, {
        t: 0,
        n: 0,
        sum: 0,
        bad: 0,
      })
    );
  if (a)
    return void Object.assign(cadence, {
      t: 0,
      n: 0,
      sum: 0,
    });
  s && (!COARSE || ++cadence.bad >= 2)
    ? markDprDown()
    : s
      ? Object.assign(cadence, {
          t: 0,
          n: 0,
          sum: 0,
        })
      : cadence.t > (COARSE ? 0.6 : 0.8) && COARSE && cadence.bad
        ? ((cadence.bad = 0),
          Object.assign(cadence, {
            t: 0,
            n: 0,
            sum: 0,
          }))
        : cadence.t > 4 &&
          (n < 1.03 && dprMax < dprDevice && cadence.ups < MAX_RATIO_UPS && ((cadence.step = 1), cadence.ups++),
          Object.assign(cadence, {
            t: 0,
            n: 0,
            sum: 0,
          }));
}
function markDprDown() {
  (cadence.down = !0),
    (cadence.ups = MAX_RATIO_UPS),
    Object.assign(cadence, {
      t: 0,
      n: 0,
      sum: 0,
      bad: 0,
    });
}
function applyDprDown() {
  !cadence.down ||
    !isQuietForTuning() ||
    ((cadence.down = !1),
    (dprMax = Math.max(dprMin, dprMax - 0.25)),
    report?.note("size", 0, `down to ${dprMax}`),
    rememberDprMax(),
    Object.assign(cadence, {
      t: 0,
      n: 0,
      sum: 0,
      bad: 0,
    }),
    markStop("res"),
    resizeRenderTargets());
}
var isQuietForTuning = () =>
  !isDriving() &&
  !edgeStretch.on &&
  !ribbon.drag &&
  ribbon.sc.speed < 0.05 &&
  sheet.sc.touchY === null &&
  (!pageOpen || (Math.abs(sheet.sc.vel) < 2 && Math.abs(sheet.pull) < 0.002)) &&
  (!listOpen || !list.moving());
function restoreFullRate() {
  !COARSE ||
    !cadence.half ||
    now - cadence.halfAt < cadence.halfFor ||
    !isQuietForTuning() ||
    ((cadence.half = !1),
    (cadence.halfFor *= 2),
    report?.note("rate", 0, "full"),
    Object.assign(cadence, {
      t: 0,
      n: 0,
      sum: 0,
      bad: 0,
    }));
}
function applyDprUp() {
  !cadence.step ||
    !isQuietForTuning() ||
    (COARSE && idle.t < 3) ||
    ((dprMax = Math.min(dprDevice, dprMax + 0.25)),
    report?.note("size", 0, `up to ${dprMax}`),
    (cadence.step = 0),
    rememberDprMax(),
    markStop("res"),
    resizeRenderTargets());
}
document.fonts?.ready.then(() => {
  list.paint();
  for (let i of allInks) i.refresh();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) for (let i of allInks) i.refresh();
});
var veil = queryOne("#veil"),
  veilCount = veil.querySelector(".v-count"),
  veilCredit = makeCredit();
veilCredit.classList.add("v-credit");
veil.appendChild(veilCredit);
function veilPointer(i) {
  let e = veilOrb ? veilOrb.lip : 44,
    t = i.clientX - W / 2,
    n = H4 / 2 - i.clientY,
    s = Math.exp(-(((Math.hypot(t, n) / e - 1) / 0.7) ** 2)),
    r = i.pointerType !== "mouse" || i.buttons > 0;
  orbBand.touch(
    Math.atan2(n, t),
    i.type === "pointerup" || i.type === "pointercancel" || i.type === "pointerleave" ? 0 : s * (r ? 1 : 0.4),
  );
}
for (let i of ["pointerdown", "pointermove", "pointerup", "pointercancel", "pointerleave"])
  veil.addEventListener(i, veilPointer, {
    passive: !0,
  });
var loadShown = 0,
  loaderTime = 0,
  loaderRush = !1;
function loaderStep(i) {
  (loaderTime += i),
    !picturesSettled && warmedUp && (picturesSettled = picturesAllReady() || (pictureWaitSeconds += i) > 6);
  let e = warmedUp && veilFrames >= 6 && trial.done,
    t = REDUCED ? 0.3 : 1.3;
  COARSE && e && loaderTime > t && (loaderRush = !0);
  let n = 1 - Math.pow(1 - clamp01((loaderTime - 0.6) / 6), 3),
    s = COARSE ? (loaderRush ? 1 : 0.97 * n) : Math.min(ribbon.loaded / PROJECTS.length, (loaderTime - 0.25) / t);
  (loadShown += (Math.max(s, 0) - loadShown) * damp(loaderRush ? 12 : 5, i)),
    s >= 1 && loadShown > 0.985 && (loadShown = 1);
  let r = `${Math.round(loadShown * 100)}%`;
  veilCount.textContent !== r && (veilCount.textContent = r), e && loadShown >= 1 && tryUnveil();
}
var unveilRetryQueued = !1;
function tryUnveil() {
  if (!unveiled) {
    if (DEBUG_GL) return unveil();
    if (frameGaps.length < 20) {
      unveilRetryQueued ||
        ((unveilRetryQueued = !0),
        requestAnimationFrame(() => {
          (unveilRetryQueued = !1), tryUnveil();
        }));
      return;
    }
    (cadence.held = displayLooksCapped()), unveil();
  }
}
var wakePictureLoader = () => {},
  pictureLoaderStarted = !1;
async function loadPictures() {
  if (pictureLoaderStarted) return;
  pictureLoaderStarted = !0;
  let i = () =>
      new Promise((p) =>
        "requestIdleCallback" in window
          ? window.requestIdleCallback(() => p(), {
              timeout: 600,
            })
          : setTimeout(p, 90),
      ),
    e = -1,
    t = () => {
      if (!unveiled) return !0;
      let p = ribbon.intro.t >= 1 && ribbon.appear >= 1;
      return (
        p && e < 0 && (e = now),
        p &&
          now - e > (COARSE ? 4 : 1) &&
          !ribbon.drag &&
          ribbon.sc.speed < 0.01 &&
          performance.now() - ribbon.last > 700 &&
          Math.abs(sheet.pull) < 0.01
      );
    },
    n = (p) => pageOpen && !!sheet.project?.takes.some((v) => v.src === p),
    s = PROJECTS.length,
    r = (p, v) => Math.min((((p - v) % s) + s) % s, (((v - p) % s) + s) % s),
    a = Math.max(
      0,
      PROJECTS.findIndex((p) => p.slug === initialHash),
    ),
    o = () => (pageOpen && sheet.project ? PROJECTS.indexOf(sheet.project) : unveiled ? ribbon.active : a),
    l = new Map(PROJECTS.flatMap((p, v) => p.takes.map((_) => [_.src, v]))),
    c = (p) => !unveiled || r(l.get(p) ?? 0, o()) <= 1,
    h = PROJECTS.map((p) => maskPathFor(p.takes[0].src)).filter((p) => !!p);
  if (!unveiled) {
    let p = PROJECTS.flatMap((v) => v.takes.map((_) => _.src));
    for (let v of h) loadPicture(v);
    picturesAllReady = () => [...p, ...h].every((v) => pictureNow(v)) && uploadsIdle();
  }
  let u = [];
  wakePictureLoader = () => {
    for (let p of u.splice(0)) p();
  };
  let f = Promise.resolve(),
    d = (p) => async () => {
      if (!n(p)) {
        for (; !c(p) && !n(p) && !pictureNow(p); ) await new Promise((v) => u.push(v));
        await (f = f.then(async () => {
          for (await new Promise((v) => setTimeout(v, unveiled ? 350 : 0)); !n(p) && !pictureNow(p); ) {
            if ((await i(), !isDriving() && t())) return;
            await whenDriveDone();
          }
        }));
      }
    },
    m = PROJECTS.map((p) => p.takes.map((v) => v.src)),
    g = new Set();
  for (;;) {
    let p = o(),
      v = -1;
    for (let y = 0; y < s; y++) m[y].length && (v < 0 || r(y, p) < r(v, p)) && (v = y);
    if (v < 0) return;
    if (COARSE && unveiled && r(v, p) > 2) {
      await new Promise((y) => u.push(y));
      continue;
    }
    // (round 118) on a phone a picture starts only when the page is quiet, except the open project's own
    if (COARSE && !t() && !n(m[v][0])) {
      await i();
      continue;
    }
    let _ = m[v].shift();
    loadPicture(_, d(_));
    let T = pictureTurn(_).then(() => void g.delete(T));
    g.add(T), g.size >= (COARSE ? 2 : 3) && (await Promise.race(g));
  }
}
var unveiled = !1;
function hideVeil() {
  (veil.hidden = !0), document.documentElement.classList.remove("veiled"), report?.start();
}
function openVeilRing() {
  let i = (getComputedStyle(veil).backgroundColor.match(/[\d.]+/g) ?? ["0", "0", "0"])
    .slice(0, 3)
    .map((e) => parseFloat(e) / 255);
  themeWipe.openVeil(W / H4, i, veilOrb ? veilOrb.lip / H4 : 0.055, orbBand),
    veilOrb?.ride(),
    requestAnimationFrame(() => void (veil.style.background = "transparent")),
    gsap.to(themeWipe, {
      wipe: 1,
      duration: 2,
      ease: "power2.inOut",
      onComplete: () => {
        themeWipe.veilOpened(), hideVeil(), soundtrack.ahead();
      },
    });
}
function unveil() {
  if (unveiled) return;
  if (((unveiled = !0), (glSettledSince = performance.now()), !introEnabled))
    (ribbon.hold = !1),
      (ribbon.appear = 1),
      gsap.to(veil, {
        opacity: 0,
        duration: 0.7,
        ease: "power1.inOut",
        onComplete: () => (hideVeil(), loadPictures(), void soundtrack.ahead()),
      }),
      playTextReveal(navButtons.root, 300, 0);
  else {
    let t = gsap.timeline();
    orbBand.burst();
    for (let n of [veilCount, veilCredit])
      n.animate(
        [
          {
            opacity: 1,
            transform: "none",
          },
          {
            opacity: 0,
            transform: "translateY(6px)",
          },
        ],
        {
          duration: 400,
          easing: "ease-in",
          fill: "forwards",
        },
      );
    t.call(openVeilRing, [], BAND_BURST_SECONDS),
      t
        .call(() => void loadPictures(), [], 0)
        .call(() => void (ribbon.hold = !1), [], 0.45)
        .to(
          ribbon,
          {
            appear: 1,
            duration: 2.1,
            ease: "power1.out",
          },
          0.45,
        ),
      introInkHidden
        ? gsap.to(press, {
            inkIn: 1,
            duration: 1.4,
            ease: "power2.out",
            delay: 1.65,
          })
        : playTextReveal(navButtons.root, 1650, 0);
  }
  let i = initialHash,
    e = PROJECTS.findIndex((t) => t.slug === i);
  i && ribbon.centreOn(Math.max(0, e), !0),
    i === "full" ? openFullList() : i === "newsletter" || i === "profile" ? openRing(i) : e >= 0 && openProject(e);
}
var now = 0,
  coarseQuery = window.matchMedia("(hover: none), (pointer: coarse)"),
  hoverCapable = {
    on: !coarseQuery.matches,
  };
coarseQuery.addEventListener("change", () => (hoverCapable.on = !coarseQuery.matches));
var lastRibbonIds = {
    active: -1,
    hover: -1,
  },
  idle = {
    t: 0,
    x: 0,
    y: 0,
    skip: !1,
    dt: 1 / 60,
  },
  TIMER_BEAT_OFFSET = 0.5,
  MAX_TIMER_FRAMES = 2,
  regulator = {
    on: !1,
    k: 0,
    drawn: 0,
    owed: 0,
    timers: [0, 0],
    raf: 0,
    gap: 0,
    late: 0,
    off: 0,
    n: 0,
  };
function timerFrame(i) {
  if (((regulator.timers[i - 1] = 0), !cadence.held)) return;
  let e = performance.now(),
    t = e - regulator.raf >= cadence.beat * (i - 1 + 0.85) * 1e3;
  if ((unveiled && (regulator.late = t ? regulator.late + 1 : 0), t)) {
    regulator.late >= 3 && (regulator.off = e + 2e3);
    return;
  }
  (regulator.on = !0), (regulator.k = regulator.drawn = i), regulator.n++, gsap.ticker.tick(), (regulator.on = !1);
}
function scheduleTimerFrames(i) {
  for (let e = 1; e <= MAX_TIMER_FRAMES; e++)
    regulator.timers[e - 1] = window.setTimeout(
      timerFrame,
      Math.max(0, i + cadence.beat * (e - 1 + TIMER_BEAT_OFFSET) * 1e3 - performance.now()),
      e,
    );
}
function recordFrameGap(i) {
  unveiled ||
    lastFrameDrew ||
    i <= 0 ||
    (frameGaps.push(i),
    frameGaps.length > 30 && frameGaps.shift(),
    frameGaps.length === 20 &&
      ((cadence.held = displayLooksCapped()),
      cadence.held && !trial.done && dprMax !== restDpr() && ((dprMax = restDpr()), resizeRenderTargets())));
}
function watchCapRecovery(i) {
  !cadence.held ||
    i <= 0 ||
    ((cadence.on = i < 1.6 / 60 ? cadence.on + 1 : 0),
    cadence.on >= 12 &&
      Object.assign(cadence, {
        held: !1,
        wait: 1,
        t: 0,
        n: 0,
        sum: 0,
      }));
}
function frame(i, e) {
  if (
    (i > 0 &&
      !cadence.held &&
      (cadence.beat =
        i < cadence.beat * 1.3
          ? cadence.beat + (i - cadence.beat) * 0.02
          : i > cadence.beat * 1.8
            ? cadence.beat
            : cadence.beat * 1.001),
    applyDprDown(),
    applyDprUp(),
    restoreFullRate(),
    (now += i),
    unveiled || loaderStep(i),
    themeWipe.step(i),
    veil.hidden || ((orbBand.progress = loadShown), orbBand.step(i)),
    veilOrb && (veilOrb.update(i, themeWipe.wipe), (veilOrb.done || veil.hidden) && (veilOrb.free(), (veilOrb = null))),
    updateSoundBars(i),
    !isDriving())
  ) {
    if (state === "sheet") {
      if (ribbonLayoutStamp.w !== W || ribbonLayoutStamp.h !== H4 || ribbonLayoutStamp.card !== ribbon.fly.card) {
        Object.assign(ribbonLayoutStamp, {
          w: W,
          h: H4,
          card: ribbon.fly.card,
        });
        let x = pageBox(W, H4);
        (ribbon.fly.rect = rectToClip(x)), ribbon.setFlyRadius(ribbon.fly.card, 1, x.w, x.h, 22);
      }
    } else if (state === "newsletter" || state === "profile") {
      let x = ringGeometry2();
      (compositorState.c = x.c), (compositorState.r = x.rin * (1 + ringBreath(now)));
    }
  }
  stepSwipe(i),
    stepEdgeStretch(i),
    pageOpen && sheet.update(i, now),
    pageTurning && sheet2.update(i, now),
    stepPlayMorph(i),
    updateFilms(i),
    planReels(),
    primeFilm(),
    (ribbon.fly.squeeze = state === "sheet" && !isDriving() ? sheet.squeeze : ribbon.fly.squeeze * (1 - damp(6.3, i))),
    ribbonLive && !wipeCapture.frozen && ribbon.update(i, now),
    listOpen && list.update(i),
    wipeCapture.frozen && (frozenTime += i),
    (liveTimeUniform.value = now - frozenTime),
    ribbon.active !== lastRibbonIds.active &&
      (state === "featured" &&
        unveiled &&
        ribbon.intro.t >= 1 &&
        soundtrack.tick(ribbon.sc.speed, Math.sign(ribbon.sc.vel)),
      (lastRibbonIds.active = ribbon.active),
      wakePictureLoader()),
    ribbon.hovered !== lastRibbonIds.hover &&
      (ribbon.hovered >= 0 && soundtrack.hover(), (lastRibbonIds.hover = ribbon.hovered));
  let t = activeDrive ? Math.sin(Math.PI * activeDrive.progress()) * driveWeight : 0,
    n = Math.min(1, Math.max(t, ribbon.sc.speed * 0.8, pageOpen ? Math.abs(sheet.pull) * 0.6 : 0));
  themeWipe.energy += (n - themeWipe.energy) * damp(n > themeWipe.energy ? 10 : 4, i);
  let s = state === "full" && listOpen && list.open > 0.35 ? 1 : 0;
  (stillSmooth = Math.abs(s - stillSmooth) < 0.002 ? s : stillSmooth + (s - stillSmooth) * damp(3, i)),
    (press.still = stillSmooth),
    press.update(i);
  let r = damp(16, i);
  (cursor.x += (cursor.tx - cursor.x) * r),
    (cursor.y += (cursor.ty - cursor.y) * r),
    stepMagnet(),
    tagStep(i),
    updateCardFilms(),
    stepTilt(i);
  let a = Math.round(cursor.x * 10) / 10,
    o = Math.round(cursor.y * 10) / 10;
  hoverCapable.on &&
    (a !== cursor.wx || o !== cursor.wy) &&
    ((cursor.wx = a), (cursor.wy = o), (cursor.el.style.transform = `translate3d(${a}px, ${o}px, 0)`));
  let l = state === "sheet" && !isDriving() && cursor.seen ? sideOfSheet(cursor.tx) : 0,
    c = ribbon.fly;
  (c.peekL += ((l < 0 ? 1 : 0) - c.peekL) * damp(9, i)), (c.peekR += ((l > 0 ? 1 : 0) - c.peekR) * damp(9, i));
  let h = (state === "featured" && ribbon.hovered >= 0) || l !== 0 ? "pointer" : "";
  hoverCapable.on && stageEl.style.cursor !== h && (stageEl.style.cursor = h);
  let u =
      isDriving() ||
      cursor.tx !== idle.x ||
      cursor.ty !== idle.y ||
      !!ribbon.drag ||
      ribbon.sc.speed > 0.002 ||
      Math.abs(ribbon.sc.target - ribbon.sc.current) > 0.001 ||
      ribbon.appear < 1 ||
      ribbon.intro.t < 1 ||
      state === "newsletter" ||
      state === "profile" ||
      (pageOpen && (Math.abs(sheet.pull) > 0.002 || Math.abs(sheet.squeeze) > 0.005)) ||
      (listOpen && list.moving()),
    f = u || themeWipe.wipe < 1;
  (idle.x = cursor.tx), (idle.y = cursor.ty), (idle.t = f ? 0 : idle.t + i), (idle.dt += (i - idle.dt) * 0.05);
  let d = cadence.half || (COARSE && idle.dt < 1 / 100);
  if (!e || (!DEBUG_GL && (d || idle.t > 2.5) && (idle.skip = !idle.skip))) {
    uiInk.update(now);
    for (let x of sheetSlots) x.ink.pump();
    return;
  }
  if (
    (f && cadence.was && themeWipe.wipe >= 1 && cadenceStep(now - cadence.last, d ? 2 : 1),
    (cadence.was = f),
    (cadence.last = now),
    !warmedUp)
  ) {
    renderer.setRenderTarget(null), renderer.setClearColor(ribbon.bg, 1), renderer.clear(), (lastFrameDrew = !1);
    return;
  }
  if (
    (!unveiled && !trial.done && picturesSettled && frameGaps.length >= 20 && displayLooksCapped() && endTrial(),
    !unveiled &&
      veilFrames++ >= 6 &&
      (!picturesSettled || (trial.done && !COARSE) || (!trial.done && frameGaps.length < 20)))
  ) {
    lastFrameDrew = !1;
    return;
  }
  (lastFrameDrew = !0),
    !unveiled && !trial.done && (!trialFilmWaiting() || (trial.films += i) > TRIAL_FILM_WAIT) && trialStep(d ? 2 : 1);
  let m = !isDriving() && filmCovering(),
    g = compositorState.on >= 0.5 || (pageTurning && sheet2.showing) || (pageOpen && sheet.showing && !m),
    p = COARSE && ribbonLive && !listOpen && compositorState.on < 0.5,
    v = () => {
      if ((renderCount++, ribbonLive && ribbon.render(sceneTarget), listOpen && list.render(), g)) {
        let x = p ? sceneTarget : currentCompositeTarget();
        p || compositor.render(renderer, W, H4, now, x), pageTurning && sheet2.render(x), pageOpen && sheet.render(x);
      }
      return g
        ? (p ? sceneTarget : currentCompositeTarget()).texture
        : compositorState.a === 1
          ? list.rt.texture
          : sceneTarget.texture;
    },
    _ = !ringEl.hidden && compositorState.on >= 0.5 && (!ringPanes.newsletter.hidden || !ringPanes.profile.hidden);
  if ((press.hole(_ ? compositorState : null, now, paneBox, uiReveal.lift), inkSheets)) {
    press.reveal(uiReveal);
    let E = !ringEl.hidden && !ringPanes.newsletter.hidden ? newsletterField.getBoundingClientRect() : null;
    if (
      (press.neon(
        E && {
          x: E.left,
          y: E.top + uiReveal.lift,
          w: E.width,
          h: E.height,
        },
        dashStyle.lw,
        dashStyle.glow,
        ((now % 5) / 5) * Math.PI * 2,
        ((now % 2.4) / 2.4) * Math.PI * 2,
        uiReveal.fade,
      ),
      press.ui(ribbonLabelFade.a, ribbonLabelFade.lift),
      press.squeeze(ribbon.fly.squeeze),
      sheetSlots.forEach((R, I) => {
        let L = !R.el.hidden;
        L && R.live && R.ink.update(now);
        let D = R.el === sheet.el ? sheet : sheet2;
        L && ((R.prog = D.progress), (R.ring = D.stacked ? null : ringGeometry(R.el))),
          press.layer(I ? 1 : 0, L ? R : null, D.rect);
      }),
      themeWipe.wipe >= 1 && stalePrintTextures.length)
    )
      for (let R of stalePrintTextures.splice(0)) R.dispose();
    if (unveiled && idle.t > 1.2 && !isDriving() && !pageTurning) {
      if (pendingPrint)
        pendingPrint.key === printKey() && storePrint(pendingPrint.p, pendingPrint.at, pendingPrint.key),
          (pendingPrint = null);
      else if (now - markedAt > 1) {
        let R = nextProjectToPrint(),
          I = R && capturePrint(R);
        R &&
          I &&
          (pendingPrint = {
            p: R,
            at: I,
            key: printKey(),
          }),
          (markedAt = now);
      }
    }
  }
  urlSync.want !== null &&
    !urlSync.due &&
    !isDriving() &&
    now - urlSync.at > 0.3 &&
    ((urlSync.due = !0), setTimeout(flushUrl)),
    unveiled &&
      idle.t > 1.2 &&
      !isDriving() &&
      themeWipe.wipe >= 1 &&
      state === "featured" &&
      now - lastIdleCheckAt > 0.5 &&
      ((lastIdleCheckAt = now), allocateTargetStep()),
    unveiled &&
      state === "sheet" &&
      idle.t > 0.6 &&
      !isDriving() &&
      themeWipe.wipe >= 1 &&
      !anyFilm() &&
      playGlyphPieces.key !== playGlyphKey() &&
      capturePlayGlyph();
  let T = !1,
    y = !1,
    b = !1,
    w = null;
  if (themeWipe.wipe < 1 && wipeCapture.ink) {
    let x = COARSE && !!wipeCapture.scene && !u && !listOpen && !ribbon.easing && isQuietForTuning(),
      E = anyCardFilmPlaying();
    (b = x && E && wipeCapture.tongue), (y = x && E && !wipeCapture.tongue && !!wipeCapture.now);
    let R = x && !E;
    (T = R),
      (wipeCapture.turn = !wipeCapture.turn),
      (R || (y && !wipeCapture.turn)) && wipeCapture.kept && wipeCapture.scene
        ? (w = wipeCapture.scene.texture)
        : (applyThemeColours(wipeCapture.from),
          list.showOld(!0),
          (w = v()),
          list.showOld(!1),
          applyThemeColours(isLight ? 1 : 0),
          (R || y) && wipeCapture.scene && (themeWipe.copy(w, wipeCapture.scene), (w = wipeCapture.scene.texture)),
          (wipeCapture.kept = R || y)),
      COARSE && press.eqTint(soundIconBox.was),
      press.render(w, wipeCapture.ink.texture, themeWipe.old, wipeCapture.old, paperLevel(wipeCapture.from)),
      COARSE && press.eqTint(soundIconBox.c);
  }
  let M;
  b && w
    ? ((M = w), (wipeCapture.nowKept = !1))
    : (T || (y && wipeCapture.turn)) && wipeCapture.nowKept && wipeCapture.now
      ? (M = wipeCapture.now.texture)
      : ((M = v()),
        (wipeCapture.nowKept = !1),
        (T || y) &&
          wipeCapture.now &&
          (themeWipe.copy(M, wipeCapture.now), (M = wipeCapture.now.texture), (wipeCapture.nowKept = !0))),
    (wipeCapture.frozen = T && wipeCapture.nowKept),
    uiInk.update(now),
    (pendingRingPane || ringJustClosed) &&
      uiInk.quiet(ringEl) &&
      (pendingRingPane && state === pendingRingPane
        ? showRingPane(pendingRingPane)
        : ringJustClosed && state !== "newsletter" && state !== "profile" && uiReveal.clear(),
      (pendingRingPane = null),
      (ringJustClosed = !1)),
    press.render(M, uiInk.tex, themeWipe.target),
    themeWipe.render(i);
}
var frameProbe = null;
setState("featured");
gsap.ticker.add((i, e) => {
  let t = Math.min(Math.max(e / 1e3, 0), 0.05);
  if (regulator.on) {
    (regulator.owed += cadence.beat - t), (t = cadence.beat), frame(t, !0);
    return;
  }
  let n = performance.now();
  (regulator.gap = regulator.raf ? (n - regulator.raf) / 1e3 : 0),
    (regulator.raf = n),
    recordFrameGap(regulator.gap),
    watchCapRecovery(regulator.gap),
    frameProbe?.raf();
  for (let a = 0; a < MAX_TIMER_FRAMES; a++) clearTimeout(regulator.timers[a]);
  let s = Math.round(regulator.gap / cadence.beat),
    r = regulator.drawn > 0 && regulator.drawn >= s;
  (regulator.drawn = 0),
    r ? (regulator.owed -= t) : ((t = Math.max(0, t - regulator.owed)), (regulator.owed = 0), frame(t, !0)),
    cadence.held && n >= regulator.off && scheduleTimerFrames(n);
});
soundtrack.listen();
