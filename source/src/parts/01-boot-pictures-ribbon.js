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
