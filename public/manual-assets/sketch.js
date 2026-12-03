/*
 * Hand-inked look for the manual (manual.yml: sketch: true).
 * After Paged.js lays out the pages, every box border and chapter rule is redrawn as a slightly
 * uneven ink line with Rough.js. Lines are vector SVG, and the seed comes from each element's
 * place in the book, so the same text always draws the same way (stable PDFs, no flicker).
 */
(function () {
  var BOXES = [
    ".statblock", ".read-aloud", ".tip", ".sidebar", ".item", ".npc", ".location", ".secrets", ".rewards",
    ".quickstats", ".scale", ".cue", ".handout", ".map-card", ".scene-info", ".block-error",
    ".chapter > h1", ".chapter h2", ".toc-title", ".statblock .sb-rule", ".statblock h5",
  ].join(",");

  function px(v) { return parseFloat(v) || 0; }

  window.__sketch = function () {
    if (!window.rough || document.documentElement.dataset.sketch !== "on") return;
    var els = document.querySelectorAll(".pagedjs_page " + BOXES.split(",").join(", .pagedjs_page "));
    var NS = "http://www.w3.org/2000/svg";
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var cs = getComputedStyle(el);
      var w = el.offsetWidth, h = el.offsetHeight;
      if (!w || !h) continue;
      if (el.tagName === "H2") {
        // Section heads get one short brush-like stroke instead of a border.
        var red = getComputedStyle(document.documentElement).getPropertyValue("--red").trim() || "#c8102e";
        var s2 = document.createElementNS(NS, "svg");
        s2.setAttribute("class", "sketch-ink");
        s2.setAttribute("width", 60); s2.setAttribute("height", 8);
        s2.style.cssText = "position:absolute;left:0;bottom:-5px;overflow:visible;pointer-events:none";
        var r2 = rough.svg(s2);
        s2.appendChild(r2.line(0, 4, 44 + (i % 3) * 3, 4 - (i % 2), { stroke: red, strokeWidth: 3.4, roughness: 1.1, bowing: 1.5, disableMultiStroke: true, seed: 11 + i * 7 }));
        if (cs.position === "static") el.style.position = "relative";
        el.appendChild(s2);
        continue;
      }
      var sides = [
        ["top", px(cs.borderTopWidth), cs.borderTopColor],
        ["right", px(cs.borderRightWidth), cs.borderRightColor],
        ["bottom", px(cs.borderBottomWidth), cs.borderBottomColor],
        ["left", px(cs.borderLeftWidth), cs.borderLeftColor],
      ].filter(function (s) { return s[1] > 0.2 && s[2] !== "rgba(0, 0, 0, 0)" && cs["border" + s[0][0].toUpperCase() + s[0].slice(1) + "Style"] !== "none"; });
      if (!sides.length) continue;
      var svg = document.createElementNS(NS, "svg");
      svg.setAttribute("class", "sketch-ink");
      // Sized in % of the box, not fixed pixels: if the box grows after drawing (late styles, a reflow),
      // the frame stretches with it instead of a rule ending up across the text.
      svg.setAttribute("viewBox", "0 0 " + w + " " + h);
      svg.setAttribute("preserveAspectRatio", "none");
      var bl = px(cs.borderLeftWidth), bt = px(cs.borderTopWidth), bx = bl + px(cs.borderRightWidth), by = bt + px(cs.borderBottomWidth);
      svg.style.cssText = "position:absolute;left:" + -bl + "px;top:" + -bt + "px;width:calc(100% + " + bx + "px);height:calc(100% + " + by + "px);overflow:visible;pointer-events:none;z-index:1";
      var rc = rough.svg(svg);
      var seed = 7 + i * 13;
      for (var k = 0; k < sides.length; k++) {
        var s = sides[k], bw = s[1], c = s[2], o = bw / 2, d, x = 2.5; // x: lines run a little past the corner, like a pen stroke
        if (s[0] === "top") d = [-x, o, w + x, o];
        else if (s[0] === "bottom") d = [-x, h - o, w + x, h - o];
        else if (s[0] === "left") d = [o, -x, o, h + x];
        else d = [w - o, -x, w - o, h + x];
        var thick = bw > 2.5;
        var isRule = el.tagName === "H1" || el.classList.contains("toc-title");
        var jitter = ((seed + k) % 5) / 10; // 0–0.4: no two lines quite alike
        svg.appendChild(rc.line(d[0], d[1], d[2], d[3], {
          stroke: c,
          strokeWidth: isRule ? bw * 1.1 : thick ? bw * (0.75 + jitter / 2) : Math.max(bw, 0.8) + jitter,
          roughness: isRule ? 0.8 : thick ? 1.1 + jitter : 1.3 + jitter,
          bowing: isRule ? 2 : thick ? 0.8 : 1 + jitter * 2,
          disableMultiStroke: thick || isRule,
          seed: seed + k,
        }));
      }
      var paths = svg.querySelectorAll("path");
      for (var q = 0; q < paths.length; q++) paths[q].setAttribute("vector-effect", "non-scaling-stroke");
      el.style.borderColor = "transparent";
      if (cs.position === "static") el.style.position = "relative";
      el.appendChild(svg);
    }
  };
})();
