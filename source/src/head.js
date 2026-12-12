"use strict";
(() => {
  var c = "theme",
    i = "(prefers-color-scheme: light)",
    a = (t) => (t ? "light" : "dark"),
    e = () => window.matchMedia(i).matches;
  function o() {
    try {
      let [t, n] = (localStorage.getItem(c) || "").split("/");
      if (t && n === a(e())) return t === "light";
    } catch {}
    return e();
  }
  document.documentElement.dataset.look = o() ? "light" : "dark";
  document.documentElement.classList.add("veiled");
})();
