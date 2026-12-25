/* =========================================================================
   HALCYON — 비밀 설정(봉인 백로그) 연출
   ------------------------------------------------------------------------
   effect:  "glitch"   데이터 손상 → 보안 해제 (렉시)
            "blizzard" 눈보라가 몰아쳐 화이트아웃 → 얼어붙은 기록이 녹아 드러남
            "polaris"  밤하늘이 내려앉고 별자리가 이어져 북극성이 빛나며 드러남
   사용법:  window.HALCYON_SECRETS.play(effect, ctx)  → Promise
            ctx.swap() 은 화면이 가려진 순간 호출되어 봉인 해제 후 내용으로 바뀝니다.
   ========================================================================= */
(function () {
  "use strict";
  if (window.HALCYON_SECRETS) return;

  var doc = document;
  var RM = matchMedia("(prefers-reduced-motion: reduce)").matches;

  var DEFAULT_BANNER = {
    glitch: { title: "ACCESS GRANTED", sub: "PRIVATE RECORD UNSEALED" },
    blizzard: { title: "WHITEOUT CLEARED", sub: "FROZEN RECORD THAWED" },
    polaris: { title: "POLARIS ALIGNED", sub: "HIDDEN RECORD REVEALED" }
  };
  var DEFAULT_MESSAGES = ["DATA FRAGMENT DETECTED", "UNAUTHORIZED ACCESS", "MEMORY INDEX COLLISION", "RECORD LOCK FAILURE", "IDENTITY MISMATCH", "PRIVATE KEY FOUND", "ARCHIVE OVERRIDE"];

  /* ---------------------------------------------------------- styles */
  var css = [
    ".fx-layer{position:fixed;inset:0;z-index:9700;pointer-events:none}",
    ".fx-banner{position:fixed;left:50%;top:50%;z-index:9800;display:grid;justify-items:center;gap:8px;padding:26px 38px;transform:translate(-50%,-50%);pointer-events:none;font-family:inherit;text-align:center;clip-path:inset(50% 0 50% 0);transition:clip-path .7s cubic-bezier(.7,0,.2,1)}",
    ".fx-banner.on{clip-path:inset(0 0 0 0)}",
    ".fx-banner b{font-size:clamp(24px,4vw,40px);font-weight:900;letter-spacing:.04em;line-height:1}",
    ".fx-banner span{font-size:11px;font-weight:750;letter-spacing:.24em}",
    ".fx-banner.glitch{background:#e9edf2;color:#05070a}",
    ".fx-banner.blizzard{background:rgba(240,247,255,.96);color:#0b1626;box-shadow:0 0 80px rgba(200,225,255,.5)}",
    ".fx-banner.polaris{background:rgba(6,10,24,.9);color:#f4f1e6;border:1px solid rgba(255,243,210,.45);box-shadow:0 0 90px rgba(255,236,190,.18)}",
    /* glitch */
    ".fx-scan{background:repeating-linear-gradient(180deg,rgba(233,237,242,.05) 0 1px,rgba(0,0,0,.22) 2px 4px);opacity:0;transition:opacity .25s}",
    ".fx-scan.on{opacity:1}",
    ".fx-bars{overflow:hidden}",
    ".fx-bars i{position:absolute;left:0;right:0;height:var(--h);top:var(--t);background:linear-gradient(90deg,transparent,rgba(120,220,255,.16) 20%,rgba(255,80,120,.14) 60%,transparent);transform:translateX(var(--x));opacity:.9}",
    ".fx-rgb{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;mix-blend-mode:screen;pointer-events:none;opacity:.75}",
    ".fx-rgb.r{filter:url(#fxR)}.fx-rgb.c{filter:url(#fxC)}",
    ".fx-glitching .backlog-visual img:not(.fx-rgb){filter:contrast(1.25) saturate(.6) brightness(.8)}",
    ".fx-glitching .backlog-stage{font-variant-numeric:tabular-nums;letter-spacing:.02em}",
    ".fx-pop{position:fixed;z-index:9750;min-width:190px;max-width:280px;transform:translate(-50%,-50%);background:rgba(11,15,23,.97);border:1px solid rgba(255,255,255,.18);border-top:2px solid rgba(233,237,242,.6);box-shadow:0 16px 40px rgba(0,0,0,.5);pointer-events:none;clip-path:inset(0 0 100% 0);transition:clip-path .16s steps(3,end)}",
    ".fx-pop.on{clip-path:inset(0 0 0 0)}",
    ".fx-pop.danger{border-top-color:#ff7a7a}",
    ".fx-pop small{display:block;padding:6px 10px;border-bottom:1px solid rgba(255,255,255,.08);font-size:9px;font-weight:800;letter-spacing:.16em;color:rgba(233,237,242,.45)}",
    ".fx-pop span{display:block;padding:10px 10px 11px;font-size:11px;font-weight:750;letter-spacing:.06em;color:#e9edf2}",
    ".fx-pop.danger span{color:#ffc9c9}",
    /* blizzard */
    ".fx-frost{background:radial-gradient(ellipse at center,transparent 35%,rgba(205,225,245,.35) 70%,rgba(235,244,255,.85) 100%);opacity:0;transition:opacity 2s ease}",
    ".fx-frost.on{opacity:1}",
    ".fx-white{background:#f1f6fc;opacity:0;transition:opacity .6s ease}",
    ".fx-white.on{opacity:.96}",
    ".fx-freezing .backlog-stage{filter:blur(3px);opacity:.5;transition:filter 1.6s,opacity 1.6s}",
    ".fx-freezing .backlog-visual img{filter:saturate(.2) brightness(1.25) contrast(.85);transition:filter 1.8s}",
    /* polaris */
    ".fx-night{background:radial-gradient(ellipse at 50% 20%,rgba(16,26,58,.9),rgba(3,5,14,.97) 70%);opacity:0;transition:opacity 1.2s ease}",
    ".fx-night.on{opacity:1}",
    ".fx-flare{background:radial-gradient(circle at var(--x) var(--y),rgba(255,248,225,1),rgba(255,240,200,.85) 18%,rgba(190,210,255,.25) 45%,transparent 70%);opacity:0;transform:scale(.6);transform-origin:var(--x) var(--y);transition:opacity .7s ease,transform 1.2s cubic-bezier(.16,1,.3,1)}",
    ".fx-flare.on{opacity:1;transform:scale(1.6)}"
  ].join("");
  var st = doc.createElement("style"); st.textContent = css; doc.head.appendChild(st);
  var svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "0"); svg.setAttribute("height", "0"); svg.style.position = "absolute";
  svg.innerHTML = '<filter id="fxR"><feColorMatrix values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"/></filter><filter id="fxC"><feColorMatrix values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0"/></filter>';
  doc.body.appendChild(svg);

  /* ---------------------------------------------------------- helpers */
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function layer(cls) { var d = doc.createElement("div"); d.className = "fx-layer " + cls; doc.body.appendChild(d); return d; }
  function banner(kind, secret) {
    var b = Object.assign({}, DEFAULT_BANNER[kind] || DEFAULT_BANNER.glitch, secret.banner || {});
    var el = doc.createElement("div");
    el.className = "fx-banner " + kind;
    el.innerHTML = "<b></b><span></span>";
    el.firstChild.textContent = b.title; el.lastChild.textContent = b.sub;
    doc.body.appendChild(el);
    requestAnimationFrame(function () { el.classList.add("on"); });
    return function () { el.classList.remove("on"); setTimeout(function () { el.remove(); }, 750); };
  }
  function canvasLayer() {
    var c = doc.createElement("canvas");
    c.className = "fx-layer";
    var dpr = Math.min(2, devicePixelRatio || 1);
    function size() { c.width = innerWidth * dpr; c.height = innerHeight * dpr; c.style.width = innerWidth + "px"; c.style.height = innerHeight + "px"; }
    size(); addEventListener("resize", size);
    doc.body.appendChild(c);
    var g = c.getContext("2d"); g.scale(dpr, dpr);
    return { c: c, g: g, dpr: dpr, kill: function () { removeEventListener("resize", size); c.remove(); } };
  }
  function lockScroll(on) { doc.documentElement.style.overflow = on ? "hidden" : ""; }

  /* ============================================================ GLITCH */
  function glitch(ctx) {
    var sec = ctx.secret, root = ctx.root, stage = ctx.stage;
    var msgs = (sec.messages && sec.messages.length ? sec.messages : DEFAULT_MESSAGES);
    var frags = sec.fragments && sec.fragments.length ? sec.fragments : msgs;
    var scan = layer("fx-scan"), bars = layer("fx-bars");
    var fig = ctx.img.parentNode, rgb = [];
    ["r", "c"].forEach(function (k) {
      var im = doc.createElement("img"); im.className = "fx-rgb " + k; im.src = ctx.img.src; im.alt = ""; fig.appendChild(im); rgb.push(im);
    });
    root.classList.add("fx-glitching");
    requestAnimationFrame(function () { scan.classList.add("on"); });

    var noise = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_/#$%&<>[]{}░▒▓█";
    function junk(n) { var o = ""; for (var i = 0; i < n; i++) { o += noise[Math.floor(Math.random() * noise.length)]; if (i % 22 === 21) o += " "; } return o; }
    var t0 = Date.now();
    var timer = setInterval(function () {
      var h = stage.querySelector("h3"), p = stage.querySelector("p"), l = stage.querySelector(".label"), c = stage.querySelector(".code");
      if (h) h.textContent = frags[Math.floor(Math.random() * frags.length)];
      if (p) p.textContent = junk(110 + Math.floor(Math.random() * 90));
      if (l) l.textContent = "RECORD COLLISION";
      if (c) c.textContent = junk(26);
      (sec.swaps || []).forEach(function (w) {
        doc.querySelectorAll('.kv[data-key="' + String(w.key).toLowerCase() + '"] dd').forEach(function (dd) { dd.textContent = ["??", "██", "0?", "###"][Math.floor(Math.random() * 4)]; });
      });
      // rgb split + bars
      var dx = (Math.random() - 0.5) * 18, sl = Math.random() * 70;
      rgb[0].style.transform = "translateX(" + dx + "px)"; rgb[1].style.transform = "translateX(" + (-dx) + "px)";
      rgb[0].style.clipPath = "inset(" + sl + "% 0 " + Math.max(0, 85 - sl) + "% 0)";
      rgb[1].style.clipPath = "inset(" + Math.max(0, 60 - sl) + "% 0 " + sl * 0.4 + "% 0)";
      bars.innerHTML = "";
      for (var i = 0; i < 4; i++) {
        var b = doc.createElement("i");
        b.style.setProperty("--t", Math.random() * 100 + "%"); b.style.setProperty("--h", 2 + Math.random() * 26 + "px"); b.style.setProperty("--x", (Math.random() - 0.5) * 60 + "px");
        bars.appendChild(b);
      }
      if (Date.now() - t0 > 1900) clearInterval(timer);
    }, 70);

    msgs.forEach(function (m, i) {
      setTimeout(function () {
        var pop = doc.createElement("div");
        pop.className = "fx-pop" + (i % 2 ? "" : " danger");
        pop.innerHTML = "<small>SYSTEM NOTICE</small><span></span>";
        pop.lastChild.textContent = m;
        pop.style.left = 14 + Math.random() * 72 + "vw"; pop.style.top = 16 + Math.random() * 66 + "vh";
        doc.body.appendChild(pop);
        requestAnimationFrame(function () { pop.classList.add("on"); });
        setTimeout(function () { pop.classList.remove("on"); setTimeout(function () { pop.remove(); }, 200); }, 700 + Math.random() * 400);
      }, i * (1700 / Math.max(1, msgs.length)));
    });

    return wait(2050).then(function () {
      clearInterval(timer);
      root.classList.remove("fx-glitching");
      scan.remove(); bars.remove(); rgb.forEach(function (r) { r.remove(); });
      var hide = banner("glitch", sec);
      return wait(400).then(function () { ctx.swap(); return wait(1100); }).then(hide);
    });
  }

  /* ========================================================== BLIZZARD */
  function blizzard(ctx) {
    var sec = ctx.secret, root = ctx.root;
    var cv = canvasLayer(), g = cv.g, W = function () { return innerWidth; }, Hh = function () { return innerHeight; };
    var frost = layer("fx-frost"), white = layer("fx-white");
    var flakes = [], t0 = performance.now(), wind = 0, stopAt = Infinity, raf;
    function spawn(n) {
      for (var i = 0; i < n; i++) flakes.push({ x: Math.random() * W() * 1.4 - W() * 0.2, y: -10 - Math.random() * Hh() * 0.4, r: 0.6 + Math.random() * 2.6, v: 1 + Math.random() * 2.6, s: Math.random() * Math.PI * 2, o: 0.35 + Math.random() * 0.6 });
    }
    function frame(now) {
      var t = (now - t0) / 1000;
      var intensity = now > stopAt ? Math.max(0, 1 - (now - stopAt) / 1400) : Math.min(1, t / 2);
      if (now < stopAt && flakes.length < 900) spawn(Math.ceil(intensity * 26));
      wind = 2 + intensity * 7 + Math.sin(t * 1.7) * 1.5;
      g.clearRect(0, 0, W(), Hh());
      g.fillStyle = "#fff";
      for (var i = flakes.length - 1; i >= 0; i--) {
        var f = flakes[i];
        f.s += 0.03; f.y += f.v * (1 + intensity * 2.4); f.x += wind * (f.r / 2.4) + Math.sin(f.s) * 0.6;
        if (f.y > Hh() + 10 || f.x > W() + 40) { flakes.splice(i, 1); continue; }
        g.globalAlpha = f.o * (now > stopAt ? intensity : 1);
        g.beginPath(); g.arc(f.x, f.y, f.r, 0, Math.PI * 2); g.fill();
        if (f.r > 2.2 && intensity > 0.5) { g.globalAlpha *= 0.25; g.fillRect(f.x - f.r * 4, f.y - 0.5, f.r * 4, 1); }
      }
      g.globalAlpha = 1;
      if (now > stopAt + 1500 && !flakes.length) { cv.kill(); return; }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    requestAnimationFrame(function () { frost.classList.add("on"); root.classList.add("fx-freezing"); });
    return wait(2300).then(function () {
      white.classList.add("on");
      return wait(650);
    }).then(function () {
      root.classList.remove("fx-freezing");
      ctx.swap();
      stopAt = performance.now();
      frost.classList.remove("on");
      var hide = banner("blizzard", sec);
      return wait(350).then(function () { white.classList.remove("on"); return wait(1200); }).then(function () {
        hide(); setTimeout(function () { frost.remove(); white.remove(); }, 2000);
        return wait(500);
      });
    });
  }

  /* =========================================================== POLARIS */
  function polaris(ctx) {
    var sec = ctx.secret;
    var night = layer("fx-night");
    var cv = canvasLayer(), g = cv.g;
    var r = ctx.img.getBoundingClientRect();
    var cx = Math.max(60, Math.min(innerWidth - 60, r.left + r.width / 2)), cy = Math.max(80, Math.min(innerHeight - 160, r.top + Math.min(r.height, innerHeight) * 0.32));
    var flare = layer("fx-flare");
    flare.style.setProperty("--x", cx + "px"); flare.style.setProperty("--y", cy + "px");
    var stars = [];
    for (var i = 0; i < 220; i++) stars.push({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, r: Math.random() * 1.3 + 0.2, p: Math.random() * 6.28, sp: 0.6 + Math.random() * 1.8 });
    // Little Dipper shape, ending at Polaris (cx, cy)
    var sc = Math.min(innerWidth, innerHeight) / 900;
    var shape = [[-230, 250], [-170, 300], [-95, 285], [-120, 205], [-60, 150], [-25, 75], [0, 0]];
    var pts = shape.map(function (p) { return { x: cx + p[0] * sc * 1.6, y: cy + p[1] * sc * 1.6 }; });
    var t0 = performance.now(), raf, done = false;
    function frame(now) {
      var t = (now - t0) / 1000;
      var w = innerWidth, h = innerHeight;
      g.clearRect(0, 0, w, h);
      var fade = Math.min(1, t / 1.2);
      stars.forEach(function (s) {
        g.globalAlpha = fade * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(s.p + t * s.sp)));
        g.fillStyle = "#e8eeff";
        g.beginPath(); g.arc(s.x, s.y, s.r, 0, 6.283); g.fill();
      });
      // constellation lines
      var prog = Math.max(0, Math.min(1, (t - 0.7) / 1.5)) * (pts.length - 1);
      g.globalAlpha = 0.7; g.strokeStyle = "rgba(200,215,255,.6)"; g.lineWidth = 1;
      g.beginPath(); g.moveTo(pts[0].x, pts[0].y);
      for (var k = 1; k <= Math.floor(prog); k++) g.lineTo(pts[k].x, pts[k].y);
      var fr = prog - Math.floor(prog), a = pts[Math.floor(prog)], b = pts[Math.min(pts.length - 1, Math.floor(prog) + 1)];
      if (fr > 0 && b) g.lineTo(a.x + (b.x - a.x) * fr, a.y + (b.y - a.y) * fr);
      g.stroke();
      pts.forEach(function (p, i) {
        if (i > prog + 0.01) return;
        g.globalAlpha = 1; g.fillStyle = "#fff";
        g.beginPath(); g.arc(p.x, p.y, i === pts.length - 1 ? 2.6 : 1.9, 0, 6.283); g.fill();
      });
      // Polaris glow + diffraction spikes
      var grow = Math.max(0, Math.min(1, (t - 2.1) / 0.9));
      if (grow > 0) {
        var R = 6 + grow * 46;
        var rg = g.createRadialGradient(cx, cy, 0, cx, cy, R * 2.4);
        rg.addColorStop(0, "rgba(255,250,232," + (0.95 * grow) + ")");
        rg.addColorStop(0.25, "rgba(255,238,200," + (0.45 * grow) + ")");
        rg.addColorStop(1, "rgba(160,190,255,0)");
        g.globalAlpha = 1; g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, R * 2.4, 0, 6.283); g.fill();
        g.save(); g.translate(cx, cy); g.rotate(t * 0.15);
        g.strokeStyle = "rgba(255,246,220," + (0.8 * grow) + ")";
        for (var q = 0; q < 4; q++) {
          g.rotate(Math.PI / 2);
          var L = R * (q % 2 ? 2.2 : 3.4);
          var lg = g.createLinearGradient(0, 0, L, 0);
          lg.addColorStop(0, "rgba(255,248,228," + grow + ")"); lg.addColorStop(1, "rgba(255,248,228,0)");
          g.strokeStyle = lg; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(L, 0); g.stroke();
        }
        g.restore();
      }
      if (!done) raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    requestAnimationFrame(function () { night.classList.add("on"); });
    return wait(3000).then(function () {
      flare.classList.add("on");
      return wait(700);
    }).then(function () {
      ctx.swap();
      var hide = banner("polaris", sec);
      night.classList.remove("on");
      flare.style.transition = "opacity 1.4s ease, transform 1.6s cubic-bezier(.16,1,.3,1)";
      flare.classList.remove("on");
      cv.c.style.transition = "opacity 1.4s ease"; cv.c.style.opacity = "0";
      return wait(1500).then(function () {
        done = true; cancelAnimationFrame(raf); cv.kill(); night.remove(); flare.remove(); hide();
        return wait(400);
      });
    });
  }

  var FX = { glitch: glitch, blizzard: blizzard, polaris: polaris };

  window.HALCYON_SECRETS = {
    effects: Object.keys(FX),
    play: function (effect, ctx) {
      var fn = FX[effect];
      if (!fn || RM) {
        ctx.swap();
        var hide = banner(effect in DEFAULT_BANNER ? effect : "glitch", ctx.secret || {});
        return wait(1200).then(hide);
      }
      lockScroll(true);
      return fn(ctx).then(function () { lockScroll(false); }, function (e) { lockScroll(false); ctx.swap(); console.error(e); });
    }
  };
})();
