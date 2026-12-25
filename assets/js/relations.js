/* =========================================================================
   HALCYON — 인물 관계도 렌더러
   relations.html 과 tools/relations-maker.html 미리보기가 함께 사용합니다.
   window.HALCYON_REL.mount(container, data)  →  { redraw(), destroy() }
   ========================================================================= */
(function () {
  "use strict";
  var doc = document;
  var NS = "http://www.w3.org/2000/svg";
  function H() { return window.HALCYON; }
  function esc(s) { return H().esc(s); }

  function mount(host, data, opts) {
    opts = opts || {};
    var C = H().chars();
    var types = {}; (data.types || []).forEach(function (t) { types[t.id] = t; });
    var hidden = {};
    var placed = {};
    var groups = (data.groups || []).map(function (g) {
      return Object.assign({}, g, { members: (g.members || []).filter(function (id) { if (!C.byId[id] || placed[id]) return false; placed[id] = g; return true; }) });
    });
    var links = (data.links || []).filter(function (l) { return placed[l.from] && placed[l.to] && l.from !== l.to; });
    var thoughts = data.thoughts || {};
    var bundles = data.bundles || [];

    function nameOf(id) { return C.byId[id] ? C.byId[id].name : id; }
    function face(id) { return C.byId[id] ? C.img(C.byId[id]) : ""; }

    host.innerHTML =
      '<div class="rel-legend" role="group" aria-label="관계 유형 표시">' + (data.types || []).map(function (t) {
        return '<button type="button" data-type="' + esc(t.id) + '" aria-pressed="true" style="--c:' + esc(t.color) + '"><span class="swatch ' + esc(t.line || "solid") + '" aria-hidden="true"></span>' + esc(t.label) + "</button>";
      }).join("") + "</div>" +
      '<div class="rel-board">' +
      groups.map(function (g) {
        return '<section class="rel-group" style="--g:' + esc(g.color || "#9fb8e6") + '" aria-label="' + esc(g.name) + '"><div class="rel-group-head">' + esc(g.name) + "</div>" +
          (g.note ? '<p class="rel-group-note">' + esc(g.note) + "</p>" : "") +
          '<div class="rel-nodes">' + g.members.map(function (id) {
            var has = links.some(function (l) { return l.from === id || l.to === id; }) || (thoughts[id] && thoughts[id].length);
            return '<button type="button" class="rel-node' + (has ? " has-links" : "") + '" data-id="' + esc(id) + '" style="--g:' + esc(g.color || "#9fb8e6") + '" data-cursor="INFO" aria-label="' + esc(nameOf(id)) + ' 관계 보기"><span class="rel-node-img"><img src="' + face(id) + '" alt="" loading="lazy" decoding="async"></span><span>' + esc(nameOf(id)) + "</span></button>";
          }).join("") + "</div></section>";
      }).join("") +
      '<svg class="rel-svg" aria-hidden="true"><defs></defs><g class="links"></g><g class="tags"></g></svg></div>' +
      '<p class="rel-hint">인물을 누르면 그 인물이 다른 인물을 어떻게 생각하는지 볼 수 있습니다. 마우스를 올리면 연결된 관계만 강조됩니다.</p>' +
      (bundles.length ? '<section class="rel-bundles" style="margin-top:44px"><div class="sec-head"><h2>TOGETHER</h2></div><div class="bundles">' + bundles.map(function (b) {
        var m = (b.members || []).filter(function (id) { return C.byId[id]; });
        return '<article class="panel bundle" data-reveal><div class="bundle-faces">' + m.map(function (id) { return '<button type="button" data-open="' + esc(id) + '" aria-label="' + esc(nameOf(id)) + ' 관계 보기" data-cursor="INFO"><img src="' + face(id) + '" alt=""></button>'; }).join("") +
          '</div><div class="bundle-names">' + m.map(nameOf).map(esc).join(" · ") + "</div><h3>" + esc(b.title) + "</h3>" + (b.text ? "<p>" + esc(b.text) + "</p>" : "") + "</article>";
      }).join("") + "</div></section>" : "");

    // drawer (one per document)
    var drawer = doc.querySelector(".rel-drawer");
    if (!drawer) {
      drawer = doc.createElement("aside");
      drawer.className = "rel-drawer";
      drawer.setAttribute("aria-hidden", "true");
      drawer.setAttribute("role", "dialog");
      drawer.setAttribute("aria-modal", "false");
      drawer.innerHTML = '<div class="rel-drawer-head"></div><div class="rel-drawer-body"></div>';
      doc.body.appendChild(drawer);
    }

    var board = host.querySelector(".rel-board"), svgEl = board.querySelector(".rel-svg");
    var defs = svgEl.querySelector("defs"), gLinks = svgEl.querySelector(".links"), gTags = svgEl.querySelector(".tags");
    var focusId = null, openId = null, drawnOnce = false;

    defs.innerHTML = (data.types || []).map(function (t) {
      return '<marker id="rel-arrow-' + esc(t.id) + '" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 1 L9 5 L0 9 z" fill="' + esc(t.color) + '"/></marker>';
    }).join("");

    function center(id) {
      var n = board.querySelector('.rel-node[data-id="' + id + '"] .rel-node-img');
      if (!n) return null;
      var b = board.getBoundingClientRect(), r = n.getBoundingClientRect();
      return { x: r.left - b.left + r.width / 2, y: r.top - b.top + r.height / 2, r: r.width / 2 };
    }

    function draw(animate) {
      gLinks.innerHTML = ""; gTags.innerHTML = "";
      var pairCount = {};
      links.forEach(function (l, i) {
        var t = types[l.type] || { color: "#9fb8e6", line: "solid", id: "x" };
        if (hidden[l.type]) return;
        var a = center(l.from), b = center(l.to);
        if (!a || !b) return;
        var key = [l.from, l.to].sort().join("|");
        var k = pairCount[key] = (pairCount[key] || 0) + 1;
        var dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
        var sx = a.x + ux * (a.r + 4), sy = a.y + uy * (a.r + 4), ex = b.x - ux * (b.r + 6), ey = b.y - uy * (b.r + 6);
        var bend = (0.16 + (k - 1) * 0.14) * (k % 2 ? 1 : -1) * Math.min(d, 600);
        var mx = (sx + ex) / 2 - uy * bend, my = (sy + ey) / 2 + ux * bend;
        var p = doc.createElementNS(NS, "path");
        p.setAttribute("d", "M" + sx.toFixed(1) + " " + sy.toFixed(1) + " Q" + mx.toFixed(1) + " " + my.toFixed(1) + " " + ex.toFixed(1) + " " + ey.toFixed(1));
        p.setAttribute("class", "link " + (t.line || "solid"));
        p.setAttribute("stroke", t.color);
        p.setAttribute("data-from", l.from); p.setAttribute("data-to", l.to);
        if (l.dir !== "none") p.setAttribute("marker-end", "url(#rel-arrow-" + t.id + ")");
        if (l.dir === "both") p.setAttribute("marker-start", "url(#rel-arrow-" + t.id + ")");
        gLinks.appendChild(p);
        if (animate && !H().RM && (t.line || "solid") === "solid") {
          var len = p.getTotalLength();
          p.style.setProperty("--len", len); p.style.setProperty("--i", i);
          p.classList.add("draw");
        }
        // label
        var lx = 0.25 * sx + 0.5 * mx + 0.25 * ex, ly = 0.25 * sy + 0.5 * my + 0.25 * ey;
        var g = doc.createElementNS(NS, "g");
        g.setAttribute("class", "tag"); g.setAttribute("data-from", l.from); g.setAttribute("data-to", l.to);
        var txt = (t.label ? t.label : "") + (l.label ? " · " + l.label : "");
        var tx = doc.createElementNS(NS, "text"); tx.textContent = txt; tx.setAttribute("x", lx); tx.setAttribute("y", ly + 4); tx.setAttribute("text-anchor", "middle");
        var rc = doc.createElementNS(NS, "rect");
        g.appendChild(rc); g.appendChild(tx); gTags.appendChild(g);
        var w = (tx.getComputedTextLength ? tx.getComputedTextLength() : txt.length * 6) + 16;
        rc.setAttribute("x", lx - w / 2); rc.setAttribute("y", ly - 10); rc.setAttribute("width", w); rc.setAttribute("height", 20); rc.setAttribute("stroke", t.color);
      });
      applyFocus();
    }

    function related(id) {
      var set = {}; set[id] = 1;
      links.forEach(function (l) { if (hidden[l.type]) return; if (l.from === id) set[l.to] = 1; if (l.to === id) set[l.from] = 1; });
      return set;
    }
    function applyFocus() {
      var id = openId || focusId;
      board.classList.toggle("is-focus", !!id);
      var rel = id ? related(id) : {};
      board.querySelectorAll(".rel-node").forEach(function (n) { var i = n.getAttribute("data-id"); n.classList.toggle("is-related", !!rel[i]); n.classList.toggle("is-active", i === id); });
      svgEl.querySelectorAll("[data-from]").forEach(function (p) { p.classList.toggle("is-hot", !!id && (p.getAttribute("data-from") === id || p.getAttribute("data-to") === id)); });
    }

    function linkBetween(a, b) { return links.filter(function (l) { return (l.from === a && l.to === b) || (l.from === b && l.to === a); })[0]; }
    function typeChip(l) { if (!l) return ""; var t = types[l.type]; return t ? '<span class="type" style="--c:' + esc(t.color) + '">' + esc(t.label) + "</span>" : ""; }
    function item(otherId, text, l, sub) {
      return '<button type="button" class="rel-item" data-open="' + esc(otherId) + '"><img src="' + face(otherId) + '" alt=""><div><b>' + esc(nameOf(otherId)) + "</b>" + typeChip(l) +
        (sub ? '<div class="lbl">' + esc(sub) + "</div>" : "") + (text ? "<p>" + esc(text) + "</p>" : "") + "</div></button>";
    }
    function openDrawer(id) {
      var c = C.byId[id]; if (!c) return;
      openId = id; applyFocus();
      var grp = placed[id];
      var own = thoughts[id] || [];
      var ownIds = own.map(function (t) { return t.to; });
      var linkOnly = links.filter(function (l) { return (l.from === id || l.to === id) && ownIds.indexOf(l.from === id ? l.to : l.from) < 0; });
      var incoming = [];
      Object.keys(thoughts).forEach(function (k) { (thoughts[k] || []).forEach(function (t) { if (t.to === id && k !== id) incoming.push({ from: k, text: t.text }); }); });
      var inB = bundles.filter(function (b) { return (b.members || []).indexOf(id) > -1; });
      var href = C.href(c);
      drawer.querySelector(".rel-drawer-head").innerHTML = '<img src="' + face(id) + '" alt=""><div><span class="label">' + esc(grp ? grp.name : "") + "</span><h2>" + esc(c.name) + '</h2><div class="sub">' + esc(c.code) + " · " + esc(c.grade) + "</div>" +
        (href ? '<a class="btn open" href="' + href + '">PROFILE</a>' : "") + '</div><button type="button" class="icon-btn rel-drawer-close" aria-label="닫기">' + H().ICON.close + "</button>";
      var body = "";
      body += '<div><div class="sec-head is-in"><h2>' + esc(c.name) + "의 시선</h2></div>" + (own.length ? '<div class="rel-list">' + own.map(function (t) { return item(t.to, t.text, linkBetween(id, t.to)); }).join("") + "</div>" : '<p class="rel-empty">아직 등록된 내용이 없습니다.</p>') + "</div>";
      if (linkOnly.length) body += '<div><div class="sec-head is-in"><h2>연결된 관계</h2></div><div class="rel-list">' + linkOnly.map(function (l) { var o = l.from === id ? l.to : l.from; return item(o, "", l, l.label); }).join("") + "</div></div>";
      if (incoming.length) body += '<div><div class="sec-head is-in"><h2>다른 인물의 시선</h2></div><div class="rel-list">' + incoming.map(function (x) { return item(x.from, x.text, linkBetween(id, x.from), "→ " + c.name); }).join("") + "</div></div>";
      if (inB.length) body += '<div><div class="sec-head is-in"><h2>함께 묶인 소개</h2></div><div class="rel-list">' + inB.map(function (b) { return '<div class="panel bundle" style="padding:12px 14px"><div class="bundle-names">' + (b.members || []).map(nameOf).map(esc).join(" · ") + "</div><h3>" + esc(b.title) + "</h3>" + (b.text ? "<p>" + esc(b.text) + "</p>" : "") + "</div>"; }).join("") + "</div></div>";
      drawer.querySelector(".rel-drawer-body").innerHTML = body;
      drawer.classList.add("is-open");
      drawer.setAttribute("aria-hidden", "false");
      drawer.setAttribute("aria-label", c.name + " 관계");
      setTimeout(function () { var x = drawer.querySelector(".rel-drawer-close"); if (x) x.focus({ preventScroll: true }); }, 60);
    }
    function closeDrawer() {
      if (!drawer.classList.contains("is-open")) return;
      drawer.classList.remove("is-open"); drawer.setAttribute("aria-hidden", "true");
      var back = board.querySelector('.rel-node[data-id="' + openId + '"]');
      openId = null; applyFocus();
      if (back) back.focus({ preventScroll: true });
    }

    function onClick(e) {
      var n = e.target.closest(".rel-node, [data-open]");
      if (n && host.contains(n) || n && drawer.contains(n)) {
        var id = n.getAttribute("data-id") || n.getAttribute("data-open");
        if (id) openDrawer(id);
        return;
      }
      if (e.target.closest(".rel-drawer-close")) closeDrawer();
    }
    host.addEventListener("click", onClick);
    drawer.addEventListener("click", onClick);
    function onKey(e) { if (e.key === "Escape") closeDrawer(); }
    doc.addEventListener("keydown", onKey);
    function onDocClick(e) {
      if (!drawer.classList.contains("is-open")) return;
      if (drawer.contains(e.target) || e.target.closest(".rel-node, [data-open]")) return;
      closeDrawer();
    }
    doc.addEventListener("click", onDocClick);
    board.addEventListener("pointerover", function (e) { var n = e.target.closest(".rel-node"); focusId = n ? n.getAttribute("data-id") : null; applyFocus(); });
    board.addEventListener("pointerleave", function () { focusId = null; applyFocus(); });
    board.addEventListener("focusin", function (e) { var n = e.target.closest(".rel-node"); if (n) { focusId = n.getAttribute("data-id"); applyFocus(); } });
    board.addEventListener("focusout", function () { focusId = null; applyFocus(); });

    host.querySelector(".rel-legend").addEventListener("click", function (e) {
      var b = e.target.closest("[data-type]"); if (!b) return;
      var t = b.getAttribute("data-type");
      hidden[t] = !hidden[t]; b.setAttribute("aria-pressed", String(!hidden[t]));
      draw(false);
    });

    var ro = "ResizeObserver" in window ? new ResizeObserver(function () { draw(false); }) : null;
    function first() {
      if (drawnOnce) return; drawnOnce = true;
      draw(!opts.noAnimate);
      if (ro) ro.observe(board);
    }
    // wait for avatars to lay out
    var imgs = board.querySelectorAll("img"), left = imgs.length;
    if (!left) first();
    imgs.forEach(function (im) { if (im.complete) { if (--left <= 0) first(); } else im.addEventListener("load", function () { if (--left <= 0) first(); }, { once: true }); im.addEventListener("error", function () { if (--left <= 0) first(); }, { once: true }); });
    setTimeout(first, 1200);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { if (drawnOnce) draw(false); });

    if (H().observe) H().observe(host.querySelectorAll("[data-reveal], .sec-head"));

    return {
      redraw: function () { draw(false); },
      open: openDrawer,
      destroy: function () {
        if (ro) ro.disconnect();
        doc.removeEventListener("keydown", onKey);
        doc.removeEventListener("click", onDocClick);
        drawer.classList.remove("is-open");
        host.innerHTML = "";
      }
    };
  }

  window.HALCYON_REL = { mount: mount };
})();
