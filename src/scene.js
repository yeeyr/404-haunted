/* 404 유령의 집 — 방 그림. 원근이 있는 방 하나를 SVG 문자열로 그린다. */
var Scene = (function () {
  'use strict';
  var W = 1000, H = 640;

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function n(v) { return Math.round(v * 10) / 10; }
  function pts(arr) { return arr.map(function (p) { return n(p[0]) + ',' + n(p[1]); }).join(' '); }
  function hsl(h, s, l, a) { return a == null ? 'hsl(' + h + ',' + s + '%,' + l + '%)' : 'hsla(' + h + ',' + s + '%,' + l + '%,' + a + ')'; }

  // 왼쪽/오른쪽 벽 위의 점. t: 0 = 앞, 1 = 안쪽 벽. h: 0 = 바닥, 1 = 천장
  function wallPt(g, side, t, h) {
    var x = side < 0 ? lerp(0, g.x0, t) : lerp(W, g.x1, t);
    var yF = lerp(H, g.y1, t), yC = lerp(0, g.y0, t);
    return [x, lerp(yF, yC, h)];
  }

  // ---------- 가구 (단위 크기, 원점은 바닥 가운데 또는 벽 가운데) ----------
  var D = {};
  var HALF = { table: 75, bed: 110, sofa: 108, piano: 86, tub: 98, shelf: 60, chair: 24, trunk: 46, plant: 45, crib: 60, wardrobe: 60, fridge: 38, candle: 40 };
  D.window = function (r, room) {
    var w = 92, h = 116, wx = room.palette.weather, s = '';
    var sky = wx === 'red' ? '#3a0c0c' : (wx === 'none' ? '#0b0f18' : '#0d1a33');
    s += '<rect x="' + (-w / 2 - 8) + '" y="' + (-h / 2 - 8) + '" width="' + (w + 16) + '" height="' + (h + 16) + '" fill="#1a1410"/>';
    s += '<rect x="' + (-w / 2) + '" y="' + (-h / 2) + '" width="' + w + '" height="' + h + '" fill="' + sky + '"/>';
    if (wx === 'moon' || wx === 'red') s += '<circle cx="' + r.range(-25, 25) + '" cy="' + r.range(-40, -15) + '" r="13" fill="' + (wx === 'red' ? '#d4513f' : '#f3edd2') + '"/>';
    if (wx === 'rain') for (var i = 0; i < 18; i++) { var x = r.range(-w / 2, w / 2), y = r.range(-h / 2, h / 2 - 12); s += '<line class="rain" x1="' + n(x) + '" y1="' + n(y) + '" x2="' + n(x - 4) + '" y2="' + n(y + 12) + '" stroke="#8fa8c8" stroke-width="1" opacity=".6"/>'; }
    if (wx === 'snow') for (var k = 0; k < 22; k++) s += '<circle class="snow" cx="' + n(r.range(-w / 2, w / 2)) + '" cy="' + n(r.range(-h / 2, h / 2)) + '" r="1.6" fill="#fff" opacity=".8"/>';
    s += '<line x1="0" y1="' + (-h / 2) + '" x2="0" y2="' + (h / 2) + '" stroke="#1a1410" stroke-width="5"/>';
    s += '<line x1="' + (-w / 2) + '" y1="0" x2="' + (w / 2) + '" y2="0" stroke="#1a1410" stroke-width="5"/>';
    var cc = hsl((room.palette.hue + 180) % 360, 30, 22);
    s += '<path d="M' + (-w / 2 - 14) + ',' + (-h / 2 - 14) + ' q 22,60 6,' + (h + 26) + ' l -10,0 z" fill="' + cc + '"/>';
    s += '<path d="M' + (w / 2 + 14) + ',' + (-h / 2 - 14) + ' q -22,60 -6,' + (h + 26) + ' l 10,0 z" fill="' + cc + '"/>';
    return s;
  };
  D.frame = function (r, room) {
    var w = r.range(54, 74), h = r.range(70, 92), s = '';
    s += '<rect x="' + n(-w / 2 - 6) + '" y="' + n(-h / 2 - 6) + '" width="' + n(w + 12) + '" height="' + n(h + 12) + '" fill="' + r.pick(['#6b5326', '#2b2118', '#4a3a28']) + '"/>';
    s += '<rect x="' + n(-w / 2) + '" y="' + n(-h / 2) + '" width="' + n(w) + '" height="' + n(h) + '" fill="' + hsl(room.palette.hue, 15, 14) + '"/>';
    var k = r.int(0, 3);
    if (k === 0) s += '<circle cx="0" cy="' + n(-h * 0.12) + '" r="' + n(w * 0.17) + '" fill="#000" opacity=".55"/><path d="M' + n(-w * 0.36) + ',' + n(h / 2) + ' q ' + n(w * 0.36) + ',' + n(-h * 0.55) + ' ' + n(w * 0.72) + ',0 z" fill="#000" opacity=".55"/>';
    else if (k === 1) s += '<path d="M' + n(-w * 0.36) + ',' + n(h / 2) + ' q ' + n(w * 0.36) + ',' + n(-h * 0.55) + ' ' + n(w * 0.72) + ',0 z" fill="#000" opacity=".55"/>';
    else if (k === 2) s += '<path d="M' + n(-w / 2) + ',' + n(h * 0.2) + ' L ' + n(-w * 0.1) + ',' + n(-h * 0.15) + ' L ' + n(w * 0.15) + ',' + n(h * 0.1) + ' L ' + n(w / 2) + ',' + n(-h * 0.2) + ' L ' + n(w / 2) + ',' + n(h / 2) + ' L ' + n(-w / 2) + ',' + n(h / 2) + ' z" fill="#000" opacity=".45"/>';
    else s += '<circle cx="' + n(-w * 0.12) + '" cy="' + n(-h * 0.1) + '" r="3" fill="#ddd" opacity=".7"/><circle cx="' + n(w * 0.12) + '" cy="' + n(-h * 0.1) + '" r="3" fill="#ddd" opacity=".7"/>';
    return s;
  };
  D.clock = function (r, room) {
    var hh = room.ctx.hh, mm = Number(room.ctx.mm), s = '';
    s += '<circle r="34" fill="#2a2016"/><circle r="28" fill="#e9e1c9"/>';
    for (var i = 0; i < 12; i++) { var a = i * Math.PI / 6; s += '<line x1="' + n(Math.sin(a) * 23) + '" y1="' + n(-Math.cos(a) * 23) + '" x2="' + n(Math.sin(a) * 26) + '" y2="' + n(-Math.cos(a) * 26) + '" stroke="#333" stroke-width="1.5"/>'; }
    var ha = ((hh % 12) + mm / 60) * Math.PI / 6, ma = mm * Math.PI / 30;
    s += '<line x1="0" y1="0" x2="' + n(Math.sin(ha) * 14) + '" y2="' + n(-Math.cos(ha) * 14) + '" stroke="#111" stroke-width="3"/>';
    s += '<line x1="0" y1="0" x2="' + n(Math.sin(ma) * 21) + '" y2="' + n(-Math.cos(ma) * 21) + '" stroke="#111" stroke-width="2"/>';
    return s;
  };
  D.mirror = function (r, room) {
    var s = '<ellipse rx="34" ry="52" fill="#3b2c1c"/><ellipse rx="28" ry="46" fill="url(#mirrorGrad)"/>';
    if (room.ghosts.length) s += '<path class="mirror-ghost" d="M-8,30 q-4,-40 8,-46 q12,6 8,46 q-4,-6 -8,0 q-4,-6 -8,0z" fill="#fff" opacity=".0"/>';
    return s;
  };
  D.shelf = function (r, room) {
    var w = 120, h = 178, s = '<rect x="-60" y="-178" width="120" height="178" fill="#2b1d12"/>';
    for (var row = 0; row < 4; row++) {
      var y = -170 + row * 43, x = -54;
      while (x < 50) {
        var bw = r.range(5, 12), bh = r.range(26, 38);
        if (r.chance(0.08)) { x += bw; continue; }
        s += '<rect x="' + n(x) + '" y="' + n(y + 38 - bh) + '" width="' + n(bw) + '" height="' + n(bh) + '" fill="' + hsl(r.pick([0, 20, 40, 200, 120, 260]), r.int(20, 50), r.int(18, 38)) + '"/>';
        x += bw + 1;
      }
      s += '<rect x="-60" y="' + (y + 38) + '" width="120" height="5" fill="#3d2a1a"/>';
    }
    return s;
  };
  D.chair = function (r) {
    var f = r.chance(0.5) ? -1 : 1, c = r.pick(['#3a2414', '#2a2a2a', '#4b3320']);
    return '<g transform="scale(' + f + ',1)"><rect x="-22" y="-42" width="44" height="7" fill="' + c + '"/><rect x="14" y="-96" width="8" height="96" fill="' + c + '"/><rect x="-22" y="-35" width="5" height="35" fill="' + c + '"/><rect x="-6" y="-92" width="22" height="5" fill="' + c + '"/><rect x="-6" y="-72" width="22" height="5" fill="' + c + '"/></g>';
  };
  D.table = function (r, room) {
    var s = '<rect x="-75" y="-62" width="150" height="9" fill="#3b2617"/><rect x="-68" y="-53" width="7" height="53" fill="#2f1e12"/><rect x="61" y="-53" width="7" height="53" fill="#2f1e12"/>';
    for (var i = 0; i < r.int(1, 3); i++) { var x = r.range(-55, 45); s += '<ellipse cx="' + n(x) + '" cy="-64" rx="13" ry="4" fill="#d8d2c0"/><rect x="' + n(x - 9) + '" y="-72" width="18" height="8" fill="#cfc8b4"/>'; }
    if (room.light === 'candle') s += '<rect x="52" y="-92" width="6" height="30" fill="#efe6cf"/><ellipse class="flame" cx="55" cy="-97" rx="4" ry="8" fill="#ffcc66"/>';
    return s;
  };
  D.bed = function (r, room) {
    var bc = hsl(room.palette.hue, 20, 70);
    return '<rect x="-110" y="-120" width="14" height="120" fill="#2a1a10"/><rect x="-100" y="-62" width="210" height="34" fill="#3b2617"/>' +
      '<rect x="-100" y="-78" width="210" height="22" rx="8" fill="' + bc + '"/><path d="M-40,-78 q40,-40 90,-4 l 50,4 z" fill="' + bc + '"/>' +
      '<rect x="-96" y="-92" width="44" height="18" rx="8" fill="#ece6d6"/><rect x="-96" y="-28" width="8" height="28" fill="#2a1a10"/><rect x="100" y="-28" width="8" height="28" fill="#2a1a10"/>';
  };
  D.sofa = function (r, room) {
    var c = hsl(r.pick([0, 20, 140, 220, 280]), 30, 25);
    return '<rect x="-95" y="-82" width="190" height="45" rx="10" fill="' + c + '"/><rect x="-105" y="-52" width="210" height="34" rx="8" fill="' + c + '"/>' +
      '<rect x="-108" y="-66" width="22" height="48" rx="8" fill="' + c + '"/><rect x="86" y="-66" width="22" height="48" rx="8" fill="' + c + '"/>' +
      '<ellipse cx="0" cy="-50" rx="38" ry="6" fill="#000" opacity=".35"/><rect x="-96" y="-18" width="8" height="18" fill="#1d130c"/><rect x="88" y="-18" width="8" height="18" fill="#1d130c"/>';
  };
  D.piano = function (r) {
    var s = '<rect x="-80" y="-130" width="160" height="96" fill="#140f0d"/><rect x="-86" y="-60" width="172" height="10" fill="#1d1613"/><rect x="-80" y="-50" width="160" height="12" fill="#eeeadf"/>';
    for (var i = -78; i < 80; i += 8) s += '<line x1="' + i + '" y1="-50" x2="' + i + '" y2="-38" stroke="#555" stroke-width=".6"/>';
    var gap = r.int(0, 18);
    for (var j = 0; j < 19; j++) if ([2, 6, 9, 13, 16].indexOf(j % 7 + (j > 6 ? 7 : 0)) < 0 && j !== gap) s += '<rect x="' + (-75 + j * 8) + '" y="-50" width="4" height="7" fill="#111"/>';
    s += '<rect x="-80" y="-38" width="160" height="38" fill="#140f0d"/><rect x="-30" y="-124" width="60" height="38" fill="#efe9d8" opacity=".85" transform="rotate(-4)"/>';
    return s;
  };
  D.tub = function () {
    return '<path d="M-95,-62 h190 q0,52 -40,58 h-110 q-40,-6 -40,-58z" fill="#e8e4da"/><rect x="-98" y="-66" width="196" height="8" rx="4" fill="#f4f1ea"/>' +
      '<ellipse cx="0" cy="-60" rx="88" ry="4" fill="#3d5a66" opacity=".8"/><path d="M-80,-6 l-6,8 h10z M70,-6 l8,8 h-10z" fill="#b59c55"/><path d="M80,-66 v-34 h-14" stroke="#b9b6ad" stroke-width="4" fill="none"/>';
  };
  D.trunk = function (r) {
    var c = r.pick(['#4a2e18', '#2f3a2a', '#3a2020']);
    return '<rect x="-46" y="-56" width="92" height="56" fill="' + c + '"/><path d="M-46,-56 q46,-22 92,0z" fill="' + c + '"/><rect x="-46" y="-40" width="92" height="4" fill="#b59c55"/><rect x="-5" y="-44" width="10" height="12" fill="#b59c55"/><rect x="-30" y="-56" width="4" height="56" fill="#1a120b"/><rect x="26" y="-56" width="4" height="56" fill="#1a120b"/>';
  };
  D.plant = function (r) {
    var s = '<path d="M-20,-36 h40 l-6,36 h-28z" fill="#8a4a2a"/>';
    var k = r.int(5, 9);
    for (var i = 0; i < k; i++) { var a = r.range(-1.2, 1.2), l = r.range(50, 110); s += '<path d="M0,-36 q' + n(Math.sin(a) * l * 0.2) + ',' + n(-l * 0.6) + ' ' + n(Math.sin(a) * l) + ',' + n(-Math.cos(a) * l) + '" stroke="#2f5a2a" stroke-width="' + n(r.range(3, 7)) + '" fill="none" stroke-linecap="round"/>'; }
    return s;
  };
  D.crib = function () {
    var s = '<rect x="-60" y="-90" width="120" height="6" fill="#d8cdb0"/><rect x="-60" y="-30" width="120" height="8" fill="#d8cdb0"/>';
    for (var x = -58; x <= 58; x += 11) s += '<rect x="' + x + '" y="-90" width="3" height="68" fill="#d8cdb0"/>';
    s += '<rect x="-60" y="-22" width="5" height="22" fill="#cfc4a6"/><rect x="55" y="-22" width="5" height="22" fill="#cfc4a6"/><g class="sway"><line x1="0" y1="-150" x2="0" y2="-120" stroke="#888"/><circle cx="-14" cy="-116" r="5" fill="#c66"/><circle cx="14" cy="-116" r="5" fill="#69c"/><circle cx="0" cy="-110" r="5" fill="#cc6"/></g>';
    return '<g class="rock">' + s + '</g>';
  };
  D.wardrobe = function (r) {
    var c = r.pick(['#3a2414', '#2d1e14']);
    return '<rect x="-60" y="-196" width="120" height="196" fill="' + c + '"/><rect x="-54" y="-188" width="53" height="176" fill="#000" opacity=".2"/><rect x="1" y="-188" width="53" height="176" fill="#000" opacity=".12"/>' +
      '<rect x="-1" y="-188" width="4" height="176" fill="#000" opacity=".7"/><circle cx="-6" cy="-100" r="3" fill="#b59c55"/><circle cx="8" cy="-100" r="3" fill="#b59c55"/>';
  };
  D.fridge = function () {
    return '<rect x="-38" y="-160" width="76" height="160" rx="6" fill="#d9d6cc"/><line x1="-38" y1="-104" x2="38" y2="-104" stroke="#999"/><rect x="26" y="-150" width="4" height="36" fill="#999"/><rect x="26" y="-96" width="4" height="40" fill="#999"/>';
  };
  D.candle = function (r) {
    var s = '', k = r.int(2, 5);
    for (var i = 0; i < k; i++) { var x = (i - (k - 1) / 2) * 16, h = r.range(24, 52); s += '<rect x="' + n(x - 4) + '" y="' + n(-h) + '" width="8" height="' + n(h) + '" fill="#efe6cf"/><ellipse class="flame" style="animation-delay:' + n(r.range(0, 1)) + 's" cx="' + n(x) + '" cy="' + n(-h - 6) + '" rx="3.5" ry="7" fill="#ffcc66"/>'; }
    return '<rect x="-' + (k * 9 + 6) + '" y="-4" width="' + (k * 18 + 12) + '" height="4" fill="#5a4420"/>' + s;
  };

  // ---------- 유령 ----------
  function ghostSVG(g, idx, room) {
    var L = g.look, w = L.w, h = L.h, s = '';
    var top = -h, half = w / 2;
    var d = 'M' + n(-half) + ',' + n(top + half) + ' A' + n(half) + ',' + n(half) + ' 0 0 1 ' + n(half) + ',' + n(top + half);
    d += ' L' + n(half + L.wob * 0.4) + ',' + n(-L.wob);
    var step = w / L.waves;
    for (var i = 0; i < L.waves; i++) {
      var x0 = half - i * step, x1 = x0 - step;
      d += ' Q' + n((x0 + x1) / 2) + ',' + n(i % 2 ? -L.wob * 2.2 : L.wob * 0.4) + ' ' + n(x1) + ',' + n(-L.wob);
    }
    d += ' Z';
    s += '<path d="' + d + '" fill="' + L.tint + '" opacity=".88"/>';
    if (L.cloth) s += '<path d="M' + n(-half * 0.5) + ',' + n(top + half * 0.9) + ' q ' + n(half * 0.2) + ',' + n(h * 0.5) + ' ' + n(-half * 0.1) + ',' + n(h * 0.75) + '" stroke="#000" stroke-opacity=".08" stroke-width="4" fill="none"/>';
    if (L.arms) s += '<path d="M' + n(-half) + ',' + n(top + h * 0.45) + ' q ' + n(-w * 0.35) + ',' + n(h * 0.05) + ' ' + n(-w * 0.45) + ',' + n(h * 0.25) + '" stroke="' + L.tint + '" stroke-width="9" stroke-linecap="round" fill="none" opacity=".8"/>';
    var ey = top + half * 0.95, ex = w * 0.18;
    var ex3 = L.eyes === 1 ? [0] : (L.eyes === 2 ? [-ex, ex] : (L.eyes === 3 ? [-ex * 1.4, 0, ex * 1.4] : []));
    ex3.forEach(function (x, i) {
      var yy = ey + (L.eyes === 3 && i === 1 ? -9 : 0);
      if (L.eyeKind === 'hollow') s += '<ellipse class="eye" cx="' + n(x) + '" cy="' + n(yy) + '" rx="' + n(w * 0.075) + '" ry="' + n(w * 0.11) + '" fill="#0b0b10"/>';
      else if (L.eyeKind === 'dot') s += '<circle class="eye" cx="' + n(x) + '" cy="' + n(yy) + '" r="' + n(w * 0.045) + '" fill="#0b0b10"/>';
      else s += '<rect class="eye" x="' + n(x - w * 0.08) + '" y="' + n(yy - 2) + '" width="' + n(w * 0.16) + '" height="4" fill="#0b0b10"/>';
    });
    var my = ey + w * 0.28;
    if (L.mouth === 'o') s += '<ellipse cx="0" cy="' + n(my) + '" rx="' + n(w * 0.07) + '" ry="' + n(w * 0.1) + '" fill="#0b0b10"/>';
    else if (L.mouth === 'line') s += '<rect x="' + n(-w * 0.12) + '" y="' + n(my) + '" width="' + n(w * 0.24) + '" height="3" fill="#0b0b10"/>';
    else if (L.mouth === 'smile') s += '<path d="M' + n(-w * 0.12) + ',' + n(my) + ' q ' + n(w * 0.12) + ',' + n(w * 0.1) + ' ' + n(w * 0.24) + ',0" stroke="#0b0b10" stroke-width="3" fill="none"/>';
    return '<g class="ghost-body" style="animation-delay:-' + n(idx * 1.7) + 's"><g transform="rotate(' + n(L.tilt) + ')">' + s + '</g></g>';
  }

  // ---------- 문 ----------
  function sideDoor(g, side, ex, i) {
    var t1 = 0.42, t2 = 0.66;
    var a = wallPt(g, side, t1, 0), b = wallPt(g, side, t2, 0), c = wallPt(g, side, t2, 0.7), d = wallPt(g, side, t1, 0.7);
    var fr = [wallPt(g, side, t1 - 0.03, 0), wallPt(g, side, t2 + 0.02, 0), wallPt(g, side, t2 + 0.02, 0.74), wallPt(g, side, t1 - 0.03, 0.74)];
    var knob = wallPt(g, side, t2 - 0.03, 0.33);
    return '<g class="door" tabindex="0" role="link" data-to="' + esc(ex.to) + '" aria-label="' + esc(ex.label + ': ' + ex.to) + '">' +
      '<polygon points="' + pts(fr) + '" fill="#1b130d"/><polygon class="door-gap" points="' + pts([a, b, c, d]) + '" fill="#050304"/>' +
      '<polygon class="door-leaf" points="' + pts([a, b, c, d]) + '" fill="#3a2718"/>' +
      '<circle cx="' + n(knob[0]) + '" cy="' + n(knob[1]) + '" r="4" fill="#b59c55"/>' +
      '<text class="door-label" x="' + n((d[0] + c[0]) / 2) + '" y="' + n(Math.min(d[1], c[1]) - 12) + '" text-anchor="middle">' + esc(ex.label) + '</text></g>';
  }
  function backDoor(g, ex, x, u) {
    var w = 62 * u, h = Math.min(150 * u, (g.y1 - g.y0) * 0.62);
    var x0 = x - w / 2, y0 = g.y1 - h;
    return '<g class="door" tabindex="0" role="link" data-to="' + esc(ex.to) + '" aria-label="' + esc(ex.label + ': ' + ex.to) + '">' +
      '<rect x="' + n(x0 - 6 * u) + '" y="' + n(y0 - 6 * u) + '" width="' + n(w + 12 * u) + '" height="' + n(h + 6 * u) + '" fill="#1b130d"/>' +
      '<rect class="door-gap" x="' + n(x0) + '" y="' + n(y0) + '" width="' + n(w) + '" height="' + n(h) + '" fill="#050304"/>' +
      '<rect class="door-leaf" x="' + n(x0) + '" y="' + n(y0) + '" width="' + n(w) + '" height="' + n(h) + '" fill="#3a2718"/>' +
      '<rect x="' + n(x0 + w * 0.15) + '" y="' + n(y0 + h * 0.1) + '" width="' + n(w * 0.7) + '" height="' + n(h * 0.3) + '" fill="#000" opacity=".2"/>' +
      '<circle cx="' + n(x0 + w * 0.82) + '" cy="' + n(y0 + h * 0.55) + '" r="' + n(3 * u) + '" fill="#b59c55"/>' +
      '<text class="door-label" x="' + n(x) + '" y="' + n(y0 - 14 * u) + '" text-anchor="middle">' + esc(ex.label) + '</text></g>';
  }

  // ---------- 방 전체 ----------
  function render(room) {
    var g = room.geom, P = room.palette, R = function (l) { return House.rng(room.key, 'draw:' + l); };
    var u = (g.y1 - g.y0) / 300;
    var wall = hsl(P.hue, P.sat, P.lum), wallSide = hsl(P.hue, P.sat, P.lum - 7), ceil = hsl(P.hue, P.sat * 0.6, Math.max(6, P.lum - 13));
    var floorC = hsl(P.floorHue, P.floorKind === 'carpet' ? 30 : 28, P.floorKind === 'tiles' ? 30 : 20);
    var s = '';
    s += '<defs>' +
      '<linearGradient id="mirrorGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#cfd8de"/><stop offset=".5" stop-color="#7b8a94"/><stop offset="1" stop-color="#3a444b"/></linearGradient>' +
      '<pattern id="paper" width="' + n(46 * u) + '" height="' + n(40 * u) + '" patternUnits="userSpaceOnUse">' + wallpaperCell(room, u) + '</pattern>' +
      '<filter id="ghostBlur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.6"/></filter>' +
      '<filter id="ink"><feTurbulence baseFrequency=".8" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="3"/></filter>' +
      lightDefs(room) +
      '</defs>';

    // 면
    s += '<polygon points="' + pts([[0, 0], [W, 0], [g.x1, g.y0], [g.x0, g.y0]]) + '" fill="' + ceil + '"/>';
    s += '<polygon points="' + pts([[0, 0], [g.x0, g.y0], [g.x0, g.y1], [0, H]]) + '" fill="' + wallSide + '"/>';
    s += '<polygon points="' + pts([[W, 0], [g.x1, g.y0], [g.x1, g.y1], [W, H]]) + '" fill="' + wallSide + '"/>';
    s += '<polygon points="' + pts([[0, H], [W, H], [g.x1, g.y1], [g.x0, g.y1]]) + '" fill="' + floorC + '"/>';
    s += floorLines(room, u);
    s += sideWallLines(room);
    s += '<rect x="' + n(g.x0) + '" y="' + n(g.y0) + '" width="' + n(g.x1 - g.x0) + '" height="' + n(g.y1 - g.y0) + '" fill="' + wall + '"/>';
    s += '<rect x="' + n(g.x0) + '" y="' + n(g.y0) + '" width="' + n(g.x1 - g.x0) + '" height="' + n(g.y1 - g.y0) + '" fill="url(#paper)"/>';
    s += '<rect x="' + n(g.x0) + '" y="' + n(g.y1 - 12 * u) + '" width="' + n(g.x1 - g.x0) + '" height="' + n(12 * u) + '" fill="#000" opacity=".3"/>';
    // 구석 선
    s += '<g stroke="#000" stroke-opacity=".35" stroke-width="1.5"><line x1="0" y1="0" x2="' + n(g.x0) + '" y2="' + n(g.y0) + '"/><line x1="' + W + '" y1="0" x2="' + n(g.x1) + '" y2="' + n(g.y0) + '"/><line x1="0" y1="' + H + '" x2="' + n(g.x0) + '" y2="' + n(g.y1) + '"/><line x1="' + W + '" y1="' + H + '" x2="' + n(g.x1) + '" y2="' + n(g.y1) + '"/></g>';

    // 낙서
    s += graffiti(room, u);

    // 뒷벽 자리 나누기: 뒷문 하나 + 벽 가구들
    var exits = room.exits.slice();
    var backEx = exits.filter(function (e) { return e.kind === 'back'; })[0];
    var sideL = exits.filter(function (e) { return e.kind === 'side'; })[0] || null;
    var sideR = exits.filter(function (e) { return e.kind !== 'side' && e.kind !== 'back'; });
    var rr = R('layout');
    var slots = room.deep ? 3 : 5;
    var slotW = (g.x1 - g.x0) / slots;
    var free = []; for (var i = 0; i < slots; i++) free.push(i);
    var backSlot = backEx ? rr.pick(free) : -1;
    free = rr.shuffle(free.filter(function (x) { return x !== backSlot; }));
    var wallProps = room.props.filter(function (p) { return House.WALL[p]; });
    var floorProps = room.props.filter(function (p) { return !House.WALL[p] && !House.CEILING[p]; });
    var ceilProps = room.props.filter(function (p) { return House.CEILING[p]; });
    var wallItems = '';
    var wallX = {};
    wallProps.forEach(function (p, k) {
      if (!free.length) return;
      var sl = free.shift(), x = g.x0 + slotW * (sl + 0.5);
      var y = g.y0 + (g.y1 - g.y0) * (p === 'window' ? 0.4 : rr.range(0.3, 0.42));
      wallX[p] = x;
      wallItems += '<g class="prop" data-p="' + p + '" transform="translate(' + n(x) + ',' + n(y) + ') scale(' + n(u * (room.deep ? 0.8 : 1)) + ')">' + D[p](R(p + k), room) + '</g>';
    });
    s += wallItems;
    var backX = backEx ? g.x0 + slotW * (backSlot + 0.5) : null;
    if (backEx) s += backDoor(g, backEx, backX, u * (room.deep ? 0.85 : 1));

    // 옆문
    if (sideL) s += sideDoor(g, -1, sideL, 0);
    if (sideR[0]) s += sideDoor(g, 1, sideR[0], 1);

    // 바닥 가구와 유령을 깊이순으로
    var items = [];
    var fr = R('floor');
    floorProps.forEach(function (p, k) {
      var depth = fr.range(0.0, 0.35);
      var spot = (k + 0.5) / floorProps.length + fr.range(-0.12, 0.12);
      items.push({ depth: depth, spot: spot, half: HALF[p] || 50, html: function (x, y, sc) { return '<g class="prop" data-p="' + p + '" transform="translate(' + n(x) + ',' + n(y) + ') scale(' + n(sc) + ')">' + D[p](R(p + 'f' + k), room) + '</g>'; } });
    });
    room.ghosts.forEach(function (gh, gi) {
      items.push({ depth: gh.look.depth + 0.1, spot: gh.look.spot, ghost: true, half: gh.look.w / 2 + 10, html: function (x, y, sc) {
        return '<g class="ghost" data-g="' + gi + '" tabindex="0" role="button" aria-label="' + esc(gh.name) + '에게 말 걸기" style="--d:' + n(gh.look.delay + gi * 0.8) + 's" transform="translate(' + n(x) + ',' + n(y - 18 * sc) + ') scale(' + n(sc) + ')">' +
          '<ellipse class="ghost-shadow" cx="0" cy="' + n(18) + '" rx="' + n(gh.look.w * 0.45) + '" ry="7" fill="#000" opacity=".35"/>' +
          '<g filter="url(#ghostBlur)">' + ghostSVG(gh, gi, room) + '</g></g>';
      } });
    });
    items.sort(function (a, b) { return a.depth - b.depth; });
    items.forEach(function (it) {
      var t = 1 - it.depth; // 0 앞 1 뒤 → 벽 기준 t
      var yF = lerp(H, g.y1, t);
      var xl = lerp(0, g.x0, t), xr = lerp(W, g.x1, t);
      var x = lerp(xl + 60, xr - 60, Math.max(0.05, Math.min(0.95, it.spot)));
      var sc = u * (1 + (H / (g.y1 - g.y0) - 1) * it.depth * 0.8);
      if (backX != null) { // 뒷문 앞은 비워 둔다
        var need = 40 * u + it.half * sc;
        if (Math.abs(x - backX) < need) {
          var left = backX - need, right = backX + need;
          x = (x < backX && left > xl + 20) || right > xr - 20 ? left : right;
        }
      }
      s += it.html(x, yF + (it.ghost ? 0 : 2), sc);
    });

    // 천장 가구
    ceilProps.forEach(function (p) {
      var x = g.x0 + (g.x1 - g.x0) * rr.range(0.35, 0.65), y = g.y0 + 50 * u;
      s += '<g class="prop swing" data-p="' + p + '" style="transform-origin:' + n(x) + 'px 0px"><line x1="' + n(x) + '" y1="0" x2="' + n(x) + '" y2="' + n(y - 10 * u) + '" stroke="#111" stroke-width="2"/>' +
        '<g transform="translate(' + n(x) + ',' + n(y) + ') scale(' + n(u * 1.15) + ')">' + (p === 'bulb' ? bulbSVG() : chandelierSVG(R('ch'))) + '</g></g>';
      room._lightAt = [x, y];
    });

    s += lightLayer(room, wallX);
    if (room.rare && room.rare.id === 'upside') s = s.replace('</defs>', '</defs><g transform="translate(0,' + H + ') scale(1,-1)">') + '</g>';
    return '<svg id="roomSvg" viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(room.title + ' 그림') + '">' + s + '</svg>';
  }

  function bulbSVG() {
    return '<circle r="40" fill="#ffd98a" opacity=".12"/><path d="M-6,-12 h12 v6 h-12z" fill="#555"/><ellipse cx="0" cy="4" rx="10" ry="13" fill="#fff2c4"/>';
  }
  function chandelierSVG(r) {
    var s = '<ellipse cx="0" cy="0" rx="60" ry="8" fill="#6b5326"/><line x1="0" y1="-30" x2="0" y2="0" stroke="#6b5326" stroke-width="3"/>';
    for (var i = -2; i <= 2; i++) {
      var x = i * 26, lit = r.chance(0.55);
      s += '<rect x="' + (x - 3) + '" y="-18" width="6" height="16" fill="#efe6cf"/>' + (lit ? '<ellipse class="flame" cx="' + x + '" cy="-23" rx="3" ry="6" fill="#ffcc66"/>' : '');
      s += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="' + (14 + Math.abs(i) * 4) + '" stroke="#cfe3ef" stroke-opacity=".6"/><circle cx="' + x + '" cy="' + (16 + Math.abs(i) * 4) + '" r="3" fill="#cfe3ef" opacity=".7"/>';
    }
    return s;
  }

  function wallpaperCell(room, u) {
    var r = House.rng(room.key, 'paper'), P = room.palette;
    var ch = room.letters.length ? room.letters[r.int(0, room.letters.length - 1)] : '×';
    var col = hsl(P.hue, P.sat, P.lum + 12);
    var kind = r.int(0, 2);
    var fs = n(13 * u);
    var a = '<text x="' + n(6 * u) + '" y="' + n(16 * u) + '" font-size="' + fs + '" fill="' + col + '" opacity=".55" font-family="serif">' + esc(ch) + '</text>';
    if (kind === 0) a += '<text x="' + n(29 * u) + '" y="' + n(36 * u) + '" font-size="' + fs + '" fill="' + col + '" opacity=".55" font-family="serif">' + esc(ch) + '</text>';
    if (kind === 1) a += '<line x1="' + n(40 * u) + '" y1="0" x2="' + n(40 * u) + '" y2="' + n(40 * u) + '" stroke="' + col + '" stroke-opacity=".35"/>';
    if (kind === 2) a += '<circle cx="' + n(34 * u) + '" cy="' + n(30 * u) + '" r="' + n(2 * u) + '" fill="' + col + '" opacity=".5"/>';
    return a;
  }

  function floorLines(room, u) {
    var g = room.geom, P = room.palette, s = '<g stroke="#000" stroke-opacity=".28" stroke-width="1.2">';
    if (P.floorKind === 'carpet') {
      var c = hsl((P.hue + 160) % 360, 35, 22);
      var a = [lerp(g.x0, 0, 0.25) + 120, lerp(g.y1, H, 0.25)], b = [lerp(g.x1, W, 0.25) - 120, lerp(g.y1, H, 0.25)];
      var cc = [lerp(g.x1, W, 0.8) - 220, lerp(g.y1, H, 0.8)], d = [lerp(g.x0, 0, 0.8) + 220, lerp(g.y1, H, 0.8)];
      return '<polygon points="' + pts([a, b, cc, d]) + '" fill="' + c + '" opacity=".8"/><polygon points="' + pts([a, b, cc, d]) + '" fill="none" stroke="#d2b26a" stroke-opacity=".35" stroke-width="3"/>';
    }
    var k = P.floorKind === 'tiles' ? 10 : 14;
    for (var i = 1; i < k; i++) {
      var t = i / k;
      s += '<line x1="' + n(lerp(-200, W + 200, t)) + '" y1="' + H + '" x2="' + n(lerp(g.x0, g.x1, t)) + '" y2="' + n(g.y1) + '"/>';
    }
    if (P.floorKind === 'tiles') {
      for (var j = 1; j < 8; j++) {
        var tt = Math.pow(j / 8, 1.8), y = lerp(g.y1, H, tt);
        s += '<line x1="' + n(lerp(g.x0, 0, tt)) + '" y1="' + n(y) + '" x2="' + n(lerp(g.x1, W, tt)) + '" y2="' + n(y) + '"/>';
      }
    }
    return s + '</g>';
  }
  function sideWallLines(room) {
    var g = room.geom, s = '<g stroke="#000" stroke-opacity=".25" stroke-width="2">';
    [-1, 1].forEach(function (side) {
      var a = wallPt(g, side, 0, 0.3), b = wallPt(g, side, 1, 0.3);
      s += '<line x1="' + n(a[0]) + '" y1="' + n(a[1]) + '" x2="' + n(b[0]) + '" y2="' + n(b[1]) + '"/>';
    });
    return s + '</g>';
  }

  function graffiti(room, u) {
    var text = room.graffitiText || room.key;
    if (!text) return '';
    var g = room.geom, r = House.rng(room.key, 'graffiti');
    var chars = Array.from(House.shortQ(text, 16));
    var w = g.x1 - g.x0;
    var size = Math.min(54 * u, (w * 0.86) / Math.max(chars.length, 3));
    var startX = g.x0 + (w - size * chars.length) / 2 + size / 2;
    var y = g.y0 + (g.y1 - g.y0) * r.range(0.16, 0.26);
    var s = '<g class="graffiti" fill="' + room.palette.ink + '" opacity=".62" filter="url(#ink)" font-family="\'Nanum Pen Script\', \'Gowun Batang\', serif" font-size="' + n(size) + '" text-anchor="middle">';
    chars.forEach(function (c, i) {
      s += '<text x="' + n(startX + i * size + r.range(-3, 3)) + '" y="' + n(y + r.range(-6, 6) * u) + '" transform="rotate(' + n(r.range(-9, 9)) + ' ' + n(startX + i * size) + ' ' + n(y) + ')">' + esc(c) + '</text>';
      if (r.chance(0.25)) s += '<line x1="' + n(startX + i * size) + '" y1="' + n(y + 4) + '" x2="' + n(startX + i * size + r.range(-2, 2)) + '" y2="' + n(y + r.range(12, 40) * u) + '" stroke="' + room.palette.ink + '" stroke-width="' + n(1.5 * u) + '"/>';
    });
    return s + '</g>';
  }

  function lightDefs(room) {
    return '<radialGradient id="lightGrad" gradientUnits="userSpaceOnUse" cx="500" cy="300" r="620">' +
      '<stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".45" stop-color="#000" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity=".9"/></radialGradient>' +
      '<radialGradient id="torchGrad" gradientUnits="userSpaceOnUse" cx="500" cy="320" r="190">' +
      '<stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".6" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity=".9"/></radialGradient>';
  }
  function lightLayer(room, wallX) {
    var g = room.geom, L = room.light, cx = 500, cy = 300, tint = 'rgba(255,200,120,.06)', cls = '';
    if (L === 'window') { cx = wallX.window || 500; cy = g.y0 + (g.y1 - g.y0) * 0.4; tint = 'rgba(120,150,210,.10)'; }
    else if (L === 'candle') { cy = g.y1 + 40; tint = 'rgba(255,170,80,.12)'; cls = ' flicker'; }
    else if (L === 'bulb' || L === 'chandelier') { if (room._lightAt) { cx = room._lightAt[0]; cy = room._lightAt[1]; } tint = 'rgba(255,215,140,.10)'; cls = L === 'bulb' ? ' blink' : ' flicker'; }
    if (room.palette.weather === 'red' && L === 'window') tint = 'rgba(220,60,50,.12)';
    if (L === 'lit') return '<rect width="' + W + '" height="' + H + '" fill="rgba(255,230,170,.08)" pointer-events="none"/>';
    if (L === 'dark') return '<rect id="torch" class="torch" width="' + W + '" height="' + H + '" fill="url(#torchGrad)" pointer-events="none"/>';
    return '<rect width="' + W + '" height="' + H + '" fill="' + tint + '" pointer-events="none" style="mix-blend-mode:screen"/>' +
      '<rect class="shade' + cls + '" width="' + W + '" height="' + H + '" fill="url(#lightGrad)" pointer-events="none" data-cx="' + n(cx) + '" data-cy="' + n(cy) + '"/>';
  }

  return { render: render, W: W, H: H, esc: esc };
})();
if (typeof module !== 'undefined') module.exports = Scene;
