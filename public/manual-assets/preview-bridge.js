/* Editor preview only: click a page to jump to the text, and show where the cursor is. */
(function () {
  function fileOf(el) {
    var s = el.closest("[data-file]");
    return s ? s.getAttribute("data-file") : null;
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest("a[href^='#']");
    if (a) {
      e.preventDefault();
      var t = document.getElementById(a.getAttribute("href").slice(1));
      if (t) t.scrollIntoView({ block: "center" });
      return;
    }
    var el = e.target.closest("[data-line]");
    if (!el) return;
    var file = fileOf(el);
    if (!file) return;
    parent.postMessage({ type: "manual:click", file: file, line: Number(el.getAttribute("data-line")) }, "*");
  });
  var current = [];
  window.addEventListener("message", function (e) {
    var d = e.data || {};
    if (d.type !== "manual:highlight") return;
    current.forEach(function (el) { el.classList.remove("src-hl"); });
    current = [];
    var best = null, bestLine = -1;
    document.querySelectorAll('[data-file="' + CSS.escape(d.file) + '"] [data-line]').forEach(function (el) {
      var n = Number(el.getAttribute("data-line"));
      if (n <= d.line && n >= bestLine) {
        if (n > bestLine) { best = []; bestLine = n; }
        best.push(el);
      }
    });
    if (!best) return;
    // A block split across pages appears more than once; mark each piece.
    best.forEach(function (el) { el.classList.add("src-hl"); });
    current = best;
    if (d.scroll) {
      var r = best[0].getBoundingClientRect();
      if (r.top < 60 || r.bottom > window.innerHeight - 60) best[0].scrollIntoView({ block: "center" });
    }
  });
})();
