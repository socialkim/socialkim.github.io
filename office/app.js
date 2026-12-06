/* 캬캬님의 비서실 미니홈피★ — app logic */
(function () {
  'use strict';

  var DATA = window.MINI || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- 저장소 ---------- */
  var KEY = 'kkmini.';
  function load(k, dflt) {
    try {
      var raw = localStorage.getItem(KEY + k);
      if (raw === null) return dflt;
      return JSON.parse(raw);
    } catch (e) { return dflt; }
  }
  function save(k, v) {
    try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) {}
  }
  function todayString() {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
    } catch (e) {
      var d = new Date();
      return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    }
  }

  /* ---------- 토스트 ---------- */
  var toastEl = $('#toast');
  var toastTimer = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 1900);
  }

  /* ---------- 방문 카운터 ---------- */
  function bumpCounter() {
    var today = todayString();
    var stored = load('today', { date: '', count: 0 });
    var count = stored && stored.date === today ? (stored.count || 0) : 0;
    count += 1;
    save('today', { date: today, count: count });

    var total = load('total', 1130);
    total = (typeof total === 'number' ? total : 1130) + 1;
    save('total', total);

    var tEl = $('#todayCount'), nEl = $('#totalCount');
    if (tEl) tEl.textContent = String(count);
    if (nEl) nEl.textContent = String(total);
  }

  /* ---------- 시간대 배지 ---------- */
  function clockInfo() {
    var h = new Date().getHours();
    if (h >= 5 && h < 11) return { badge: '☀️ 오전', shift: '☀️ 오전 근무중', night: false };
    if (h >= 11 && h < 14) return { badge: '☀️ 점심', shift: '☀️ 한창 근무중', night: false };
    if (h >= 14 && h < 18) return { badge: '🌤️ 오후', shift: '🌤️ 오후 근무중', night: false };
    if (h >= 18 && h < 22) return { badge: '🌆 저녁', shift: '🌆 저녁 근무중', night: false };
    return { badge: '🌙 야간', shift: '🌙 야간 근무중', night: true };
  }
  function paintClock() {
    var info = clockInfo();
    var b = $('#timeBadge'), s = $('#shiftLabel');
    if (b) b.textContent = info.badge;
    if (s) s.textContent = info.shift;
  }

  /* ---------- TODAY IS 상태 ---------- */
  var statusIndex = load('status', 0);
  if (typeof statusIndex !== 'number' || statusIndex < 0 || statusIndex >= (DATA.statuses || []).length) statusIndex = 0;
  function paintStatus() {
    var list = DATA.statuses || [];
    var el = $('#todayState');
    if (!el || !list.length) return;
    var s = list[statusIndex % list.length];
    el.textContent = s.emoji + ' ' + s.text;
  }
  function cycleStatus() {
    var list = DATA.statuses || [];
    if (!list.length) return;
    statusIndex = (statusIndex + 1) % list.length;
    save('status', statusIndex);
    paintStatus();
    toast('상태를 「' + list[statusIndex].text + '」로 바꿨어요');
  }

  /* ---------- 탭 ---------- */
  var TABS = ['home', 'plan', 'show', 'paper'];
  function setTab(name, fromHash) {
    if (TABS.indexOf(name) < 0) name = 'home';
    $$('.tab').forEach(function (t) {
      var on = t.dataset.tab === name;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    $$('.panel').forEach(function (p) {
      var on = p.id === 'panel-' + name;
      p.classList.toggle('active', on);
      if (on) { p.removeAttribute('hidden'); } else { p.setAttribute('hidden', ''); }
    });
    if (!fromHash) {
      try { history.replaceState(null, '', '#' + name); } catch (e) {}
    }
    if (fromHash) {
      var y = $('.tabs').getBoundingClientRect().top + window.pageYOffset - 10;
      if (window.pageYOffset > y + 40) window.scrollTo({ top: y, behavior: 'smooth' });
    }
  }
  $$('.tab').forEach(function (t) {
    t.addEventListener('click', function () { setTab(t.dataset.tab); });
    t.addEventListener('keydown', function (e) {
      var i = TABS.indexOf(t.dataset.tab);
      if (e.key === 'ArrowRight') { e.preventDefault(); var n = TABS[(i + 1) % TABS.length]; setTab(n); $('.tab[data-tab="' + n + '"]').focus(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); var p = TABS[(i - 1 + TABS.length) % TABS.length]; setTab(p); $('.tab[data-tab="' + p + '"]').focus(); }
    });
  });

  /* ---------- 렌더 도우미 ---------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }
  function tagEl(tag) {
    if (!tag) return null;
    var t = el('span', 'tag ' + tag, tag);
    return t;
  }
  function emptyBox(text) {
    return el('div', 'empty', text);
  }

  /* ---------- 일정 ---------- */
  function renderWeek(host, days) {
    if (!host) return;
    host.innerHTML = '';
    (days || []).forEach(function (d) {
      var row = el('div', 'day');
      row.setAttribute('data-load', d.load || '보통');
      var head = el('div', 'day-head');
      head.appendChild(el('span', 'day-date', d.date));
      head.appendChild(el('span', 'day-wd', d.wd + '요일'));
      if (d.load) head.appendChild(el('span', 'day-load', d.load));
      var items = el('div', 'day-items');
      (d.items || []).forEach(function (it) { items.appendChild(el('span', '', it)); });
      row.appendChild(head);
      row.appendChild(items);
      host.appendChild(row);
    });
  }

  function renderRoutines() {
    var host = $('#routineList');
    if (!host) return;
    host.innerHTML = '';
    (DATA.routines || []).forEach(function (r) {
      var row = el('div', 'row');
      row.appendChild(el('span', 'row-ico', r.icon));
      var main = el('div', 'row-main');
      var title = el('div', 'row-title');
      title.appendChild(el('span', '', r.name));
      var t = tagEl(r.tag); if (t) title.appendChild(t);
      main.appendChild(title);
      main.appendChild(el('div', 'row-sub', r.desc));
      var meta = el('div', 'row-meta', r.when);
      main.appendChild(meta);
      row.appendChild(main);
      host.appendChild(row);
    });
    var c = $('#routineCount');
    if (c) c.textContent = (DATA.routines || []).length + '개 가동';
  }

  /* ---------- 방송/강의 ---------- */
  function renderShowList(host, list) {
    if (!host) return;
    host.innerHTML = '';
    (list || []).forEach(function (item) {
      var row = el('div', 'row');
      var main = el('div', 'row-main');
      var title = el('div', 'row-title');
      title.appendChild(el('span', '', item.name));
      var t = tagEl(item.tag); if (t) title.appendChild(t);
      main.appendChild(title);
      main.appendChild(el('div', 'row-sub', item.meta));
      row.appendChild(main);
      host.appendChild(row);
    });
  }

  /* ---------- 결재 ---------- */
  function renderApprovals() {
    var host = $('#approvalList');
    if (!host) return;
    var doneMap = load('approvals.done', {});
    var memoMap = load('approvals.memo', {});
    host.innerHTML = '';

    (DATA.approvals || []).forEach(function (a) {
      var card = el('div', 'task' + (doneMap[a.id] ? ' done' : ''));
      card.dataset.id = a.id;

      var head = el('div', 'task-head');
      var left = el('div');
      left.style.flex = '1';
      left.appendChild(el('div', 'task-title', a.title));
      left.appendChild(el('div', 'task-due', '마감 ' + a.due));
      head.appendChild(left);
      var t = tagEl(a.tag); if (t) head.appendChild(t);
      card.appendChild(head);

      var check = el('label', 'check');
      var cb = el('input');
      cb.type = 'checkbox';
      cb.checked = !!doneMap[a.id];
      cb.setAttribute('aria-label', a.title + ' 확인 완료');
      check.appendChild(cb);
      check.appendChild(el('span', '', '확인함'));
      var toggle = el('button', 'memo-toggle', (memoMap[a.id] ? '메모 수정' : '메모'));
      toggle.type = 'button';
      card.appendChild(check);
      card.appendChild(toggle);

      var memoBox = el('div', 'task-memo' + (memoMap[a.id] ? ' open' : ''));
      var ta = el('textarea');
      ta.rows = 2;
      ta.placeholder = '이 안건에 대한 메모 (이 브라우저에 저장)';
      ta.value = memoMap[a.id] || '';
      memoBox.appendChild(ta);
      card.appendChild(memoBox);

      cb.addEventListener('change', function () {
        var m = load('approvals.done', {});
        if (cb.checked) m[a.id] = true; else delete m[a.id];
        save('approvals.done', m);
        card.classList.toggle('done', cb.checked);
        paintApprovalStats();
      });

      toggle.addEventListener('click', function () {
        memoBox.classList.add('open');
        ta.focus();
      });

      var saveTimer = null;
      ta.addEventListener('input', function () {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(function () {
          var m = load('approvals.memo', {});
          var v = ta.value.trim();
          if (v) m[a.id] = ta.value; else delete m[a.id];
          save('approvals.memo', m);
          toggle.textContent = v ? '메모 수정' : '메모';
        }, 350);
      });

      host.appendChild(card);
    });
    paintApprovalStats();
  }

  function paintApprovalStats() {
    var host = $('#approvalStats');
    if (!host) return;
    var all = DATA.approvals || [];
    var doneMap = load('approvals.done', {});
    var done = all.filter(function (a) { return !!doneMap[a.id]; }).length;
    var urgent = all.filter(function (a) { return a.tag === '마감임박' && !doneMap[a.id]; }).length;
    host.innerHTML = '';
    var s1 = el('span', 'stat');
    s1.innerHTML = '확인 <b>' + done + '</b> / ' + all.length;
    var s2 = el('span', 'stat');
    s2.innerHTML = '남은 안건 <b>' + (all.length - done) + '</b>';
    host.appendChild(s1);
    host.appendChild(s2);
    if (urgent) {
      var s3 = el('span', 'stat');
      s3.innerHTML = '마감임박 <b>' + urgent + '</b>';
      host.appendChild(s3);
    }
  }

  /* ---------- 메모 ---------- */
  var MEMO_KEY = 'memos';
  function getMemos() {
    var list = load(MEMO_KEY, null);
    if (!Array.isArray(list)) {
      list = [{ id: 'seed', text: DATA.seedMemo || '', ts: Date.now(), pinned: true }];
      save(MEMO_KEY, list);
    }
    return list;
  }
  function setMemos(list) { save(MEMO_KEY, list); }

  function fmtDate(ts) {
    var d = new Date(ts);
    var mm = ('0' + (d.getMonth() + 1)).slice(-2);
    var dd = ('0' + d.getDate()).slice(-2);
    var hh = ('0' + d.getHours()).slice(-2);
    var mi = ('0' + d.getMinutes()).slice(-2);
    return mm + '/' + dd + ' ' + hh + ':' + mi;
  }

  function renderMemos() {
    var host = $('#memoList');
    if (!host) return;
    var list = getMemos().slice().sort(function (a, b) {
      if (!!b.pinned !== !!a.pinned) return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
      return b.ts - a.ts;
    });
    host.innerHTML = '';
    if (!list.length) {
      host.appendChild(emptyBox('아직 메모가 없어요. 위에 한 줄 적어 두세요 ✏️'));
    }
    list.forEach(function (m) {
      var card = el('div', 'memo' + (m.pinned ? ' pinned' : ''));
      var text = el('div', 'memo-text', (m.pinned ? '' : '') + m.text);
      card.appendChild(text);
      var foot = el('div', 'memo-foot');
      foot.appendChild(el('span', 'memo-date', (m.pinned ? '📌 핀 메모 · ' : '') + fmtDate(m.ts)));
      var btns = el('div', 'memo-btns');
      var edit = el('button', 'link-btn', '수정');
      var del = el('button', 'link-btn danger', '삭제');
      edit.type = 'button'; del.type = 'button';
      btns.appendChild(edit); btns.appendChild(del);
      foot.appendChild(btns);
      card.appendChild(foot);
      host.appendChild(card);

      edit.addEventListener('click', function () {
        card.innerHTML = '';
        var ta = el('textarea', 'memo-edit');
        ta.value = m.text;
        ta.rows = 3;
        ta.maxLength = 500;
        card.appendChild(ta);
        var row = el('div', 'memo-edit-btns');
        var ok = el('button', 'btn tiny primary', '저장');
        var cancel = el('button', 'btn tiny', '취소');
        ok.type = 'button'; cancel.type = 'button';
        row.appendChild(cancel); row.appendChild(ok);
        card.appendChild(row);
        ta.focus();
        ok.addEventListener('click', function () {
          var v = ta.value.trim();
          if (!v) { toast('내용이 비어 있어요'); return; }
          var arr = getMemos().map(function (x) { return x.id === m.id ? { id: x.id, text: v, ts: x.ts, pinned: x.pinned } : x; });
          setMemos(arr);
          renderMemos();
          toast('메모를 고쳤어요');
        });
        cancel.addEventListener('click', renderMemos);
      });

      del.addEventListener('click', function () {
        if (!window.confirm('이 메모를 지울까요?')) return;
        setMemos(getMemos().filter(function (x) { return x.id !== m.id; }));
        renderMemos();
        toast('메모를 지웠어요');
      });
    });
    var total = $('#memoTotal');
    if (total) total.textContent = list.length + '개';
  }

  function addMemo() {
    var ta = $('#memoInput');
    if (!taInputOK(ta)) return;
    var v = ta.value.trim();
    if (!v) { toast('메모 내용을 먼저 적어 주세요'); ta.focus(); return; }
    var list = getMemos();
    list.push({ id: 'm' + Date.now(), text: v, ts: Date.now(), pinned: false });
    setMemos(list);
    ta.value = '';
    paintMemoCount();
    renderMemos();
    toast('메모를 저장했어요 ✏️');
  }
  function taInputOK(ta) { return !!ta; }
  function paintMemoCount() {
    var ta = $('#memoInput'), c = $('#memoCount');
    if (!ta || !c) return;
    c.textContent = ta.value.length + ' / 500';
  }

  /* ---------- 집중 타이머 ---------- */
  var TOTAL_SEC = 25 * 60;
  var remain = TOTAL_SEC;
  var tickId = null;
  var endAt = 0;

  function fmt(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return ('0' + m).slice(-2) + ':' + ('0' + s).slice(-2);
  }
  function paintTimer() {
    var t = $('#timerTime'), hint = $('#timerHint');
    if (t) t.textContent = fmt(Math.max(0, remain));
    if (hint) {
      if (tickId) hint.textContent = '집중 중… 끝나면 알려 드릴게요';
      else if (remain === TOTAL_SEC) hint.textContent = '25분 집중하고 5분 쉬어요';
      else hint.textContent = '멈췄어요 — 시작을 누르면 이어서 가요';
    }
  }
  function startTimer() {
    if (tickId) return;
    if (remain <= 0) remain = TOTAL_SEC;
    endAt = Date.now() + remain * 1000;
    tickId = setInterval(function () {
      remain = Math.max(0, Math.round((endAt - Date.now()) / 1000));
      paintTimer();
      if (remain <= 0) {
        clearInterval(tickId);
        tickId = null;
        paintTimer();
        chime();
        toast('25분 끝! 일어나서 물 한 잔 하세요 ☕');
      }
    }, 250);
    $('#timerStart').textContent = '▶ 진행 중';
    paintTimer();
  }
  function resetTimer() {
    clearInterval(tickId);
    tickId = null;
    remain = TOTAL_SEC;
    $('#timerStart').textContent = '▶ 시작';
    paintTimer();
  }

  /* ---------- 오디오 (BGM + 알림음) ---------- */
  var AC = null, MASTER = null;
  function audio() {
    if (!AC) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      AC = new Ctx();
      MASTER = AC.createGain();
      MASTER.gain.value = 0.5;
      MASTER.connect(AC.destination);
    }
    if (AC.state === 'suspended') AC.resume();
    return AC;
  }

  function chime() {
    var ctx = audio();
    if (!ctx) return;
    [880, 1046.5, 1318.5].forEach(function (f, i) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      var t = ctx.currentTime + i * 0.16;
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.22, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      o.connect(g).connect(MASTER);
      o.start(t); o.stop(t + 0.55);
    });
  }

  var bgm = (function () {
    var timer = null, nextTime = 0, step = 0;
    var bpm = 76, stepDur = 60 / bpm / 2;
    var chords = [
      [261.63, 329.63, 392.00], // C
      [220.00, 261.63, 329.63], // Am
      [174.61, 220.00, 261.63], // F
      [196.00, 246.94, 293.66]  // G
    ];
    var pattern = [0, 1, 2, 1, 2, 0, 1, 2];

    function note(freq, t, dur, vol) {
      var ctx = AC;
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(MASTER);
      o.start(t); o.stop(t + dur + 0.06);

      var o2 = ctx.createOscillator(), g2 = ctx.createGain();
      o2.type = 'sine';
      o2.frequency.value = freq * 2;
      g2.gain.setValueAtTime(0.0001, t);
      g2.gain.exponentialRampToValueAtTime(vol * 0.22, t + 0.01);
      g2.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.55);
      o2.connect(g2).connect(MASTER);
      o2.start(t); o2.stop(t + dur);
    }

    function schedule() {
      if (!AC) return;
      while (nextTime < AC.currentTime + 0.6) {
        var bar = Math.floor(step / 8) % 4;
        var idx = pattern[step % 8];
        var chord = chords[bar];
        note(chord[idx], nextTime, stepDur * 1.9, 0.085);
        if (step % 8 === 0) note(chord[0] / 2, nextTime, stepDur * 6, 0.05);
        nextTime += stepDur;
        step += 1;
      }
    }

    return {
      isOn: function () { return !!timer; },
      start: function () {
        var ctx = audio();
        if (!ctx) { toast('이 브라우저에서는 소리를 켤 수 없어요'); return false; }
        if (timer) return true;
        MASTER.gain.cancelScheduledValues(ctx.currentTime);
        MASTER.gain.setValueAtTime(0.5, ctx.currentTime);
        nextTime = ctx.currentTime + 0.08;
        step = 0;
        schedule();
        timer = setInterval(schedule, 200);
        return true;
      },
      stop: function () {
        clearInterval(timer);
        timer = null;
      }
    };
  })();

  function paintBgm(on) {
    var b = $('#bgmBtn');
    if (!b) return;
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.textContent = on ? '🔔 BGM ON' : '🔕 BGM OFF';
  }

  /* ---------- 채팅 모달 ---------- */
  function openChat() {
    var m = $('#chatModal'), bd = $('#modalBackdrop');
    if (!m || !bd) return;
    var list = $('#phraseList');
    if (list && !list.dataset.built) {
      (DATA.phrases || []).forEach(function (p) {
        var btn = el('button', 'phrase');
        btn.type = 'button';
        btn.appendChild(el('span', '', p));
        btn.appendChild(el('span', 'copy', '복사'));
        btn.addEventListener('click', function () { copyText(p); });
        list.appendChild(btn);
      });
      list.dataset.built = '1';
    }
    bd.hidden = false;
    m.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeChat() {
    var m = $('#chatModal'), bd = $('#modalBackdrop');
    if (m) m.hidden = true;
    if (bd) bd.hidden = true;
    document.body.style.overflow = '';
  }
  function copyText(text) {
    function done() { toast('복사했어요 — 피클 대화창에 붙여넣으세요'); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else { fallback(); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('복사가 안 됐어요. 문구를 길게 눌러 복사해 주세요'); }
      document.body.removeChild(ta);
    }
  }

  /* ---------- 초기화 ---------- */
  function init() {
    bumpCounter();
    paintClock();
    setInterval(paintClock, 60000);
    paintStatus();

    var bar = $('#todayBar');
    if (bar) {
      bar.addEventListener('click', cycleStatus);
      bar.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cycleStatus(); }
      });
    }

    renderWeek($('#weekList'), DATA.week);
    renderWeek($('#nextList'), DATA.next);
    renderRoutines();
    renderShowList($('#broadcastList'), DATA.broadcast);
    renderShowList($('#contentList'), DATA.content);
    renderShowList($('#lectureList'), DATA.lecture);
    renderApprovals();
    renderMemos();
    paintTimer();
    paintBgm(false);

    $('#timerStart').addEventListener('click', startTimer);
    $('#timerReset').addEventListener('click', resetTimer);
    $('#bgmBtn').addEventListener('click', function () {
      if (bgm.isOn()) { bgm.stop(); paintBgm(false); toast('BGM을 껐어요'); }
      else { if (bgm.start()) { paintBgm(true); toast('잔잔한 오르골 BGM을 켰어요 🎵'); } }
    });

    $('#chatCard').addEventListener('click', openChat);
    $('#chatClose').addEventListener('click', closeChat);
    $('#modalBackdrop').addEventListener('click', closeChat);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeChat();
    });

    var sel = $('#quickSelect');
    if (sel) {
      sel.addEventListener('change', function () {
        var url = sel.value;
        if (!url) return;
        window.open(url, '_blank', 'noopener');
        toast('새 창에서 열었어요: ' + (DATA.quickLinks[url] || url));
        setTimeout(function () { sel.value = ''; }, 300);
      });
    }

    var memoInput = $('#memoInput');
    if (memoInput) {
      memoInput.addEventListener('input', paintMemoCount);
      memoInput.addEventListener('keydown', function (e) {
        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') addMemo();
      });
    }
    $('#memoSave').addEventListener('click', addMemo);
    paintMemoCount();

    var startTab = (location.hash || '').replace('#', '');
    setTab(TABS.indexOf(startTab) >= 0 ? startTab : 'home', true);

    window.addEventListener('hashchange', function () {
      var n = (location.hash || '').replace('#', '');
      setTab(TABS.indexOf(n) >= 0 ? n : 'home', true);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else { init(); }

  /* ---------- PWA ---------- */
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    });
  }
})();
