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
    { label: "Home", href: "index" },
    { label: "Roster", href: "roster" },
    { label: "Units", children: [
      { label: "VANGUARD ∅", href: "alpha" },
      { label: "REARGUARD", href: "rearguard" },
      { label: "S.F.S.", href: "sfs" }
    ] },
    { label: "Relations", href: "relations" },
    { label: "Prompt", href: "prompt" }
  ];

  var FOOTER_TEXT = [
    "<span>© 2027 KABI · AI-ASSISTED CREATION</span>"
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
    /* 사이트 기준 경로: "" → index, "roster/" · "roster/kain" → roster, "alpha" → alpha */
    var rel = location.href.split(/[?#]/)[0].indexOf(BASE) === 0 ? location.href.split(/[?#]/)[0].slice(BASE.length) : location.pathname;
    rel = rel.replace(/\.html$/, "").replace(/\/index$/, "/").replace(/\/$/, "");
    var parts = rel.split("/").filter(Boolean);
    if (parts[0] === "roster") return "roster";   /* 로스터와 프로필 페이지는 메뉴에서 Roster 로 표시 */
    return parts.pop() || "index";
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
    nav.innerHTML = '<div class="site-nav-inner">' +
      '<nav class="nav-menu" id="navMenu" aria-label="주요 메뉴">' + items + "</nav>" +
      '<button class="nav-toggle" type="button" aria-expanded="false" aria-controls="navMenu" aria-label="메뉴"><i aria-hidden="true"></i></button></div>' +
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
      nav.classList.toggle("is-scrolled", scrollY > 8);
    }
    addEventListener("scroll", function () { if (!q) { q = true; requestAnimationFrame(prog); } }, { passive: true });
    addEventListener("resize", prog);
    prog();
  }

  function buildFooter() {
    if ($(".site-footer") || doc.body.hasAttribute("data-no-chrome") || doc.body.classList.contains("home")) return;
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

  /* ---------------------------------------------------------- lightbox
     Single click opens. Only opacity/transform animate (GPU), the image is
     decoded before it is shown, and the page never reflows. */
  var LB = null;
  function lightbox() {
    LB = doc.createElement("div");
    LB.className = "lightbox";
    LB.setAttribute("role", "dialog");
    LB.setAttribute("aria-modal", "true");
    LB.setAttribute("aria-label", "이미지 크게 보기");
    LB.innerHTML = '<div class="lightbox-dim"></div><img class="lightbox-img" alt="" decoding="async"><button class="lightbox-close" type="button" aria-label="닫기">' + ICON.close + "</button>";
    doc.body.appendChild(LB);
    var img = $(".lightbox-img", LB), lastFocus = null, open = false, token = 0;
    function show(el) {
      if (open) return;
      var thumb = el.tagName === "IMG" ? el : $("img", el);
      if (!thumb) return;
      open = true; lastFocus = doc.activeElement;
      var t = ++token;
      var src = el.getAttribute("data-full") || thumb.currentSrc || thumb.src;
      img.alt = thumb.alt || "";
      LB.classList.add("is-open");
      H.lock(true);
      img.src = src;
      var go = function () { if (t !== token) return; requestAnimationFrame(function () { LB.classList.add("is-shown"); $(".lightbox-close", LB).focus({ preventScroll: true }); }); };
      if (img.decode) img.decode().then(go, go); else go();
    }
    function hide() {
      if (!open) return;
      open = false; token++;
      LB.classList.remove("is-shown");
      setTimeout(function () {
        if (open) return;
        LB.classList.remove("is-open"); img.removeAttribute("src"); H.lock(false);
        if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
      }, 280);
    }
    LB.addEventListener("click", hide);
    LB.addEventListener("keydown", function (e) { H.trap(LB, e); });
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape") hide(); });
    doc.addEventListener("click", function (e) {
      var z = e.target.closest && e.target.closest(".zoomable");
      if (!z || z.hasAttribute("data-zoom-off")) return;
      e.preventDefault();
      show(z);
    });
    doc.addEventListener("keydown", function (e) {
      var z = doc.activeElement;
      if ((e.key === "Enter" || e.key === " ") && z && z.classList && z.classList.contains("zoomable")) { e.preventDefault(); show(z); }
    });
    H.zoomPrepare();
  }
  H.zoomPrepare = function (ctx) {
    $$(".zoomable", ctx).forEach(function (z) {
      if (z.tagName !== "A" && z.tagName !== "BUTTON" && !z.hasAttribute("tabindex")) z.setAttribute("tabindex", "0");
      if (!z.hasAttribute("role") && z.tagName !== "A") z.setAttribute("role", "button");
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
  function home() {}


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
          return "<" + tag + ' class="card' + (href ? " is-open" : "") + '" ' + (href ? 'href="' + href + '"' : 'type="button"') + ' data-attr="' + esc(c.attr) + '" data-id="' + esc(c.id) + '" aria-label="' + esc(c.name) + (href ? " 프로필 열기" : " — 프로필 준비 중") + '">' +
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
      var o = e.target.closest("a.card");
      if (o && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) { e.preventDefault(); H.summon(C.byId[o.getAttribute("data-id")], o.href); return; }
      var c = e.target.closest("button.card"); if (!c) return;
      H.toast(c.querySelector(".card-name").textContent + "의 프로필은 아직 준비 중입니다.", "RECORD PENDING");
    });
    apply(false);
    $$(".roster-group", host).forEach(function (g) { g.setAttribute("data-reveal", ""); });
  }


  /* ------------------------------------------------------- summon
     로스터에서 프로필을 열 때: 빛줄기 → 코드네임 → 이름 → 대사 타이핑 → 프로필로 이동.
     대사는 그 캐릭터 프로필의 상단 대사(hero.quote)를 그대로 가져옵니다. */
  /* opts.preview: 메이커 미리보기용 — 프로필을 불러오지 않고 opts.quote / opts.summon 을 쓰며, 끝나면 이동하지 않고 닫힙니다. */
  H.summon = function (c, href, opts) {
    opts = opts || {};
    if (!c || (RM && !opts.preview)) { location.href = href; return; }
    var color = getComputedStyle(root).getPropertyValue("--attr-" + c.attr).trim() || "#9fb8e6";
    var el = doc.createElement("div");
    el.className = "summon";
    el.style.setProperty("--c", color);
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", c.name + " 프로필 여는 중");
    var code = String(c.code || c.name);
    el.innerHTML = '<canvas aria-hidden="true"></canvas><div class="summon-glow"></div><div class="summon-slash"></div>' +
      '<div class="summon-stage"><div class="summon-code" aria-label="' + esc(code) + '">' +
      code.split("").map(function (ch, i) { return '<span style="--i:' + i + '" aria-hidden="true">' + (ch === " " ? "&nbsp;" : esc(ch)) + "</span>"; }).join("") +
      '</div><div class="summon-name">' + esc(c.name) + '</div><p class="summon-line" aria-live="polite"></p></div>' +
      '<div class="summon-hint">클릭하면 바로 이동 · ESC 취소</div>';
    doc.body.appendChild(el);
    H.lock(true);
    var timers = [], done = false, quote = null, line = $(".summon-line", el);
    function T(f, ms) { timers.push(setTimeout(f, ms)); }
    if (opts.preview) {
      quote = String(opts.quote || "").replace(/^["“'‘\s]+|["”'’\s]+$/g, "");
      if (opts.summon) { color = getComputedStyle(root).getPropertyValue("--attr-" + opts.summon).trim() || color; el.style.setProperty("--c", color); }
      $(".summon-hint", el).textContent = "미리보기 · 클릭하거나 ESC 로 닫기";
    } else fetch(BASE + c.page + ".html").then(function (r) { return r.text(); }).then(function (t) {
      var m = /<script type="application\/json" id="profile-data">([\s\S]*?)<\/script>/.exec(t);
      if (m) {
        var d = JSON.parse(m[1]);
        quote = ((d.hero && d.hero.quote) || "").replace(/^["“'‘\s]+|["”'’\s]+$/g, "");
        var sc = d.hero && d.hero.summon;
        if (sc) { color = getComputedStyle(root).getPropertyValue("--attr-" + sc).trim() || color; el.style.setProperty("--c", color); }
      }
    }).catch(function () {}).then(function () { if (quote === null) quote = ""; });

    /* sparks */
    var cv = $("canvas", el), cx = cv.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1), parts = [], raf;
    function size() { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size();
    var t0 = performance.now();
    function frame(now) {
      var t = (now - t0) / 1000, w = innerWidth, h = innerHeight;
      if (t > 0.5 && parts.length < 90) for (var i = 0; i < 2; i++) parts.push({ x: Math.random() * w, y: h / 2 + (Math.random() - 0.5) * 30, v: (Math.random() - 0.5) * 0.7, r: 0.5 + Math.random() * 1.3, a: 0.25 + Math.random() * 0.5, s: Math.random() * 6, life: 1 });
      cx.clearRect(0, 0, w, h);
      parts.forEach(function (p) { p.y += p.v; p.s += 0.03; p.x += Math.sin(p.s) * 0.25; p.life -= 0.004; });
      parts = parts.filter(function (p) { return p.life > 0; });
      parts.forEach(function (p) {
        cx.globalAlpha = p.a * p.life; cx.fillStyle = p.r > 1.4 ? "#fff" : color;
        cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.283); cx.fill();
      });
      cx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    function cleanup() { timers.forEach(clearTimeout); cancelAnimationFrame(raf); doc.removeEventListener("keydown", onKey); }
    function go() {
      if (opts.preview) { cancel(); return; }
      if (done) return; done = true; cleanup();
      el.classList.add("out");
      root.classList.add("summoning");
      try { sessionStorage.setItem("hc-summon", "1"); } catch (e) {}
      setTimeout(function () { location.href = href; }, 440);
    }
    function cancel() {
      if (done) return; done = true; cleanup();
      el.classList.add("out");
      setTimeout(function () { el.remove(); H.lock(false); }, 400);
    }
    function onKey(e) { if (e.key === "Escape") cancel(); else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } }
    doc.addEventListener("keydown", onKey);
    var armed = false; T(function () { armed = true; }, 450);
    el.addEventListener("click", function () { if (armed) go(); });
    addEventListener("pageshow", function (e) { if (e.persisted) { el.remove(); H.lock(false); } }, { once: true });

    requestAnimationFrame(function () { el.classList.add("on"); });
    var t1 = performance.now();
    (function begin() {
      if (quote === null && performance.now() - t1 < 500) { T(begin, 40); return; }
      el.classList.add("s1");
      T(function () { el.classList.add("s2"); }, 580);
      T(stage3, 1380);
    })();
    function stage3() {
      el.classList.add("s3");
      var started = performance.now();
      (function waitQuote() {
        if (quote === null && performance.now() - started < 900) { T(waitQuote, 60); return; }
        var q = quote ? "“" + quote + "”" : "";
        if (!q) { T(go, 1500); return; }
        var i = 0;
        line.innerHTML = '<span></span><i class="caret"></i>';
        var span = line.firstChild;
        (function type() {
          span.textContent = q.slice(0, ++i);
          if (i < q.length) T(type, 36); else T(go, 1500);
        })();
      })();
    }
  };

  /* ------------------------------------------------------------ prompt */
  function prompts() {
    var strip = $("[data-strip]"), R = window.HALCYON_PROMPTS || [];
    if (!strip || !R.length) return;
    var nowT = $("[data-now-title]"), nowI = $("[data-now-index]"), prev = $("[data-strip-prev]"), next = $("[data-strip-next]");
    var dlg = $("[data-prompt-dialog]"), items = [], act = 0;
    R.forEach(function (r, i) {
      var b = doc.createElement("button");
      b.type = "button"; b.className = "strip-item";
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
      var cov = esc(asset(s.cover));
      return secHead(s.title) + '<div class="panel song np" data-song style="--cover:url(\'' + cov + '\')">' +
        '<div class="np-art" style="background-image:url(\'' + cov + '\')" role="img" aria-label="테마송 커버"></div>' +
        '<div class="np-meta"><div class="np-text"><div class="np-title">' + esc(s.songTitle || "") + '</div><div class="np-artist">' + esc(s.artist || "") + '</div></div>' +
          (s.lyrics ? '<button class="np-lyrics" type="button" data-lyrics-open aria-expanded="false">Lyrics</button>' : "") + '</div>' +
        '<canvas class="np-scope" aria-hidden="true"></canvas>' +
        '<div class="np-track"><input type="range" min="0" max="1000" value="0" aria-label="재생 위치"></div>' +
        '<div class="song-time"><span data-cur>00:00</span><span data-dur>00:00</span></div>' +
        '<div class="np-ctrl">' +
          '<button class="np-skip" type="button" data-seek="-10" aria-label="10초 뒤로"><svg viewBox="0 0 16 16" fill="currentColor"><rect x="2.5" y="3" width="1.3" height="10" rx=".4"/><path d="M13 3.4v9.2L5.6 8z"/></svg></button>' +
          '<button class="song-play" type="button" aria-label="재생" data-play>' + ICON.play + '</button>' +
          '<button class="np-skip" type="button" data-seek="10" aria-label="10초 앞으로"><svg viewBox="0 0 16 16" fill="currentColor"><rect x="12.2" y="3" width="1.3" height="10" rx=".4"/><path d="M3 3.4v9.2L10.4 8z"/></svg></button>' +
        '</div>' +
        (s.lyrics ? '<div class="lyrics" aria-hidden="true"><div class="lyrics-head"><span class="label">Lyrics</span><button class="icon-btn" type="button" data-lyrics-close aria-label="가사 닫기">' + ICON.close + '</button></div><div class="lyrics-body">' + esc(s.lyrics) + "</div></div>" : "") +
        (s.audio ? '<audio preload="none" src="' + esc(asset(s.audio)) + '"></audio>' : "") + "</div>";
    },
    interview: function (s) {
      return secHead(s.title) + '<div class="interview-wrap"><div class="panel interview" tabindex="0" aria-label="인터뷰 기록">' + (s.items || []).map(function (q) {
        return '<div class="qa"><div class="q"><span class="who">Q</span><span>' + esc(q.q) + '</span></div><div class="a"><span class="who">' + esc(s.name || "") + "</span><span>" + esc(q.a) + "</span></div></div>";
      }).join("") + "</div></div>";
    },
    backlog: function (s, i) {
      return secHead(s.title) + '<div class="backlog" data-backlog="' + i + '">' +
        '<figure class="backlog-visual"><img class="zoomable" src="' + esc(asset(s.image)) + '" alt="백로그 이미지"></figure>' +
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
    if (h.title) doc.title = h.title + " | PERSONA ARCHIVE";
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
    var scope = makeScope($(".np-scope", card), audio);
    function paint() {}
    function setBtn(on) {
      play.innerHTML = on ? ICON.pause : ICON.play; play.setAttribute("aria-label", on ? "일시정지" : "재생"); card.classList.toggle("is-playing", on);
      scope.run(on, !!(audio && !audio.paused && !fake));
    }
    $$("[data-seek]", card).forEach(function (b) {
      b.addEventListener("click", function () {
        if (!audio || !audio.duration) return;
        var v = +b.getAttribute("data-seek");
        audio.currentTime = v === 0 ? 0 : Math.max(0, Math.min(audio.duration, audio.currentTime + v)); upd();
      });
    });
    function upd() {
      if (!audio) return;
      var d = audio.duration || 0, c = audio.currentTime || 0, r = d ? c / d : 0;
      cur.textContent = fmt(c); dur.textContent = fmt(d);
      range.value = r * 1000; range.style.setProperty("--p", (r * 100).toFixed(2) + "%");
      paint(r);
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

  /* 테마송 파형: 1px 날카로운 선. 재생 중에는 실제 소리(가능하면 Web Audio)에 맞춰 움직이고,
     멈추면 잔잔한 선으로 돌아갑니다. */
  function makeScope(cv, audio) {
    if (!cv) return { run: function () {} };
    var cx = cv.getContext("2d"), raf = 0, on = false, real = false, an = null, buf = null, t0 = 0, amp = 0;
    function size() { var r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); cv.width = Math.max(1, r.width * d); cv.height = Math.max(1, r.height * d); }
    function analyser() {
      if (an || !audio || !(window.AudioContext || window.webkitAudioContext)) return;
      try {
        var ac = new (window.AudioContext || window.webkitAudioContext)();
        var src = ac.createMediaElementSource(audio);
        an = ac.createAnalyser(); an.fftSize = 1024; buf = new Uint8Array(an.fftSize);
        src.connect(an); an.connect(ac.destination);
        if (ac.state === "suspended") ac.resume();
      } catch (e) { an = null; }
    }
    function draw(ts) {
      var w = cv.width, h = cv.height, mid = h / 2, n = 140, d = Math.min(2, devicePixelRatio || 1);
      if (!t0) t0 = ts || 0;
      var t = ((ts || 0) - t0) / 1000;
      amp += ((on ? 1 : 0.12) - amp) * 0.08;
      cx.clearRect(0, 0, w, h);
      var live = an && on && real;
      if (live) an.getByteTimeDomainData(buf);
      cx.beginPath();
      for (var i = 0; i <= n; i++) {
        var x = i / n * w, y;
        var edge = Math.sin(Math.PI * i / n);           /* 양끝은 0으로 모이게 */
        if (live) {
          var v = (buf[Math.floor(i / n * (buf.length - 1))] - 128) / 128;
          y = mid + v * mid * 2.2 * edge;
        } else {
          var k = Math.sin(i * 1.7 + t * 9) * 0.5 + Math.sin(i * 0.43 - t * 5.3) * 0.35 + Math.sin(i * 3.9 + t * 13) * 0.25;
          y = mid + k * mid * 0.8 * amp * edge * (i % 2 ? 1 : -0.6);
        }
        y = Math.max(1, Math.min(h - 1, y));
        if (i) cx.lineTo(x, y); else cx.moveTo(x, y);
      }
      cx.lineWidth = d; cx.lineJoin = "miter"; cx.strokeStyle = on ? "rgba(240,244,250,.95)" : "rgba(233,237,242,.35)";
      cx.stroke();
      if (on || amp > 0.13) raf = requestAnimationFrame(draw); else raf = 0;
    }
    size(); draw(0);
    addEventListener("resize", function () { size(); if (!raf) draw(0); });
    return { run: function (v, isReal) {
      on = v; real = !!isReal; if (v && real) analyser();
      if (RM) { draw(0); return; }
      if (!raf) raf = requestAnimationFrame(draw);
    } };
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
      im.removeAttribute("loading"); im.loading = "eager";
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
    H.isReady = true;
    doc.dispatchEvent(new CustomEvent("halcyon:ready"));
  });
})();
