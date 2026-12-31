// 버전 표시·정보 창·새 버전 확인 (모든 앱 공통 방식)
// GitHub 공개 릴리스 정보만 읽고, 아무것도 보내지 않아요.
(function () {
  'use strict';
  var I = window.APP_INFO;
  var el = null, latest = null, layer = null, statusEl = null, checking = false, failed = false;
  var APK = 'https://github.com/' + I.repo + '/releases/latest/download/' + I.apkName;
  var PAGE = 'https://' + I.repo.split('/')[0] + '.github.io/' + I.repo.split('/')[1] + '/';

  function num(v) { return String(v).replace(/^v/, '').split('.').map(function (x) { return parseInt(x, 10) || 0; }); }
  function newer(a, b) { var x = num(a), y = num(b); for (var i = 0; i < Math.max(x.length, y.length); i++) { var p = x[i] || 0, q = y[i] || 0; if (p !== q) return p > q; } return false; }
  function hasNew() { return latest && newer(latest, I.version); }
  function mk(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function isApp() { return !!(window.Bridge && window.Bridge.isApp && window.Bridge.isApp()); }

  function paint() {
    if (!el) return;
    el.textContent = 'v' + String(I.version).split('.').slice(0, 2).join('.'); // 화면엔 앞 두 자리만, 전체 번호는 정보 창에
    el.classList.toggle('new', !!hasNew());
    el.setAttribute('aria-label', hasNew() ? '새 버전(v' + latest + ')이 나왔어요' : '버전 정보 v' + I.version);
    if (statusEl) statusEl.textContent = statusText();
  }
  function statusText() {
    if (inApp() && UPD.st === 'dl') return UPD.n >= 0 ? '새 버전 받는 중 ' + UPD.n + '%' : '새 버전 받는 중이에요…';
    if (inApp() && UPD.st === 'ok') return "다 받았어요. 열린 설치 화면에서 '업데이트'를 눌러 주세요. 모아 둔 캡처는 그대로 남아요.";
    if (inApp() && UPD.st === 'perm') return "처음 한 번만 설치 허용이 필요해요. 열린 설정 화면에서 '이 출처 허용'을 켜고 돌아오면 이어서 설치해요.";
    if (inApp() && UPD.st === 'permno') return "설치 허용이 꺼져 있어서 설치하지 못했어요. '이 출처 허용'을 켜고 다시 해 보거나 브라우저로 받아 주세요.";
    if (inApp() && UPD.st === 'fail') return '새 버전을 받지 못했어요. ' + (UPD_WHY[UPD.why] || UPD_WHY.net);
    if (!I.online) return '미리보기에서는 새 버전을 확인하지 않아요';
    if (checking) return '새 버전을 확인하는 중이에요…';
    if (hasNew()) return '새 버전(v' + latest + ')이 나왔어요';
    if (failed) return '새 버전을 확인하지 못했어요. 잠시 뒤 다시 눌러 주세요.';
    if (!latest) return '새 버전 확인을 눌러 주세요.';
    return '지금 쓰는 버전이 최신이에요.';
  }

  // 앱 안에서 새 버전 받기 (안드로이드 앱): 받는 중 % → 검사 → 설치 화면. 안 되면 브라우저로 받기
  function inApp() { return isApp() && typeof window.Bridge.installUpdate === 'function'; }
  var UPD = { st: '', n: -1, why: '' }, UPD_KEY = 'ssok-upd-wait', updEl = null;
  var UPD_WHY = {
    net: '인터넷 연결을 확인하고 다시 해 주세요.',
    size: '파일이 예상보다 커서 받기를 멈췄어요.',
    bad: '받은 파일이 망가졌어요. 다시 받아 주세요.',
    pkg: '쏙 앱 파일이 아니라서 설치하지 않았어요.',
    sign: '쏙에서 만든 파일인지 확인되지 않아 설치하지 않았어요.',
    old: '받은 파일이 지금 쓰는 버전과 같거나 더 예전 버전이에요.',
    none: '새 버전 파일을 찾지 못했어요.',
    open: '설치 화면을 열지 못했어요.'
  };
  function updWait(on) { try { if (on) localStorage.setItem(UPD_KEY, String(Date.now())); else localStorage.removeItem(UPD_KEY); } catch (e) {} }
  function updGet() {
    if (!inApp()) { update(); return; }
    if (UPD.st === 'dl') return;
    UPD.st = 'dl'; UPD.n = -1; UPD.why = ''; updPaint();
    try { window.Bridge.installUpdate(); } catch (e) { UPD.st = 'fail'; UPD.why = 'open'; updPaint(); }
  }
  function updBrowser() {
    try { if (window.Bridge.updateInBrowser) window.Bridge.updateInBrowser(); else window.Bridge.openUrl(APK); } catch (e) {}
  }
  function update() {
    if (inApp()) { updGet(); return; }
    if (isApp()) { window.Bridge.openUrl(APK); }
    else { location.reload(); }
  }

  var lastChk = 0;
  function check(manual) {
    if (!I.online) { if (manual && statusEl) statusEl.textContent = statusText(); return; }
    checking = true; lastChk = Date.now(); if (manual && statusEl) statusEl.textContent = statusText();
    fetch('https://api.github.com/repos/' + I.repo + '/releases/latest', { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        checking = false;
        if (j && typeof j.tag_name === 'string' && /^v?\d+(\.\d+)*$/.test(j.tag_name)) { latest = j.tag_name.replace(/^v/, ''); failed = false; }
        else failed = true;
        paint();
        if (manual && statusEl) render();
      })
      .catch(function () { checking = false; failed = true; paint(); if (manual && statusEl) render(); });
  }

  // 새 버전 알림 팝업은 뺐어요(12/13). 새 버전이 있으면 왼쪽 아래 버전 표시만 진한 노란색으로 바뀌어요.
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible') return;
    if (Date.now() - lastChk < 30 * 60e3) return; // 다시 볼 때는 30분에 한 번만 (GitHub 확인 횟수 제한 1시간 60번)
    check(false); // 오래 켜 둔 앱도 다시 볼 때 확인
  });

  function close() { if (layer) { layer.remove(); layer = null; statusEl = null; updEl = null; return true; } return false; }

  var sheetBox = null;
  function render() {
    if (!sheetBox) return;
    sheetBox.replaceChildren();
    var h3 = mk('h3', 'ai-h'); h3.append(I.name + ' '); h3.append(mk('span', 'pill ai-v' + (hasNew() ? ' new up' : ''), 'v' + I.version));
    var xb = mk('button', 'shx', '×'); xb.type = 'button'; xb.setAttribute('aria-label', '정보 창 닫기'); xb.onclick = function () { close(); };
    statusEl = mk('p', 'ai-st', statusText()); statusEl.setAttribute('aria-live', 'polite');
    updEl = mk('div', 'ai-upd ai-row');
    // 정보 창 — 모든 앱 같은 카드 묶음(12/13): 상태 → 백업(앱 전용 칸 포함) → 업데이트 내용 → 개인정보
    var c1 = mk('div', 'ai-card'); c1.append(statusEl, updEl);
    sheetBox.append(xb, h3, c1);
    updPaint();
    if (I.backup) {
      var c2 = mk('div', 'ai-card'); sheetBox.append(c2);
      c2.append(mk('div', 'sec ai-t', '내 기록 백업'));
      var bkDay = mk('p', 'ai-st', bakText()); c2.append(bkDay);
      if (I.backup.block) { I.backup.block(function () { close(); }).forEach(function (n) { if (n) c2.append(n); }); }
      else {
      var bk = mk('div', 'two');
      var b1 = mk('button', 'btn', '백업 파일로 저장'); b1.type = 'button'; b1.style.margin = '0'; b1.onclick = function () { close(); I.backup.save(); };
      var b2 = mk('button', 'btn', '백업 불러오기'); b2.type = 'button'; b2.style.margin = '0'; b2.onclick = function () { close(); I.backup.open(); };
      bk.append(b1, b2); c2.append(bk);
      }
    }
    // 화면: 화면 색·글자 크기 (모든 앱 같은 카드, 백업 아래, 12/21). 앱이 window.APP_VIEW = { get, set, sizes } 를 줌
    var V = I.view || window.APP_VIEW || null;
    if (V) {
      var cv = mk('div', 'ai-card'); cv.id = 'vw'; sheetBox.append(cv);
      var paintV = function () {
        cv.textContent = ''; cv.append(mk('div', 'sec ai-t', '화면'));
        var cur = {}; try { cur = V.get() || {}; } catch (e) { cur = {}; }
        var row = function (lab, k, opts) {
          var r = mk('div', 'vrow'); r.append(mk('span', null, lab));
          opts.forEach(function (o) {
            var on = String(cur[k]) === String(o[0]), b = mk('button', 'vc', o[1]); b.type = 'button'; b.setAttribute('aria-pressed', String(on)); b.setAttribute('data-vk', k); b.setAttribute('data-vv', String(o[0]));
            b.onclick = function () { try { V.set(k, String(o[0])); } catch (e) { /* 무시 */ } paintV(); };
            r.append(b);
          });
          cv.append(r);
        };
        row('화면 색', 'theme', [['auto', '폰 설정 따라'], ['light', '밝게'], ['dark', '어둡게']]);
        row('글자 크기', 'size', V.sizes || []);
      };
      paintV();
    }
    var c3 = mk('div', 'ai-card'); sheetBox.append(c3);
    c3.append(mk('div', 'sec ai-t', '업데이트 내용'));
    var olds = null;
    I.notes.forEach(function (n, i) {
      var d = mk('div', 'note'); var hb = mk('b', null, 'v' + n[0]); hb.append(mk('span', 'ai-d', n[1])); d.append(hb);
      // 업데이트 내용은 점 목록으로 (예전 긴 문단은 문장마다 나눔)
      var items = Array.isArray(n[2]) ? n[2] : String(n[2]).replace(/([요다]\.|[요다]\)\.?)\s+/g, '$1\n').split('\n');
      var ul = mk('ul'); items.forEach(function (t) { if (String(t).trim()) ul.append(mk('li', null, String(t).trim())); });
      d.append(ul);
      if (i < 3) { c3.append(d); return; }
      // 최근 3개만 펼치고, 나머지는 '지난 업데이트 보기'로 접어 둬요 (개인정보가 너무 멀어지지 않게)
      if (!olds) { olds = document.createElement('details'); olds.append(mk('summary', null, '지난 업데이트 보기 (' + (I.notes.length - 3) + '개)')); c3.append(olds); }
      olds.append(d);
    });
    var c4 = mk('div', 'ai-card'); sheetBox.append(c4);
    c4.append(mk('div', 'sec ai-t', '개인정보'));
    c4.append(mk('p', null, I.privacy));
    var pg = mk('p', null, '다운로드 페이지: ' + PAGE); pg.style.userSelect = 'text'; c4.append(pg);
  }

  // 정보 창의 상태 글·받는 정도·버튼만 다시 그려요 (창 전체를 다시 그리지 않아서 스크롤이 그대로예요)
  function updPaint() {
    if (statusEl) statusEl.textContent = statusText();
    if (!updEl) return;
    updEl.replaceChildren();
    function B(t, main, fn, dis) { var b = mk('button', 'btn' + (main ? ' pri' : ''), t); b.type = 'button'; b.onclick = fn; if (dis) b.disabled = true; updEl.append(b); return b; }
    var S = inApp() ? UPD.st : '';
    if (S === 'dl') {
      var bar = mk('span', 'upbar'); bar.setAttribute('aria-hidden', 'true'); var fill = mk('i'); fill.style.width = Math.max(0, UPD.n) + '%'; bar.append(fill); updEl.append(bar);
      B('받는 중…', true, null, true); return;
    }
    if (S === 'ok') { B('설치 화면 다시 열기', true, updGet); return; }
    if (S === 'perm') { B('설치 허용 켜러 가기', true, updGet); return; }
    if (S === 'permno' || S === 'fail') { B('다시 해 보기', true, updGet); B('브라우저로 받기', false, updBrowser); return; }
    if (hasNew()) {
      B('업데이트', true, update);
      if (isApp() && !inApp()) updEl.append(mk('p', null, '받은 파일을 열어 설치하면 돼요. 모아 둔 캡처는 그대로 남아요.'));
      else if (inApp()) updEl.append(mk('p', null, '앱 안에서 받아 바로 설치 화면을 열어요. 모아 둔 캡처는 그대로 남아요.'));
    }
    // '새 버전 확인'은 동그란 아이콘 버튼(모든 앱 같게, 12/13 시안 3번)
    var cb = B('', false, function () { check(true); updPaint(); }, checking);
    cb.className = 'btn ai-chk' + (checking ? ' spin' : '');
    cb.setAttribute('aria-label', '새 버전 확인'); cb.title = '새 버전 확인';
    cb.append(refreshIcon());
  }
  function refreshIcon() {
    var NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    ['M20 11a8.1 8.1 0 0 0-15.5-2m-.5-4v4h4', 'M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4'].forEach(function (d) { var p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); s.append(p); });
    return s;
  }

  /* ── 백업 알림: 마지막으로 백업한 때를 기록하고, 오래 지났으면 화면 아래에 한 줄로 알려 준다 (12/23).
     앱이 APP_INFO.backup.hasData = fn -> true/false 를 주면 그걸 쓰고, 없으면 저장된 기록 크기로 짐작한다 ── */
  var BAK_ID = 'bak:' + (I.repo || I.name || 'app'), BAK_OLD = 30, BAK_HUSH = 14;
  function bakNum(k) { try { return +localStorage.getItem(k) || 0; } catch (e) { return 0; } }
  function bakStamp(k) { try { localStorage.setItem(k, String(Date.now())); } catch (e) { /* 저장 공간이 차도 그냥 넘어간다 */ } }
  function bakMark() { bakStamp(BAK_ID + ':at'); bakClose(); }
  function bakDays() { var v = bakNum(BAK_ID + ':at'); return v ? Math.floor((Date.now() - v) / 864e5) : -1; }
  function bakText() {
    var d = bakDays();
    return d < 0 ? '아직 백업한 적이 없어요' : '마지막 백업: ' + (d === 0 ? '오늘' : d + '일 전');
  }
  function bakHasData() {
    if (I.backup && typeof I.backup.hasData === 'function') { try { return !!I.backup.hasData(); } catch (e) { return false; } }
    var n = 0;
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('bak:') !== 0) n += (localStorage.getItem(k) || '').length; } } catch (e) { return false; }
    return n > 1500;
  }
  var bakHost = null;
  function bakClose() { if (bakHost) { try { bakHost.remove(); } catch (e) { /* 무시 */ } bakHost = null; } }
  function bakShow() {
    if (bakHost || !I.backup || !document.body) return;
    if (layer) { setTimeout(bakShow, 4000); return; } // 정보 창이 열려 있으면 닫은 뒤에 보여 준다 (겹쳐 보임, 12/27)
    var d = bakDays();
    if (d >= 0 && d < BAK_OLD) return;
    if (Date.now() - bakNum(BAK_ID + ':snz') < BAK_HUSH * 864e5) return;
    if (!bakHasData()) return;
    bakHost = document.createElement('div');
    bakHost.style.cssText = 'position:fixed;left:0;right:0;top:calc(8px + env(safe-area-inset-top,0px));z-index:2147482000;pointer-events:none';
    document.body.appendChild(bakHost);
    var sr = bakHost.attachShadow ? bakHost.attachShadow({ mode: 'open' }) : bakHost;
    sr.innerHTML = '<style>:host{all:initial}button{font-family:inherit}' +
      '.b{font:15px/1.5 NotoKR,NotoKRx,AppSym,AppEmoji,system-ui,sans-serif;display:flex;align-items:center;gap:10px;' +
      'margin:0 10px;padding:12px 14px;border-radius:16px;background:#fffdf2;border:1px solid #F5B400;' +
      'box-shadow:0 6px 20px rgba(0,0,0,.14);color:#16202b;box-sizing:border-box;pointer-events:auto}' +
      '.t{flex:1;min-width:0}.t b{display:block;font-size:15px;font-weight:700}.t small{display:block;color:#4a5664;font-size:13px;margin-top:2px}' +
      'button{font:inherit;border:0;border-radius:12px;cursor:pointer;min-width:48px;min-height:48px}' +
      '.go{background:#16202b;color:#fff;font-weight:700;padding:0 14px}' +
      '.x{background:transparent;color:#4a5664;font-size:20px;line-height:1;width:48px}' +
      '@media (prefers-color-scheme:dark){.b{background:#2b2721;border-color:#F5B400;color:#f2f5f7}.t small{color:#c3ccd6}.go{background:#F5B400;color:#201a0c}.x{color:#c3ccd6}}' +
      '</style><div class="b"><span class="t"><b>' + (d < 0 ? '아직 백업한 적이 없어요' : '백업한 지 ' + d + '일 지났어요') + '</b>' +
      '<small>폰을 바꾸거나 앱을 지우면 기록이 사라져요</small></span>' +
      '<button class="go" type="button" data-b="now">백업</button>' +
      '<button class="x" type="button" data-b="later" aria-label="나중에 하기">\u00d7</button></div>';
    sr.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-b]') : null; if (!t) return;
      if (t.getAttribute('data-b') === 'later') { bakStamp(BAK_ID + ':snz'); bakClose(); return; }
      bakClose(); try { open(); } catch (er) { /* 무시 */ }
    });
  }
  setTimeout(function () { try { bakShow(); } catch (e) { /* 무시 */ } }, 2500);
  window.__bakMark = bakMark;
  function open() {
    close(); bakClose(); // 정보 창을 열면 백업 알림 줄을 먼저 닫는다 (겹쳐 보임, 12/23)
    layer = mk('div', 'dim');
    sheetBox = mk('div', 'sheet ai-sheet'); sheetBox.setAttribute('role', 'dialog');
    layer.append(sheetBox);
    layer.addEventListener('click', function (e) { if (e.target === layer) close(); });
    document.body.append(layer);
    render();
  }

  window.AppInfo = {
    close: close,
    isOpen: function () { return !!layer; },
    updState: function (st, v) {
      UPD.st = String(st || ''); UPD.n = UPD.st === 'dl' ? Math.max(-1, Math.min(100, Math.round(+v))) : -1; UPD.why = UPD.st === 'fail' ? String(v || '') : '';
      if (isNaN(UPD.n)) UPD.n = -1;
      updWait(UPD.st === 'perm');
      updPaint();
    },
    // 앱을 켤 때 뜨는 '새 버전이 나왔어요' 알림에서 '업데이트'를 누름
    updStart: function () { if (!layer) open(); updGet(); },
    native: function (v) { if (/^v?\d+(\.\d+)*$/.test(String(v))) { latest = String(v).replace(/^v/, ''); paint(); } },
    init: function () {
      el = document.querySelector(I.mount);
      if (!el) return;
      el.addEventListener('click', open);
      paint();
      check(false);
      // 설치 허용을 켜는 사이 앱이 다시 시작됐으면(10분 안) 저절로 이어 받기
      if (inApp()) { var w = 0; try { w = +localStorage.getItem(UPD_KEY) || 0; } catch (e) {} updWait(false); if (w && Date.now() - w < 600e3) setTimeout(function () { window.AppInfo.updStart(); }, 700); }
    }
  };
})();
