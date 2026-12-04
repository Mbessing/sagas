/* Editor preview only: click a page to jump to the text, and show where the cursor is. */
(function () {
  function fileOf(el) {
    var s = el.closest("[data-file]");
    return s ? s.getAttribute("data-file") : null;
  }
  /* Themes page: hover shows which setting styles a part of the page; a click opens that setting.
     window.__pick is a list of { sel, field, label } in priority order: the first one the pointer is inside wins. */
  var pick = window.__pick;
  var hovered = null, tag = null, lastField = null;
  /* An entry with "edge" only counts in the bottom part of its element (that share of its height): the line
     drawn under a title sits there, the title's text above it. */
  function pickAt(el, y, x) {
    if (!el || !el.closest) return null;
    /* Everything under the pointer, not only the top element: scene art drawn on the sheet sits under the page layers. */
    var stack = x === undefined ? [el] : document.elementsFromPoint(x, y);
    if (!stack.length) stack = [el];
    for (var i = 0; i < pick.length; i++) {
      for (var j = 0; j < stack.length; j++) {
        if (!stack[j].closest) continue;
        var n = stack[j].closest(pick[i].sel);
        if (!n) continue;
        if (pick[i].edge) {
          var r = n.getBoundingClientRect();
          if (y === undefined || y < r.bottom - r.height * pick[i].edge) continue;
        }
        return { el: n, item: pick[i] };
      }
    }
    return null;
  }
  if (pick) {
    document.documentElement.dataset.pick = "1";
    if (window.__pickColor) document.documentElement.style.setProperty("--pick", window.__pickColor);
    /* The studio marks everything one setting changes while the pointer is on that setting. */
    var spotted = [];
    window.addEventListener("message", function (e) {
      var d = e.data || {};
      if (d.type !== "manual:spot") return;
      spotted.forEach(function (el) { el.classList.remove("pick-spot"); });
      spotted = [];
      if (!d.selector) return;
      try { spotted = Array.prototype.slice.call(document.querySelectorAll(d.selector), 0, 200); } catch (err) { return; }
      void document.body.offsetWidth; // restart the fade on parts that were already marked
      spotted.forEach(function (el) { el.classList.add("pick-spot"); });
    });
    tag = document.createElement("div");
    tag.className = "pick-tag";
    /* For a line under a title, the mark goes round the line only, not the whole title. */
    var band = document.createElement("div");
    band.className = "pick-band";
    document.addEventListener("mousemove", function (e) {
      var hit = pickAt(e.target, e.clientY, e.clientX);
      if (hovered && (!hit || hit.el !== hovered)) hovered.classList.remove("pick-hover");
      var field = hit ? hit.item.field : null;
      if (field !== lastField) { lastField = field; parent.postMessage({ type: "manual:hover", field: field }, "*"); }
      if (!hit) { hovered = null; tag.style.display = "none"; band.style.display = "none"; return; }
      if (!tag.isConnected) document.body.appendChild(tag);
      if (!band.isConnected) document.body.appendChild(band);
      hovered = hit.el;
      var r = hovered.getBoundingClientRect();
      var top = r.top;
      if (hit.item.edge) {
        hovered.classList.remove("pick-hover");
        var h = Math.max(10, r.height * hit.item.edge * 0.6);
        top = r.bottom - h * 0.55;
        band.style.cssText = "display:block;left:" + r.left + "px;top:" + top + "px;width:" + r.width + "px;height:" + h + "px";
      } else {
        band.style.display = "none";
        hovered.classList.add("pick-hover");
      }
      tag.textContent = hit.item.label;
      tag.style.display = "block";
      tag.style.left = Math.max(4, r.left) + "px";
      tag.style.top = Math.max(4, top - 24) + "px";
    });
    document.addEventListener("mouseleave", function () {
      if (lastField) { lastField = null; parent.postMessage({ type: "manual:hover", field: null }, "*"); }
      if (hovered) hovered.classList.remove("pick-hover");
      hovered = null;
      tag.style.display = "none";
      band.style.display = "none";
    });
    window.addEventListener("scroll", function () { tag.style.display = "none"; band.style.display = "none"; }, true);
    /* Shortcuts still work after clicking the pages: hand ⌘Z, ⇧⌘Z and ⌘S to the studio. */
    document.addEventListener("keydown", function (e) {
      var k = e.key.toLowerCase();
      if (!(e.metaKey || e.ctrlKey) || (k !== "z" && k !== "s")) return;
      e.preventDefault();
      parent.postMessage({ type: "manual:key", key: k, shift: e.shiftKey }, "*");
    });
  }
  document.addEventListener("click", function (e) {
    if (pick) {
      e.preventDefault();
      var hit = pickAt(e.target, e.clientY, e.clientX);
      if (hit) parent.postMessage({ type: "manual:pick", field: hit.item.field }, "*");
      return;
    }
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
    // Inside a box (a list in Rewards, a paragraph in a tip) mark the box itself, once: a bar on the list
    // and on each item showed up as stray little squares.
    best = best.map(function (el) {
      var top = el, p = el.parentElement;
      while (p && !p.hasAttribute("data-file")) {
        if (p.hasAttribute("data-line")) top = p;
        p = p.parentElement;
      }
      return top;
    }).filter(function (el, i, a) { return a.indexOf(el) === i; });
    // A block split across pages appears more than once; mark each piece.
    best.forEach(function (el) { el.classList.add("src-hl"); });
    current = best;
    if (d.scroll) {
      var r = best[0].getBoundingClientRect();
      if (r.top < 60 || r.bottom > window.innerHeight - 60) best[0].scrollIntoView({ block: "center" });
    }
  });
})();
