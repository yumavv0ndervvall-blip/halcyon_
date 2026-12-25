/* =========================================================================
   HALCYON — 인물 관계도 렌더러
   relations.html 과 tools/relations-maker.html 미리보기가 함께 사용합니다.
   window.HALCYON_REL.mount(container, data)  →  { redraw(), destroy() }

   · 관계선 끝에 "@그룹id" 를 쓰면 인물 ↔ 유닛, 유닛 ↔ 유닛 관계가 됩니다.
   · data.extras 의 인물(원작 캐릭터 등)은 점선 테두리 + "원작" 표기로 구분됩니다.
   · 화살표는 인물이나 유닛에 마우스를 올렸을 때만 나타납니다.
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

    /* people = OC roster + extras (canon) */
    var P = {};
    C.list.forEach(function (c) { P[c.id] = { id: c.id, name: c.name, sub: c.code + " · " + c.grade, img: C.img(c), href: C.href(c), canon: false }; });
    (data.extras || []).forEach(function (x) { if (x && x.id) P[x.id] = { id: x.id, name: x.name || x.id, sub: x.sub || "ARCH 원작", img: x.image ? H().asset(x.image) : "", href: "", canon: true, tag: x.tag || "원작" }; });

    var placed = {}, G = {};
    var groups = (data.groups || []).map(function (g) {
      var gg = Object.assign({}, g, { members: (g.members || []).filter(function (id) { if (!P[id] || placed[id]) return false; placed[id] = g; return true; }) });
      G[g.id] = gg; return gg;
    });
    function isG(ref) { return typeof ref === "string" && ref.charAt(0) === "@"; }
    function gid(ref) { return ref.slice(1); }
    function exists(ref) { return isG(ref) ? !!G[gid(ref)] : !!placed[ref]; }
    var links = (data.links || []).filter(function (l) { return l.from && l.to && l.from !== l.to && exists(l.from) && exists(l.to); });
    var thoughts = data.thoughts || {};
    var bundles = data.bundles || [];
    var hidden = {};

    function nameOf(ref) { if (isG(ref)) return G[gid(ref)] ? G[gid(ref)].name : ref; return P[ref] ? P[ref].name : ref; }
    function faceHTML(id, cls) {
      var p = P[id]; if (!p) return "";
      return p.img ? '<img src="' + p.img + '" alt=""' + (cls ? ' class="' + cls + '"' : "") + ' loading="lazy" decoding="async">' : '<span class="mono">' + esc(p.name.replace(/^Dr\.\s*/, "").charAt(0)) + "</span>";
    }
    function groupFace(ref) { var g = G[gid(ref)]; return '<span class="mono" style="border-radius:8px;background:color-mix(in srgb,' + esc(g.color) + ' 35%, #0d111a);font-size:11px">' + esc((g.name || "").replace(/^HARMONY · /, "").slice(0, 3)) + "</span>"; }
    var hasCanon = Object.keys(placed).some(function (id) { return P[id].canon; });

    host.innerHTML =
      '<div class="rel-legend" role="group" aria-label="관계 유형 표시">' + (data.types || []).map(function (t) {
        return '<button type="button" data-type="' + esc(t.id) + '" aria-pressed="true" style="--c:' + esc(t.color) + '"><span class="swatch ' + esc(t.line || "solid") + '" aria-hidden="true"></span>' + esc(t.label) + "</button>";
      }).join("") + (hasCanon ? '<span class="canon-key"><i aria-hidden="true"></i>ARCH 원작 인물</span>' : "") + "</div>" +
      '<div class="rel-board">' +
      groups.map(function (g) {
        return '<section class="rel-group" data-group="' + esc(g.id) + '" style="--g:' + esc(g.color || "#9fb8e6") + '" aria-label="' + esc(g.name) + '"><button type="button" class="rel-group-head" data-gopen="' + esc(g.id) + '">' + esc(g.name) + "</button>" +
          (g.note ? '<p class="rel-group-note">' + esc(g.note) + "</p>" : "") +
          '<div class="rel-nodes">' + g.members.map(function (id) {
            var p = P[id];
            var has = links.some(function (l) { return l.from === id || l.to === id; }) || (thoughts[id] && thoughts[id].length);
            return '<button type="button" class="rel-node' + (has ? " has-links" : "") + (p.canon ? " is-canon" : "") + '" data-id="' + esc(id) + '" style="--g:' + esc(g.color || "#9fb8e6") + '" aria-label="' + esc(p.name) + ' 관계 보기"><span class="rel-node-img">' + faceHTML(id) + "</span><span>" + esc(p.name) + "</span>" + (p.canon ? "<small>" + esc(p.tag) + "</small>" : "") + "</button>";
          }).join("") + "</div></section>";
      }).join("") +
      '<svg class="rel-svg" aria-hidden="true"><defs></defs><g class="links"></g><g class="tags"></g></svg></div>' +
      '<p class="rel-hint">인물이나 유닛 이름에 마우스를 올리면 관계 방향이 표시되고, 누르면 자세한 관계를 볼 수 있습니다.</p>';

    var drawer = doc.querySelector(".rel-drawer");
    if (!drawer) {
      drawer = doc.createElement("aside");
      drawer.className = "rel-drawer";
      drawer.setAttribute("aria-hidden", "true");
      drawer.setAttribute("role", "dialog");
      drawer.innerHTML = '<div class="rel-drawer-head"></div><div class="rel-drawer-body"></div>';
      doc.body.appendChild(drawer);
    }

    var board = host.querySelector(".rel-board"), svgEl = board.querySelector(".rel-svg");
    var defs = svgEl.querySelector("defs"), gLinks = svgEl.querySelector(".links"), gTags = svgEl.querySelector(".tags");
    var focusRef = null, openRef = null, drawnOnce = false;
    defs.innerHTML = (data.types || []).map(function (t) {
      return '<marker id="rel-arrow-' + esc(t.id) + '" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 1 L9 5 L0 9 z" fill="' + esc(t.color) + '"/></marker>';
    }).join("");

    function geo(ref) {
      var b = board.getBoundingClientRect(), el, r;
      if (isG(ref)) {
        el = board.querySelector('.rel-group[data-group="' + gid(ref) + '"]'); if (!el) return null;
        r = el.getBoundingClientRect();
        return { box: true, x: r.left - b.left + r.width / 2, y: r.top - b.top + r.height / 2, w: r.width, h: r.height };
      }
      el = board.querySelector('.rel-node[data-id="' + ref + '"] .rel-node-img'); if (!el) return null;
      r = el.getBoundingClientRect();
      return { x: r.left - b.left + r.width / 2, y: r.top - b.top + r.height / 2, r: r.width / 2 };
    }
    /* point where a ray from (cx,cy) toward (tx,ty) leaves a box/circle, pushed out by pad */
    function edge(g, tx, ty, pad) {
      var dx = tx - g.x, dy = ty - g.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
      if (!g.box) return { x: g.x + ux * (g.r + pad), y: g.y + uy * (g.r + pad) };
      var hw = g.w / 2, hh = g.h / 2;
      var t = Math.min(Math.abs(ux) > 1e-6 ? hw / Math.abs(ux) : Infinity, Math.abs(uy) > 1e-6 ? hh / Math.abs(uy) : Infinity);
      return { x: g.x + ux * (t + pad), y: g.y + uy * (t + pad) };
    }

    function draw(animate) {
      gLinks.innerHTML = ""; gTags.innerHTML = "";
      var pairCount = {};
      links.forEach(function (l, i) {
        if (hidden[l.type]) return;
        var t = types[l.type] || { color: "#9fb8e6", line: "solid", id: "x", label: "" };
        var a = geo(l.from), b = geo(l.to);
        if (!a || !b) return;
        var key = [l.from, l.to].sort().join("|");
        var k = pairCount[key] = (pairCount[key] || 0) + 1;
        var s0 = edge(a, b.x, b.y, 4), e0 = edge(b, a.x, a.y, 6);
        var dx = e0.x - s0.x, dy = e0.y - s0.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
        var bend = (0.14 + (k - 1) * 0.14) * (k % 2 ? 1 : -1) * Math.min(d, 600);
        var mx = (s0.x + e0.x) / 2 - uy * bend, my = (s0.y + e0.y) / 2 + ux * bend;
        var p = doc.createElementNS(NS, "path");
        p.setAttribute("d", "M" + s0.x.toFixed(1) + " " + s0.y.toFixed(1) + " Q" + mx.toFixed(1) + " " + my.toFixed(1) + " " + e0.x.toFixed(1) + " " + e0.y.toFixed(1));
        p.setAttribute("class", "link " + (t.line || "solid") + (isG(l.from) || isG(l.to) ? " to-group" : ""));
        p.setAttribute("stroke", t.color);
        p.setAttribute("data-from", l.from); p.setAttribute("data-to", l.to);
        var mk = "url(#rel-arrow-" + t.id + ")";
        if (l.dir !== "none") p.style.setProperty("--me", mk);
        if (l.dir === "both") p.style.setProperty("--ms", mk);
        gLinks.appendChild(p);
        if (animate && !H().RM && (t.line || "solid") === "solid") {
          var len = p.getTotalLength();
          p.style.setProperty("--len", len); p.style.setProperty("--i", i);
          p.classList.add("draw");
        }
        var lx = 0.25 * s0.x + 0.5 * mx + 0.25 * e0.x, ly = 0.25 * s0.y + 0.5 * my + 0.25 * e0.y;
        var g = doc.createElementNS(NS, "g");
        g.setAttribute("class", "tag"); g.setAttribute("data-from", l.from); g.setAttribute("data-to", l.to);
        var txt = (t.label || "") + (l.label ? " · " + l.label : "");
        var tx = doc.createElementNS(NS, "text"); tx.textContent = txt; tx.setAttribute("x", lx); tx.setAttribute("y", ly + 4); tx.setAttribute("text-anchor", "middle");
        var rc = doc.createElementNS(NS, "rect");
        g.appendChild(rc); g.appendChild(tx); gTags.appendChild(g);
        var w = (tx.getComputedTextLength ? tx.getComputedTextLength() : txt.length * 6) + 16;
        rc.setAttribute("x", lx - w / 2); rc.setAttribute("y", ly - 10); rc.setAttribute("width", w); rc.setAttribute("height", 20); rc.setAttribute("rx", 10); rc.setAttribute("stroke", t.color);
      });
      applyFocus();
    }

    function relatedSet(ref) {
      var set = {}; set[ref] = 1;
      links.forEach(function (l) {
        if (hidden[l.type]) return;
        if (l.from === ref) set[l.to] = 1;
        if (l.to === ref) set[l.from] = 1;
        // links touching a member's unit light the member's unit too
        if (!isG(ref) && placed[ref]) { var mine = "@" + placed[ref].id; if (l.from === mine) set[l.to] = 1; if (l.to === mine) set[l.from] = 1; }
      });
      if (isG(ref) && G[gid(ref)]) G[gid(ref)].members.forEach(function (m) { set[m] = 1; });
      return set;
    }
    function hot(ref, l) {
      if (l.from === ref || l.to === ref) return true;
      if (!isG(ref) && placed[ref]) { var mine = "@" + placed[ref].id; return l.from === mine || l.to === mine; }
      return false;
    }
    function applyFocus() {
      var ref = openRef || focusRef;
      board.classList.toggle("is-focus", !!ref);
      var rel = ref ? relatedSet(ref) : {};
      board.querySelectorAll(".rel-node").forEach(function (n) { var i = n.getAttribute("data-id"); n.classList.toggle("is-related", !!rel[i]); n.classList.toggle("is-active", i === ref); });
      board.querySelectorAll(".rel-group").forEach(function (g) { g.classList.toggle("is-related", !!rel["@" + g.getAttribute("data-group")]); });
      svgEl.querySelectorAll("[data-from]").forEach(function (p) {
        var l = { from: p.getAttribute("data-from"), to: p.getAttribute("data-to") };
        p.classList.toggle("is-hot", !!ref && hot(ref, l));
      });
    }

    function linksOf(ref) { return links.filter(function (l) { return l.from === ref || l.to === ref; }); }
    function between(a, b) { return links.filter(function (l) { return (l.from === a && l.to === b) || (l.from === b && l.to === a); })[0]; }
    function chip(l) { if (!l) return ""; var t = types[l.type]; return t ? '<span class="type" style="--c:' + esc(t.color) + '">' + esc(t.label) + "</span>" : ""; }
    function item(ref, text, l, sub) {
      var face = isG(ref) ? groupFace(ref) : faceHTML(ref);
      var attr = isG(ref) ? ' data-gopen="' + esc(gid(ref)) + '"' : ' data-open="' + esc(ref) + '"';
      return '<button type="button" class="rel-item"' + attr + ">" + face + "<div><b>" + esc(nameOf(ref)) + "</b>" + chip(l) +
        (sub ? '<div class="lbl">' + esc(sub) + "</div>" : "") + (text ? "<p>" + esc(text) + "</p>" : "") + "</div></button>";
    }
    function block(title, inner) { return inner ? '<div><div class="sec-head is-in"><h2>' + esc(title) + "</h2></div>" + inner + "</div>" : ""; }
    function showDrawer(head, body, label) {
      drawer.querySelector(".rel-drawer-head").innerHTML = head + '<button type="button" class="icon-btn rel-drawer-close" aria-label="닫기">' + H().ICON.close + "</button>";
      drawer.querySelector(".rel-drawer-body").innerHTML = body;
      drawer.classList.add("is-open");
      drawer.setAttribute("aria-hidden", "false");
      drawer.setAttribute("aria-label", label);
      setTimeout(function () { var x = drawer.querySelector(".rel-drawer-close"); if (x) x.focus({ preventScroll: true }); }, 60);
    }

    function openPerson(id) {
      var p = P[id]; if (!p) return;
      openRef = id; applyFocus();
      var grp = placed[id];
      var own = thoughts[id] || [];
      var ownIds = own.map(function (t) { return t.to; });
      var linkOnly = linksOf(id).filter(function (l) { return ownIds.indexOf(l.from === id ? l.to : l.from) < 0; });
      var incoming = [];
      Object.keys(thoughts).forEach(function (k) { (thoughts[k] || []).forEach(function (t) { if (t.to === id && k !== id) incoming.push({ from: k, text: t.text }); }); });
      var inB = bundles.filter(function (b) { return (b.members || []).indexOf(id) > -1; });
      var head = (p.img ? '<img src="' + p.img + '" alt="">' : '<span class="mono">' + esc(p.name.charAt(0)) + "</span>") +
        '<div><span class="label">' + esc(grp ? grp.name : "") + "</span><h2>" + esc(p.name) + '</h2><div class="sub">' + esc(p.sub) + "</div>" +
        (p.href ? '<a class="btn open" href="' + p.href + '">PROFILE</a>' : "") + "</div>";
      var body = block(p.name + "의 시선", own.length ? '<div class="rel-list">' + own.map(function (t) { return item(t.to, t.text, between(id, t.to)); }).join("") + "</div>" : '<p class="rel-empty">아직 등록된 내용이 없습니다.</p>') +
        block("연결된 관계", linkOnly.length ? '<div class="rel-list">' + linkOnly.map(function (l) { var o = l.from === id ? l.to : l.from; return item(o, "", l, l.label); }).join("") + "</div>" : "") +
        block("다른 인물의 시선", incoming.length ? '<div class="rel-list">' + incoming.map(function (x) { return item(x.from, x.text, between(id, x.from), "→ " + p.name); }).join("") + "</div>" : "") +
        block("함께 묶인 소개", inB.length ? '<div class="rel-list">' + inB.map(function (b) { return '<div class="panel bundle" style="padding:12px 14px"><div class="bundle-names">' + (b.members || []).map(nameOf).map(esc).join(" · ") + "</div><h3>" + esc(b.title) + "</h3>" + (b.text ? "<p>" + esc(b.text) + "</p>" : "") + "</div>"; }).join("") + "</div>" : "");
      showDrawer(head, body, p.name + " 관계");
    }
    function openGroup(id) {
      var g = G[id]; if (!g) return;
      var ref = "@" + id;
      openRef = ref; applyFocus();
      var ls = linksOf(ref);
      var head = '<span class="mono" style="background:color-mix(in srgb,' + esc(g.color) + ' 30%, #0d111a)">' + esc(g.name.replace(/^HARMONY · /, "").charAt(0)) + '</span><div><span class="label">UNIT</span><h2>' + esc(g.name) + "</h2>" + (g.note ? '<div class="sub">' + esc(g.note) + "</div>" : "") + "</div>";
      var body = block("소속 인물", '<div class="rel-faces">' + g.members.map(function (m) { return '<button type="button" data-open="' + esc(m) + '" aria-label="' + esc(nameOf(m)) + '" title="' + esc(nameOf(m)) + '">' + faceHTML(m) + "</button>"; }).join("") + "</div>") +
        block("유닛과의 관계", ls.length ? '<div class="rel-list">' + ls.map(function (l) { var o = l.from === ref ? l.to : l.from; return item(o, "", l, l.label); }).join("") + "</div>" : '<p class="rel-empty">아직 등록된 관계가 없습니다.</p>');
      showDrawer(head, body, g.name + " 관계");
    }
    function closeDrawer() {
      if (!drawer.classList.contains("is-open")) return;
      drawer.classList.remove("is-open"); drawer.setAttribute("aria-hidden", "true");
      var back = isG(openRef || "") ? board.querySelector('[data-gopen="' + gid(openRef) + '"]') : board.querySelector('.rel-node[data-id="' + openRef + '"]');
      openRef = null; applyFocus();
      if (back) back.focus({ preventScroll: true });
    }

    function onClick(e) {
      var n = e.target.closest(".rel-node, [data-open], [data-gopen]");
      if (n && (host.contains(n) || drawer.contains(n))) {
        if (n.hasAttribute("data-gopen")) openGroup(n.getAttribute("data-gopen"));
        else openPerson(n.getAttribute("data-id") || n.getAttribute("data-open"));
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
      if (drawer.contains(e.target) || e.target.closest(".rel-node, [data-open], [data-gopen]")) return;
      closeDrawer();
    }
    doc.addEventListener("click", onDocClick);
    function refOf(t) { var n = t.closest(".rel-node"); if (n) return n.getAttribute("data-id"); var g = t.closest(".rel-group-head"); return g ? "@" + g.getAttribute("data-gopen") : null; }
    board.addEventListener("pointerover", function (e) { focusRef = refOf(e.target); applyFocus(); });
    board.addEventListener("pointerleave", function () { focusRef = null; applyFocus(); });
    board.addEventListener("focusin", function (e) { var r = refOf(e.target); if (r) { focusRef = r; applyFocus(); } });
    board.addEventListener("focusout", function () { focusRef = null; applyFocus(); });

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
    var imgs = board.querySelectorAll("img"), left = imgs.length;
    if (!left) first();
    imgs.forEach(function (im) {
      if (im.complete) { if (--left <= 0) first(); }
      else { im.addEventListener("load", function () { if (--left <= 0) first(); }, { once: true }); im.addEventListener("error", function () { if (--left <= 0) first(); }, { once: true }); }
    });
    setTimeout(first, 1200);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { if (drawnOnce) draw(false); });

    return {
      redraw: function () { draw(false); },
      open: openPerson,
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
