/* =========================================================================
   HALCYON — core script v4 (no external libraries)
   ------------------------------------------------------------------------
   · 모든 페이지 공통: 메뉴/푸터 자동 삽입, 커서, 페이지 전환, 스크롤 연출, 이미지 확대
   · 페이지별: 메인 / 로스터 / 프롬프트 / 프로필(JSON → 화면) / 백로그 / 테마송
   · 메뉴 항목을 바꾸려면 아래 NAV 배열만 고치면 됩니다.
   ========================================================================= */
(function () {
  "use strict";

  var NAV = [
    { label: "MAIN", href: "index" },
    { label: "ROSTER", href: "roster" },
    { label: "UNIT", children: [
      { label: "VANGUARD ∅", href: "alpha" },
      { label: "REARGUARD", href: "rearguard" },
      { label: "S.F.S.", href: "sfs" }
    ] },
    { label: "RELATIONS", href: "relations" },
    { label: "PROMPT", href: "prompt" }
  ];

  var FOOTER_TEXT = [
    "<strong>UNOFFICIAL PERSONA ARCHIVE</strong>",
    "<span>이 사이트는 AI(Claude)의 도움을 받아 디자인·제작되었으며, 사이트 내 모든 이미지는 AI 생성 이미지를 포함합니다.</span>"
  ];

  var doc = document;
  var root = doc.documentElement;
  root.classList.add("js");

  var RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FINE = matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* Site root (works from /, /halcyon/ and /tools/) */
  var BASE = (function () {
    var s = doc.currentScript && doc.currentScript.src;
    if (s) return s.replace(/assets\/js\/halcyon\.js.*$/, "");
    return "./";
  })();

  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
  function pad(n) { return String(n).padStart(2, "0"); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function asset(p) {
    if (!p) return "";
    if (/^(https?:|data:|blob:|\/)/.test(p)) return p;
    return BASE + p.replace(/^\.\//, "");
  }
  function pageName() {
    var last = location.pathname.split("/").filter(Boolean).pop() || "index";
    if (location.pathname.slice(-1) === "/") last = "index";
    last = last.replace(/\.html$/, "");
    return last === "halcyon" ? "index" : last;
  }
  function ready(fn) { if (doc.readyState !== "loading") fn(); else doc.addEventListener("DOMContentLoaded", fn); }
  function sGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function sSet(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }

  var ICON = {
    prev: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M10 3 5 8l5 5"/></svg>',
    next: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m6 3 5 5-5 5"/></svg>',
    arrow: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 8h10M9 4l4 4-4 4"/></svg>',
    close: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m3 3 10 10M13 3 3 13"/></svg>',
    play: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M4.5 3v10l8-5z"/></svg>',
    pause: '<svg viewBox="0 0 16 16" fill="currentColor"><rect x="4" y="3" width="2.6" height="10"/><rect x="9.4" y="3" width="2.6" height="10"/></svg>',
    grid: '<svg viewBox="0 0 16 16" fill="currentColor"><rect x="2" y="2" width="5" height="5"/><rect x="9" y="2" width="5" height="5"/><rect x="2" y="9" width="5" height="5"/><rect x="9" y="9" width="5" height="5"/></svg>',
    list: '<svg viewBox="0 0 16 16" fill="currentColor"><rect x="2" y="3" width="12" height="1.5"/><rect x="2" y="7.25" width="12" height="1.5"/><rect x="2" y="11.5" width="12" height="1.5"/></svg>'
  };

  var H = window.HALCYON = window.HALCYON || {};
  H.BASE = BASE; H.asset = asset; H.esc = esc; H.pad = pad; H.ICON = ICON; H.RM = RM;

  /* ------------------------------------------------------------ toast */
  var toastEl, toastT;
  H.toast = function (msg, tag) {
    if (!toastEl) {
      toastEl = doc.createElement("div");
      toastEl.className = "toast";
      toastEl.setAttribute("role", "status");
      doc.body.appendChild(toastEl);
    }
    toastEl.innerHTML = (tag ? "<small>" + esc(tag) + "</small>" : "") + "<span>" + esc(msg) + "</span>";
    clearTimeout(toastT);
    requestAnimationFrame(function () { toastEl.classList.add("is-on"); });
    toastT = setTimeout(function () { toastEl.classList.remove("is-on"); }, 2800);
  };

  var locks = 0;
  H.lock = function (on) { locks = Math.max(0, locks + (on ? 1 : -1)); root.classList.toggle("is-locked", locks > 0); };
  H.trap = function (box, e) {
    if (e.key !== "Tab") return;
    var f = $$('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])', box).filter(function (x) { return x.offsetParent !== null; });
    if (!f.length) return;
    if (e.shiftKey && doc.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && doc.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  };

  /* ------------------------------------------------------- nav & footer */
  function buildNav() {
    if ($(".site-nav") || doc.body.hasAttribute("data-no-chrome")) return;
    var page = pageName();
    var items = NAV.map(function (it) {
      if (it.children) {
        var cur = it.children.some(function (c) { return c.href === page; });
        return '<div class="nav-drop"><button type="button" aria-expanded="false" aria-haspopup="true"' + (cur ? ' class="is-current"' : "") + ">" + esc(it.label) + ' <span class="caret" aria-hidden="true"></span></button><div class="nav-drop-menu">' +
          it.children.map(function (c) { return '<a href="' + BASE + c.href + '"' + (c.href === page ? ' aria-current="page"' : "") + ">" + esc(c.label) + "</a>"; }).join("") + "</div></div>";
      }
      return '<a href="' + BASE + it.href + '"' + (it.href === page ? ' aria-current="page"' : "") + ">" + esc(it.label) + "</a>";
    }).join("");
    var nav = doc.createElement("header");
    nav.className = "site-nav";
    nav.innerHTML = '<div class="site-nav-inner"><a class="brand" href="' + BASE + 'index">HALCYON<small>ARCH PERSONA DATABASE</small></a>' +
      '<nav class="nav-menu" id="navMenu" aria-label="주요 메뉴">' + items + "</nav>" +
      '<button class="nav-toggle" type="button" aria-expanded="false" aria-controls="navMenu">MENU<i aria-hidden="true"></i></button></div>' +
      '<span class="nav-progress" aria-hidden="true"></span>';
    doc.body.insertBefore(nav, doc.body.firstChild);

    var drop = $(".nav-drop", nav), dropBtn = drop && $("button", drop);
    if (drop) {
      dropBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        var o = !drop.classList.contains("is-open");
        drop.classList.toggle("is-open", o);
        dropBtn.setAttribute("aria-expanded", String(o));
      });
      doc.addEventListener("click", function (e) { if (!drop.contains(e.target)) { drop.classList.remove("is-open"); dropBtn.setAttribute("aria-expanded", "false"); } });
    }
    var toggle = $(".nav-toggle", nav);
    function setMenu(o) {
      nav.classList.toggle("menu-open", o);
      toggle.setAttribute("aria-expanded", String(o));
      H.lock(o);
    }
    toggle.addEventListener("click", function () { setMenu(!nav.classList.contains("menu-open")); });
    $$(".nav-menu a", nav).forEach(function (a) { a.addEventListener("click", function () { if (nav.classList.contains("menu-open")) setMenu(false); }); });
    doc.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      if (drop && drop.classList.contains("is-open")) { drop.classList.remove("is-open"); dropBtn.setAttribute("aria-expanded", "false"); dropBtn.focus(); }
      if (nav.classList.contains("menu-open")) { setMenu(false); toggle.focus(); }
    });
    var mq = matchMedia("(min-width: 761px)");
    if (mq.addEventListener) mq.addEventListener("change", function () { if (mq.matches && nav.classList.contains("menu-open")) setMenu(false); });

    var bar = $(".nav-progress", nav), q = false;
    function prog() {
      q = false;
      var max = doc.documentElement.scrollHeight - innerHeight;
      bar.style.setProperty("--p", max > 0 ? Math.min(1, scrollY / max).toFixed(4) : 0);
    }
    addEventListener("scroll", function () { if (!q) { q = true; requestAnimationFrame(prog); } }, { passive: true });
    addEventListener("resize", prog);
    prog();
  }

  function buildFooter() {
    if ($(".site-footer") || doc.body.hasAttribute("data-no-chrome")) return;
    var f = doc.createElement("footer");
    f.className = "site-footer";
    f.innerHTML = '<div class="site-footer-inner">' + FOOTER_TEXT.join("") + "</div>";
    doc.body.appendChild(f);
  }

  function skipLink() {
    var main = $("main");
    if (!main) return;
    if (!main.id) main.id = "main";
    main.setAttribute("tabindex", "-1");
    var a = doc.createElement("a");
    a.className = "skip-link"; a.href = "#" + main.id; a.textContent = "본문으로 건너뛰기";
    a.setAttribute("data-no-veil", "");
    doc.body.insertBefore(a, doc.body.firstChild);
  }

  /* ------------------------------------------------- page transitions */
  var NATIVE_VT = "PageRevealEvent" in window;
  addEventListener("pagereveal", function (e) { if (e.viewTransition) root.classList.add("vt-in"); });
  function transitions() {
    if (NATIVE_VT || RM) return;
    var veil = doc.createElement("div");
    veil.className = "page-veil";
    doc.body.appendChild(veil);
    addEventListener("pageshow", function (e) { if (e.persisted) root.classList.remove("is-leaving"); });
    doc.addEventListener("click", function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest("a[href]");
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download") || a.hasAttribute("data-no-veil")) return;
      var url; try { url = new URL(a.href, location.href); } catch (er) { return; }
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash)) return;
      if (/\.(png|jpe?g|webp|gif|mp3|js|json|zip)$/i.test(url.pathname)) return;
      e.preventDefault();
      root.classList.add("is-leaving");
      setTimeout(function () { location.href = url.href; }, 230);
    });
  }

  /* ------------------------------------------------------------ reveal */
  var io = null;
  H.observe = function (els) {
    els = els.length !== undefined ? els : [els];
    Array.prototype.forEach.call(els, function (el) {
      if (!io) el.classList.add("is-in"); else io.observe(el);
    });
  };
  function reveal() {
    if ("IntersectionObserver" in window && !RM) {
      io = new IntersectionObserver(function (ents) {
        ents.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } });
      }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
    }
    H.observe($$("[data-reveal], [data-reveal-img], .sec-head, .sec_head, .rise, .hero_card"));
  }

  /* ------------------------------------------------------------ cursor */
  function cursor() {
    if (!FINE || RM || doc.body.hasAttribute("data-no-chrome")) return;
    var dot = doc.createElement("div"), ring = doc.createElement("div");
    dot.className = "cursor-dot"; ring.className = "cursor-ring"; ring.innerHTML = "<span></span>";
    doc.body.appendChild(dot); doc.body.appendChild(ring);
    root.classList.add("has-cursor");
    var label = $("span", ring);
    var x = -100, y = -100, rx = -100, ry = -100, raf = null;
    function loop() {
      rx += (x - rx) * 0.2; ry += (y - ry) * 0.2;
      dot.style.transform = "translate(" + x + "px," + y + "px)";
      ring.style.transform = "translate(" + rx.toFixed(1) + "px," + ry.toFixed(1) + "px)";
      raf = Math.abs(x - rx) + Math.abs(y - ry) > 0.2 ? requestAnimationFrame(loop) : null;
    }
    addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      x = e.clientX; y = e.clientY;
      root.classList.add("cursor-on");
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
    doc.addEventListener("pointerleave", function () { root.classList.remove("cursor-on"); });
    addEventListener("blur", function () { root.classList.remove("cursor-on"); });
    addEventListener("pointerdown", function () { root.classList.add("cursor-down"); });
    addEventListener("pointerup", function () { root.classList.remove("cursor-down"); });
    doc.addEventListener("pointerover", function (e) {
      var t = e.target;
      var lab = t.closest && t.closest("[data-cursor]");
      var hov = t.closest && t.closest('a, button, [role="button"], label, select, .zoomable, summary');
      var txt = t.closest && t.closest("input, textarea, [contenteditable]");
      root.classList.toggle("cursor-text", !!txt);
      if (lab) { label.textContent = lab.getAttribute("data-cursor"); root.classList.add("cursor-label"); root.classList.remove("cursor-hover"); }
      else { root.classList.remove("cursor-label"); root.classList.toggle("cursor-hover", !!hov); }
    });
  }

  /* ---------------------------------------------------------- lightbox
     Single click opens; the image grows from where it sits (FLIP). */
  var LB = null;
  function lightbox() {
    LB = doc.createElement("div");
    LB.className = "lightbox";
    LB.setAttribute("role", "dialog");
    LB.setAttribute("aria-modal", "true");
    LB.setAttribute("aria-label", "이미지 크게 보기");
    LB.innerHTML = '<div class="lightbox-dim"></div><img class="lightbox-img" alt=""><button class="lightbox-close" type="button" aria-label="닫기">' + ICON.close + "</button>";
    doc.body.appendChild(LB);
    var img = $(".lightbox-img", LB), busy = false, src = null, lastFocus = null, target = null;

    function fit(w, h) {
      var mw = innerWidth * 0.92, mh = innerHeight * 0.88;
      var s = Math.min(mw / w, mh / h, 1.6);
      var W = Math.round(w * s), Hh = Math.round(h * s);
      return { w: W, h: Hh, x: Math.round((innerWidth - W) / 2), y: Math.round((innerHeight - Hh) / 2) };
    }
    function fromRect(el, t) {
      var r = el.getBoundingClientRect();
      var s = Math.max(r.width / t.w, r.height / t.h);
      var w = t.w * s, h = t.h * s;
      return { x: r.left + (r.width - w) / 2, y: r.top + (r.height - h) / 2, s: s, r: r };
    }
    function open(el) {
      if (busy || LB.classList.contains("is-open")) return;
      var thumb = el.tagName === "IMG" ? el : $("img", el);
      if (!thumb || !thumb.naturalWidth) return;
      busy = true; src = el; lastFocus = doc.activeElement;
      var full = el.getAttribute("data-full") || thumb.currentSrc || thumb.src;
      target = fit(thumb.naturalWidth, thumb.naturalHeight);
      img.src = thumb.currentSrc || thumb.src;
      img.alt = thumb.alt || "";
      img.style.width = target.w + "px"; img.style.height = target.h + "px";
      var f = fromRect(thumb, target);
      var clipX = Math.max(0, (target.w * f.s - f.r.width) / 2 / f.s), clipY = Math.max(0, (target.h * f.s - f.r.height) / 2 / f.s);
      LB.classList.add("is-open");
      H.lock(true);
      var end = "translate(" + target.x + "px," + target.y + "px) scale(1)";
      var anim = img.animate([
        { transform: "translate(" + f.x + "px," + f.y + "px) scale(" + f.s + ")", clipPath: "inset(" + clipY + "px " + clipX + "px)" },
        { transform: end, clipPath: "inset(0px 0px)" }
      ], { duration: RM ? 1 : 560, easing: "cubic-bezier(.16,1,.3,1)", fill: "forwards" });
      thumb.style.visibility = "hidden";
      anim.onfinish = function () {
        busy = false;
        img.style.transform = end; anim.cancel();
        $(".lightbox-close", LB).focus();
        if (full && full !== img.src) { var p = new Image(); p.onload = function () { img.src = full; }; p.src = full; }
      };
    }
    function close() {
      if (busy || !LB.classList.contains("is-open")) return;
      busy = true;
      var thumb = src.tagName === "IMG" ? src : $("img", src);
      var r = thumb.getBoundingClientRect();
      var visible = r.bottom > 0 && r.top < innerHeight;
      var f = fromRect(thumb, target);
      var clipX = Math.max(0, (target.w * f.s - f.r.width) / 2 / f.s), clipY = Math.max(0, (target.h * f.s - f.r.height) / 2 / f.s);
      LB.classList.remove("is-open");
      var frames = visible ?
        [{ transform: img.style.transform, clipPath: "inset(0px 0px)" }, { transform: "translate(" + f.x + "px," + f.y + "px) scale(" + f.s + ")", clipPath: "inset(" + clipY + "px " + clipX + "px)" }] :
        [{ opacity: 1 }, { opacity: 0 }];
      var anim = img.animate(frames, { duration: RM ? 1 : 460, easing: "cubic-bezier(.65,0,.35,1)", fill: "forwards" });
      anim.onfinish = function () {
        thumb.style.visibility = "";
        img.removeAttribute("src"); img.style.transform = ""; anim.cancel();
        busy = false; H.lock(false);
        if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
      };
    }
    LB.addEventListener("click", close);
    LB.addEventListener("keydown", function (e) { H.trap(LB, e); });
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
    doc.addEventListener("click", function (e) {
      var z = e.target.closest && e.target.closest(".zoomable");
      if (!z || z.hasAttribute("data-zoom-off")) return;
      e.preventDefault();
      open(z);
    });
    doc.addEventListener("keydown", function (e) {
      var z = doc.activeElement;
      if ((e.key === "Enter" || e.key === " ") && z && z.classList && z.classList.contains("zoomable")) { e.preventDefault(); open(z); }
    });
    H.zoomPrepare();
  }
  H.zoomPrepare = function (ctx) {
    $$(".zoomable", ctx).forEach(function (z) {
      if (z.tagName !== "A" && z.tagName !== "BUTTON" && !z.hasAttribute("tabindex")) z.setAttribute("tabindex", "0");
      if (!z.hasAttribute("role") && z.tagName !== "A") z.setAttribute("role", "button");
      if (!z.hasAttribute("data-cursor")) z.setAttribute("data-cursor", "VIEW");
      var im = z.tagName === "IMG" ? z : $("img", z);
      if (im && !z.getAttribute("aria-label")) z.setAttribute("aria-label", (im.alt || "이미지") + " 크게 보기");
    });
  };

  /* ---------------------------------------------------------- characters */
  H.chars = function () {
    var C = window.HALCYON_CHARACTERS || { groups: [], list: [] };
    var byId = {}, gById = {};
    C.list.forEach(function (c) { byId[c.id] = c; });
    C.groups.forEach(function (g) { gById[g.id] = g; });
    return { groups: C.groups, list: C.list, byId: byId, gById: gById,
      img: function (c) { return asset(c.image || ("images/profile/" + c.id + "_pf.png")); },
      href: function (c) { return c.page ? BASE + c.page : ""; } };
  };

  /* ------------------------------------------------------------- home */
  function home() {
    var boot = $("[data-boot]");
    var title = $("[data-scramble]");
    function scramble() {
      if (!title || RM) return;
      var final = title.getAttribute("data-scramble");
      var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#";
      var t0 = performance.now(), dur = 1100;
      (function step(now) {
        var p = Math.min(1, (now - t0) / dur);
        var out = "";
        for (var i = 0; i < final.length; i++) {
          var ch = final[i];
          if (ch === " " || ch === "\n") { out += ch; continue; }
          out += (i / final.length < p * 1.15) ? ch : chars[Math.floor(Math.random() * chars.length)];
        }
        title.firstElementChild.textContent = out;
        if (p < 1) requestAnimationFrame(step); else title.firstElementChild.textContent = final;
      })(t0);
    }
    if (boot) {
      if (sGet("hc-boot") || RM) { boot.remove(); scramble(); }
      else {
        sSet("hc-boot", "1");
        boot.hidden = false;
        var lines = $$(".boot-log div", boot), done = false;
        lines.forEach(function (l, i) { setTimeout(function () { l.classList.add("on"); }, 120 + i * 160); });
        requestAnimationFrame(function () { boot.classList.add("go"); });
        var finish = function () {
          if (done) return; done = true;
          boot.classList.add("done");
          setTimeout(scramble, 250);
          setTimeout(function () { boot.remove(); }, 850);
          doc.removeEventListener("keydown", finish);
        };
        boot.addEventListener("click", finish);
        doc.addEventListener("keydown", finish);
        setTimeout(finish, 1500);
      }
    } else scramble();

    var C = H.chars();
    $$('[data-count="roster"]').forEach(function (e) { e.textContent = pad(C.list.length); });
    if (window.HALCYON_PROMPTS) $$('[data-count="prompt"]').forEach(function (e) { e.textContent = pad(window.HALCYON_PROMPTS.length); });
  }

  /* ------------------------------------------------------------ roster */
  function roster() {
    var host = $("[data-roster]");
    if (!host) return;
    var C = H.chars();
    var divisions = [];
    C.groups.forEach(function (g) { var d = g.name; if (divisions.indexOf(d) < 0) divisions.push(d); });

    host.innerHTML = C.groups.map(function (g) {
      var members = C.list.filter(function (c) { return c.group === g.id; });
      if (!members.length) return "";
      return '<section class="roster-group" data-div="' + esc(g.name) + '" style="--g:' + esc(g.color) + '" aria-label="' + esc(g.name + " " + (g.sub || "")) + '">' +
        '<header class="group-head"><i aria-hidden="true"></i><h2>' + esc(g.name) + (g.sub ? "<small>" + esc(g.sub) + "</small>" : "") + "</h2>" +
        (g.page ? '<a class="meta" href="' + BASE + g.page + '">UNIT FILE →</a>' : '<span class="meta">' + esc(g.cls || "") + "</span>") + "</header>" +
        '<div class="card-grid">' + members.map(function (c) {
          var href = C.href(c);
          var tag = href ? "a" : "button";
          return "<" + tag + ' class="card' + (href ? " is-open" : "") + '" ' + (href ? 'href="' + href + '"' : 'type="button"') + ' data-attr="' + esc(c.attr) + '" data-id="' + esc(c.id) + '" data-cursor="' + (href ? "OPEN" : "SOON") + '" aria-label="' + esc(c.name) + (href ? " 프로필 열기" : " — 프로필 준비 중") + '">' +
            '<span class="card-media"><img src="' + C.img(c) + '" alt="" width="650" height="950" loading="lazy" decoding="async"' + (href ? ' style="view-transition-name:pf-' + esc(c.id) + '"' : "") + "></span>" +
            '<span class="card-info"><span class="card-name">' + esc(c.name) + '</span><span class="card-code">' + esc(c.code) + '</span><span class="attr-tag" data-attr="' + esc(c.attr) + '">' + esc(c.grade) + "</span></span></" + tag + ">";
        }).join("") + "</div></section>";
    }).join("") + '<p class="empty" data-empty hidden>조건에 맞는 인원이 없습니다. 필터를 바꿔 보세요.</p>';

    var cards = $$(".card", host);
    var st = { div: "all", attr: "all" };
    var ATTR = [["all", "전체"], ["fire", "불"], ["water", "물"], ["wind", "바람"], ["lightning", "번개"], ["ice", "얼음"], ["plant", "풀"], ["none", "무속성"]];
    var divBox = $("[data-filter-div]"), attrBox = $("[data-filter-attr]");
    function count(fn) { return C.list.filter(fn).length; }
    divBox.innerHTML = [["all", "ALL"]].concat(divisions.map(function (d) { return [d, d]; })).map(function (d) {
      var n = d[0] === "all" ? C.list.length : count(function (c) { return C.gById[c.group] && C.gById[c.group].name === d[0]; });
      return '<button class="chip" type="button" data-v="' + esc(d[0]) + '" aria-pressed="' + (d[0] === "all") + '">' + esc(d[1]) + ' <span class="n">' + pad(n) + "</span></button>";
    }).join("");
    attrBox.innerHTML = ATTR.map(function (a) {
      var n = a[0] === "all" ? C.list.length : count(function (c) { return c.attr === a[0]; });
      if (!n) return "";
      return '<button class="chip" type="button" data-v="' + a[0] + '" aria-pressed="' + (a[0] === "all") + '"' + (a[0] !== "all" ? ' data-attr="' + a[0] + '"' : "") + ">" + (a[0] !== "all" ? '<i aria-hidden="true"></i>' : "") + a[1] + ' <span class="n">' + pad(n) + "</span></button>";
    }).join("");
    var out = $("[data-count-out]"), empty = $("[data-empty]", host);
    function apply(anim) {
      var shown = 0;
      $$(".roster-group", host).forEach(function (g) {
        var dOk = st.div === "all" || g.getAttribute("data-div") === st.div, n = 0;
        $$(".card", g).forEach(function (c) {
          var ok = dOk && (st.attr === "all" || c.getAttribute("data-attr") === st.attr);
          c.hidden = !ok; if (ok) n++;
        });
        g.hidden = !n; shown += n;
      });
      out.innerHTML = "<b>" + pad(shown) + "</b> / " + pad(cards.length) + " RECORDS";
      empty.hidden = shown > 0;
      if (anim && !RM) cards.filter(function (c) { return !c.hidden; }).forEach(function (c, i) {
        c.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 520, delay: Math.min(i, 14) * 26, easing: "cubic-bezier(.16,1,.3,1)", fill: "backwards" });
      });
    }
    [[divBox, "div"], [attrBox, "attr"]].forEach(function (p) {
      p[0].addEventListener("click", function (e) {
        var b = e.target.closest(".chip"); if (!b) return;
        st[p[1]] = b.getAttribute("data-v");
        $$(".chip", p[0]).forEach(function (c) { c.setAttribute("aria-pressed", String(c === b)); });
        apply(true);
      });
    });
    var vt = $("[data-view-toggle]");
    if (vt) {
      vt.innerHTML = '<button class="chip" type="button" data-view="grid" aria-pressed="true">' + ICON.grid.replace("<svg", '<svg width="11" height="11"') + "GRID</button>" +
        '<button class="chip" type="button" data-view="list" aria-pressed="false">' + ICON.list.replace("<svg", '<svg width="11" height="11"') + "LIST</button>";
      var setView = function (v) {
        host.classList.toggle("list-mode", v === "list");
        $$("[data-view]", vt).forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-view") === v)); });
        try { localStorage.setItem("hc-view", v); } catch (e) {}
      };
      vt.addEventListener("click", function (e) { var b = e.target.closest("[data-view]"); if (b) { setView(b.getAttribute("data-view")); apply(true); } });
      var saved; try { saved = localStorage.getItem("hc-view"); } catch (e) {}
      setView(saved === "list" ? "list" : "grid");
    }
    host.addEventListener("click", function (e) {
      var c = e.target.closest("button.card"); if (!c) return;
      H.toast(c.querySelector(".card-name").textContent + "의 프로필은 아직 준비 중입니다.", "RECORD PENDING");
    });
    apply(false);
    $$(".roster-group", host).forEach(function (g) { g.setAttribute("data-reveal", ""); });
  }

  /* ------------------------------------------------------------ prompt */
  function prompts() {
    var strip = $("[data-strip]"), R = window.HALCYON_PROMPTS || [];
    if (!strip || !R.length) return;
    var nowT = $("[data-now-title]"), nowI = $("[data-now-index]"), prev = $("[data-strip-prev]"), next = $("[data-strip-next]");
    var dlg = $("[data-prompt-dialog]"), items = [], act = 0;
    R.forEach(function (r, i) {
      var b = doc.createElement("button");
      b.type = "button"; b.className = "strip-item"; b.setAttribute("data-cursor", "PROMPT");
      b.setAttribute("aria-label", r.title + " 프롬프트 보기 (" + (i + 1) + "/" + R.length + ")");
      b.innerHTML = '<img src="' + asset(r.thumbnail) + '" alt="" decoding="async" loading="' + (i < 10 ? "eager" : "lazy") + '"><span class="strip-cap" aria-hidden="true"><b>' + esc(r.title) + "</b><span>" + pad(i + 1) + " / " + pad(R.length) + "</span></span>";
      b.addEventListener("mouseenter", function () { if (FINE) set(i); });
      b.addEventListener("focus", function () { set(i); });
      b.addEventListener("click", function () { set(i); openD(i); });
      strip.appendChild(b); items.push(b);
    });
    function full(i) {
      var b = items[i]; if (!b || b.dataset.full) return; b.dataset.full = 1;
      var im = new Image(); im.className = "full"; im.alt = ""; im.decoding = "async";
      im.onload = function () { im.classList.add("loaded"); }; im.src = asset(R[i].image);
      b.insertBefore(im, b.children[1]);
    }
    function set(i, scroll) {
      act = Math.max(0, Math.min(R.length - 1, i)); full(act);
      items.forEach(function (b, n) { b.classList.toggle("is-active", n === act); });
      nowT.textContent = R[act].title; nowI.textContent = pad(act + 1) + " / " + pad(R.length);
      prev.disabled = act === 0; next.disabled = act === R.length - 1;
      if (scroll && strip.scrollWidth > strip.clientWidth) items[act].scrollIntoView({ behavior: RM ? "auto" : "smooth", inline: "nearest", block: "nearest" });
    }
    prev.innerHTML = ICON.prev; next.innerHTML = ICON.next;
    prev.addEventListener("click", function () { set(act - 1, true); });
    next.addEventListener("click", function () { set(act + 1, true); });
    strip.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      var n = Math.max(0, Math.min(R.length - 1, act + (e.key === "ArrowRight" ? 1 : -1)));
      items[n].focus(); set(n, true);
    });
    set(0);

    var dT = $("[data-d-title]", dlg), dI = $("[data-d-img]", dlg), dP = $("[data-d-prompt]", dlg), dN = $("[data-d-index]", dlg);
    var dPrev = $("[data-d-prev]", dlg), dNext = $("[data-d-next]", dlg), dCopy = $("[data-d-copy]", dlg), dState = $("[data-d-state]", dlg), dClose = $("[data-d-close]", dlg), cur = 0;
    dPrev.innerHTML = ICON.prev + "PREV"; dNext.innerHTML = "NEXT" + ICON.next; dClose.innerHTML = ICON.close;
    function fill(i) {
      cur = i; var r = R[i];
      dT.textContent = r.title; dP.textContent = r.prompt; dN.textContent = pad(i + 1) + " / " + pad(R.length);
      dI.style.opacity = 0; dI.onload = function () { dI.style.transition = "opacity .5s"; dI.style.opacity = 1; };
      dI.src = asset(r.image); dI.alt = r.title + " 원본 이미지";
      dCopy.textContent = "COPY PROMPT"; dState.textContent = "";
      dPrev.disabled = i === 0; dNext.disabled = i === R.length - 1; set(i);
    }
    function openD(i) { fill(i); dlg.classList.add("is-open"); dlg.setAttribute("aria-hidden", "false"); H.lock(true); setTimeout(function () { dClose.focus(); }, 50); }
    function closeD() { if (!dlg.classList.contains("is-open")) return; dlg.classList.remove("is-open"); dlg.setAttribute("aria-hidden", "true"); H.lock(false); items[cur].focus({ preventScroll: true }); }
    $$("[data-d-dismiss]", dlg).forEach(function (b) { b.addEventListener("click", closeD); });
    dPrev.addEventListener("click", function () { if (cur > 0) fill(cur - 1); });
    dNext.addEventListener("click", function () { if (cur < R.length - 1) fill(cur + 1); });
    dlg.addEventListener("keydown", function (e) {
      H.trap(dlg, e);
      if (e.key === "ArrowLeft" && cur > 0) fill(cur - 1);
      if (e.key === "ArrowRight" && cur < R.length - 1) fill(cur + 1);
    });
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape") closeD(); });
    dCopy.addEventListener("click", function () {
      var t = dP.textContent;
      var ok = function () { dCopy.textContent = "COPIED"; dState.textContent = "클립보드에 복사됨"; };
      var fb = function () {
        var ta = doc.createElement("textarea"); ta.value = t; ta.style.position = "fixed"; ta.style.opacity = 0;
        doc.body.appendChild(ta); ta.select();
        try { doc.execCommand("copy"); ok(); } catch (e) { dState.textContent = "복사할 수 없습니다. 직접 선택해 주세요."; }
        ta.remove();
      };
      if (navigator.clipboard && isSecureContext) navigator.clipboard.writeText(t).then(ok, fb); else fb();
    });
  }

  /* ============================================== PROFILE RENDERER
     프로필 페이지는 <script type="application/json" id="profile-data"> 의 내용으로 그려집니다.
     (profile-maker 가 이 JSON 을 만들고, 다시 불러와 수정할 수 있습니다.) */
  function kvRow(r) {
    var v = r.attr ? '<span class="attr-badge" data-attr="' + esc(r.attr) + '">' + esc(r.v) + "</span>" : esc(r.v);
    return '<div class="kv" data-key="' + esc(String(r.k || "").toLowerCase()) + '"><dt>' + esc(r.k) + "</dt><dd>" + v + "</dd></div>";
  }
  function secHead(t) { return t ? '<div class="sec-head"><h2>' + esc(t) + "</h2></div>" : ""; }
  var R = {
    profile: function (s) {
      return secHead(s.title) + '<div class="pf-grid"><article class="panel pf-statement">' +
        "<div>" + (s.epithetLabel ? '<span class="label">' + esc(s.epithetLabel) + "</span>" : "") + (s.epithet ? '<h3 class="pf-epithet">' + esc(s.epithet) + "</h3>" : "") + (s.text ? '<p class="pf-text">' + esc(s.text) + "</p>" : "") + "</div>" +
        (s.eval ? '<div class="pf-eval">' + (s.evalLabel ? '<span class="label">' + esc(s.evalLabel) + "</span>" : "") + "<blockquote>" + esc(s.eval) + "</blockquote></div>" : "") +
        '</article><article class="panel pf-identity"><div class="pf-identity-head">' + esc(s.identityTitle || "Identity") + '</div><dl class="pf-identity-list" style="display:flex;flex-direction:column;flex:1">' +
        (s.identity || []).map(kvRow).join("") + "</dl></article></div>" +
        (s.extra && s.extra.length ? '<dl class="rows pf-extra">' + s.extra.map(kvRow).join("") + "</dl>" : "");
    },
    rows: function (s) { return secHead(s.title) + '<dl class="rows">' + (s.rows || []).map(kvRow).join("") + "</dl>"; },
    notes: function (s) {
      return secHead(s.title) + '<div class="notes">' + (s.items || []).map(function (n, i) {
        return '<article class="panel" data-reveal style="--i:' + i + '"><span class="label">' + esc(n.k) + '</span><p class="v">' + esc(n.v) + "</p></article>";
      }).join("") + "</div>";
    },
    skills: function (s) {
      var r = s.rampage && (s.rampage.text || s.rampage.title) ? s.rampage : null;
      return secHead(s.title) + '<div class="skills">' + (s.items || []).map(function (k, i) {
        return '<article class="panel skill" data-reveal style="--i:' + i + '"><span class="label no">' + esc(k.no) + "</span><h3>" + esc(k.name) + "</h3><p>" + esc(k.text) + "</p></article>";
      }).join("") + "</div>" +
        (r ? '<div class="rampage"' + (r.attr ? ' data-attr="' + esc(r.attr) + '"' : "") + "><h3>" + esc(r.title) + (r.code ? "<span>" + esc(r.code) + "</span>" : "") + "</h3><p>" + esc(r.text) + "</p></div>" : "");
    },
    tmi: function (s) { return secHead(s.title) + '<ol class="tmi">' + (s.items || []).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ol>"; },
    song: function (s) {
      var wave = ""; for (var i = 0; i < 26; i++) wave += '<span style="--i:' + i + '"></span>';
      return secHead(s.title) + '<div class="panel song" data-song>' +
        '<div class="song-cover" style="background-image:url(\'' + esc(asset(s.cover)) + '\')" role="img" aria-label="테마송 커버"></div>' +
        '<div><div class="song-title">' + esc(s.songTitle) + '</div><div class="song-artist">' + esc(s.artist) + "</div></div>" +
        '<div class="song-time"><span data-cur>00:00</span><span data-dur>00:00</span></div>' +
        '<input type="range" min="0" max="1000" value="0" aria-label="재생 위치">' +
        '<div class="song-ctrl"><button class="song-play" type="button" aria-label="재생" data-play>' + ICON.play + '</button><div class="song-wave" aria-hidden="true">' + wave + "</div>" +
        (s.lyrics ? '<button class="song-lyrics-btn" type="button" data-lyrics-open aria-expanded="false">LYRICS</button>' : "") + "</div>" +
        (s.lyrics ? '<div class="lyrics" aria-hidden="true"><div class="lyrics-head"><span class="label">LYRICS</span><button class="icon-btn" type="button" data-lyrics-close aria-label="가사 닫기">' + ICON.close + '</button></div><div class="lyrics-body">' + esc(s.lyrics) + "</div></div>" : "") +
        (s.audio ? '<audio preload="none" src="' + esc(asset(s.audio)) + '"></audio>' : "") + "</div>";
    },
    interview: function (s) {
      return secHead(s.title) + '<div class="panel interview">' + (s.items || []).map(function (q) {
        return '<div class="qa"><div class="q"><span class="who">Q.</span><span>' + esc(q.q) + '</span></div><div class="a"><span class="who">' + esc(s.name || "") + "</span><span>" + esc(q.a) + "</span></div></div>";
      }).join("") + "</div>";
    },
    backlog: function (s, i) {
      return secHead(s.title) + '<div class="backlog" data-backlog="' + i + '">' +
        '<figure class="backlog-visual" data-reveal-img><img class="zoomable" src="' + esc(asset(s.image)) + '" alt="백로그 이미지" decoding="async"></figure>' +
        '<div class="panel backlog-body"><div class="backlog-meta"><span data-b-count></span><span class="state" data-b-state></span></div>' +
        '<div class="backlog-stage" aria-live="polite"></div>' +
        '<div class="backlog-pager"><span class="count" data-b-count2></span><div class="btns"><button class="btn" type="button" data-b-prev>PREV</button><button class="btn" type="button" data-b-next>NEXT</button></div></div></div></div>';
    }
  };

  function renderProfile() {
    var node = doc.getElementById("profile-data");
    if (!node) return;
    var D;
    try { D = JSON.parse(node.textContent); } catch (e) { console.error("profile-data JSON 오류", e); return; }
    H.profile = D;
    var mount = $("[data-profile]") || doc.body.appendChild(doc.createElement("div"));
    var h = D.hero || {};
    var chars = Array.prototype.map.call(String(h.title || ""), function (c, i) { return c === " " ? " " : '<span class="ch" style="--i:' + i + '">' + esc(c) + "</span>"; }).join("");
    var html = '<main class="profile col"><div class="hero-wrap"><header class="hero_card"' + (h.image ? ' style="--hero-img:url(\'' + esc(asset(h.image)) + '\')"' : "") + ">" +
      '<div class="hero_img" aria-hidden="true" style="view-transition-name:pf-' + esc(D.slug || "x") + '"></div><div class="hero_content">' +
      (h.badge ? '<div class="hero_badge">' + esc(h.badge) + "</div>" : "") +
      (h.label ? '<div class="hero_label">' + esc(h.label) + "</div>" : "") +
      '<h1 class="hero_title" aria-label="' + esc(h.title) + '"><span aria-hidden="true">' + chars + "</span></h1>" +
      (h.phrase ? '<p class="hero_phrase">' + esc(h.phrase) + "</p>" : "") +
      (h.quote ? '<p class="hero_quote">' + esc(h.quote) + "</p>" : "") +
      '</div></header></div><div class="record">';
    var S = D.sections || [];
    for (var i = 0; i < S.length; i++) {
      var s = S[i], n = S[i + 1];
      if (s.hidden) continue;
      if (!R[s.type]) continue;
      var pairable = (s.type === "song" && n && n.type === "interview" && !n.hidden) || (s.type === "interview" && n && n.type === "song" && !n.hidden);
      if (pairable) {
        html += '<div class="pair"><section data-reveal>' + R[s.type](s, i) + '</section><section data-reveal style="--i:1">' + R[n.type](n, i + 1) + "</section></div>";
        i++;
      } else {
        html += '<section data-reveal data-type="' + esc(s.type) + '">' + R[s.type](s, i) + "</section>";
      }
    }
    html += '</div><p class="record-note"><span>UNOFFICIAL PERSONA PROFILE</span><span>ARCH DATABASE</span></p></main>';
    mount.innerHTML = html;
    if (h.title) doc.title = h.title + " | HALCYON ARCHIVE";
    if (root.classList.contains("vt-in")) $(".hero_card", mount).classList.add("is-in");
    $$("[data-backlog]", mount).forEach(function (el) { backlog(el, S[+el.getAttribute("data-backlog")]); });
    $$("[data-song]", mount).forEach(song);
    H.zoomPrepare(mount);
  }
  H.renderProfile = renderProfile;

  /* --------------------------------------------------------- backlog */
  function backlog(el, s) {
    var pages = (s.pages || []).slice(), idx = 0, sealed = !!(s.secret && s.secret.effect && s.secret.effect !== "none"), running = false;
    var stage = $(".backlog-stage", el), c1 = $("[data-b-count]", el), c2 = $("[data-b-count2]", el), stateEl = $("[data-b-state]", el);
    var prev = $("[data-b-prev]", el), next = $("[data-b-next]", el), img = $(".backlog-visual img", el);
    var trigger = sealed ? (s.secret.trigger || "last-next") : null, clicks = 0, unlockBtn = null;
    if (sealed && trigger === "button") {
      unlockBtn = doc.createElement("button");
      unlockBtn.type = "button"; unlockBtn.className = "btn backlog-unseal";
      unlockBtn.textContent = s.secret.buttonLabel || "기록 해제 요청";
      $(".backlog-pager", el).before(unlockBtn);
      unlockBtn.addEventListener("click", unlock);
    }
    if (sealed && trigger === "image-click") { img.setAttribute("data-zoom-off", ""); img.closest("figure").addEventListener("click", function () { if (running || !sealed) return; clicks++; if (clicks >= (s.secret.clicks || 3)) unlock(); }); }

    function draw(dir) {
      var p = pages[idx] || {};
      stage.innerHTML = '<article class="backlog-page enter' + (dir < 0 ? " back" : "") + '">' +
        (p.chapter ? '<span class="label">' + esc(p.chapter) + "</span>" : "") +
        (p.title ? "<h3>" + esc(p.title) + "</h3>" : "") +
        (p.code ? '<span class="code">' + esc(p.code) + "</span>" : "") +
        (p.text ? "<p>" + esc(p.text) + "</p>" : "") + "</article>";
      var t = "PAGE " + pad(idx + 1) + " / " + pad(pages.length);
      c2.textContent = t;
      c1.textContent = (sealed || el.classList.contains("is-unsealed")) ? (s.secret.recordLabel || "PRIVATE RECORD") : "";
      stateEl.textContent = sealed ? "SEALED RECORD" : (el.classList.contains("is-unsealed") ? (s.secret.stateLabel || "UNSEALED") : "");
      prev.disabled = idx === 0 || running;
      var atLast = idx >= pages.length - 1;
      next.disabled = running || (atLast && !(sealed && trigger === "last-next"));
    }
    prev.addEventListener("click", function () { if (idx > 0 && !running) { idx--; draw(-1); } });
    next.addEventListener("click", function () {
      if (running) return;
      if (idx < pages.length - 1) { idx++; draw(1); return; }
      if (sealed && trigger === "last-next") unlock();
    });
    function unlock() {
      if (running || !sealed) return;
      running = true; draw(0);
      if (unlockBtn) unlockBtn.disabled = true;
      var sec = s.secret;
      var ctx = {
        root: el, img: img, stage: stage, secret: sec,
        swap: function () {
          sealed = false;
          el.classList.add("is-unsealed");
          if (sec.image) { img.src = asset(sec.image); img.alt = "비공개 백로그 이미지"; img.removeAttribute("data-zoom-off"); }
          if (sec.pages && sec.pages.length) pages = sec.pages.slice();
          idx = 0;
          (sec.swaps || []).forEach(function (w) {
            $$('.kv[data-key="' + String(w.key).toLowerCase() + '"] dd').forEach(function (dd) {
              dd.innerHTML = '<span class="v' + (w.redact ? " redacted" : "") + '">' + esc(w.value) + "</span>";
            });
          });
          if (unlockBtn) unlockBtn.remove();
          draw(0);
        }
      };
      var go = function () {
        var p = window.HALCYON_SECRETS ? window.HALCYON_SECRETS.play(sec.effect, ctx) : Promise.resolve(ctx.swap());
        Promise.resolve(p).then(function () { running = false; draw(0); });
      };
      if (window.HALCYON_SECRETS) go();
      else {
        var sc = doc.createElement("script");
        sc.src = BASE + "assets/js/secrets.js"; sc.onload = go; sc.onerror = function () { ctx.swap(); running = false; draw(0); };
        doc.head.appendChild(sc);
      }
    }
    el.unlock = unlock;
    draw(0);
  }
  H.backlog = backlog;

  /* ------------------------------------------------------- theme song */
  function song(card) {
    var audio = $("audio", card), play = $("[data-play]", card), range = $('input[type="range"]', card);
    var cur = $("[data-cur]", card), dur = $("[data-dur]", card), ly = $(".lyrics", card), lo = $("[data-lyrics-open]", card), lc = $("[data-lyrics-close]", card);
    var fake = false;
    function fmt(t) { return isFinite(t) ? pad(Math.floor(t / 60)) + ":" + pad(Math.floor(t % 60)) : "00:00"; }
    function setBtn(on) { play.innerHTML = on ? ICON.pause : ICON.play; play.setAttribute("aria-label", on ? "일시정지" : "재생"); card.classList.toggle("is-playing", on); }
    function upd() {
      if (!audio) return;
      var d = audio.duration || 0, c = audio.currentTime || 0, r = d ? c / d : 0;
      cur.textContent = fmt(c); dur.textContent = fmt(d);
      range.value = r * 1000; range.style.setProperty("--p", (r * 100).toFixed(2) + "%");
    }
    play.addEventListener("click", function () {
      if (fake) { fake = false; setBtn(false); return; }
      if (audio && !audio.paused) { audio.pause(); setBtn(false); return; }
      if (!audio) { fake = true; setBtn(true); return; }
      audio.play().then(function () { setBtn(true); }).catch(function () { fake = true; setBtn(true); });
    });
    if (audio) {
      audio.addEventListener("timeupdate", upd);
      audio.addEventListener("loadedmetadata", upd);
      audio.addEventListener("ended", function () { setBtn(false); });
    }
    range.addEventListener("input", function () { if (audio && audio.duration) { audio.currentTime = range.value / 1000 * audio.duration; upd(); } });
    function setLy(o) { if (!ly) return; ly.classList.toggle("is-open", o); ly.setAttribute("aria-hidden", String(!o)); lo.setAttribute("aria-expanded", String(o)); (o ? lc : lo).focus(); }
    if (lo) lo.addEventListener("click", function () { setLy(true); });
    if (lc) lc.addEventListener("click", function () { setLy(false); });
    if (ly) ly.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.stopPropagation(); setLy(false); } });
  }

  /* ------------------------------------------------------- unit pages */
  function units() {
    $$(".member_photo").forEach(function (a) {
      var im = $("img", a); if (!im) return;
      var miss = function () { a.classList.add("is_missing"); a.classList.remove("zoomable"); };
      a.classList.add("zoomable");
      a.setAttribute("data-full", a.getAttribute("data-full") || a.getAttribute("href") || im.src);
      if (im.complete && im.naturalWidth === 0) miss();
      im.addEventListener("error", miss);
      a.setAttribute("data-reveal-img", "");
    });
    $$(".doc_section, .member, .unit_meta, .unit_status").forEach(function (e) { if (!e.hasAttribute("data-reveal")) e.setAttribute("data-reveal", ""); });
  }

  /* ------------------------------------------------------------- boot */
  ready(function () {
    buildNav();
    renderProfile();
    units();
    skipLink();
    buildFooter();
    transitions();
    home();
    roster();
    prompts();
    lightbox();
    reveal();
    cursor();
    H.isReady = true;
    doc.dispatchEvent(new CustomEvent("halcyon:ready"));
  });
})();
