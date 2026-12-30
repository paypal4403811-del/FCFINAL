/* O7FC v6.0.0 — Bilingual (AR/EN) Joker-Grade Native In-Page UI + Full-Screen Hub
 * Architecture:
 * - Zero orphan buttons: unified Event Delegation via data-action & data-bind on #o7fc-sheet
 * - Zero keyboard close on typing: partial DOM updates for #o7-lock-search, Tax Calc, Buy vs Craft
 * - Native EA integration: Center Bottom Bar Tab, Top Status Pill, In-Page SBC Card, Squads Decorator, Home Live Widget
 * - Dual Softban Progress Bars (90/hr & 300/day), Hybrid Remote Prices + In-App FUTBIN/FUT.GG Sheet
 */
(function (root) {
  'use strict';

  if (root.__O7FC_UI_V6__) return;
  root.__O7FC_UI_V6__ = true;

  var S = root.O7FCSolver;
  var Store = root.O7FCStore;
  var Api = root.O7FCApi;
  var Runner = root.O7FCRunner;
  var Native = Store.Native;

  var I18N = {
    ar: {
      tab_sbc: 'SBC',
      tab_gallery: 'Gallery',
      tab_market: 'السوق',
      tab_club: 'النادي',
      tab_settings: 'الإعدادات',
      sub_run: 'تشغيل',
      sub_rules: 'القواعد',
      sub_loop: 'الدورة و Pick',
      sb_title: 'حدود الأمان التقديرية قبل تقييد EA (مستقلة لكل منصة)',
      sb_hour: 'متبقي هذه الساعة',
      sb_day: 'متبقي اليوم',
      shield_title: '🛡️ منع كروت الأحداث (Event Shield)',
      shield_on: 'محمي بالكامل ✓',
      shield_off: 'موقوف ⚠️',
      shield_desc: 'يحظر Promo وTOTW وHero وIcon وHolographic وHall of FUT وEvolution وLoan تلقائياً.',
      solve_sbc: '⚡ حل التحدي (Solve SBC)',
      same_last: '🔁 نفس المرة اللي فاتت',
      preview_pitch: '👁️ معاينة على الملعب',
      sweep_dupes: '🧹 كنس المكررات',
      recycle_unassigned: '📦 تدوير Unassigned',
      queue_set: '🧩 حل المجموعة بالتتابع',
      pick_now: '🎯 فحص الأسعار واختيار Player Pick الآن',
      save_tpl: '💾 حفظ الإعداد الحالي كقالب',
      refresh_club: '🔄 تحديث النادي + Storage + Evos',
      gal_all: 'الكل',
      gal_have: 'معاك الآن',
      gal_had: 'كان معاك',
      gal_scan: '🔍 فحص النادي للجاليري',
      gal_note: 'ملاحظة EA: تقييم الجاليري يتم داخل اللعبة فقط (الكونسول/PC) — اضغط أي كارت لفتح سعره الحي.',
      mkt_scan: '📊 فحص أسعار الفودر الحية',
      mkt_relist: '🔄 إعادة عرض الانتقالات (Auto-Relist)',
      price_feed_title: '🌐 محرك الأسعار الهجين (Remote JSON + FUTBIN/FUT.GG)',
      tax_title: '🧮 حاسبة ضريبة EA (5%) + سلّم الأسعار القانوني',
      lock_search_ph: '🔍 ابحث بالاسم أو الريت لقفل/فك لاعب...',
      new_today: 'جديد اليوم',
      ending_soon: 'ينتهي قريباً',
      daily_sbcs: 'تحديات يومية'
    },
    en: {
      tab_sbc: 'SBC',
      tab_gallery: 'Gallery',
      tab_market: 'Prices',
      tab_club: 'Club',
      tab_settings: 'Settings',
      sub_run: 'Run',
      sub_rules: 'Rules',
      sub_loop: 'Loop & Pick',
      sb_title: 'Safe SBCs left before EA may limit you (independent per platform)',
      sb_hour: 'left this hour',
      sb_day: 'left today',
      shield_title: '🛡️ Exclude Special / Event Cards',
      shield_on: 'PROTECTED ✓',
      shield_off: 'OFF ⚠️',
      shield_desc: 'Blocks Promo, TOTW, Hero, Icon, Holographic, Hall of FUT, Evolution & Loans automatically.',
      solve_sbc: '⚡ Solve SBC',
      same_last: '🔁 Same as last time',
      preview_pitch: '👁️ Preview on Pitch',
      sweep_dupes: '🧹 Sweep Duplicates',
      recycle_unassigned: '📦 Recycle Unassigned',
      queue_set: '🧩 Solve Full Set Queue',
      pick_now: '🎯 Verify Prices & Pick Player Pick',
      save_tpl: '💾 Save Current as Template',
      refresh_club: '🔄 Sync Club + Storage + Evos',
      gal_all: 'All',
      gal_have: 'Have',
      gal_had: 'You had him',
      gal_scan: '🔍 Scan Club for Gallery',
      gal_note: 'EA Rule: Grading is in-game only (Console/PC) — tap any card to open its live price.',
      mkt_scan: '📊 Scan Live Fodder Prices',
      mkt_relist: '🔄 Auto-Relist Expired Transfers',
      price_feed_title: '🌐 Hybrid Price Engine (Remote JSON + FUTBIN/FUT.GG)',
      tax_title: '🧮 EA 5% Tax Calculator + Legal Price Ladder',
      lock_search_ph: '🔍 Search name or rating to lock/unlock...',
      new_today: 'New today',
      ending_soon: 'Ending soon',
      daily_sbcs: 'Daily SBCs'
    }
  };

  function tr(key) {
    var lang = (Store.cfg.lang === 'en') ? 'en' : 'ar';
    return (I18N[lang] && I18N[lang][key]) || (I18N.ar[key] || key);
  }

  function trText(text) {
    return (Store && typeof Store.trText === 'function') ? Store.trText(text) : text;
  }

  function applyDomLocalization(rootEl) {
    if (Store.cfg.lang !== 'en' || !rootEl) return;
    var attrs = ['placeholder', 'title', 'aria-label'];
    var nodes = rootEl.querySelectorAll ? rootEl.querySelectorAll('*') : [];
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      for (var a = 0; a < attrs.length; a++) {
        var attr = attrs[a];
        if (el.hasAttribute(attr)) el.setAttribute(attr, trText(el.getAttribute(attr)));
      }
    }

    var walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT);
    var textNode;
    while ((textNode = walker.nextNode())) {
      var next = trText(textNode.nodeValue);
      if (next !== textNode.nodeValue) textNode.nodeValue = next;
    }
  }

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fmtShortCoins(n) {
    var v = Number(n) || 0;
    if (v >= 1000000) return (v / 1000000).toFixed(2).replace(/\.00$/, '') + 'M';
    if (v >= 1000) return (v / 1000).toFixed(v >= 100000 ? 0 : 1).replace(/\.0$/, '') + 'K';
    return String(v);
  }

  function noticeHtml() {
    var n = Store.runtime.lastNotice;
    if (!n) return '';
    var diagExtra = (n.type === 'err' || n.type === 'warn')
      ? '<div style="margin-top:6px;"><button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="inspect-live" type="button">📋 نسخ تقرير الخطأ والشاشة</button></div>'
      : '';
    return '<div class="o7-notice ' + n.type + '">' + escapeHtml(n.text) + diagExtra + '</div>';
  }

  /* =========================================================
   * NATIVE EA INTEGRATIONS (Bottom Nav, Top Pill, Draggable Pill)
   * ========================================================= */
  var pillIdleTimer = null;
  function wakePill() {
    var pill = document.getElementById('o7fc-pill');
    if (!pill) return;
    pill.classList.remove('idle');
    clearTimeout(pillIdleTimer);
    pillIdleTimer = setTimeout(function () {
      if (!Store.runtime.running && !Store.runtime.modalOpen) pill.classList.add('idle');
    }, 3500);
  }

  function makePillDraggable(pill) {
    var dragging = false, moved = false, startX = 0, startY = 0, origLeft = 0, origTop = 0, holdTimer = null;

    function pt(e) {
      return (e.touches && e.touches[0]) ? e.touches[0] : e;
    }

    function onStart(e) {
      if (e.target && e.target.id === 'o7fc-pill-quick') return;
      wakePill();
      var p = pt(e);
      var rect = pill.getBoundingClientRect();
      dragging = true;
      moved = false;
      startX = p.clientX;
      startY = p.clientY;
      origLeft = rect.left;
      origTop = rect.top;
      clearTimeout(holdTimer);
      holdTimer = setTimeout(function () {
        if (!moved && Store.runtime.running) {
          Runner.control('stopAll');
          moved = true;
        }
      }, 650);
    }

    function onMove(e) {
      if (!dragging) return;
      var p = pt(e);
      var dx = p.clientX - startX;
      var dy = p.clientY - startY;
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
        moved = true;
        clearTimeout(holdTimer);
        if (e.cancelable) e.preventDefault();
        var nl = Math.max(6, Math.min(window.innerWidth - pill.offsetWidth - 6, origLeft + dx));
        var nt = Math.max(38, Math.min(window.innerHeight - pill.offsetHeight - 66, origTop + dy));
        pill.style.left = nl + 'px';
        pill.style.top = nt + 'px';
        pill.style.bottom = 'auto';
        pill.style.right = 'auto';
      }
    }

    function onEnd() {
      if (!dragging) return;
      dragging = false;
      clearTimeout(holdTimer);
      if (moved) {
        var rect = pill.getBoundingClientRect();
        var snapLeft = (rect.left + rect.width / 2) < window.innerWidth / 2
          ? 8
          : Math.max(8, window.innerWidth - pill.offsetWidth - 8);
        pill.style.left = snapLeft + 'px';
        try { localStorage.setItem('o7fc_pill_pos_v6', JSON.stringify({ left: snapLeft, top: Math.round(rect.top) })); } catch (e) {}
      } else {
        if (Store.runtime.running) Runner.control('togglePause');
        else openModal(Store.runtime.activeTab || 'sbc');
      }
    }

    pill.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onEnd);
    pill.addEventListener('mousedown', onStart);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onEnd);
  }

  /* Inject Native Center Tab Inside EA Bottom Bar (Joker-style!) */
  function ensureEaBottomNavTab() {
    var nav = document.querySelector('.ut-tab-bar, nav.ut-tab-bar');
    if (!nav) return false;
    var existing = document.getElementById('o7fc-nav-tab');
    if (!existing) {
      var btn = document.createElement('button');
      btn.id = 'o7fc-nav-tab';
      btn.type = 'button';
      btn.className = 'ut-tab-bar-item';
      btn.innerHTML =
        '<span class="o7-nav-dot" id="o7-nav-dot"></span>' +
        '<span class="o7-nav-ico">O7</span>' +
        '<span class="o7-nav-lbl">O7FC</span>';
      btn.onclick = function (e) {
        e.preventDefault();
        openModal(Store.runtime.activeTab || 'sbc');
      };
      var children = nav.children;
      var mid = Math.floor(children.length / 2);
      if (children[mid]) nav.insertBefore(btn, children[mid]);
      else nav.appendChild(btn);
    }
    var dot = document.getElementById('o7-nav-dot');
    if (dot) {
      dot.className = 'o7-nav-dot ' + (Store.runtime.running ? 'run' : (Api.hasEAServices() ? 'on' : ''));
    }
    return true;
  }

  /* =========================================================
   * IN-PAGE NATIVE WIDGETS (SBC CARD, SQUADS DECORATOR, HOME)
   * ========================================================= */
  function decorateInPageSbcCard() {
    var existing = document.getElementById('o7fc-inpage-sbc');
    if (Store.cfg.inPageOverlays === false) {
      if (existing) existing.remove();
      return;
    }

    var screenCtx = Api.detectActiveSbcChallengeFromScreen();
    var onNormalPitch = Api.isNormalPitchVisible();
    var onOneClick = Api.isOneClickSbcVisible();

    if (!screenCtx || (!onNormalPitch && !onOneClick)) {
      if (existing) existing.remove();
      return;
    }

    // Find natural anchor above EA's "Use Squad Builder" button or inside One-Click work area
    var anchor = null;
    if (onNormalPitch) {
      var btns = document.querySelectorAll('.ut-sbc-squad-overview-view button, .ut-squad-overview-view button, .ut-squad-pitch-view ~ * button, button');
      for (var i = 0; i < btns.length; i++) {
        if (/use squad builder|squad builder|منشئ التشكيلة/i.test((btns[i].textContent || '').trim()) && btns[i].offsetParent !== null) {
          anchor = btns[i];
          break;
        }
      }
      if (!anchor) anchor = document.querySelector('.ut-squad-slot-dock-view, .ut-squad-pitch-view');
    } else if (onOneClick) {
      anchor = document.querySelector('.ut-one-click-sbc-work-area-view--toolbar, .ut-one-click-sbc-header-view');
    }

    if (!anchor || !anchor.parentNode) return;

    var ch = screenCtx.ch;
    var chId = String(ch.id || 'live');
    var ptsInfo = Api.detectPointsChallengeInfo(ch, screenCtx.ctrl);
    var lastTpl = Api.getLastSbcTemplate(ch);
    var timesDone = parseInt(ch.timesCompleted || 0, 10) || 0;
    var tplCount = (Store.cfg.userSbcTemplates || []).length;
    var sig = chId + '|' + timesDone + '|' + (ptsInfo.isPoints ? ptsInfo.remaining : 'sq') + '|' +
              (Store.cfg.blockEventCards ? '1' : '0') + '|' + (lastTpl ? lastTpl.ts : 0) + '|' +
              tplCount + '|' + Store.cfg.lang + '|' + (Store.runtime.running ? '1' : '0');

    if (existing && existing.getAttribute('data-sig') === sig) return;
    if (existing) existing.remove();

    var card = document.createElement('div');
    card.id = 'o7fc-inpage-sbc';
    card.setAttribute('data-sig', sig);
    card.dir = Store.cfg.lang === 'en' ? 'ltr' : 'rtl';

    var estLabel = ptsInfo.isPoints
      ? ('🎯 ' + ptsInfo.remaining.toLocaleString() + ' pts')
      : ('💰 ' + (Store.cfg.minRating + '–' + Store.cfg.maxRating + ' OVR'));
    var sameLabel = lastTpl
      ? (tr('same_last') + ' (' + lastTpl.cardCount + ' · ' + lastTpl.minUsedRating + '–' + lastTpl.maxUsedRating + ')')
      : (tr('same_last') + ' (' + Store.cfg.minRating + '–' + Store.cfg.maxRating + ')');

    card.innerHTML =
      '<div class="o7-sbc-top">' +
        '<div>' +
          '<div class="o7-sbc-cost">' + escapeHtml(estLabel) + '</div>' +
          '<div class="o7-sbc-sub">' + escapeHtml(ch.name || 'SBC') + (timesDone > 0 ? (' · ✓ ×' + timesDone) : '') + '</div>' +
        '</div>' +
        '<div style="display:flex;gap:5px;align-items:center;">' +
          '<span class="o7-pill ' + (Store.cfg.blockEventCards ? 'good' : 'warn') + '">' + (Store.cfg.blockEventCards ? '🛡️ Shield' : '⚠️ Shield OFF') + '</span>' +
          '<button class="o7-sbc-pill" data-inpage="open-futgg-sbc" type="button">FUT.GG</button>' +
        '</div>' +
      '</div>' +
      '<button class="o7-solve-cta" data-inpage="solve-now" type="button"' + (Store.runtime.running ? ' disabled' : '') + '>' +
        (Store.runtime.running ? '⏳ Running...' : tr('solve_sbc')) +
      '</button>' +
      '<button class="o7-sbc-sec-btn" data-inpage="same-last" type="button"' + (Store.runtime.running ? ' disabled' : '') + '>' + escapeHtml(sameLabel) + '</button>' +
      '<div class="o7-sbc-grid2">' +
        '<button class="o7-sbc-sec-btn" data-inpage="preview-now" type="button">' + tr('preview_pitch') + '</button>' +
        '<button class="o7-sbc-sec-btn" data-inpage="open-templates" type="button">📋 Templates (' + tplCount + ')</button>' +
      '</div>';

    if (onNormalPitch) {
      anchor.parentNode.insertBefore(card, anchor);
    } else {
      anchor.parentNode.insertBefore(card, anchor.nextSibling);
    }
  }

  function decorateSquadsScreen() {
    var pitch = document.querySelector('.ut-squad-pitch-view');
    var hdrOld = document.getElementById('o7fc-squad-header-pill');
    if (Store.cfg.inPageOverlays === false || !pitch || pitch.offsetParent === null) {
      if (hdrOld) hdrOld.remove();
      return;
    }

    var summary = Api.getActiveSquadSummary();
    if (!summary || !summary.filledCount) return;

    // 1) Top Squad Value & Exact Decimal OVR Pill (e.g. 💰 1,707,500 | OVR 89.72)
    if (!hdrOld) {
      hdrOld = document.createElement('div');
      hdrOld.id = 'o7fc-squad-header-pill';
      if (pitch.parentNode) pitch.parentNode.insertBefore(hdrOld, pitch);
    }
    hdrOld.innerHTML =
      '<span class="coins">💰 ' + summary.totalCoins.toLocaleString() + '</span>' +
      '<span style="opacity:0.4;">|</span>' +
      '<span class="ovr">OVR ' + summary.decimalOvr.toFixed(2) + '</span>';

    // 2) Per-Card Under-Bar (Price | 5★ L5) + Side Alt Positions (RM / CAM / RW)
    var slotEls = pitch.querySelectorAll('.ut-squad-slot-view');
    for (var i = 0; i < Math.min(slotEls.length, summary.slots.length); i++) {
      var el = slotEls[i];
      var sl = summary.slots[i];
      var oldBar = el.querySelector('.o7-sq-meta-bar');
      var oldPos = el.querySelector('.o7-sq-altpos');
      if (!sl) {
        if (oldBar) oldBar.remove();
        if (oldPos) oldPos.remove();
        continue;
      }
      var sig = sl.price + '|' + sl.skillMoves + '|' + sl.foot + '|' + sl.weakFoot + '|' + sl.altPositions.join(',');
      if (oldBar && oldBar.getAttribute('data-sig') === sig) continue;
      if (oldBar) oldBar.remove();
      if (oldPos) oldPos.remove();

      var bar = document.createElement('div');
      bar.className = 'o7-sq-meta-bar';
      bar.setAttribute('data-sig', sig);
      bar.setAttribute('data-inpage', 'price-sheet-player');
      bar.setAttribute('data-player-name', sl.name);
      var smStr = (sl.skillMoves > 0 && sl.weakFoot > 0) ? ('<span class="s">|</span>' + sl.skillMoves + '★' + sl.foot + sl.weakFoot) : '';
      bar.innerHTML = '<span class="c">' + fmtShortCoins(sl.price) + '</span>' + smStr;
      el.appendChild(bar);

      if (sl.altPositions && sl.altPositions.length) {
        var posBox = document.createElement('div');
        posBox.className = 'o7-sq-altpos';
        posBox.innerHTML = sl.altPositions.map(function (p) { return '<span>' + escapeHtml(p) + '</span>'; }).join('');
        el.appendChild(posBox);
      }
    }
  }

  function decorateHomeScreen() {
    var homeView = document.querySelector('.ut-home-hub-view');
    var existing = document.getElementById('o7fc-home-widget');
    if (Store.cfg.inPageOverlays === false || !homeView || homeView.offsetParent === null) {
      if (existing) existing.remove();
      return;
    }
    var feed = Store.runtime.homeFeed;
    if (!feed || !feed.updatedAt) {
      Api.fetchHomeLiveFeed(false).then(function () { decorateHomeScreen(); });
      return;
    }
    var sig = feed.updatedAt + '|' + Store.cfg.lang + '|' + (feed.newToday.length) + '|' + (feed.endingSoon.length);
    if (existing && existing.getAttribute('data-sig') === sig) return;
    if (existing) existing.remove();

    var box = document.createElement('div');
    box.id = 'o7fc-home-widget';
    box.setAttribute('data-sig', sig);
    box.dir = Store.cfg.lang === 'en' ? 'ltr' : 'rtl';

    var newCardsHtml = (feed.newToday || []).map(function (x) {
      return '<div class="o7-home-card" data-inpage="open-hub-sbc">' +
        '<span class="tag">' + escapeHtml(x.type) + '</span>' +
        '<div class="nm">' + escapeHtml(x.name) + '</div>' +
        '<div class="tm">' + (x.remDays ? (x.remDays + 'd') : 'Live') + '</div>' +
      '</div>';
    }).join('');

    var endingHtml = (feed.endingSoon || []).map(function (e) {
      return '<div class="o7-ending-row">' +
        '<span><span class="o7-pill indigo">SBC</span> ' + escapeHtml(e.name) + '</span>' +
        '<span class="red-pill">' + escapeHtml(e.remText) + '</span>' +
      '</div>';
    }).join('');

    var dailyDone = (feed.dailySbcs || []).filter(function (d) { return d.done; }).length;
    var dailyHtml = (feed.dailySbcs || []).map(function (d) {
      return '<button class="o7-daily-btn ' + (d.done ? 'done' : '') + '" data-inpage="open-hub-sbc" type="button">' +
        (d.done ? '✓ ' : '') + escapeHtml(d.label) +
      '</button>';
    }).join('');

    box.innerHTML =
      (newCardsHtml ? ('<div class="o7-home-box"><div class="o7-home-title"><span>' + tr('new_today') + '</span><span class="o7-pill indigo">' + feed.newToday.length + '</span></div><div class="o7-home-scroll">' + newCardsHtml + '</div></div>') : '') +
      (endingHtml ? ('<div class="o7-home-box"><div class="o7-home-title"><span>' + tr('ending_soon') + '</span><span class="o7-pill bad">' + feed.endingSoon.length + '</span></div>' + endingHtml + '</div>') : '') +
      (dailyHtml ? ('<div class="o7-home-box"><div class="o7-home-title"><span>' + tr('daily_sbcs') + '</span><span class="o7-pill good">' + dailyDone + '/' + feed.dailySbcs.length + '</span></div><div class="o7-daily-wrap">' + dailyHtml + '</div></div>') : '');

    if (box.innerHTML.trim()) {
      homeView.insertBefore(box, homeView.firstChild);
    }
  }

  function refreshInPageDecorators() {
    try {
      ensureEaBottomNavTab();
      decorateInPageSbcCard();
      decorateSquadsScreen();
      decorateHomeScreen();
    } catch (e) {}
  }

  /* Global Delegated Listener for In-Page Widgets */
  document.addEventListener('click', function (ev) {
    var target = ev.target && ev.target.closest ? ev.target.closest('[data-inpage]') : null;
    if (!target) return;
    ev.stopPropagation();
    var act = target.getAttribute('data-inpage');
    if (act === 'solve-now') {
      Runner.startSbcLoop({});
    } else if (act === 'same-last') {
      Runner.runSameAsLastTime();
    } else if (act === 'preview-now') {
      Runner.startSbcLoop({ dryRunOnly: true });
    } else if (act === 'open-templates') {
      Store.runtime.sbcSubTab = 'run';
      openModal('sbc');
    } else if (act === 'open-futgg-sbc') {
      var ctx = Api.detectActiveSbcChallengeFromScreen();
      Api.openInAppPriceViewer((ctx && ctx.ch && ctx.ch.name) ? ctx.ch.name : 'SBC', 'futgg');
    } else if (act === 'price-sheet-player') {
      var pName = target.getAttribute('data-player-name') || '';
      Api.openInAppPriceViewer(pName, 'futbin');
    } else if (act === 'open-hub-sbc') {
      openModal('sbc');
    }
  });

  /* =========================================================
   * SHELL INJECTION & LIVE STATUS UPDATERS
   * ========================================================= */
  function injectShell() {
    if (!document.getElementById('o7fc-top-badge')) {
      var topBadge = document.createElement('button');
      topBadge.id = 'o7fc-top-badge';
      topBadge.type = 'button';
      topBadge.innerHTML = '<span class="dot" id="o7-top-dot"></span><span id="o7-top-txt">O7FC • ON</span>';
      topBadge.onclick = function () { openModal(Store.runtime.activeTab || 'sbc'); };
      document.body.appendChild(topBadge);
    }

    if (!document.getElementById('o7fc-pill')) {
      var pill = document.createElement('div');
      pill.id = 'o7fc-pill';
      pill.innerHTML =
        '<span class="o7-dot" id="o7fc-pill-dot"></span>' +
        '<span id="o7fc-pill-shield">🛡️</span>' +
        '<span id="o7fc-pill-text">O7FC</span>' +
        '<button id="o7fc-pill-quick" class="o7-qbtn" type="button">⚡</button>';
      document.body.appendChild(pill);

      try {
        var savedPos = JSON.parse(localStorage.getItem('o7fc_pill_pos_v6') || 'null');
        if (savedPos && typeof savedPos.left === 'number' && typeof savedPos.top === 'number') {
          pill.style.left = Math.max(6, Math.min(window.innerWidth - 110, savedPos.left)) + 'px';
          pill.style.top = Math.max(40, Math.min(window.innerHeight - 100, savedPos.top)) + 'px';
          pill.style.bottom = 'auto';
        }
      } catch (e) {}

      makePillDraggable(pill);
      document.getElementById('o7fc-pill-quick').addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (Store.runtime.running) Runner.control('togglePause');
        else Runner.startSbcLoop({});
      });
    }

    if (!document.getElementById('o7fc-backdrop')) {
      var bd = document.createElement('div');
      bd.id = 'o7fc-backdrop';
      bd.innerHTML = '<div id="o7fc-sheet"></div>';
      document.body.appendChild(bd);

      bd.addEventListener('click', function (ev) {
        if (ev.target === bd) closeModal();
      });

      var sheet = document.getElementById('o7fc-sheet');
      sheet.addEventListener('click', handleSheetClick);
      sheet.addEventListener('change', handleSheetChange);
      sheet.addEventListener('input', handleSheetInput);
    }

    updateRunnerUI();
    wakePill();
  }

  function updateRunnerUI() {
    var rt = Store.runtime;
    var eaReady = Api.hasEAServices();
    var dotCls = rt.running ? 'run' : (eaReady ? 'on' : '');

    var topDot = document.getElementById('o7-top-dot');
    var topTxt = document.getElementById('o7-top-txt');
    if (topDot) topDot.className = 'dot ' + dotCls;
    if (topTxt) {
      topTxt.textContent = rt.running
        ? ('O7FC · ' + rt.completed + '/' + rt.target + (rt.paused ? ' ⏸' : ''))
        : (eaReady ? 'O7FC • ON' : 'O7FC • ...');
    }

    var pill = document.getElementById('o7fc-pill');
    var pDot = document.getElementById('o7fc-pill-dot');
    var pShield = document.getElementById('o7fc-pill-shield');
    if (pDot) pDot.className = 'o7-dot ' + dotCls;
    if (pShield) pShield.style.display = Store.cfg.blockEventCards ? 'inline' : 'none';

    var hasBottomNav = ensureEaBottomNavTab();
    var eaDialogOpen = Boolean(document.querySelector('.ea-dialog-view, .ut-dialog-view'));
    if (pill) {
      var hidePill = rt.modalOpen || eaDialogOpen || (hasBottomNav && !rt.running && !Api.detectLivePlayerPickScreen().active);
      pill.classList.toggle('hidden', hidePill);
    }

    updateContextPill();

    if (rt.running && Native && typeof Native.updateSessionStatus === 'function') {
      try { Native.updateSessionStatus(rt.currentStep, rt.completed, rt.target); } catch (e) {}
    }

    var statusEl = document.getElementById('o7-live-status');
    if (statusEl) {
      statusEl.textContent = rt.running
        ? (rt.completed + '/' + rt.target + ' — ' + rt.currentStep)
        : rt.currentStep;
    }
  }

  function updateContextPill() {
    var pText = document.getElementById('o7fc-pill-text');
    var pQuick = document.getElementById('o7fc-pill-quick');
    var rt = Store.runtime;
    if (!pText || !pQuick) return;

    if (rt.running) {
      pText.textContent = rt.completed + '/' + rt.target + (rt.paused ? ' ⏸' : '');
      pQuick.style.display = 'inline-flex';
      pQuick.textContent = rt.paused ? '▶' : '⏸';
      return;
    }

    var pickCtx = Api.detectLivePlayerPickScreen();
    if (pickCtx && pickCtx.active) {
      pText.textContent = '🎯 Pick';
      pQuick.style.display = 'inline-flex';
      pQuick.textContent = '⚡';
      return;
    }

    var screenCtx = Api.detectActiveSbcChallengeFromScreen();
    var ptsInfo = Api.detectPointsChallengeInfo(screenCtx ? screenCtx.ch : null, screenCtx ? screenCtx.ctrl : null);
    if (ptsInfo.isPoints) {
      pText.textContent = Math.round(ptsInfo.current / 1000) + 'k/' + Math.round(ptsInfo.target / 1000) + 'k';
      pQuick.style.display = 'inline-flex';
      pQuick.textContent = '⚡';
    } else if (Api.isNormalPitchVisible() || screenCtx) {
      pText.textContent = 'Auto-SBC';
      pQuick.style.display = 'inline-flex';
      pQuick.textContent = '⚡';
    } else {
      pText.textContent = 'O7FC';
      pQuick.style.display = 'none';
    }
  }

  /* =========================================================
   * MODAL SHELL & DUAL SOFTBAN PROGRESS BARS
   * ========================================================= */
  function openModal(tab) {
    Store.runtime.activeTab = tab || Store.runtime.activeTab || 'sbc';
    Store.runtime.modalOpen = true;
    Api.syncCoins();
    var bd = document.getElementById('o7fc-backdrop');
    if (bd) bd.classList.add('open');
    renderModal();
    updateRunnerUI();
  }

  function closeModal() {
    Store.runtime.modalOpen = false;
    var bd = document.getElementById('o7fc-backdrop');
    if (bd) bd.classList.remove('open');
    updateRunnerUI();
  }

  function renderModal() {
    var sheet = document.getElementById('o7fc-sheet');
    if (!sheet) return;
    var rt = Store.runtime;
    var sb = Api.getSoftbanStats();
    var hrPct = Math.round((sb.hourLeft / Math.max(1, sb.hourLimit)) * 100);
    var dayPct = Math.round((sb.dayLeft / Math.max(1, sb.dayLimit)) * 100);
    sheet.dir = Store.cfg.lang === 'en' ? 'ltr' : 'rtl';

    var tabs = [
      { id: 'sbc', label: tr('tab_sbc') },
      { id: 'gallery', label: tr('tab_gallery') },
      { id: 'market', label: tr('tab_market') },
      { id: 'club', label: tr('tab_club') },
      { id: 'settings', label: tr('tab_settings') }
    ];

    sheet.innerHTML =
      '<div class="o7-hub-head">' +
        '<div class="o7-hub-toprow">' +
          '<div class="o7-brand">' +
            '<span class="o7-brand-badge">O7FC</span>' +
            '<span>v' + Store.VERSION + '</span>' +
            '<span class="o7-pill ' + (Api.hasEAServices() ? 'good' : 'warn') + '">' + (Api.hasEAServices() ? 'EA LIVE' : 'WAIT') + '</span>' +
          '</div>' +
          '<div class="o7-head-actions">' +
            '<button class="o7-ico-btn" data-action="toggle-lang" type="button">' + (Store.cfg.lang === 'en' ? 'AR' : 'EN') + '</button>' +
            '<button class="o7-ico-btn" data-action="sync-all" type="button">↻</button>' +
            '<button class="o7-ico-btn danger" data-action="stop-all" type="button">🛑</button>' +
            '<button class="o7-ico-btn" data-action="close-modal" type="button">✕</button>' +
          '</div>' +
        '</div>' +
        '<div class="o7-muted" style="font-size:10.5px;">' + escapeHtml(tr('sb_title')) + '</div>' +
        '<div class="o7-softban-bars">' +
          '<div class="o7-sb-box">' +
            '<div class="o7-sb-txt"><b>' + sb.hourLeft + '</b><span>' + escapeHtml(tr('sb_hour')) + (sb.hourResetMin ? (' (' + sb.hourResetMin + 'm)') : '') + '</span></div>' +
            '<div class="o7-sb-track"><div class="o7-sb-fill ' + (hrPct < 20 ? 'warn' : '') + '" style="width:' + hrPct + '%;"></div></div>' +
          '</div>' +
          '<div class="o7-sb-box">' +
            '<div class="o7-sb-txt"><b>' + sb.dayLeft + '</b><span>' + escapeHtml(tr('sb_day')) + '</span></div>' +
            '<div class="o7-sb-track"><div class="o7-sb-fill ' + (dayPct < 20 ? 'warn' : '') + '" style="width:' + dayPct + '%;"></div></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="o7-tabs">' +
        tabs.map(function (t) {
          return '<button class="o7-tab ' + (rt.activeTab === t.id ? 'active' : '') + '" data-action="switch-tab" data-tab="' + t.id + '" type="button">' + escapeHtml(t.label) + '</button>';
        }).join('') +
      '</div>' +
      '<div id="o7fc-body"></div>';

    renderBody();
  }

  /* =========================================================
   * TAB 1: AUTO-SBC (3 Sub-Tabs: Run | Rules | Loop & Pick)
   * ========================================================= */
  function renderSbcTab(body) {
    var cfg = Store.cfg;
    var rt = Store.runtime;
    var shieldOn = cfg.blockEventCards !== false;

    var shieldCard =
      '<div class="o7-card ' + (shieldOn ? 'shield-on' : '') + '">' +
        '<div class="o7-card-title">' +
          '<span>' + tr('shield_title') + '</span>' +
          '<span class="o7-pill ' + (shieldOn ? 'good' : 'warn') + '">' + (shieldOn ? tr('shield_on') : tr('shield_off')) + '</span>' +
        '</div>' +
        '<div class="o7-toggle"><span>' + tr('shield_desc') + '</span><input id="o7-block-events" data-bind="blockEventCards" type="checkbox"' + (shieldOn ? ' checked' : '') + '></div>' +
        (shieldOn ? (
          '<div class="o7-toggle" style="font-size:11.5px;opacity:0.9;"><span>السماح بأقل عدد TOTW فقط لو التحدي فرضه</span><input id="o7-allow-totw" data-bind="allowRequiredTotwOnly" type="checkbox"' + (cfg.allowRequiredTotwOnly ? ' checked' : '') + '></div>' +
          '<div class="o7-toggle" style="font-size:11.5px;opacity:0.9;"><span>السماح بكروت CONMEBOL ≤ 82 كفودر</span><input id="o7-allow-conmebol" data-bind="allowConmebolFodder" type="checkbox"' + (cfg.allowConmebolFodder ? ' checked' : '') + '></div>'
        ) : '') +
      '</div>';

    var subTabsHtml =
      '<div class="o7-subtabs">' +
        '<button class="o7-subtab ' + (rt.sbcSubTab === 'run' ? 'active' : '') + '" data-action="sbc-subtab" data-sub="run" type="button">' + tr('sub_run') + '</button>' +
        '<button class="o7-subtab ' + (rt.sbcSubTab === 'rules' ? 'active' : '') + '" data-action="sbc-subtab" data-sub="rules" type="button">' + tr('sub_rules') + '</button>' +
        '<button class="o7-subtab ' + (rt.sbcSubTab === 'loop' ? 'active' : '') + '" data-action="sbc-subtab" data-sub="loop" type="button">' + tr('sub_loop') + '</button>' +
      '</div>';

    var contentHtml = '';
    if (rt.sbcSubTab === 'run') {
      var activeScreen = Api.detectActiveSbcChallengeFromScreen();
      var activeBanner = '';
      if (activeScreen && activeScreen.ch) {
        var ptsInfo = Api.detectPointsChallengeInfo(activeScreen.ch, activeScreen.ctrl);
        if (ptsInfo.isPoints) {
          var ptsRules = Api.extractPointsCardRules(activeScreen.ch);
          activeBanner =
            '<div class="o7-banner">' +
              '<div class="o7-row"><b>🎯 One-Click SBC: ' + escapeHtml(activeScreen.ch.name || ('#' + activeScreen.ch.id)) + '</b><span class="o7-pill good">' + ptsInfo.current.toLocaleString() + '/' + ptsInfo.target.toLocaleString() + '</span></div>' +
              '<div class="o7-muted">المتبقي: <b>' + ptsInfo.remaining.toLocaleString() + ' نقطة</b> · ' + escapeHtml(ptsRules.summary) + '</div>' +
            '</div>';
        } else {
          var slotInf = Api.getFillableSlotInfo(activeScreen.ch.squad);
          var reqPreview = Api.extractRequirements(activeScreen.ch, slotInf.fillable.length || 11, slotInf);
          activeBanner =
            '<div class="o7-banner">' +
              '<div class="o7-row"><b>⚡ ' + escapeHtml(activeScreen.ch.name || ('#' + activeScreen.ch.id)) + '</b><span class="o7-pill good">LIVE</span></div>' +
              '<div class="o7-muted">' + escapeHtml(reqPreview.summaryText) + '</div>' +
            '</div>';
        }
      }

      var lastTpl = activeScreen ? Api.getLastSbcTemplate(activeScreen.ch) : null;
      var sameTxt = lastTpl
        ? (tr('same_last') + ' (' + lastTpl.cardCount + ' · ' + lastTpl.minUsedRating + '–' + lastTpl.maxUsedRating + ')')
        : tr('same_last');

      var setOpts = rt.sbcSets.length
        ? rt.sbcSets.map(function (s) {
            return '<option value="' + escapeHtml(s.id) + '"' + (String(s.id) === String(rt.selectedSetId) ? ' selected' : '') + '>' + escapeHtml(s.name || ('#' + s.id)) + '</option>';
          }).join('')
        : '<option value="">— اضغط تحميل التحديات —</option>';

      var selSet = rt.sbcSets.find(function (s) { return String(s.id) === String(rt.selectedSetId); }) || rt.sbcSets[0];
      var chList = selSet ? Api.getChallengesOfSet(selSet) : [];
      var chOpts = chList.length
        ? chList.map(function (c) {
            return '<option value="' + escapeHtml(c.id) + '"' + (String(c.id) === String(rt.selectedChallengeId) ? ' selected' : '') + '>' + escapeHtml(c.name || ('#' + c.id)) + '</option>';
          }).join('')
        : '<option value="">— التحدي المفتوح على الشاشة —</option>';

      var userTpls = (cfg.userSbcTemplates || []).map(function (t) {
        return '<div class="o7-list-item">' +
          '<span style="font-size:11.5px;"><b>' + escapeHtml(t.name) + '</b> <span class="o7-muted">(' + t.minRating + '–' + t.maxRating + ')</span></span>' +
          '<div style="display:flex;gap:5px;">' +
            '<button class="o7-btn o7-btn-indigo o7-btn-sm" data-action="run-tpl" data-tpl-id="' + escapeHtml(t.id) + '" type="button">⚡</button>' +
            '<button class="o7-btn o7-btn-danger o7-btn-sm" data-action="del-tpl" data-tpl-id="' + escapeHtml(t.id) + '" type="button">✕</button>' +
          '</div>' +
        '</div>';
      }).join('');

      contentHtml =
        activeBanner +
        '<div class="o7-card">' +
          '<div class="o7-card-title"><span>⚡ تحكم التشغيل السريع</span><span class="o7-pill indigo" id="o7-live-status">' + escapeHtml(rt.currentStep) + '</span></div>' +
          '<div class="o7-grid-2">' +
            '<div><div class="o7-label">سقف الريت (Max OVR)</div><div class="o7-stepper">' +
              '<button data-action="step-cfg" data-key="maxRating" data-delta="-1" type="button">−</button>' +
              '<span class="val" id="o7-val-maxRating">' + cfg.maxRating + '</span>' +
              '<button data-action="step-cfg" data-key="maxRating" data-delta="1" type="button">+</button>' +
            '</div></div>' +
            '<div><div class="o7-label">عدد اللفات (Runs)</div><div class="o7-stepper">' +
              '<button data-action="step-cfg" data-key="maxRuns" data-delta="-1" type="button">−</button>' +
              '<span class="val" id="o7-val-maxRuns">' + cfg.maxRuns + '</span>' +
              '<button data-action="step-cfg" data-key="maxRuns" data-delta="1" type="button">+</button>' +
            '</div></div>' +
          '</div>' +
          '<button class="o7-btn o7-btn-primary" style="width:100%;" data-action="start-loop" type="button"' + (rt.running ? ' disabled' : '') + '>' + tr('solve_sbc') + '</button>' +
          '<button class="o7-btn o7-btn-indigo o7-btn-sm" style="width:100%;" data-action="same-last" type="button"' + (rt.running ? ' disabled' : '') + '>' + escapeHtml(sameTxt) + '</button>' +
          '<div class="o7-grid-2">' +
            '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="dry-run" type="button">' + tr('preview_pitch') + '</button>' +
            '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="sweep-dupes" type="button">' + tr('sweep_dupes') + '</button>' +
          '</div>' +
          '<div class="o7-grid-2">' +
            '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="recycle-unassigned" type="button">' + tr('recycle_unassigned') + '</button>' +
            '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="queue-set" type="button">' + tr('queue_set') + '</button>' +
          '</div>' +
          '<button class="o7-btn o7-btn-secondary o7-btn-sm" style="width:100%;" data-action="run-pick-now" type="button">' + tr('pick_now') + '</button>' +
        '</div>' +
        '<div class="o7-card">' +
          '<div class="o7-card-title"><span>📋 اختيار التحدي والقوالب (Templates)</span><button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="load-sets" type="button">تحميل التحديات</button></div>' +
          '<div class="o7-grid-2">' +
            '<label class="o7-label">المجموعة (Set)<select class="o7-select" id="o7-set-sel" data-bind="selectedSetId">' + setOpts + '</select></label>' +
            '<label class="o7-label">التحدي<select class="o7-select" id="o7-ch-sel" data-bind="selectedChallengeId">' + chOpts + '</select></label>' +
          '</div>' +
          '<div class="o7-grid-2">' +
            '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="pick-cheapest" type="button">🔎 أرخص تحدي لناديك</button>' +
            '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="save-tpl" type="button">' + tr('save_tpl') + '</button>' +
          '</div>' +
          (userTpls ? ('<div style="display:flex;flex-direction:column;gap:6px;">' + userTpls + '</div>') : '') +
        '</div>';
    } else if (rt.sbcSubTab === 'rules') {
      var presetBtns = Object.keys(Store.PRESETS).map(function (pk) {
        var pr = Store.PRESETS[pk];
        return '<button class="o7-btn o7-btn-sm ' + (cfg.activePreset === pk ? 'o7-btn-indigo' : 'o7-btn-secondary') + '" data-action="apply-preset" data-preset="' + pk + '" type="button">' + escapeHtml(pr.label) + '</button>';
      }).join('');

      contentHtml =
        '<div class="o7-card">' +
          '<div class="o7-card-title"><span>🎚️ أوضاع جاهزة (Presets — لا تمس درع الأحداث)</span></div>' +
          '<div class="o7-grid-2">' + presetBtns + '</div>' +
        '</div>' +
        '<div class="o7-card">' +
          '<div class="o7-card-title"><span>⚙️ قواعد السحب وتحديات النقط</span></div>' +
          '<label class="o7-label">أولوية سحب الكروت' +
            '<select class="o7-select" data-bind="pullPriority">' +
              '<option value="storage_first"' + (cfg.pullPriority === 'storage_first' ? ' selected' : '') + '>SBC Storage والمكررات أولاً</option>' +
              '<option value="lowest_rating"' + (cfg.pullPriority === 'lowest_rating' ? ' selected' : '') + '>أقل ريت أولاً</option>' +
              '<option value="cheapest_cost"' + (cfg.pullPriority === 'cheapest_cost' ? ' selected' : '') + '>أرخص سعر تقديري</option>' +
            '</select>' +
          '</label>' +
          '<label class="o7-label">توزيع تحديات النقط (One-Click SBC — 3 أوضاع)' +
            '<select class="o7-select" data-bind="pointsMode">' +
              '<option value="balanced"' + (cfg.pointsMode === 'balanced' ? ' selected' : '') + '>⭐ متوازن / دفعة واحدة (Zero-Overshoot)</option>' +
              '<option value="low_to_high"' + (cfg.pointsMode === 'low_to_high' ? ' selected' : '') + '>💰 من الأقل للأعلى (أوفر كوينز)</option>' +
              '<option value="high_to_low"' + (cfg.pointsMode === 'high_to_low' ? ' selected' : '') + '>⚡ من الأعلى للأقل (أقل عدد كروت)</option>' +
            '</select>' +
          '</label>' +
          '<div class="o7-grid-2">' +
            '<label class="o7-label">أقل ريت (Min OVR)<input class="o7-input" type="number" min="45" max="90" data-bind="minRating" value="' + cfg.minRating + '"></label>' +
            '<label class="o7-label">حارس الهدر المالي (كوين)<input class="o7-input" type="number" min="0" data-bind="costGuardThreshold" value="' + cfg.costGuardThreshold + '"></label>' +
          '</div>' +
          '<div class="o7-toggle"><span>معاينة التشكيلة وتأكيدك قبل الإرسال</span><input data-bind="previewBeforeSubmit" type="checkbox"' + (cfg.previewBeforeSubmit ? ' checked' : '') + '></div>' +
          '<div class="o7-toggle"><span>حماية التشكيلة النشطة والدكة والـ Evos</span><input data-bind="protectActiveSquad" type="checkbox"' + (cfg.protectActiveSquad ? ' checked' : '') + '></div>' +
          '<div class="o7-toggle"><span>السماح بالكروت القابلة للبيع (Tradeable)</span><input data-bind="allowTradeable" type="checkbox"' + (cfg.allowTradeable ? ' checked' : '') + '></div>' +
          '<label class="o7-label">سقف سعر الكارت القابل للبيع (كوين)<input class="o7-input" type="number" min="0" data-bind="maxTradeablePrice" value="' + cfg.maxTradeablePrice + '"></label>' +
        '</div>';
    } else {
      contentHtml =
        '<div class="o7-card">' +
          '<div class="o7-card-title"><span>🎁 الباكجات والمكررات وأمان Softban</span></div>' +
          '<div class="o7-toggle"><span>فتح باكج الجائزة الجديد تلقائياً بعد التحدي</span><input data-bind="autoOpenPacks" type="checkbox"' + (cfg.autoOpenPacks ? ' checked' : '') + '></div>' +
          '<div class="o7-toggle"><span>حارس الباكجات المتخزنة (Pack Snapshot Diff)</span><input data-bind="packSnapshotGuard" type="checkbox"' + (cfg.packSnapshotGuard ? ' checked' : '') + '></div>' +
          '<div class="o7-toggle"><span>توجيه المكررات تلقائياً (Storage / Transfer List)</span><input data-bind="autoDupesToStorage" type="checkbox"' + (cfg.autoDupesToStorage ? ' checked' : '') + '></div>' +
          '<div class="o7-toggle"><span>إيقاف وإشعار عند سحبة كارت حدث (Promo/Hero/Icon)</span><input data-bind="stopOnPromoPull" type="checkbox"' + (cfg.stopOnPromoPull ? ' checked' : '') + '></div>' +
          '<div class="o7-grid-2">' +
            '<label class="o7-label">إيقاف عند سحبة ريت ≥<input class="o7-input" type="number" min="80" max="99" data-bind="stopOnPullRating" value="' + cfg.stopOnPullRating + '"></label>' +
            '<label class="o7-label">تحويل المكرر القابل للبيع ≥<input class="o7-input" type="number" min="300" data-bind="tradeableDupeListThreshold" value="' + cfg.tradeableDupeListThreshold + '"></label>' +
          '</div>' +
          '<div class="o7-grid-2">' +
            '<label class="o7-label">حد الساعة الآمن (90 افتراضي)<input class="o7-input" type="number" min="10" max="120" data-bind="hourlySubmitLimit" value="' + cfg.hourlySubmitLimit + '"></label>' +
            '<label class="o7-label">حد اليوم الآمن (300 افتراضي)<input class="o7-input" type="number" min="50" max="400" data-bind="dailySubmitLimit" value="' + cfg.dailySubmitLimit + '"></label>' +
          '</div>' +
          '<div class="o7-grid-2">' +
            '<label class="o7-label">استراحة كل (تحدي)<input class="o7-input" type="number" min="0" data-bind="cooldownEvery" value="' + cfg.cooldownEvery + '"></label>' +
            '<label class="o7-label">مدة الاستراحة (ثانية)<input class="o7-input" type="number" min="10" data-bind="cooldownSeconds" value="' + cfg.cooldownSeconds + '"></label>' +
          '</div>' +
        '</div>' +
        '<div class="o7-card">' +
          '<div class="o7-card-title"><span>🎯 محرك الـ Player Pick الذكي</span><span class="o7-pill good">تحقق متعدد للأسعار</span></div>' +
          '<div class="o7-toggle"><span>تفعيل Player Pick تلقائياً بعد الباكجات</span><input data-bind="autoOpenPlayerPicks" type="checkbox"' + (cfg.autoOpenPlayerPicks ? ' checked' : '') + '></div>' +
          '<label class="o7-label">طريقة اختيار اللاعب' +
            '<select class="o7-select" data-bind="playerPickMode">' +
              '<option value="highest_price"' + (cfg.playerPickMode === 'highest_price' ? ' selected' : '') + '>💰 الأعلى سعراً (تحقق دقيق بـ maskedDefId)</option>' +
              '<option value="event_priority"' + (cfg.playerPickMode === 'event_priority' ? ' selected' : '') + '>🌟 أولوية كروت الأحداث</option>' +
              '<option value="highest_rating"' + (cfg.playerPickMode === 'highest_rating' ? ' selected' : '') + '>📈 أعلى ريت (OVR)</option>' +
            '</select>' +
          '</label>' +
          '<div class="o7-toggle"><span>إيقاف لو في كارت منقرض أو سعره غير مؤكد</span><input data-bind="pickStopOnUnverifiedPrice" type="checkbox"' + (cfg.pickStopOnUnverifiedPrice ? ' checked' : '') + '></div>' +
          '<div class="o7-toggle"><span>حارس القرار الصعب (كارتين غاليين/حدث)</span><input data-bind="pickHardDecisionGuard" type="checkbox"' + (cfg.pickHardDecisionGuard ? ' checked' : '') + '></div>' +
          '<div class="o7-toggle"><span>معاينة الأسعار المؤكدة قبل الاختيار</span><input data-bind="pickPreviewBeforeSelect" type="checkbox"' + (cfg.pickPreviewBeforeSelect ? ' checked' : '') + '></div>' +
          '<div class="o7-grid-2">' +
            '<label class="o7-label">حد القرار الصعب (كوين)<input class="o7-input" type="number" data-bind="pickManualThresholdCoins" value="' + cfg.pickManualThresholdCoins + '"></label>' +
            '<label class="o7-label">مراحل تأكيد السعر (1–3)<input class="o7-input" type="number" min="1" max="3" data-bind="pickVerifyPasses" value="' + cfg.pickVerifyPasses + '"></label>' +
          '</div>' +
          '<button class="o7-btn o7-btn-primary o7-btn-sm" style="width:100%;" data-action="run-pick-now" type="button">' + tr('pick_now') + '</button>' +
        '</div>';
    }

    body.innerHTML = noticeHtml() + shieldCard + subTabsHtml + contentHtml;
  }

  /* =========================================================
   * TAB 2: FUT GALLERY (Joker-Style 4-Col Visual Card Grid + Sets + Buy vs Craft)
   * ========================================================= */
  function renderGalleryTab(body) {
    var rt = Store.runtime;
    var sum = rt.gallerySummary || { setsCount: 0, readyCount: 0, estTokens: 0, firstOwnerCount: 0, haveCount: 0, hadCount: 0 };
    var flt = rt.galleryFilter || 'all';
    var cards = (rt.galleryCards || []).filter(function (c) {
      if (flt === 'have') return c.status === 'have';
      if (flt === 'had') return c.status === 'had';
      return true;
    });

    var gridHtml = cards.length
      ? ('<div class="o7-gal-grid">' + cards.slice(0, 40).map(function (c) {
          var isHad = c.status === 'had';
          return '<div class="o7-gal-card ' + (isHad ? 'had' : '') + '" data-action="open-price-player" data-name="' + escapeHtml(c.name) + '">' +
            '<span class="chk">✓</span>' +
            (c.firstOwner ? '<span class="fo">1st</span>' : '') +
            '<div class="ovr">' + c.rating + '</div>' +
            '<div class="pos">' + escapeHtml(c.pos) + '</div>' +
            '<div class="nm">' + escapeHtml(c.name) + '</div>' +
            '<div class="st">' + (isHad ? tr('gal_had') : tr('gal_have')) + '</div>' +
            '<div class="pts">♦ ' + (c.points || 0).toLocaleString() + '</div>' +
          '</div>';
        }).join('') + '</div>')
      : '<div class="o7-muted" style="text-align:center;padding:12px 0;">اضغط "فحص النادي للجاليري" لعرض شبكة كروتك + الكروت اللي بعتها/دخلتها SBC (You had him).</div>';

    var setsHtml = (rt.gallerySets || []).slice(0, 12).map(function (g) {
      var grades = ['D', 'C', 'B', 'A', 'S'].map(function (gr) {
        return '<button class="o7-btn o7-btn-sm ' + (g.graded === gr ? 'o7-btn-primary' : 'o7-btn-secondary') + '" style="min-height:30px;padding:2px 7px;" data-action="grade-set" data-set-key="' + escapeHtml(g.key) + '" data-grade="' + gr + '" type="button">' + gr + '</button>';
      }).join('');
      return '<div class="o7-list-item" style="flex-direction:column;align-items:stretch;gap:6px;">' +
        '<div class="o7-row"><b>' + escapeHtml(g.key) + '</b><span class="o7-pill good">Grade ' + g.grade + ' · ~' + g.estTokens + ' Tok</span></div>' +
        '<div class="o7-muted">' + g.count + ' كارت · FO: ' + g.firstOwnerCount + ' · ' + g.totalScore.toLocaleString() + ' pts' + (g.tags && g.tags.length ? (' · ' + escapeHtml(g.tags.join(' | '))) : '') + '</div>' +
        '<div style="display:flex;gap:4px;">' + grades + '</div>' +
      '</div>';
    }).join('');

    body.innerHTML =
      noticeHtml() +
      '<div class="o7-card">' +
        '<div class="o7-card-title"><span>🏆 FUT Gallery Hub</span><button class="o7-btn o7-btn-primary o7-btn-sm" data-action="scan-gallery" type="button">' + tr('gal_scan') + '</button></div>' +
        '<div class="o7-muted">' + escapeHtml(tr('gal_note')) + '</div>' +
        '<div class="o7-stat-row">' +
          '<div class="o7-stat"><div class="val">' + (sum.haveCount || 0) + '</div><div class="lbl">' + tr('gal_have') + '</div></div>' +
          '<div class="o7-stat"><div class="val">' + (sum.hadCount || 0) + '</div><div class="lbl">' + tr('gal_had') + '</div></div>' +
          '<div class="o7-stat"><div class="val">~' + (sum.estTokens || 0) + '</div><div class="lbl">Tokens</div></div>' +
        '</div>' +
        '<div class="o7-gal-filters">' +
          '<button class="o7-gal-fbtn ' + (flt === 'all' ? 'active' : '') + '" data-action="gal-filter" data-filter="all" type="button">' + tr('gal_all') + '</button>' +
          '<button class="o7-gal-fbtn ' + (flt === 'have' ? 'active' : '') + '" data-action="gal-filter" data-filter="have" type="button">' + tr('gal_have') + '</button>' +
          '<button class="o7-gal-fbtn ' + (flt === 'had' ? 'active' : '') + '" data-action="gal-filter" data-filter="had" type="button">' + tr('gal_had') + '</button>' +
        '</div>' +
        gridHtml +
      '</div>' +
      '<div class="o7-card">' +
        '<div class="o7-card-title"><span>⚖️ مقارن الشراء مقابل الفودر (Buy vs Craft)</span></div>' +
        '<div class="o7-grid-2">' +
          '<label class="o7-label">سعر الكارت بالسوق<input class="o7-input" id="o7-cmp-buy" data-live="buy-vs-craft" type="number" value="15000"></label>' +
          '<label class="o7-label">سعر كارت الفودر الواحد<input class="o7-input" id="o7-cmp-unit" data-live="buy-vs-craft" type="number" value="1200"></label>' +
        '</div>' +
        '<div id="o7-cmp-out" class="o7-notice ok"></div>' +
      '</div>' +
      (setsHtml ? ('<div class="o7-card"><div class="o7-card-title"><span>📦 أفضل المجموعات (Top Sets)</span><span class="o7-pill indigo">' + (rt.gallerySets || []).length + '</span></div>' + setsHtml + '</div>') : '');

    updateBuyVsCraftOutput();
  }

  function updateBuyVsCraftOutput() {
    var out = document.getElementById('o7-cmp-out');
    var buyEl = document.getElementById('o7-cmp-buy');
    var unitEl = document.getElementById('o7-cmp-unit');
    if (!out || !buyEl || !unitEl) return;
    var r = S.compareBuyVsCraft(buyEl.value, unitEl.value, 11);
    out.textContent = r.recommendation + ' (سوق: ' + r.buyCost.toLocaleString() + ' مقابل فودر ×11: ' + r.craftCost.toLocaleString() + ')';
  }

  /* =========================================================
   * TAB 3: MARKET & HYBRID PRICES (Remote JSON + FUTBIN/FUT.GG + Tax Ladder + Fodder)
   * ========================================================= */
  function renderMarketTab(body) {
    var cfg = Store.cfg;
    var rt = Store.runtime;
    var remoteCount = Object.keys(rt.remotePrices || {}).length;
    var wlHtml = (Store.watchlist || []).map(function (w, idx) {
      return '<div class="o7-list-item">' +
        '<span><b>OVR ' + w.rating + '</b> · هدف ≤ <span class="o7-mono">' + Number(w.targetBin || 0).toLocaleString() + '</span></span>' +
        '<button class="o7-btn o7-btn-danger o7-btn-sm" data-action="del-alert" data-idx="' + idx + '" type="button">حذف</button>' +
      '</div>';
    }).join('');

    var plansHtml = (S.READY_MARKET_PLANS || []).map(function (pl, idx) {
      return '<div class="o7-list-item">' +
        '<div><b>' + escapeHtml(pl.title) + '</b><div class="o7-muted">' + escapeHtml(pl.note) + '</div></div>' +
        '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="apply-plan" data-idx="' + idx + '" type="button">تعبئة الفلتر</button>' +
      '</div>';
    }).join('');

    body.innerHTML =
      noticeHtml() +
      '<div class="o7-card">' +
        '<div class="o7-card-title"><span>' + tr('price_feed_title') + '</span><span class="o7-pill ' + (remoteCount > 0 ? 'good' : 'indigo') + '">' + remoteCount + ' كارت</span></div>' +
        '<div class="o7-muted">اسحب أسعار كل لاعبي التشكيلة والجاليري بطلب JSON واحد من Kotlin (صفر ضغط على EA)، أو افتح صفحة FUTBIN/FUT.GG مباشرة جوه التطبيق.</div>' +
        '<label class="o7-label">رابط ملف الأسعار الخارجي (HTTPS JSON)' +
          '<input class="o7-input" id="o7-remote-prices-url" type="url" placeholder="https://.../prices.json" value="' + escapeHtml(cfg.remotePricesUrl || '') + '">' +
        '</label>' +
        '<div class="o7-grid-2">' +
          '<button class="o7-btn o7-btn-primary o7-btn-sm" data-action="save-remote-prices" type="button">💾 حفظ وتحديث الأسعار</button>' +
          '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="refresh-remote-prices" type="button">🔄 تحديث الكاش الآن</button>' +
        '</div>' +
        '<div class="o7-grid-2" style="margin-top:4px;">' +
          '<input class="o7-input" id="o7-quick-price-q" type="text" placeholder="اسم لاعب للبحث السريع...">' +
          '<div style="display:flex;gap:5px;">' +
            '<button class="o7-btn o7-btn-indigo o7-btn-sm" style="flex:1;" data-action="search-futbin" type="button">FUTBIN</button>' +
            '<button class="o7-btn o7-btn-secondary o7-btn-sm" style="flex:1;" data-action="search-futgg" type="button">FUT.GG</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="o7-card">' +
        '<div class="o7-card-title"><span>📊 الفودر وقائمة الانتقالات</span><span class="o7-pill good">💰 ' + (rt.coins || 0).toLocaleString() + '</span></div>' +
        '<div class="o7-grid-2">' +
          '<button class="o7-btn o7-btn-primary o7-btn-sm" data-action="scan-fodder" type="button">' + tr('mkt_scan') + '</button>' +
          '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="auto-relist" type="button">' + tr('mkt_relist') + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="o7-card">' +
        '<div class="o7-card-title"><span>' + tr('tax_title') + '</span></div>' +
        '<div class="o7-grid-2">' +
          '<label class="o7-label">سعر الشراء<input class="o7-input" id="o7-tax-buy" data-live="tax-calc" type="number" value="10000"></label>' +
          '<label class="o7-label">سعر البيع<input class="o7-input" id="o7-tax-sell" data-live="tax-calc" type="number" value="11000"></label>' +
        '</div>' +
        '<div id="o7-tax-out" class="o7-notice ok"></div>' +
      '</div>' +
      '<div class="o7-card">' +
        '<div class="o7-card-title"><span>🔔 تنبيهات أهداف الفودر الحية</span></div>' +
        '<div class="o7-grid-3">' +
          '<input class="o7-input" id="o7-al-r" type="number" min="75" max="95" value="84" placeholder="OVR">' +
          '<input class="o7-input" id="o7-al-p" type="number" min="200" value="1800" placeholder="سعر">' +
          '<button class="o7-btn o7-btn-indigo o7-btn-sm" data-action="add-alert" type="button">+ إضافة</button>' +
        '</div>' +
        (wlHtml || '<div class="o7-muted">لا توجد تنبيهات مسجلة حالياً.</div>') +
      '</div>' +
      '<div class="o7-card">' +
        '<div class="o7-card-title"><span>💡 خطط سوق آمنة (تعبئة فلاتر فقط بدون شراء تلقائي)</span></div>' +
        plansHtml +
      '</div>';

    updateTaxOutput();
  }

  function updateTaxOutput() {
    var out = document.getElementById('o7-tax-out');
    var buyEl = document.getElementById('o7-tax-buy');
    var sellEl = document.getElementById('o7-tax-sell');
    if (!out || !buyEl || !sellEl) return;
    var r = S.eaTaxNet(sellEl.value, buyEl.value);
    out.className = 'o7-notice ' + (r.netProfit >= 0 ? 'ok' : 'warn');
    out.innerHTML =
      'ضريبة EA (5%): <b>' + r.tax.toLocaleString() + '</b> · الصافي: <b>' + r.afterTax.toLocaleString() + '</b> · الربح: <b>' + (r.netProfit >= 0 ? '+' : '') + r.netProfit.toLocaleString() + '</b><br>' +
      'أقل سعر بيع قانوني رابح (سلّم EA): <b class="o7-mono">' + r.minProfitableSellPrice.toLocaleString() + '</b> (ربح +' + r.minProfitAtLegalSell.toLocaleString() + ')';
  }

  /* =========================================================
   * TAB 4: CLUB & PLAYER LOCKS (Partial DOM Update Search — Keyboard NEVER closes!)
   * ========================================================= */
  function buildLockListHtml(query) {
    var q = String(query || '').trim().toLowerCase();
    var lockedMap = {};
    (Store.cfg.lockedIds || []).forEach(function (id) { lockedMap[String(id)] = true; });
    var evoMap = {};
    (Store.runtime.activeEvoIds || []).forEach(function (id) { evoMap[String(id)] = true; });

    var all = Api.buildDeduplicatedPool(false);
    var filtered = all.filter(function (it) {
      if (!q) return true;
      return S.getItemName(it).toLowerCase().indexOf(q) !== -1 || String(S.getItemRating(it)) === q;
    });
    filtered.sort(function (a, b) { return S.getItemRating(b) - S.getItemRating(a); });

    if (!filtered.length) {
      return '<div class="o7-muted" style="text-align:center;padding:10px 0;">اضغط "تحديث النادي" لعرض اللاعبين أو غيّر كلمة البحث.</div>';
    }

    return filtered.slice(0, 40).map(function (it) {
      var id = S.getItemId(it);
      var defId = S.getDefId(it);
      var isLocked = Boolean(lockedMap[id] || lockedMap[defId]);
      var isEvo = Boolean(evoMap[id] || evoMap[defId] || S.isEvolution(it));
      var hp = Api.getHybridCardPrice(it);
      return '<div class="o7-list-item">' +
        '<div>' +
          '<b>' + escapeHtml(S.getItemName(it)) + '</b> <span class="o7-pill">' + S.getItemRating(it) + '</span>' +
          (isEvo ? ' <span class="o7-pill good">EVO محمي</span>' : '') +
          '<div class="o7-muted">' + escapeHtml(S.getCardTypeLabel(it)) + ' · ' + fmtShortCoins(hp.price) + ' · ♦ ' + S.getItemSbcScore(it).toLocaleString() + '</div>' +
        '</div>' +
        '<div style="display:flex;gap:5px;">' +
          '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="open-price-player" data-name="' + escapeHtml(S.getItemName(it)) + '" type="button">💰</button>' +
          '<button class="o7-btn o7-btn-sm ' + (isLocked ? 'o7-btn-primary' : 'o7-btn-secondary') + '" data-action="toggle-lock" data-id="' + escapeHtml(id) + '" type="button">' + (isLocked ? '🔒' : '🔓') + '</button>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  function renderLockListOnly() {
    var box = document.getElementById('o7-lock-list-box');
    if (box) box.innerHTML = buildLockListHtml(Store.runtime.lockSearchQuery);
  }

  function renderClubTab(body) {
    var rt = Store.runtime;
    var cfg = Store.cfg;
    body.innerHTML =
      noticeHtml() +
      '<div class="o7-card">' +
        '<div class="o7-card-title"><span>🏟️ إدارة النادي والحماية</span><button class="o7-btn o7-btn-primary o7-btn-sm" data-action="sync-club" type="button">' + tr('refresh_club') + '</button></div>' +
        '<div class="o7-stat-row">' +
          '<div class="o7-stat"><div class="val">' + (rt.clubItems || []).length + '</div><div class="lbl">النادي</div></div>' +
          '<div class="o7-stat"><div class="val">' + (rt.storageItems || []).length + '</div><div class="lbl">SBC Storage</div></div>' +
          '<div class="o7-stat"><div class="val">' + (rt.activeEvoIds || []).length + '</div><div class="lbl">Evos محمية</div></div>' +
        '</div>' +
        '<div class="o7-grid-3">' +
          '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="lock-active-sq" type="button">🔒 التشكيلة</button>' +
          '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="lock-86-plus" type="button">🔒 كل +86</button>' +
          '<button class="o7-btn o7-btn-danger o7-btn-sm" data-action="unlock-all" type="button">🔓 فك الكل</button>' +
        '</div>' +
        '<div class="o7-toggle"><span>وضع Tap-to-Price الآمن على كروت النادي</span><input data-bind="showClubPrices" type="checkbox"' + (cfg.showClubPrices ? ' checked' : '') + '></div>' +
        '<input class="o7-input" id="o7-lock-search" data-live="lock-search" type="text" placeholder="' + escapeHtml(tr('lock_search_ph')) + '" value="' + escapeHtml(rt.lockSearchQuery || '') + '">' +
        '<div id="o7-lock-list-box" style="display:flex;flex-direction:column;gap:6px;">' + buildLockListHtml(rt.lockSearchQuery) + '</div>' +
      '</div>';
  }

  /* =========================================================
   * TAB 5: SETTINGS, OVERLAYS, BACKUP, LOGS & INSPECTOR
   * ========================================================= */
  function renderSettingsTab(body) {
    var cfg = Store.cfg;
    var remoteSelUrl = (Native && typeof Native.getRemoteSelectorsUrl === 'function') ? (Native.getRemoteSelectorsUrl() || '') : '';
    var logsHtml = (cfg.activityLog || []).slice(0, 20).map(function (a) {
      return '<div class="o7-list-item" style="flex-direction:column;align-items:stretch;gap:2px;">' +
        '<div class="o7-row"><b style="font-size:11.5px;">' + escapeHtml(a.title) + '</b><span class="o7-muted" style="font-size:10px;">' + escapeHtml(a.time || '') + '</span></div>' +
        '<div class="o7-muted" style="font-size:10.5px;">' + escapeHtml(a.detail || '') + '</div>' +
      '</div>';
    }).join('');

    body.innerHTML =
      noticeHtml() +
      '<div class="o7-card">' +
        '<div class="o7-card-title"><span>🎨 الواجهة والأدوات الأصلية</span></div>' +
        '<div class="o7-toggle"><span>دمج كارت SBC وتزيين التشكيلة ولوحة Home داخل EA</span><input data-bind="inPageOverlays" type="checkbox"' + (cfg.inPageOverlays !== false ? ' checked' : '') + '></div>' +
        '<div class="o7-grid-2">' +
          '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="enable-oled" type="button">🌙 OLED Saver</button>' +
          '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="enter-pip" type="button">📺 نافذة PiP</button>' +
        '</div>' +
        '<div class="o7-grid-2">' +
          '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="battery-exempt" type="button">🔋 استثناء البطارية</button>' +
          '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="run-digest-now" type="button">📰 ملخص السوق الآن</button>' +
        '</div>' +
      '</div>' +
      '<div class="o7-card">' +
        '<div class="o7-card-title"><span>🔬 التشخيص وRemote Config والنسخ الاحتياطي</span></div>' +
        '<div class="o7-grid-2">' +
          '<button class="o7-btn o7-btn-indigo o7-btn-sm" data-action="inspect-live" type="button">🔬 فحص الشاشة والشروط</button>' +
          '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="run-diag" type="button">🩺 فحص اتصال EA</button>' +
        '</div>' +
        '<div class="o7-grid-2">' +
          '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="export-json" type="button">📤 نسخ احتياطي JSON</button>' +
          '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="import-json" type="button">📥 استعادة JSON</button>' +
        '</div>' +
        '<label class="o7-label">رابط تحديث selectors.json عن بُعد (اختياري HTTPS)' +
          '<input class="o7-input" id="o7-remote-sel-url" type="url" placeholder="https://.../selectors.json" value="' + escapeHtml(remoteSelUrl) + '">' +
        '</label>' +
        '<div class="o7-grid-2">' +
          '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="save-remote-sel" type="button">حفظ رابط Selectors</button>' +
          '<button class="o7-btn o7-btn-danger o7-btn-sm" data-action="hard-reset" type="button">♻️ Hard Reset WebView</button>' +
        '</div>' +
      '</div>' +
      '<div class="o7-card">' +
        '<div class="o7-card-title"><span>📜 سجل آخر 50 عملية</span><button class="o7-btn o7-btn-danger o7-btn-sm" data-action="clear-log" type="button">مسح</button></div>' +
        (logsHtml || '<div class="o7-muted">لا توجد عمليات مسجلة بعد.</div>') +
      '</div>';
  }

  function renderBody() {
    var body = document.getElementById('o7fc-body');
    if (!body) return;
    var tab = Store.runtime.activeTab;
    if (tab === 'sbc') renderSbcTab(body);
    else if (tab === 'gallery') renderGalleryTab(body);
    else if (tab === 'market') renderMarketTab(body);
    else if (tab === 'club') renderClubTab(body);
    else renderSettingsTab(body);
    applyDomLocalization(body);
  }

  /* =========================================================
   * UNIFIED EVENT DELEGATION (100% Button Coverage — 0 Orphans!)
   * ========================================================= */
  async function handleSheetClick(ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest('[data-action]') : null;
    if (!btn) return;
    var act = btn.getAttribute('data-action');
    var cfg = Store.cfg;
    var rt = Store.runtime;

    if (act === 'close-modal') { closeModal(); return; }
    if (act === 'stop-all') { Runner.control('stopAll'); renderBody(); return; }
    if (act === 'toggle-lang') {
      cfg.lang = (cfg.lang === 'en') ? 'ar' : 'en';
      Store.saveState();
      document.documentElement.setAttribute('dir', cfg.lang === 'en' ? 'ltr' : 'rtl');
      document.documentElement.setAttribute('lang', cfg.lang);
      renderModal();
      refreshInPageDecorators();
      return;
    }
    if (act === 'switch-tab') {
      rt.activeTab = btn.getAttribute('data-tab') || 'sbc';
      renderModal();
      return;
    }
    if (act === 'sbc-subtab') {
      rt.sbcSubTab = btn.getAttribute('data-sub') || 'run';
      renderBody();
      return;
    }
    if (act === 'sync-all' || act === 'sync-club') {
      btn.disabled = true;
      try {
        await Api.fetchClubAndStorageUnified(true);
        await Api.fetchActiveSquadIds();
        Store.setNotice('ok', '✓ تم تحديث النادي (' + rt.clubItems.length + ') + Storage (' + rt.storageItems.length + ') + Evos (' + rt.activeEvoIds.length + ').');
      } catch (e) { Store.setNotice('err', e.message || 'تعذر تحديث النادي.'); }
      renderBody();
      return;
    }
    if (act === 'step-cfg') {
      var k = btn.getAttribute('data-key');
      var d = parseInt(btn.getAttribute('data-delta'), 10) || 0;
      if (k === 'maxRating') cfg.maxRating = Math.max(50, Math.min(99, (parseInt(cfg.maxRating, 10) || 84) + d));
      else if (k === 'maxRuns') cfg.maxRuns = Math.max(1, Math.min(90, (parseInt(cfg.maxRuns, 10) || 10) + d));
      Store.saveState();
      var valEl = document.getElementById('o7-val-' + k);
      if (valEl) valEl.textContent = String(cfg[k]);
      return;
    }
    if (act === 'start-loop') { closeModal(); Runner.startSbcLoop({}); return; }
    if (act === 'same-last') { closeModal(); Runner.runSameAsLastTime(); return; }
    if (act === 'dry-run') { closeModal(); Runner.startSbcLoop({ dryRunOnly: true }); return; }
    if (act === 'sweep-dupes') { closeModal(); Runner.startSbcLoop({ dupeOnly: true }); return; }
    if (act === 'recycle-unassigned') { closeModal(); Runner.startSbcLoop({ unassignedOnly: true }); return; }
    if (act === 'queue-set') { closeModal(); Runner.startSbcLoop({ segmentQueue: true }); return; }
    if (act === 'run-pick-now') { closeModal(); Runner.runPlayerPickHelper({ silentIfMissing: false }); return; }
    if (act === 'load-sets') {
      btn.disabled = true;
      try {
        var sets = await Api.fetchSbcSets();
        Store.setNotice('ok', '✓ تم تحميل ' + sets.length + ' مجموعة تحديات.');
      } catch (e) { Store.setNotice('err', e.message || 'تعذر تحميل التحديات.'); }
      renderBody();
      return;
    }
    if (act === 'pick-cheapest') {
      btn.disabled = true;
      try {
        var best = await Runner.autoPickBestChallenge();
        Store.setNotice('ok', '⭐ أرخص تحدي لناديك: ' + (best.ch.name || best.set.name) + ' (~' + best.solved.totalCost.toLocaleString() + ' كوين).');
      } catch (e) { Store.setNotice('warn', e.message || 'تعذر البحث.'); }
      renderBody();
      return;
    }
    if (act === 'save-tpl') {
      var name = prompt('اسم القالب الجديد:', 'قالب ' + cfg.minRating + '–' + cfg.maxRating);
      if (name !== null) {
        Api.saveUserTemplate(name, {
          minRating: cfg.minRating,
          maxRating: cfg.maxRating,
          pullPriority: cfg.pullPriority,
          allowTradeable: cfg.allowTradeable,
          pointsMode: cfg.pointsMode
        });
        Store.setNotice('ok', '✓ تم حفظ القالب بنجاح.');
        renderBody();
      }
      return;
    }
    if (act === 'run-tpl') {
      var tplId = btn.getAttribute('data-tpl-id');
      closeModal();
      Runner.runUserTemplate(tplId);
      return;
    }
    if (act === 'del-tpl') {
      Api.deleteUserTemplate(btn.getAttribute('data-tpl-id'));
      renderBody();
      return;
    }
    if (act === 'apply-preset') {
      var pKey = btn.getAttribute('data-preset');
      var pr = Store.PRESETS[pKey];
      if (pr) {
        cfg.activePreset = pKey;
        cfg.maxRating = pr.maxRating;
        cfg.maxRuns = pr.maxRuns;
        cfg.pullPriority = pr.pullPriority;
        cfg.autoOpenPacks = pr.autoOpenPacks;
        // Event Shield is NEVER modified by presets!
        Store.saveState();
        Store.setNotice('ok', '✓ تم تفعيل وضع: ' + pr.label + ' (درع الأحداث محمي).');
        renderBody();
      }
      return;
    }
    if (act === 'scan-gallery') {
      btn.disabled = true;
      await Api.scanGalleryFromClub();
      renderBody();
      return;
    }
    if (act === 'gal-filter') {
      rt.galleryFilter = btn.getAttribute('data-filter') || 'all';
      renderBody();
      return;
    }
    if (act === 'grade-set') {
      var sk = btn.getAttribute('data-set-key');
      var gr = btn.getAttribute('data-grade');
      cfg.gradedSets[sk] = (cfg.gradedSets[sk] === gr) ? null : gr;
      Store.saveState();
      renderBody();
      return;
    }
    if (act === 'open-price-player') {
      Api.openInAppPriceViewer(btn.getAttribute('data-name') || '', 'futbin');
      return;
    }
    if (act === 'save-remote-prices') {
      var uEl = document.getElementById('o7-remote-prices-url');
      var uVal = uEl ? uEl.value.trim() : '';
      cfg.remotePricesUrl = uVal;
      Store.saveState();
      if (Native && typeof Native.setRemotePricesUrl === 'function') {
        try { Native.setRemotePricesUrl(uVal); } catch (e) {}
      }
      Store.setNotice('ok', uVal ? '✓ تم حفظ رابط الأسعار وجاري التحديث من Kotlin...' : '✓ تم مسح رابط الأسعار الخارجي.');
      renderBody();
      return;
    }
    if (act === 'refresh-remote-prices') {
      if (Native && typeof Native.refreshRemotePrices === 'function') {
        try { Native.refreshRemotePrices(); Store.setNotice('ok', '🔄 جاري تحديث كاش الأسعار الخارجي...'); } catch (e) {}
      } else {
        Store.setNotice('warn', 'أضف رابط HTTPS JSON للأسعار أولاً.');
      }
      renderBody();
      return;
    }
    if (act === 'search-futbin' || act === 'search-futgg') {
      var qEl = document.getElementById('o7-quick-price-q');
      var qVal = qEl ? qEl.value.trim() : '';
      Api.openInAppPriceViewer(qVal || 'Mbappe', act === 'search-futgg' ? 'futgg' : 'futbin');
      return;
    }
    if (act === 'scan-fodder') {
      btn.disabled = true;
      await Api.runLiveMarketScan();
      renderBody();
      return;
    }
    if (act === 'auto-relist') {
      btn.disabled = true;
      await Api.relistExpiredTransferList();
      renderBody();
      return;
    }
    if (act === 'add-alert') {
      var rIn = document.getElementById('o7-al-r');
      var pIn = document.getElementById('o7-al-p');
      var rv = parseInt(rIn && rIn.value, 10) || 84;
      var pv = parseInt(pIn && pIn.value, 10) || 1800;
      Store.watchlist.push({ rating: rv, targetBin: pv });
      Store.saveWatchlist();
      Store.setNotice('ok', '🔔 تم تسجيل تنبيه فودر OVR ' + rv + ' ≤ ' + pv.toLocaleString() + ' كوين.');
      renderBody();
      return;
    }
    if (act === 'del-alert') {
      var aIdx = parseInt(btn.getAttribute('data-idx'), 10);
      if (!isNaN(aIdx)) { Store.watchlist.splice(aIdx, 1); Store.saveWatchlist(); }
      renderBody();
      return;
    }
    if (act === 'apply-plan') {
      var pIdx = parseInt(btn.getAttribute('data-idx'), 10);
      var plan = S.READY_MARKET_PLANS[pIdx];
      if (plan) {
        Api.applyMarketFilterPrice(plan.maxBuy || 1500, plan.title);
        renderBody();
      }
      return;
    }
    if (act === 'toggle-lock') {
      var lid = String(btn.getAttribute('data-id') || '');
      var idx = cfg.lockedIds.indexOf(lid);
      if (idx === -1) cfg.lockedIds.push(lid);
      else cfg.lockedIds.splice(idx, 1);
      Store.saveState();
      renderLockListOnly();
      return;
    }
    if (act === 'lock-active-sq') {
      var sqIds = await Api.fetchActiveSquadIds();
      sqIds.forEach(function (id) { if (cfg.lockedIds.indexOf(String(id)) === -1) cfg.lockedIds.push(String(id)); });
      Store.saveState();
      Store.setNotice('ok', '🔒 تم قفل ' + sqIds.length + ' لاعب من التشكيلة النشطة.');
      renderBody();
      return;
    }
    if (act === 'lock-86-plus') {
      var pool = Api.buildDeduplicatedPool(false);
      var added = 0;
      pool.forEach(function (it) {
        if (S.getItemRating(it) >= 86) {
          var id = S.getItemId(it);
          if (id && cfg.lockedIds.indexOf(id) === -1) { cfg.lockedIds.push(id); added++; }
        }
      });
      Store.saveState();
      Store.setNotice('ok', '🔒 تم قفل ' + added + ' لاعب (+86).');
      renderLockListOnly();
      return;
    }
    if (act === 'unlock-all') {
      cfg.lockedIds = [];
      Store.saveState();
      Store.setNotice('ok', '🔓 تم فك القفل عن جميع اللاعبين.');
      renderLockListOnly();
      return;
    }
    if (act === 'enable-oled') {
      closeModal();
      if (Native && typeof Native.setOledSaver === 'function') { try { Native.setOledSaver(true); } catch (e) {} }
      return;
    }
    if (act === 'enter-pip') {
      closeModal();
      if (Native && typeof Native.enterPipMode === 'function') { try { Native.enterPipMode(); } catch (e) {} }
      return;
    }
    if (act === 'battery-exempt') {
      if (Native && typeof Native.requestBatteryExemption === 'function') { try { Native.requestBatteryExemption(); } catch (e) {} }
      return;
    }
    if (act === 'run-digest-now') {
      if (Native && typeof Native.runDailyDigestNow === 'function') {
        try { Native.runDailyDigestNow(); Store.setNotice('ok', '📰 تم إرسال ملخص السوق اليومي في الإشعارات.'); } catch (e) {}
      }
      renderBody();
      return;
    }
    if (act === 'inspect-live') {
      Api.inspectLiveScreen();
      renderBody();
      return;
    }
    if (act === 'run-diag') {
      Api.runEaDiagnostics();
      renderBody();
      return;
    }
    if (act === 'export-json') {
      var dump = Store.exportConfigJson();
      var okCp = (Native && typeof Native.copyToClipboard === 'function') ? Native.copyToClipboard('O7FC Backup', dump) : false;
      Store.setNotice('ok', okCp ? '📤 تم نسخ النسخة الاحتياطية JSON للحافظة ✓' : 'تم تجهيز النسخة الاحتياطية.');
      renderBody();
      return;
    }
    if (act === 'import-json') {
      var raw = prompt('الصق نص النسخة الاحتياطية JSON هنا:');
      if (raw) {
        try {
          Store.importConfigJson(raw);
          Store.setNotice('ok', '📥 تمت استعادة الإعدادات والقفل بنجاح ✓');
          renderModal();
        } catch (e) { Store.setNotice('err', 'نص JSON غير صالح.'); renderBody(); }
      }
      return;
    }
    if (act === 'save-remote-sel') {
      var sEl = document.getElementById('o7-remote-sel-url');
      var sVal = sEl ? sEl.value.trim() : '';
      if (Native && typeof Native.setRemoteSelectorsUrl === 'function') {
        try { Native.setRemoteSelectorsUrl(sVal); } catch (e) {}
      }
      Store.setNotice('ok', '✓ تم حفظ رابط Selectors (سيُفعّل عند إعادة فتح التطبيق).');
      renderBody();
      return;
    }
    if (act === 'hard-reset') {
      if (Native && typeof Native.hardResetWebView === 'function') { try { Native.hardResetWebView(); } catch (e) {} }
      return;
    }
    if (act === 'clear-log') {
      cfg.activityLog = [];
      Store.saveState();
      renderBody();
      return;
    }
  }

  function handleSheetChange(ev) {
    var el = ev.target;
    if (!el || !el.getAttribute) return;
    var key = el.getAttribute('data-bind');
    if (!key) return;
    var cfg = Store.cfg;
    var rt = Store.runtime;

    if (key === 'selectedSetId') {
      rt.selectedSetId = el.value;
      var s = rt.sbcSets.find(function (x) { return String(x.id) === String(el.value); });
      if (s) Api.loadChallengesForSet(s).then(function () { renderBody(); });
      return;
    }
    if (key === 'selectedChallengeId') {
      rt.selectedChallengeId = el.value;
      return;
    }

    if (el.type === 'checkbox') {
      cfg[key] = el.checked;
    } else if (el.type === 'number') {
      cfg[key] = Math.max(0, parseInt(el.value, 10) || 0);
    } else {
      cfg[key] = el.value;
    }
    Store.saveState();

    if (key === 'blockEventCards' || key === 'hourlySubmitLimit' || key === 'dailySubmitLimit') {
      renderModal();
      refreshInPageDecorators();
    } else if (key === 'inPageOverlays') {
      refreshInPageDecorators();
    }
  }

  /* Partial-Update Input Handler — NEVER calls renderBody() so mobile keyboard NEVER closes! */
  function handleSheetInput(ev) {
    var el = ev.target;
    if (!el || !el.getAttribute) return;
    var live = el.getAttribute('data-live');
    if (live === 'lock-search') {
      Store.runtime.lockSearchQuery = el.value || '';
      renderLockListOnly();
    } else if (live === 'tax-calc') {
      updateTaxOutput();
    } else if (live === 'buy-vs-craft') {
      updateBuyVsCraftOutput();
    }
  }

  /* =========================================================
   * SPA-SAFE ANDROID BACK HANDLER (Zero WebView Reload!)
   * ========================================================= */
  function handleBack() {
    var prevOverlay = document.querySelector('.o7-preview-overlay');
    if (prevOverlay) {
      var cancelBtn = prevOverlay.querySelector('#o7-prev-cancel, #o7-pick-cancel, #o7-fix-cancel');
      if (cancelBtn) cancelBtn.click();
      else prevOverlay.remove();
      return 'handled';
    }
    if (Store.runtime.modalOpen) {
      closeModal();
      return 'handled';
    }
    var eaDlgCancel = document.querySelector('.ea-dialog-view .btn-standard:not(.call-to-action), .ut-dialog-view .btn-standard:not(.call-to-action)');
    if (eaDlgCancel && eaDlgCancel.offsetParent !== null && !eaDlgCancel.disabled) {
      Api.triggerEaTap(eaDlgCancel);
      return 'handled';
    }
    var backBtns = document.querySelectorAll('.ut-navigation-bar-view .ut-navigation-button-control, button.ut-navigation-button-control');
    for (var i = backBtns.length - 1; i >= 0; i--) {
      var b = backBtns[i];
      if (b && b.offsetParent !== null && !b.disabled && !b.classList.contains('hidden')) {
        Api.triggerEaTap(b);
        return 'handled';
      }
    }
    try {
      if (typeof window.getAppMain === 'function') {
        var rootVc = window.getAppMain().getRootViewController();
        var visited = new Set();
        var popped = false;
        function findAndPop(node, depth) {
          if (!node || typeof node !== 'object' || depth > 6 || visited.has(node) || popped) return;
          visited.add(node);
          var cname = (node.constructor && node.constructor.name) ? String(node.constructor.name) : '';
          if (/NavigationController/i.test(cname)) {
            var stack = node._viewControllers || node.viewControllers || [];
            if (Array.isArray(stack) && stack.length > 1 && typeof node.popViewController === 'function') {
              node.popViewController();
              popped = true;
              return;
            }
          }
          var nexts = [];
          try { if (typeof node.getCurrentViewController === 'function') nexts.push(node.getCurrentViewController()); } catch (e) {}
          try { if (typeof node.getCurrentController === 'function') nexts.push(node.getCurrentController()); } catch (e) {}
          nexts.push(node._navigationController, node._currentController);
          for (var j = 0; j < nexts.length; j++) findAndPop(nexts[j], depth + 1);
        }
        findAndPop(rootVc, 0);
        if (popped) return 'handled';
      }
    } catch (e) {}
    return 'root';
  }

  root.O7FCUi = {
    openModal: openModal,
    closeModal: closeModal,
    renderModal: renderModal,
    renderBody: renderBody,
    updateRunnerUI: updateRunnerUI,
    refreshInPageDecorators: refreshInPageDecorators
  };

  root.O7FC = {
    version: Store.VERSION,
    open: openModal,
    close: closeModal,
    isOpen: function () { return Store.runtime.modalOpen; },
    handleBack: handleBack,
    control: Runner.control
  };

  function boot() {
    if (!document.body) { setTimeout(boot, 250); return; }
    document.documentElement.setAttribute('dir', Store.cfg.lang === 'en' ? 'ltr' : 'rtl');
    document.documentElement.setAttribute('lang', Store.cfg.lang);
    injectShell();
    refreshInPageDecorators();
    applyDomLocalization(document.body);
    if (typeof MutationObserver !== 'undefined') {
      var langObserver = new MutationObserver(function () {
        if (Store.cfg.lang === 'en') applyDomLocalization(document.body);
      });
      langObserver.observe(document.body, { childList: true, characterData: true, subtree: true });
    }
    setInterval(function () {
      Api.syncCoins();
      updateRunnerUI();
      refreshInPageDecorators();
      if (Store.cfg.showClubPrices && Api.hasEAServices()) {
        Api.scanClubCardsForPrices();
      }
    }, 1500);
  }
  boot();
})(typeof window !== 'undefined' ? window : globalThis);
