/* 404 유령의 집 — 화면, 길 찾기, 소리, 기록 */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var esc = Scene.esc;

  // ---------- 주소 ----------
  var DEFAULT_BASE = '/404-haunted/';
  var BASE = (function () {
    var p = location.pathname;
    if (p.indexOf(DEFAULT_BASE) === 0 || p === DEFAULT_BASE.slice(0, -1)) return DEFAULT_BASE;
    if (/\.github\.io$/.test(location.hostname)) { var seg = p.split('/')[1]; return seg ? '/' + seg + '/' : '/'; }
    return null;
  })();
  var MODE = BASE ? 'path' : 'hash';

  function safeDecode(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }
  function currentKey() {
    if (MODE === 'path') {
      var p = location.pathname;
      if (p.length < BASE.length) return '';
      return House.normalize(p.slice(BASE.length).split('/').map(safeDecode).join('/'));
    }
    return House.normalize(location.hash.replace(/^#\/?/, '').split('/').map(safeDecode).join('/'));
  }
  function urlFor(key) {
    var enc = key.split('/').map(encodeURIComponent).join('/');
    return MODE === 'path' ? BASE + enc : '#/' + enc;
  }
  function fullUrlFor(key) {
    if (MODE === 'path') return location.origin + urlFor(key);
    return location.href.split('#')[0] + urlFor(key);
  }
  function go(key, opt) {
    key = House.normalize(key);
    if (MODE === 'path') {
      try { history.pushState(null, '', urlFor(key)); } catch (e) { location.href = urlFor(key); return; }
      render(key, opt);
    } else {
      if (currentKey() === key) render(key, opt);
      else location.hash = urlFor(key);
    }
  }
  window.addEventListener('popstate', function () { render(currentKey()); });
  window.addEventListener('hashchange', function () { if (MODE === 'hash') render(currentKey()); });

  // ---------- 기록 ----------
  var STORE = 'haunted404.v1';
  function load() { try { return JSON.parse(localStorage.getItem(STORE)) || { rooms: {}, order: [] }; } catch (e) { return { rooms: {}, order: [] }; } }
  function save(d) { try { localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) { /* 저장 못 해도 괜찮다 */ } }
  var memo = load();
  function visit(room) {
    if (!room.key) return 1;
    var rec = memo.rooms[room.key] || { n: 0, t: Date.now() };
    rec.n += 1; rec.g = room.ghosts.length ? room.ghosts[0].name : ''; rec.r = room.rare ? room.rare.name : '';
    memo.rooms[room.key] = rec;
    memo.order = [room.key].concat(memo.order.filter(function (k) { return k !== room.key; })).slice(0, 200);
    save(memo);
    return rec.n;
  }

  // ---------- 소리 ----------
  var Sound = {
    ctx: null, on: false, master: null, nodes: [], timer: null, room: null,
    ensure: function () {
      if (this.ctx) return true;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.gain.value = 0; this.master.connect(this.ctx.destination);
      return true;
    },
    toggle: function () {
      if (!this.ensure()) return false;
      this.on = !this.on;
      if (this.on) { this.ctx.resume(); this.master.gain.setTargetAtTime(0.9, this.ctx.currentTime, 0.4); if (this.room) this.setRoom(this.room); }
      else { this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2); this.stopRoom(); if (window.speechSynthesis) speechSynthesis.cancel(); }
      return this.on;
    },
    stopRoom: function () {
      clearTimeout(this.timer);
      var t = this.ctx ? this.ctx.currentTime : 0;
      this.nodes.forEach(function (nd) { try { if (nd.gain) nd.gain.setTargetAtTime(0, t, 0.3); if (nd.stop) nd.stop(t + 1.5); } catch (e) { } });
      this.nodes = [];
    },
    noise: function () {
      var c = this.ctx, len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      var src = c.createBufferSource(); src.buffer = buf; src.loop = true; return src;
    },
    setRoom: function (room) {
      this.room = room;
      if (!this.on || !this.ctx) return;
      this.stopRoom();
      var c = this.ctx, t = c.currentTime, self = this;
      var r = House.rng(room.key, 'sound');
      var base = 41.2 * Math.pow(2, r.int(0, 10) / 12);
      var bus = c.createGain(); bus.gain.value = 0; bus.gain.setTargetAtTime(1, t, 1.2); bus.connect(this.master);
      this.nodes.push(bus);
      // 낮게 깔리는 소리
      var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; lp.connect(bus);
      var dg = c.createGain(); dg.gain.value = 0.05; dg.connect(lp);
      [1, 1.5 * 1.004, 2.01].forEach(function (m, i) {
        var o = c.createOscillator(); o.type = i === 0 ? 'sine' : 'triangle'; o.frequency.value = base * m; o.connect(dg); o.start(t); self.nodes.push(o);
      });
      var lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = r.range(0.04, 0.12); lg.gain.value = 0.03; lfo.connect(lg); lg.connect(dg.gain); lfo.start(t); this.nodes.push(lfo);
      // 바람
      var nz = this.noise(), bp = c.createBiquadFilter(), ng = c.createGain();
      bp.type = 'bandpass'; bp.frequency.value = r.range(300, 900); bp.Q.value = 0.8;
      ng.gain.value = room.palette.weather === 'rain' ? 0.05 : 0.022;
      nz.connect(bp); bp.connect(ng); ng.connect(bus); nz.start(t); this.nodes.push(nz);
      var wl = c.createOscillator(), wg = c.createGain(); wl.frequency.value = 0.07; wg.gain.value = 250; wl.connect(wg); wg.connect(bp.frequency); wl.start(t); this.nodes.push(wl);
      // 주소 글자로 만든 오르골
      var scale = room.light === 'lit' ? [0, 2, 4, 7, 9] : [0, 3, 5, 7, 10];
      var notes = room.letters.length ? room.letters.slice(0, 24) : ['현', '관'];
      if (room.rare && room.rare.id === 'upside') notes = notes.slice().reverse();
      var seq = notes.map(function (ch) { var cp = ch.codePointAt(0), i = cp % 10; return base * 8 * Math.pow(2, (scale[i % 5] + (i >= 5 ? 12 : 0)) / 12); });
      var step = r.range(0.9, 1.6) * 1000, k = 0;
      var echo = c.createDelay(); echo.delayTime.value = 0.37; var fb = c.createGain(); fb.gain.value = 0.35;
      echo.connect(fb); fb.connect(echo); echo.connect(bus);
      function play() {
        if (!self.on || self.room !== room) return;
        var now = c.currentTime, f = seq[k % seq.length];
        [1, 2].forEach(function (m, j) {
          var o = c.createOscillator(), g = c.createGain();
          o.type = 'sine'; o.frequency.value = f * m;
          g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(j ? 0.012 : 0.04, now + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
          o.connect(g); g.connect(bus); g.connect(echo); o.start(now); o.stop(now + 2.7);
        });
        k++;
        self.timer = setTimeout(play, k % seq.length === 0 ? 5200 : step * (r.chance(0.2) ? 2 : 1));
      }
      this.timer = setTimeout(play, 1500);
    },
    creak: function () {
      if (!this.on || !this.ctx) return;
      var c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.5);
      f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 6;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.08, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      o.connect(f); f.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.7);
    },
    say: function (text, pitch) {
      if (!this.on || !window.speechSynthesis) return;
      try {
        speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(text.replace(/[\u300c\u300d\u2018\u2019()]/g, ''));
        u.lang = 'ko-KR'; u.rate = 0.78; u.pitch = pitch; u.volume = 0.8;
        var v = speechSynthesis.getVoices().filter(function (x) { return /^ko/i.test(x.lang); })[0];
        if (v) u.voice = v;
        speechSynthesis.speak(u);
      } catch (e) { }
    }
  };

  // ---------- 현관 ----------
  function foyerRoom() {
    var room = House.build('', WORDS);
    room.title = '현관';
    room.props = ['clock', 'frame', 'chair', 'candle'];
    room.light = 'candle';
    room.rare = null;
    room.palette.ink = '#7a1717';
    var g = room.ghosts[0] || House.build('문지기', WORDS).ghosts[0];
    room.graffitiText = '404';
    g.name = '문지기';
    g.story = '이 집에 언제부터 있었는지는 본인도 모른다. 주소가 하나 생길 때마다 방을 하나씩 짓는다.';
    g.want = '당신이 아무 주소나 쳐 보길 바란다.';
    g.linesTpl = ['어서 와요. 정문은 없어요. 주소창에 아무 말이나 쳐요.', '같은 주소는 늘 같은 방이에요. 약속해요.', '빗금을 넣으면 층이 올라가요. 계단은 없지만.', '이상한 방을 찾으면 주소를 남한테도 알려 줘요. 여기 손님이 너무 없어요.'];
    g.fear = 0; g.look.depth = 0.3; g.look.spot = 0.7; g.look.mouth = 'smile';
    room.ghosts = [g];
    room.exits = WORDS.rumors.slice(0, 3).map(function (k, i) { return { kind: ['side', 'up', 'back'][i], to: k, label: ['왼쪽 문', '오른쪽 문', '안쪽 문'][i] }; });
    room.desc = [
      '이 집에는 정해진 방이 없다. 주소창에 아무 말이나 치면, 그 글자로 방이 하나 지어진다.',
      '같은 주소는 언제 와도 같은 방이고, 같은 유령이 산다.'
    ];
    return room;
  }

  // ---------- 그리기 ----------
  var state = { room: null, line: {}, visits: 1 };

  function render(key, opt) {
    var room = key ? House.build(key, WORDS) : foyerRoom();
    state.room = room; state.line = {};
    state.visits = visit(room);
    document.title = key ? '404 \u2014 ' + House.shortQ(key, 30) + ' | 404 유령의 집' : '404 유령의 집';
    $('addrInput').value = key;
    $('room').innerHTML = Scene.render(room);
    $('bubble').hidden = true;
    document.body.classList.toggle('is-foyer', !key);
    document.body.classList.toggle('is-lit', room.light === 'lit');
    setupLight(room);
    setupDoors();
    setupGhosts(room);
    writeInfo(room);
    Sound.setRoom(room);
    if (!opt || !opt.keepScroll) { try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); } }
    $('stage').classList.remove('enter'); void $('stage').offsetWidth; $('stage').classList.add('enter');
  }

  function setupLight(room) {
    var svg = document.getElementById('roomSvg');
    var shade = svg.querySelector('.shade'), grad = svg.querySelector('#lightGrad');
    if (shade && grad) { grad.setAttribute('cx', shade.getAttribute('data-cx')); grad.setAttribute('cy', shade.getAttribute('data-cy')); }
    var torch = svg.querySelector('#torchGrad');
    if (torch) {
      var flip = room.rare && room.rare.id === 'upside';
      var move = function (ev) {
        var pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
        var m = svg.getScreenCTM(); if (!m) return;
        var p = pt.matrixTransform(m.inverse());
        torch.setAttribute('cx', p.x.toFixed(1)); torch.setAttribute('cy', (flip ? Scene.H - p.y : p.y).toFixed(1));
      };
      svg.addEventListener('pointermove', move);
      svg.addEventListener('pointerdown', move);
    }
  }

  function setupDoors() {
    Array.prototype.forEach.call(document.querySelectorAll('#roomSvg .door'), function (d) {
      var open = function () {
        d.classList.add('opening'); Sound.creak();
        setTimeout(function () { go(d.getAttribute('data-to')); }, 380);
      };
      d.addEventListener('click', open);
      d.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
  }

  function setupGhosts(room) {
    Array.prototype.forEach.call(document.querySelectorAll('#roomSvg .ghost'), function (el) {
      var gi = Number(el.getAttribute('data-g'));
      var talk = function () { talkTo(gi, el); };
      el.addEventListener('click', talk);
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); talk(); } });
    });
  }

  function lineFor(room, gi) {
    var g = room.ghosts[gi];
    var i = state.line[gi] || 0;
    state.line[gi] = i + 1;
    var extra = { v: state.visits };
    if (i === 0 && state.visits > 1 && room.key && !(room.rare && room.rare.id === 'you')) {
      return House.fill(House.rng(room.key, 'revisit' + state.visits).pick(WORDS.revisit), extra);
    }
    return House.speak(g, i, extra);
  }

  function talkTo(gi, el) {
    var room = state.room, g = room.ghosts[gi];
    if (!g) return;
    var text = lineFor(room, gi);
    var b = $('bubble'), stage = $('stage');
    b.innerHTML = '<b>' + esc(g.name) + '</b>' + esc(text);
    b.hidden = false;
    var sr = stage.getBoundingClientRect(), er = (el || document.querySelector('#roomSvg .ghost')).getBoundingClientRect();
    var x = er.left + er.width / 2 - sr.left, y = er.top - sr.top;
    b.style.left = Math.max(8, Math.min(sr.width - b.offsetWidth - 8, x - b.offsetWidth / 2)) + 'px';
    b.style.top = Math.max(8, y - b.offsetHeight - 10) + 'px';
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    Sound.say(text, 0.15 + (House.rng(room.key, 'pitch' + gi).f() * 0.6));
    var logEl = document.querySelector('.ghostcard[data-g="' + gi + '"] .said');
    if (logEl) logEl.textContent = '\u201c' + text + '\u201d';
  }

  function fearDots(n) {
    var s = '';
    for (var i = 0; i < 5; i++) s += '<i class="' + (i < n ? 'on' : '') + '"></i>';
    return '<span class="fear" title="무서운 정도 ' + n + '/5">' + s + '</span>';
  }

  function writeInfo(room) {
    var isFoyer = !room.key;
    $('kicker').textContent = isFoyer ? '404 유령의 집' : (room.floor + '층 \u00b7 ' + room.adj + ' ' + room.type);
    $('title').textContent = isFoyer ? '현관' : room.Q;
    $('rare').innerHTML = room.rare ? '<span class="badge">드문 방</span> ' + esc(room.rare.name) + ' <small>(' + esc(room.rare.odds) + ')</small>' : '';
    $('rare').hidden = !room.rare;
    var d = room.desc;
    var half = Math.ceil(d.length / 2);
    $('desc').innerHTML = isFoyer ? d.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') :
      '<p>' + esc(d.slice(0, half).join(' ')) + '</p><p>' + esc(d.slice(half).join(' ')) + '</p>';

    var gh = '';
    if (!room.ghosts.length) {
      gh = '<div class="ghostcard empty"><h3>아무도 없다</h3><p>정말로 아무도 없다. 이 집에서 그건 아주 드문 일이다.</p><p class="said">' + esc(House.rng(room.key, 'empty').pick(WORDS.emptyLines)) + '</p></div>';
    }
    room.ghosts.forEach(function (g, gi) {
      gh += '<div class="ghostcard" data-g="' + gi + '"><h3>' + esc(g.name) + (g.fear ? fearDots(g.fear) : '') + '</h3>' +
        '<p>' + esc(g.story) + '</p><p class="want">' + esc(g.want) + '</p>' +
        '<p class="said" aria-live="polite"></p>' +
        '<button class="talk" data-g="' + gi + '">말 걸기</button></div>';
    });
    $('ghost').innerHTML = gh;
    Array.prototype.forEach.call($('ghost').querySelectorAll('.talk'), function (bt) {
      bt.addEventListener('click', function () {
        var gi = Number(bt.getAttribute('data-g'));
        var el = document.querySelector('#roomSvg .ghost[data-g="' + gi + '"]');
        if (el) el.classList.add('shown');
        talkTo(gi, el);
      });
    });

    var ex = '<h2>' + (isFoyer ? '소문난 주소' : '나가는 문') + '</h2><ul>';
    var list = isFoyer ? WORDS.rumors.map(function (k) { return { label: '', to: k }; }) : room.exits;
    list.forEach(function (e) {
      ex += '<li><a href="' + esc(urlFor(e.to)) + '" data-to="' + esc(e.to) + '">' + (e.label ? '<span class="lab">' + esc(e.label) + '</span>' : '') + '<span class="to">' + esc(House.shortQ(e.to, 28)) + '</span></a></li>';
    });
    if (!isFoyer) ex += '<li><a href="' + esc(urlFor('')) + '" data-to=""><span class="lab">현관</span><span class="to">처음으로</span></a></li>';
    ex += '</ul>';
    $('exits').innerHTML = ex;
    bindLinks($('exits'));

    // 현관: 다녀간 방
    var vis = $('visited');
    if (isFoyer) {
      var keys = memo.order.slice(0, 40);
      vis.hidden = false;
      vis.innerHTML = '<h2>당신이 들어가 본 방 <small>' + Object.keys(memo.rooms).length + '곳</small></h2>' +
        (keys.length ? '<ul>' + keys.map(function (k) {
          var rec = memo.rooms[k] || {};
          return '<li><a href="' + esc(urlFor(k)) + '" data-to="' + esc(k) + '"><span class="to">' + esc(House.shortQ(k, 24)) + '</span>' +
            (rec.r ? '<span class="lab star">' + esc(rec.r) + '</span>' : (rec.g ? '<span class="lab">' + esc(rec.g) + '</span>' : '')) + '</a></li>';
        }).join('') + '</ul>' : '<p class="muted">아직 없다. 위 주소창에 아무 글자나 쳐서 첫 방에 들어가 보자.</p>') +
        '<p class="muted small">기록은 이 브라우저에만 남는다.</p>';
      bindLinks(vis);
    } else vis.hidden = true;
    $('howto').hidden = !isFoyer;
  }

  function bindLinks(root) {
    Array.prototype.forEach.call(root.querySelectorAll('a[data-to]'), function (a) {
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault(); go(a.getAttribute('data-to'));
      });
    });
  }

  // ---------- 조작 ----------
  $('addr').addEventListener('submit', function (e) { e.preventDefault(); go($('addrInput').value); $('addrInput').blur(); });
  $('prefix').textContent = MODE === 'path' ? location.host + BASE : 'yeeyr.github.io/404-haunted/';
  $('home').addEventListener('click', function (e) { e.preventDefault(); go(''); });
  $('home').setAttribute('href', urlFor(''));
  $('soundBtn').addEventListener('click', function () {
    var on = Sound.toggle();
    $('soundBtn').setAttribute('aria-pressed', on ? 'true' : 'false');
    $('soundBtn').textContent = on ? '소리 끄기' : '소리 켜기';
  });
  $('copyBtn').addEventListener('click', function () {
    var url = fullUrlFor(state.room.key);
    var done = function (ok) { var b = $('copyBtn'); b.textContent = ok ? '복사했다' : url; setTimeout(function () { b.textContent = '이 방 주소 복사'; }, 2200); };
    try { navigator.clipboard.writeText(url).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); }
  });
  $('randomBtn').addEventListener('click', function () {
    var n = 1 + Math.floor(Math.random() * 3), k = '';
    for (var i = 0; i < n; i++) k += WORDS.syl[Math.floor(Math.random() * WORDS.syl.length)];
    if (Math.random() < 0.3) k += Math.floor(Math.random() * 100);
    go(k);
  });
  document.addEventListener('click', function (e) {
    if (!$('bubble').hidden && !e.target.closest('.ghost') && !e.target.closest('.talk') && !e.target.closest('#bubble')) $('bubble').hidden = true;
  });
  // 유령은 잠깐 기다려야 보인다. 처음 나타날 때 표시를 단다.
  document.addEventListener('animationend', function (e) { if (e.target.classList && e.target.classList.contains('ghost')) e.target.classList.add('shown'); });

  render(currentKey(), { keepScroll: true });
})();
