/* 404 유령의 집 — 주소 하나를 받아 늘 같은 방을 짓는다. 화면과 상관없는 순수한 생성 코드. */
var House = (function () {
  'use strict';

  // ---------- 씨앗과 난수 ----------
  function cyrb128(str) {
    var h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
    for (var i = 0, k; i < str.length; i++) {
      k = str.charCodeAt(i);
      h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
      h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
      h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
      h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
    }
    h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
    h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
    h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
    h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
    h1 ^= (h2 ^ h3 ^ h4); h2 ^= h1; h3 ^= h1; h4 ^= h1;
    return [h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0];
  }
  function sfc32(a, b, c, d) {
    return function () {
      a |= 0; b |= 0; c |= 0; d |= 0;
      var t = (a + b | 0) + d | 0;
      d = d + 1 | 0; a = b ^ b >>> 9; b = c + (c << 3) | 0;
      c = (c << 21 | c >>> 11); c = c + t | 0;
      return (t >>> 0) / 4294967296;
    };
  }
  function rng(key, label) {
    var s = cyrb128(key + '\u0000' + label);
    var r = sfc32(s[0], s[1], s[2], s[3]);
    for (var i = 0; i < 15; i++) r();
    return {
      f: r,
      int: function (a, b) { return a + Math.floor(r() * (b - a + 1)); },
      pick: function (arr) { return arr[Math.floor(r() * arr.length)]; },
      chance: function (p) { return r() < p; },
      range: function (a, b) { return a + r() * (b - a); },
      shuffle: function (arr) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    };
  }

  // ---------- 한국어 조사 ----------
  function lastMeaningful(word) {
    var chars = Array.from(word);
    for (var i = chars.length - 1; i >= 0; i--) {
      if (/[가-힣0-9a-zA-Zㄱ-ㅎㅏ-ㅣ]/.test(chars[i])) return chars[i];
    }
    return '';
  }
  function batchim(word) {
    var ch = lastMeaningful(word);
    if (!ch) return 0;
    var code = ch.charCodeAt(0);
    if (code >= 0xAC00 && code <= 0xD7A3) { var b = (code - 0xAC00) % 28; return b === 0 ? 0 : (b === 8 ? 2 : 1); } // 2 = ㄹ
    if (/[ㄱ-ㅎ]/.test(ch)) return 1;
    if (/[0-9]/.test(ch)) return '1378'.indexOf(ch) >= 0 ? 2 : ('036'.indexOf(ch) >= 0 ? 1 : 0);
    if (/[lL]/.test(ch)) return 2;
    if (/[mnMN]/.test(ch)) return 1;
    return 0;
  }
  var JOSA = {
    '를': ['을', '를'], '는': ['은', '는'], '가': ['이', '가'], '와': ['과', '와'],
    '라는': ['이라는', '라는'], '라고': ['이라고', '라고'], '로': ['으로', '로'], '야': ['이야', '야']
  };
  function josa(word, j) {
    var b = batchim(word), p = JOSA[j];
    if (j === '로') return word + (b === 1 ? '으로' : '로');
    return word + (b ? p[0] : p[1]);
  }

  // ---------- 주소 다듬기 ----------
  function normalize(key) {
    key = (key || '').normalize ? (key || '').normalize('NFC') : (key || '');
    key = key.replace(/^\/+|\/+$/g, '').replace(/\/{2,}/g, '/');
    key = key.replace(/(^|\/)index\.html$/i, '');
    return key.trim();
  }
  function shortQ(key, max) {
    var a = Array.from(key);
    return a.length > max ? a.slice(0, max - 1).join('') + '…' : key;
  }

  var PROP_KO = {
    clock: '벽시계', frame: '액자', mirror: '거울', chair: '의자', table: '탁자', bed: '침대', piano: '피아노', tub: '욕조',
    shelf: '책장', trunk: '트렁크', plant: '화분', crib: '아기 침대', sofa: '소파', wardrobe: '장롱', fridge: '냉장고',
    candle: '촛대', bulb: '전구', chandelier: '샹들리에', window: '창문'
  };
  var CEILING = { bulb: 1, chandelier: 1 };
  var WALL = { clock: 1, frame: 1, mirror: 1, window: 1 };

  function fill(tpl, ctx) {
    return tpl.replace(/\{(\w+)\}\{(를|는|가|와|라는|라고|로|야)\}/g, function (_, k, j) { return josa(String(ctx[k]), j); })
      .replace(/\{Q\}\{(라는|라고|로)\}/g, function (_, j) { return josa(ctx.Q, j); })
      .replace(/\{(\w+)\}/g, function (_, k) { return ctx[k] != null ? ctx[k] : ''; });
  }

  // ---------- 이웃 주소 ----------
  function shiftChar(ch, d) {
    var c = ch.codePointAt(0);
    if (c >= 0xAC00 && c <= 0xD7A3) { // 같은 받침 줄에서 옆 글자로
      var n = c + d * 28; if (n < 0xAC00 || n > 0xD7A3) n = c - d * 28; return String.fromCodePoint(n);
    }
    if (/[a-y]/.test(ch) || /[A-Y]/.test(ch)) return String.fromCharCode(c + (d > 0 ? 1 : (/[aA]/.test(ch) ? 1 : -1)));
    if (/[zZ]/.test(ch)) return String.fromCharCode(c - 1);
    if (/[0-8]/.test(ch)) return String(Number(ch) + 1);
    if (ch === '9') return '0';
    return ch + ch;
  }

  function neighbours(key, r, W) {
    var chars = Array.from(key);
    var segs = key.split('/');
    var out = [];
    var seen = {}; seen[key] = 1;
    function add(kind, to, label) { to = normalize(to); if (!to || seen[to]) return false; seen[to] = 1; out.push({ kind: kind, to: to, label: label }); return true; }
    // 옆방: 글자 하나만 바꾼 주소
    var idxs = [];
    chars.forEach(function (c, i) { if (c !== '/') idxs.push(i); });
    for (var t = 0; t < 4 && idxs.length; t++) {
      var i = r.pick(idxs), cc = chars.slice();
      cc[i] = shiftChar(cc[i], r.chance(0.5) ? 1 : -1);
      if (add('side', cc.join(''), '옆방')) break;
    }
    // 위층: 주소 뒤에 한 칸 더
    add('up', key + '/' + r.pick(W.syl) + (r.chance(0.4) ? r.pick(W.syl) : ''), '위층');
    // 아래층: 바로 윗 경로, 없으면 거꾸로 읽은 주소
    if (segs.length > 1) add('down', segs.slice(0, -1).join('/'), '아래층');
    else if (!add('mirror', chars.slice().reverse().join(''), '거울 너머')) add('down', key + key, '지하');
    // 뒷문: 소문 속 다른 주소
    for (var u = 0; u < 5; u++) if (add('back', r.pick(W.nextWords), '뒷문')) break;
    return out;
  }

  // ---------- 방 짓기 ----------
  function build(rawKey, W) {
    var key = normalize(rawKey);
    var r = function (label) { return rng(key, label); };
    var chars = Array.from(key);
    var letters = chars.filter(function (c) { return c !== '/' && c.trim(); });
    var floor = key ? key.split('/').length : 0;
    var Q = '\u300c' + shortQ(key, 24) + '\u300d';

    var rr = r('kind').f();
    var rare = null;
    if (rr < 0.015) rare = { id: 'empty', name: '빈 방', odds: '100개 중 1~2개꼴' };
    else if (rr < 0.03) rare = { id: 'twin', name: '유령이 둘인 방', odds: '100개 중 1~2개꼴' };
    else if (rr < 0.04) rare = { id: 'upside', name: '거꾸로 된 방', odds: '100개 중 1개꼴' };
    else if (rr < 0.05) rare = { id: 'lit', name: '불 켜진 방', odds: '100개 중 1개꼴' };
    else if (rr < 0.054) rare = { id: 'you', name: '당신이 사는 방', odds: '250개 중 1개꼴' };

    var tr = r('type');
    var type = tr.pick(W.types);
    if (letters.length >= 14 && tr.chance(0.5)) type = W.types.filter(function (t) { return t.deep; })[0];
    var adj = r('adj').pick(W.roomAdj);

    // 가구
    var pr = r('props');
    var nProps = pr.int(3, Math.min(5, type.props.length));
    var props = pr.shuffle(type.props).slice(0, nProps);
    var uniq = [];
    props.forEach(function (p) { if ((CEILING[p] || p === 'window' || p === 'mirror' || p === 'clock') && uniq.indexOf(p) >= 0) return; uniq.push(p); });
    props = uniq;
    if (props.filter(function (p) { return CEILING[p]; }).length > 1) props.splice(props.indexOf('bulb'), 1);

    // 빛
    var lr = r('light');
    var light;
    if (rare && rare.id === 'lit') light = 'lit';
    else if (props.indexOf('chandelier') >= 0) light = 'chandelier';
    else {
      var opts = [];
      if (props.indexOf('window') >= 0) opts.push('window', 'window');
      if (props.indexOf('candle') >= 0) opts.push('candle', 'candle');
      if (props.indexOf('bulb') >= 0) opts.push('bulb', 'bulb');
      if (!(rare && rare.id === 'upside')) opts.push('dark');
      if (!opts.length) { props.push('candle'); opts.push('candle'); }
      light = lr.pick(opts);
    }

    // 색
    var cr = r('color');
    var palette = {
      hue: cr.int(0, 359), sat: cr.int(8, 38), lum: cr.int(18, 34),
      floorHue: cr.pick([24, 28, 32, 200, 0, 90, 260]), floorKind: cr.pick(['boards', 'boards', 'tiles', 'carpet', 'tiles']),
      ink: cr.pick(['#7a1717', '#2a2a2a', '#d9d2c3', '#5b4a2f', '#1f3d5a']),
      weather: cr.pick(['moon', 'moon', 'rain', 'snow', 'none', 'red'])
    };

    // 구조
    var gr = r('geom');
    var deep = !!type.deep;
    var bw = deep ? gr.range(170, 240) : gr.range(380, 560);
    var bh = deep ? gr.range(150, 200) : gr.range(250, 330);
    var cx = 500 + gr.range(-60, 60), cy = 300 + gr.range(-30, 25);
    var geom = { x0: cx - bw / 2, x1: cx + bw / 2, y0: cy - bh / 2, y1: cy + bh / 2 };

    var ctx = {
      Q: Q, c: letters.length ? r('c').pick(letters) : '?', n: r('n').int(2, 9),
      hh: r('hh').int(1, 12), mm: ('0' + r('mm').int(0, 59)).slice(-2),
      smell: r('smell').pick(W.smells), sound: r('sound').pick(W.sounds),
      year: r('year').int(1931, 2009)
    };
    var mainProp = props.filter(function (p) { return !CEILING[p] && !WALL[p]; })[0] || props.filter(function (p) { return !CEILING[p]; })[0] || props[0];
    ctx.prop = PROP_KO[mainProp];

    // 묘사
    var dr = r('desc');
    var desc = [];
    desc.push(fill(dr.pick(W.entry), ctx));
    desc.push(josa(type.n, '는') + ' ' + dr.pick(W.size) + '.');
    desc.push(dr.pick(W.light[light] || W.light.dark));
    var dprops = dr.shuffle(props).slice(0, 2);
    dprops.forEach(function (p) { if (W.detail[p]) desc.push(fill(dr.pick(W.detail[p]), ctx)); });
    if (key) desc.push(fill(dr.pick(W.letters), ctx));
    desc.push(fill(dr.pick(W.sound), ctx));
    if (floor > 1) desc.push('여기는 ' + floor + '층이다. 그런데 계단을 오른 기억이 없다.');

    // 유령
    function makeGhost(label) {
      var g = r(label);
      var nameKind = g.int(0, 2);
      var name;
      if (nameKind === 0) name = g.pick(W.surnames) + g.pick(W.given) + g.pick(W.given);
      else if (nameKind === 1) name = g.pick(W.epiAdj) + ' ' + g.pick(W.epiNoun);
      else name = '\u2018' + (letters.length ? g.pick(letters) : '?') + '\u2019 씨';
      var gctx = Object.assign({}, ctx, { year: g.int(1931, 2009), n: g.int(2, 40), exits: 0 });
      var ev = fill(g.pick(W.events), gctx);
      var story = gctx.year + '년 ' + g.pick(W.seasons) + ', 이 방에서 ' + ev + '.';
      var want = fill(g.pick(W.wants), gctx) + '.';
      var lines = g.shuffle(W.lines).slice(0, 4);
      return {
        name: name, story: story, want: want, linesTpl: lines, ctx: gctx,
        look: {
          w: g.range(70, 120), h: g.range(120, 190), waves: g.int(3, 7), wob: g.range(6, 18),
          eyes: g.pick([2, 2, 2, 1, 3, 0]), eyeKind: g.pick(['hollow', 'hollow', 'dot', 'slit']),
          mouth: g.pick(['none', 'none', 'o', 'line', 'smile']), arms: g.chance(0.45), tilt: g.range(-8, 8),
          tint: g.pick(['#eef3ff', '#e9fff4', '#fff1ec', '#f4ecff', '#ffffff', '#dfe9e2']),
          spot: g.range(0.15, 0.85), depth: g.range(0.05, 0.55), delay: g.range(1.2, 3.6), cloth: g.chance(0.3)
        },
        fear: g.int(1, 5)
      };
    }
    var ghosts = [];
    if (!rare || rare.id !== 'empty') ghosts.push(makeGhost('ghost'));
    if (rare && rare.id === 'twin') { var g2 = makeGhost('ghost2'); g2.look.spot = 1 - ghosts[0].look.spot; ghosts.push(g2); }
    if (rare && rare.id === 'lit') ghosts.forEach(function (g) { g.linesTpl = W.litLines.concat(g.linesTpl.slice(0, 1)); g.fear = 0; g.look.mouth = 'smile'; });
    if (rare && rare.id === 'you') ghosts.forEach(function (g) {
      g.name = '당신'; g.story = '언제부터인지 모르지만, 이 방에 사는 건 당신이다.';
      g.want = '당신이 여기 있었다는 걸 아무도 모르길 바란다.';
      g.linesTpl = ['어, 나다.', '이 주소, 어떻게 알았어?', '나가면 나는 어떻게 돼?', '여기 오래 있지 마. 나처럼 돼.'];
    });

    var exits = neighbours(key, r('exits'), W);
    ghosts.forEach(function (g) { g.ctx.exits = exits.length + 1; });

    var title = key ? josa(Q, '라는') + ' 방' : '현관';
    return {
      key: key, Q: Q, letters: letters, floor: floor, rare: rare, type: type.n, adj: adj, title: title,
      props: props, light: light, palette: palette, geom: geom, deep: deep,
      desc: desc, ghosts: ghosts, exits: exits, ctx: ctx, fill: fill
    };
  }

  function speak(g, i, extra) {
    var t = g.linesTpl[i % g.linesTpl.length];
    return fill(t, Object.assign({}, g.ctx, extra || {}));
  }

  return { build: build, normalize: normalize, josa: josa, rng: rng, speak: speak, fill: fill, shortQ: shortQ, PROP_KO: PROP_KO, CEILING: CEILING, WALL: WALL };
})();
if (typeof module !== 'undefined') module.exports = House;
