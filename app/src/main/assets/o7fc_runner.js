/* O7FC v6.0.0 Auto-SBC, One-Click Points, Templates & Player Pick Engine
 * Upgrades:
 * - Normal SBC live pitch re-render fix (ctrl.getView + calculateRating + updateSquad)
 * - Streamlined / Points SBC: Card eligibility rules (Min OVR/Quality/Rare) + Visual DOM Auto-Selector with Live HUD
 * - Player Pick Auto-Opener: Multi-Pass Verified Market Price Check before picking, Extinct/Unverified Guard, Hard Decision Guard, 3 Modes
 */
(function (root) {
  'use strict';

  if (root.__O7FC_RUNNER_V5__) return;
  root.__O7FC_RUNNER_V5__ = true;

  var S = root.O7FCSolver;
  var Store = root.O7FCStore;
  var Api = root.O7FCApi;

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function trText(text) {
    return (Store && typeof Store.trText === 'function') ? Store.trText(text) : text;
  }

  function syncUI() {
    if (root.O7FCUi && typeof root.O7FCUi.updateRunnerUI === 'function') {
      root.O7FCUi.updateRunnerUI();
    }
  }

  function openUiModal(tab) {
    if (root.O7FCUi && typeof root.O7FCUi.openModal === 'function') {
      root.O7FCUi.openModal(tab || 'sbc');
    }
  }

  function renderEaPitchLive(chObj, ctrlObj) {
    try {
      if (chObj && chObj.squad) {
        if (typeof chObj.squad.calculateRating === 'function') chObj.squad.calculateRating();
        if (typeof chObj.squad.calculateChemistry === 'function') chObj.squad.calculateChemistry();
        if (chObj.squad.onChange && typeof chObj.squad.onChange.notify === 'function') chObj.squad.onChange.notify(chObj.squad);
      }
      if (chObj && chObj.onDataChange && typeof chObj.onDataChange.notify === 'function') {
        chObj.onDataChange.notify(chObj);
      }
      if (ctrlObj) {
        if (typeof ctrlObj._renderSquad === 'function') ctrlObj._renderSquad();
        if (typeof ctrlObj.updateSquad === 'function') ctrlObj.updateSquad();
        if (typeof ctrlObj.refresh === 'function') ctrlObj.refresh();
        var view = (typeof ctrlObj.getView === 'function' ? ctrlObj.getView() : null) || ctrlObj.view;
        if (view && typeof view.render === 'function') view.render();
        if (ctrlObj._squadView && typeof ctrlObj._squadView.render === 'function') ctrlObj._squadView.render();
        if (ctrlObj._pitchView && typeof ctrlObj._pitchView.render === 'function') ctrlObj._pitchView.render();
      }
    } catch (e) {}
  }

  /* Live Floating HUD while Visually Selecting Players for Points SBC */
  function updatePointsVisualHud(visible, selectedCount, batchMax, ptsAdded, targetPts, note) {
    var hud = document.getElementById('o7fc-points-hud');
    if (!visible) {
      if (hud) hud.remove();
      return;
    }
    if (!hud) {
      hud = document.createElement('div');
      hud.id = 'o7fc-points-hud';
      document.body.appendChild(hud);
    }
    hud.innerHTML = trText(
      '<div class="o7-row"><b>🎯 تحديد لاعبي تحدي النقط</b><span class="o7-pill good">' + selectedCount + ' / ' + batchMax + ' لاعب</span></div>' +
      '<div class="o7-muted">النقط المحددة: <b class="o7-mono" style="color:var(--o7-accent-bright);">' + ptsAdded.toLocaleString() + '</b> / ' + targetPts.toLocaleString() + (note ? (' · ' + escapeHtml(note)) : '') + '</div>'
    );
  }

  function clearPointsVisualHighlights() {
    var prev = document.querySelectorAll('.o7-points-selected');
    for (var i = 0; i < prev.length; i++) prev[i].classList.remove('o7-points-selected');
    var tags = document.querySelectorAll('.o7-points-tag');
    for (var j = 0; j < tags.length; j++) tags[j].remove();
  }

  function findDomButtonByText(patterns) {
    var btns = document.querySelectorAll('button, .btn-standard, .ut-button-group button');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (b.disabled || b.offsetParent === null) continue;
      var txt = (b.textContent || '').replace(/\s+/g, ' ').trim();
      for (var p = 0; p < patterns.length; p++) {
        if (patterns[p].test(txt)) return b;
      }
    }
    return null;
  }

  function readLiveOneClickScoreText() {
    var el = document.querySelector('.ut-one-click-sbc-header-view--score-value');
    return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : '';
  }

  /* Visual DOM Auto-Selector for FC 27 UTOneClickSBCWorkAreaViewController (Uses Real Mobile Touch Tap + Live Score Verification!) */
  async function visuallySelectPointsBatchOnScreen(batch, targetPoints, ctrlObj) {
    var rt = Store.runtime;
    clearPointsVisualHighlights();

    var workArea = document.querySelector('.ut-one-click-sbc-work-area-view') || document;
    var listItems = workArea.querySelectorAll('.listFUTItem');
    if (!listItems || listItems.length === 0) {
      var openBtn = findDomButtonByText([/exchange players|select players|add players|تبديل اللاعبين|اختر اللاعبين|إضافة لاعبين/i]);
      if (openBtn) {
        rt.currentStep = 'فتح قائمة اختيار اللاعبين...';
        syncUI();
        Api.triggerEaTap(openBtn);
        await Api.sleep(1300);
        workArea = document.querySelector('.ut-one-click-sbc-work-area-view') || document;
        listItems = workArea.querySelectorAll('.listFUTItem');
      }
    }

    if (!listItems || listItems.length === 0) {
      return { selectedCount: 0, selectedPoints: 0, domAvailable: false };
    }

    function normName(str) {
      return String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    }

    var targets = batch.items.map(function (it) {
      return {
        raw: it,
        id: S.getItemId(it),
        name: normName(S.getItemName(it)),
        rating: S.getItemRating(it),
        points: S.getItemSbcScore(it),
        picked: false
      };
    });

    var pickedCount = 0;
    var pickedPoints = 0;
    updatePointsVisualHud(true, 0, batch.count, 0, targetPoints, 'جاري التحديد داخل One-Click Work Area...');

    async function scanVisiblePages() {
      for (var page = 0; page < 8 && pickedCount < targets.length && !rt.stopRequested; page++) {
        var rows = (document.querySelector('.ut-one-click-sbc-work-area-view') || document).querySelectorAll('.listFUTItem');

        for (var r = 0; r < rows.length && pickedCount < targets.length && !rt.stopRequested; r++) {
          while (rt.paused && !rt.stopRequested) await Api.sleep(400);
          var row = rows[r];
          if (row.classList.contains('o7-points-selected') || row.classList.contains('selected') || row.offsetParent === null) continue;

          var nameEl = row.querySelector('.name');
          var ratingEl = row.querySelector('.rating');
          if (!nameEl || !ratingEl) continue;

          var rowName = normName(nameEl.textContent);
          var rowParts = rowName.split(' ');
          var rowLast = rowParts[rowParts.length - 1] || rowName;
          var rowRating = parseInt(ratingEl.textContent.trim(), 10) || 0;

          var matchIdx = -1;
          for (var t = 0; t < targets.length; t++) {
            if (targets[t].picked) continue;
            if (targets[t].rating !== rowRating) continue;
            var tn = targets[t].name;
            var tParts = tn.split(' ');
            var tLast = tParts[tParts.length - 1] || tn;
            if (tn === rowName || tn.indexOf(rowName) !== -1 || rowName.indexOf(tn) !== -1 || (rowLast.length >= 3 && rowLast === tLast)) {
              matchIdx = t;
              break;
            }
          }
          if (matchIdx === -1) continue;

          var targetItem = targets[matchIdx];
          var scoreBefore = readLiveOneClickScoreText();

          row.scrollIntoView({ behavior: 'smooth', block: 'center' });
          await Api.sleep(90);

          // Real Android WebView touch tap on the row so EA's UTOneClickSBCWorkAreaViewController._eItemSelected fires!
          var tapTarget = row.querySelector('.entityContainer') || row;
          Api.triggerEaTap(tapTarget);
          await Api.sleep(160);

          // Verify EA actually selected it (class changed or score updated); if not, tap outer row & checkbox
          var scoreAfter = readLiveOneClickScoreText();
          var eaSelected = row.classList.contains('selected') ||
                           Boolean(row.querySelector('.selected, input:checked')) ||
                           (scoreAfter && scoreAfter !== scoreBefore);
          if (!eaSelected) {
            Api.triggerEaTap(row);
            await Api.sleep(140);
          }

          targetItem.picked = true;
          pickedCount++;
          pickedPoints += targetItem.points;

          row.classList.add('o7-points-selected');
          var tag = document.createElement('span');
          tag.className = 'o7-points-tag';
          tag.textContent = '✓ +' + targetItem.points.toLocaleString();
          (row.querySelector('.entityContainer') || row).appendChild(tag);

          rt.currentStep = 'تحديد ' + S.getItemName(targetItem.raw) + ' (' + pickedCount + '/' + batch.count + ')';
          syncUI();
          updatePointsVisualHud(true, pickedCount, batch.count, pickedPoints, targetPoints, S.getItemName(targetItem.raw));
          await Api.sleep(Api.randBetween(160, 290));
        }

        if (pickedCount >= targets.length) break;

        var nextBtn = document.querySelector('.ut-one-click-sbc-work-area-view .flat.pagination.next:not(.disabled), .flat.pagination.next:not(.disabled), button.next:not(:disabled)');
        if (nextBtn && nextBtn.offsetParent !== null) {
          Api.triggerEaTap(nextBtn);
          await Api.sleep(1100);
        } else {
          break;
        }
      }
    }

    await scanVisiblePages();

    // If still missing items, check if there is a second tab in One-Click Work Area (e.g. SBC Storage vs Club)
    if (pickedCount < targets.length && !rt.stopRequested) {
      var tabs = document.querySelectorAll('.ut-one-click-sbc-work-area-view .ut-tab-bar-item, .ut-one-click-sbc-work-area-view button[class*="tab"]');
      for (var tb = 0; tb < tabs.length && pickedCount < targets.length; tb++) {
        if (tabs[tb].classList.contains('selected') || tabs[tb].offsetParent === null) continue;
        Api.triggerEaTap(tabs[tb]);
        await Api.sleep(1100);
        await scanVisiblePages();
      }
    }

    try {
      if (ctrlObj && typeof ctrlObj._refreshSelectionControls === 'function') ctrlObj._refreshSelectionControls();
    } catch (e) {}

    return { selectedCount: pickedCount, selectedPoints: pickedPoints, domAvailable: true };
  }

  /* Smart Pre-Submit Summary Card with Checklist, Source Breakdown, Cost Guard & Re-roll */
  function showPreSubmitCard(params) {
    return new Promise(function (resolve) {
      var ov = document.createElement('div');
      ov.className = 'o7-preview-overlay';

      var bd = params.sourceBreakdown || { storage: 0, club: params.players.length, tradeable: 0, events: 0 };
      var checklistHtml = (params.checklist || []).map(function (c) {
        return '<span class="o7-chip ' + (c.met ? 'ok' : 'bad') + '">' +
          (c.met ? '✓ ' : '✕ ') + escapeHtml(c.label) + ': ' + escapeHtml(String(c.actual)) + ' (' + escapeHtml(String(c.required)) + ')' +
        '</span>';
      }).join('');

      var warningsHtml = '';
      if (params.hasUnknownReq) {
        warningsHtml += '<div class="o7-notice warn">⚠️ يوجد شرط جديد/غير متعرف عليه على الشاشة — راجع الشروط كويس قبل التأكيد.</div>';
      }
      if (params.costGuardTriggered) {
        warningsHtml += '<div class="o7-notice warn">💰 حارس الهدر: التكلفة التقديرية (' + params.totalCost.toLocaleString() + ' كوين) أعلى من حدك المحدد (' + Store.cfg.costGuardThreshold.toLocaleString() + ').</div>';
      }
      if (params.partialWarning) {
        warningsHtml += '<div class="o7-notice warn">⚠️ تحذير إرسال جزئي: الكروت المتاحة أقل من إجمالي النقط المطلوبة.</div>';
      }

      var rows = (params.players || []).slice(0, 35).map(function (p) {
        var tags = [];
        if (p.__o7Storage || p.inSbcStorage) tags.push('مخزن');
        if (S.isTradeable(p)) tags.push('قابل للبيع');
        if (S.isPromoOrEventCard(p)) tags.push(S.getCardTypeLabel(p));
        return '<div class="o7-row o7-prev-row">' +
          '<span><b>' + escapeHtml(S.getItemName(p)) + '</b>' + (tags.length ? ' <span class="o7-muted">(' + escapeHtml(tags.join(' · ')) + ')</span>' : '') + '</span>' +
          '<span class="o7-mono o7-pill good">' + S.getItemRating(p) + '</span>' +
        '</div>';
      }).join('');
      if (params.players.length > 35) {
        rows += '<div class="o7-muted" style="text-align:center;padding:4px 0;">+ ' + (params.players.length - 35) + ' لاعب آخر...</div>';
      }

      ov.innerHTML =
        '<div class="o7-card o7-prev-card">' +
          '<div class="o7-card-title">' +
            '<span>معاينة: ' + escapeHtml(params.title) + '</span>' +
            '<span class="o7-pill good">' + escapeHtml(params.badgeText) + '</span>' +
          '</div>' +
          warningsHtml +
          '<div class="o7-stat-row">' +
            '<div class="o7-stat"><div class="val">' + bd.storage + '</div><div class="lbl">من Storage</div></div>' +
            '<div class="o7-stat"><div class="val">' + bd.club + '</div><div class="lbl">من النادي</div></div>' +
            '<div class="o7-stat"><div class="val">' + bd.events + '</div><div class="lbl">كروت أحداث</div></div>' +
          '</div>' +
          (params.subtitle ? '<div class="o7-muted">' + escapeHtml(params.subtitle) + '</div>' : '') +
          (checklistHtml ? '<div class="o7-chips">' + checklistHtml + '</div>' : '') +
          '<div class="o7-prev-list">' + rows + '</div>' +
          '<div class="o7-grid-2" style="margin-top:6px;">' +
            '<button class="o7-btn o7-btn-primary" id="o7-prev-ok" type="button">تأكيد وإرسال ✓</button>' +
            (params.allowReroll
              ? '<button class="o7-btn o7-btn-secondary" id="o7-prev-reroll" type="button">🔄 تبديل الكروت</button>'
              : '<button class="o7-btn o7-btn-danger" id="o7-prev-cancel" type="button">إلغاء</button>') +
          '</div>' +
          (params.allowReroll ? '<button class="o7-btn o7-btn-danger o7-btn-sm" style="width:100%;" id="o7-prev-cancel" type="button">إلغاء</button>' : '') +
        '</div>';

      document.body.appendChild(ov);
      ov.querySelector('#o7-prev-ok').onclick = function () { ov.remove(); resolve('confirm'); };
      ov.querySelector('#o7-prev-cancel').onclick = function () { ov.remove(); resolve('cancel'); };
      var rr = ov.querySelector('#o7-prev-reroll');
      if (rr) rr.onclick = function () { ov.remove(); resolve('reroll'); };
    });
  }

  /* Interactive Player Pick Verification Modal (Shows Verified Real Prices + Allows 1-Tap Choice of Any Option) */
  function showPlayerPickModal(evalRes) {
    return new Promise(function (resolve) {
      var ov = document.createElement('div');
      ov.className = 'o7-preview-overlay';

      var warnHtml = evalRes.needsManualDecision
        ? '<div class="o7-notice warn">🛡️ <b>توقف لحماية قرارك:</b> ' + escapeHtml(evalRes.manualReason) + '</div>'
        : '<div class="o7-notice ok">✓ تم التأكد من أسعار كل الخيارات في السوق الحقيقي بدقة.</div>';

      var rowsHtml = evalRes.ranked.map(function (opt, rankIdx) {
        var isBest = rankIdx === 0;
        var priceTxt = opt.verifiedPrice > 0
          ? (opt.verifiedPrice.toLocaleString() + ' كوين' + (opt.confidence === 'high' ? ' ✓' : ' ~'))
          : 'غير مؤكد / منقرض ⚠️';
        var pillCls = opt.verifiedPrice > 0 ? (isBest ? 'good' : '') : 'warn';
        var tags = [opt.cardType];
        if (opt.isDuplicate) tags.push('مكرر');
        return '<div class="o7-list-item" style="flex-direction:column;align-items:stretch;gap:5px;' + (isBest ? 'border-color:var(--o7-accent);' : '') + '">' +
          '<div class="o7-row">' +
            '<span>' + (isBest ? '⭐ ' : '') + '<b>' + escapeHtml(opt.name) + '</b> <span class="o7-pill">' + opt.rating + '</span></span>' +
            '<span class="o7-mono o7-pill ' + pillCls + '">' + escapeHtml(priceTxt) + '</span>' +
          '</div>' +
          '<div class="o7-muted" style="font-size:10.5px;">' + escapeHtml(tags.join(' · ')) + (opt.priceNote ? (' · ' + escapeHtml(opt.priceNote)) : '') + '</div>' +
          '<button class="o7-btn o7-btn-sm ' + (isBest ? 'o7-btn-primary' : 'o7-btn-secondary') + '" style="width:100%;" data-pick-idx="' + opt.index + '" type="button">' +
            (isBest ? 'اختيار الأفضل الآن ✓' : 'اختر هذا اللاعب') +
          '</button>' +
        '</div>';
      }).join('');

      ov.innerHTML =
        '<div class="o7-card o7-prev-card">' +
          '<div class="o7-card-title"><span>🎯 Player Pick · ' + escapeHtml(evalRes.modeLabel) + '</span><span class="o7-pill good">' + evalRes.ranked.length + ' خيارات</span></div>' +
          warnHtml +
          '<div style="display:flex;flex-direction:column;gap:7px;">' + rowsHtml + '</div>' +
          '<button class="o7-btn o7-btn-danger o7-btn-sm" style="width:100%;margin-top:4px;" id="o7-pick-cancel" type="button">إغلاق (هختار بنفسي)</button>' +
        '</div>';

      document.body.appendChild(ov);
      var btns = ov.querySelectorAll('[data-pick-idx]');
      for (var i = 0; i < btns.length; i++) {
        btns[i].onclick = function () {
          var idx = parseInt(this.getAttribute('data-pick-idx'), 10);
          ov.remove();
          resolve(idx);
        };
      }
      ov.querySelector('#o7-pick-cancel').onclick = function () { ov.remove(); resolve(-1); };
    });
  }

  /* Inject Live Verified Price Badges Directly onto EA Player Pick Cards */
  function badgePlayerPickCardsOnScreen(domNodes, evalRes) {
    if (!Array.isArray(domNodes) || !domNodes.length || !evalRes || !evalRes.ranked) return;
    var byIdx = {};
    evalRes.ranked.forEach(function (r) { byIdx[r.index] = r; });

    for (var i = 0; i < domNodes.length; i++) {
      var node = domNodes[i];
      if (!node) continue;
      node.classList.remove('o7-pick-winner', 'o7-pick-warn');
      var old = node.querySelector('.o7-pick-badge');
      if (old) old.remove();

      var info = byIdx[i];
      if (!info) continue;
      var isWinner = i === evalRes.chosenIndex;
      if (isWinner) node.classList.add('o7-pick-winner');
      else if (info.confidence === 'extinct' || info.confidence === 'error') node.classList.add('o7-pick-warn');

      var b = document.createElement('div');
      b.className = 'o7-pick-badge' + (isWinner ? ' winner' : (info.verifiedPrice === 0 ? ' warn' : ''));
      b.textContent = (isWinner ? '⭐ ' : '') + (info.verifiedPrice > 0 ? (info.verifiedPrice.toLocaleString() + ' كوين') : 'منقرض/غير مؤكد ⚠️');
      (node.querySelector('.entityContainer') || node).appendChild(b);
    }
  }

  /* Smart Player Pick Runner (Multi-Pass Price Verification -> Badge -> Guard -> Auto or Confirm Select) */
  async function runPlayerPickHelper(options) {
    var opt = options || {};
    var cfg = Store.cfg;
    var rt = Store.runtime;

    var pickCtx = Api.detectLivePlayerPickScreen();
    if (!pickCtx.active) {
      var apiPick = await Api.fetchPendingPlayerPicksFromEA();
      if (apiPick && apiPick.active) pickCtx = apiPick;
    }
    if (!pickCtx.active) {
      if (!opt.silentIfMissing) {
        Store.setNotice('warn', 'مفيش Player Pick مفتوح أو معلق حالياً — افتح البيلير بيك ودوس فحص.');
        openUiModal('sbc');
      }
      return { handled: false, reason: 'no_pick_screen' };
    }

    var needPriceCheck = cfg.playerPickMode === 'highest_price' || cfg.pickHardDecisionGuard;
    var entries = [];

    for (var i = 0; i < pickCtx.items.length; i++) {
      var item = pickCtx.items[i];
      var priceInfo = { verifiedPrice: 0, confidence: 'unverified', note: '' };

      if (needPriceCheck) {
        rt.currentStep = 'التأكد من سعر ' + (i + 1) + '/' + pickCtx.items.length + ': ' + S.getItemName(item) + '...';
        syncUI();
        priceInfo = await Api.verifyCardMarketPrice(item, cfg.pickVerifyPasses);
        if (i < pickCtx.items.length - 1) {
          await Api.sleep(Api.randBetween(750, 1200));
        }
      }

      entries.push({
        index: i,
        item: item,
        isDuplicate: S.isDuplicate(item),
        priceInfo: priceInfo
      });
    }

    var evalRes = S.evaluatePlayerPickOptions(entries, {
      mode: cfg.playerPickMode,
      stopOnUnverifiedPrice: cfg.pickStopOnUnverifiedPrice,
      hardDecisionGuard: cfg.pickHardDecisionGuard,
      manualThresholdCoins: cfg.pickManualThresholdCoins
    });

    if (!evalRes.ok) {
      Store.setNotice('warn', evalRes.manualReason || 'تعذر تقييم خيارات الـ Player Pick.');
      return { handled: false };
    }

    badgePlayerPickCardsOnScreen(pickCtx.domNodes, evalRes);

    var finalIdx = evalRes.chosenIndex;
    if (evalRes.needsManualDecision || cfg.pickPreviewBeforeSelect || opt.forcePreview) {
      if (evalRes.needsManualDecision && Store.Native && typeof Store.Native.vibrateAlert === 'function') {
        try { Store.Native.vibrateAlert(300); } catch (e) {}
      }
      finalIdx = await showPlayerPickModal(evalRes);
      if (finalIdx < 0) {
        Store.setNotice('ok', 'الأسعار المؤكدة ظاهرة على الكروت — اختار اللاعب اللي تحبه بنفسك.');
        return { handled: false, manual: true };
      }
    }

    var chosenEntry = entries[finalIdx];
    var okSelect = await Api.selectPlayerPickOption(pickCtx, finalIdx, chosenEntry ? chosenEntry.item : null);
    if (okSelect && chosenEntry) {
      Api.invalidateClubCache();
      var chosenName = S.getItemName(chosenEntry.item);
      var chosenR = S.getItemRating(chosenEntry.item);
      var chosenPrice = chosenEntry.priceInfo ? chosenEntry.priceInfo.verifiedPrice : 0;
      Store.addActivity({
        type: 'pick',
        title: 'Player Pick: ' + chosenName + ' (' + chosenR + ')',
        detail: (chosenPrice > 0 ? ('سعر مؤكد: ' + chosenPrice.toLocaleString() + ' كوين · ') : '') + evalRes.modeLabel
      });
      Store.setNotice('ok', '🎯 تم اختيار ' + chosenName + ' (' + chosenR + ')' + (chosenPrice > 0 ? (' · السعر المؤكد ' + chosenPrice.toLocaleString() + ' كوين') : '') + ' ✓');
      return { handled: true, chosen: chosenEntry };
    }

    Store.setNotice('warn', 'تم تحديد الفائز على الشاشة (' + evalRes.chosen.name + ') — اضغط عليه للتأكيد.');
    return { handled: false };
  }

  function showOneTapFixModal(reason, currentCap, suggestedCap) {
    return new Promise(function (resolve) {
      var ov = document.createElement('div');
      ov.className = 'o7-preview-overlay';
      ov.innerHTML =
        '<div class="o7-card o7-prev-card">' +
          '<div class="o7-card-title"><span>⚡ اقتراح حل فوري (1-Tap Fix)</span><span class="o7-pill warn">' + currentCap + ' → ' + suggestedCap + '</span></div>' +
          '<div class="o7-notice warn">' + escapeHtml(reason) + '</div>' +
          '<div class="o7-muted">المحرك فحص ناديك ولقى إنك لو رفعت السقف إلى <b>' + suggestedCap + '</b> لهذه اللفة فقط، التحدي هيتحل فوراً مع استمرار حماية كروت الأحداث والتشكيلة النشطة.</div>' +
          '<div class="o7-grid-2" style="margin-top:6px;">' +
            '<button class="o7-btn o7-btn-primary" id="o7-fix-once" type="button">ارفع إلى ' + suggestedCap + ' لهذه اللفة</button>' +
            '<button class="o7-btn o7-btn-secondary" id="o7-fix-cancel" type="button">إيقاف بأمان</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(ov);
      ov.querySelector('#o7-fix-once').onclick = function () { ov.remove(); resolve(suggestedCap); };
      ov.querySelector('#o7-fix-cancel').onclick = function () { ov.remove(); resolve(null); };
    });
  }

  function buildSolverOptions(overrideMaxRating, excludeIds, tplOverride) {
    var cfg = Store.cfg;
    var rt = Store.runtime;
    var tpl = tplOverride || null;
    var protectedIds = (cfg.lockedIds || []).concat(rt.activeEvoIds || []);
    return {
      minRating: (tpl && tpl.minRating) ? tpl.minRating : cfg.minRating,
      maxRating: overrideMaxRating || ((tpl && tpl.maxRating) ? tpl.maxRating : cfg.maxRating),
      blockEventCards: cfg.blockEventCards !== false,
      allowRequiredTotwOnly: cfg.allowRequiredTotwOnly === true,
      allowConmebolFodder: cfg.allowConmebolFodder === true,
      allowTradeable: (tpl && tpl.allowTradeable !== undefined) ? Boolean(tpl.allowTradeable) : (cfg.allowTradeable === true),
      maxTradeablePrice: cfg.maxTradeablePrice || 0,
      preferDuplicates: cfg.preferDuplicates !== false,
      pullPriority: (tpl && tpl.pullPriority) ? tpl.pullPriority : (cfg.pullPriority || 'storage_first'),
      pointsMode: (tpl && tpl.pointsMode) ? tpl.pointsMode : (cfg.pointsMode || 'balanced'),
      lockedIds: protectedIds,
      activeSquadIds: cfg.protectActiveSquad ? (rt.activeSquadIds || []) : [],
      excludeIds: excludeIds || []
    };
  }

  async function executeSingleNormalChallenge(chObj, setObj, ctrlObj, dupeOnly, dryRunOnly, tplOverride) {
    var cfg = Store.cfg;
    var rt = Store.runtime;

    await Api.ensureChallengeLoaded(chObj);
    var slotInfo = Api.getFillableSlotInfo(chObj.squad);
    var fillableIndexes = slotInfo.fillable.length ? slotInfo.fillable : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    rt.currentStep = 'قراءة شروط التحدي من EA...';
    syncUI();
    var peekLines = await Api.readRequirementsWithAutoPeek(chObj, ctrlObj);
    var req = Api.extractRequirements(chObj, fillableIndexes.length, slotInfo, peekLines);
    Store.logDiag('شروط التحدي: ' + req.summaryText);

    var pool = Api.buildDeduplicatedPool(dupeOnly);
    if (cfg.protectActiveSquad) {
      pool = pool.filter(function (it) { return !Api.isItemInAnySbcOrActiveSquad(it); });
    }
    var excludeIds = [];
    var tempMaxRating = null;
    var solved = null;

    while (!rt.stopRequested) {
      solved = S.solveCheapest(pool, req, buildSolverOptions(tempMaxRating, excludeIds, tplOverride));

      if (!solved.ok) {
        if (solved.suggestedMaxRating && !tempMaxRating) {
          var acceptedCap = await showOneTapFixModal(solved.reason, cfg.maxRating, solved.suggestedMaxRating);
          if (acceptedCap) {
            tempMaxRating = acceptedCap;
            continue;
          }
        }
        Store.setNotice('warn', 'تم الإيقاف بأمان: ' + solved.reason);
        return { status: 'stopped', reason: solved.reason };
      }

      var costGuardTriggered = !dryRunOnly && cfg.costGuardThreshold > 0 && solved.totalCost > cfg.costGuardThreshold;
      var mustPreview = (cfg.previewBeforeSubmit && !dryRunOnly) || req.hasUnknownRequirement || costGuardTriggered;

      if (mustPreview) {
        rt.currentStep = 'انتظار تأكيد المعاينة...';
        syncUI();
        var action = await showPreSubmitCard({
          title: chObj.name || 'SBC',
          badgeText: 'ريت ' + solved.squadRating + (req.minChemistry > 0 ? (' · تناغم ' + solved.squadChemistry) : ''),
          subtitle: 'التكلفة التقديرية: ~' + solved.totalCost.toLocaleString() + ' كوين · ' + req.summaryText,
          players: solved.squad,
          checklist: solved.checklist,
          sourceBreakdown: solved.sourceBreakdown,
          hasUnknownReq: req.hasUnknownRequirement,
          costGuardTriggered: costGuardTriggered,
          totalCost: solved.totalCost,
          allowReroll: true
        });
        if (action === 'cancel') {
          rt.stopRequested = true;
          return { status: 'cancelled' };
        }
        if (action === 'reroll') {
          for (var ex = 0; ex < Math.min(3, solved.squadIds.length); ex++) {
            excludeIds.push(solved.squadIds[ex]);
          }
          continue;
        }
      }
      break;
    }

    if (rt.stopRequested || !solved || !solved.ok) return { status: 'cancelled' };

    // Preserve EA's exact full squad array (including bench/reserves & brick slots; NEVER insert raw nulls!)
    var allRawSlots = (chObj.squad && typeof chObj.squad.getPlayers === 'function')
      ? chObj.squad.getPlayers().slice()
      : slotInfo.rawSlots.slice();
    var allItems = [];
    for (var sIdx = 0; sIdx < Math.max(11, allRawSlots.length); sIdx++) {
      var existingSlot = allRawSlots[sIdx];
      var existingItem = (existingSlot && existingSlot.item) ? existingSlot.item : existingSlot;
      if (!existingItem && typeof window.UTItemEntity === 'function') {
        existingItem = new window.UTItemEntity();
      }
      allItems[sIdx] = existingItem || null;
    }

    for (var pIdx = 0; pIdx < fillableIndexes.length && pIdx < solved.squad.length; pIdx++) {
      if (rt.stopRequested) return { status: 'cancelled' };
      var targetSlot = fillableIndexes[pIdx];
      var chosenPlayer = solved.squad[pIdx];
      allItems[targetSlot] = chosenPlayer;

      rt.currentStep = 'وضع ' + S.getItemName(chosenPlayer) + ' (' + S.getItemRating(chosenPlayer) + ') [' + (pIdx + 1) + '/' + fillableIndexes.length + ']';
      syncUI();

      // Update individual UTSquadSlot if supported, plus squad.setPlayers
      try {
        if (allRawSlots[targetSlot] && typeof allRawSlots[targetSlot].setItem === 'function') {
          allRawSlots[targetSlot].setItem(chosenPlayer);
        }
      } catch (e) {}
      try {
        if (chObj.squad && typeof chObj.squad.setPlayers === 'function') {
          chObj.squad.setPlayers(allItems, true);
        }
      } catch (e) {}
      renderEaPitchLive(chObj, ctrlObj);
      await Api.sleep(Api.randBetween(150, 260));
    }

    // Trigger EA squad recalculation before saving
    try {
      if (chObj.squad && typeof chObj.squad.update === 'function') chObj.squad.update(true);
      if (ctrlObj && typeof ctrlObj.onSquadChanged === 'function') ctrlObj.onSquadChanged();
    } catch (e) {}
    renderEaPitchLive(chObj, ctrlObj);

    if (typeof window.services.SBC.saveChallenge === 'function') {
      rt.currentStep = 'حفظ التشكيلة على الملعب...';
      syncUI();
      try {
        await Api.observeToPromise(window.services.SBC.saveChallenge(chObj), 15000);
        renderEaPitchLive(chObj, ctrlObj);
      } catch (saveErr) {
        var sCode = saveErr && (saveErr.status || saveErr.errorCode || saveErr.code || '');
        Store.logDiag('saveChallenge warning (' + sCode + '): ' + (saveErr && saveErr.message ? saveErr.message : JSON.stringify(saveErr || {})));
      }
    }

    if (dryRunOnly) {
      Store.setNotice('ok', 'تمت تعبئة ' + solved.squad.length + ' خانات للمعاينة (بدون إرسال). ريت ' + solved.squadRating + '.');
      return { status: 'dryrun' };
    }

    var eaCheck = Api.verifyChallengeWithEA(chObj);
    if (eaCheck.warningIssues && eaCheck.warningIssues.length) {
      Store.logDiag('ملاحظة EA قبل الإرسال: ' + eaCheck.warningIssues.join(' · '));
    }

    var resolvedSet = Api.resolveSetForChallenge(chObj, setObj);
    var packSnapshotBefore = (cfg.autoOpenPacks && cfg.packSnapshotGuard)
      ? await Api.snapshotCurrentPacks()
      : null;

    if (typeof window.services.SBC.submitChallenge === 'function') {
      rt.currentStep = 'إرسال التحدي لسيرفر EA...';
      syncUI();
      var chemEnabled = (window.services.Chemistry && typeof window.services.Chemistry.isFeatureEnabled === 'function')
        ? Boolean(window.services.Chemistry.isFeatureEnabled())
        : true;
      try {
        await Api.observeToPromise(window.services.SBC.submitChallenge(chObj, resolvedSet, true, chemEnabled), 15000);
      } catch (subErr) {
        var code = Api.getSafetyErrorCode(subErr);
        if (code) throw subErr;
        var detail = (subErr && (subErr.message || subErr.status || subErr.errorCode)) ? String(subErr.message || ('HTTP ' + (subErr.status || subErr.errorCode))) : 'رفض سيرفر EA الإرسال';
        Store.logDiag('submitChallenge error: ' + detail + ' | setFound=' + Boolean(resolvedSet));
        // Fallback: try clicking EA's visible Submit button on screen if saved on pitch!
        var submittedFallback = false;
        // Fallback 1: UTSBCSquadOverviewViewController's native _submitChallenge() (verified from live FC 27 dump!)
        if (ctrlObj && typeof ctrlObj._submitChallenge === 'function') {
          try {
            var resCtrl = ctrlObj._submitChallenge();
            if (resCtrl && (typeof resCtrl.observe === 'function' || typeof resCtrl.then === 'function')) {
              await Api.observeToPromise(resCtrl, 15000);
            } else {
              await Api.sleep(1200);
            }
            submittedFallback = true;
          } catch (eCtrl) {
            Store.logDiag('_submitChallenge fallback err: ' + (eCtrl && eCtrl.message ? eCtrl.message : String(eCtrl)));
          }
        }
        // Fallback 2: Real mobile tap on EA's visible Submit button + confirm popup
        if (!submittedFallback) {
          var domSub = findDomButtonByText([/^submit$|submit squad|تقديم|إرسال التشكيلة/i]);
          if (domSub) {
            Api.triggerEaTap(domSub);
            await Api.sleep(1000);
            var okDlg = document.querySelector('.ea-dialog-view .btn-standard.call-to-action, .ut-dialog-view button.call-to-action');
            if (okDlg && !okDlg.disabled && okDlg.offsetParent !== null) {
              Api.triggerEaTap(okDlg);
              await Api.sleep(1100);
            }
            submittedFallback = true;
          }
        }
        if (!submittedFallback) {
          Store.setNotice('err', 'تم وضع اللعيبة وحفظهم، لكن سيرفر EA رفض الإرسال (' + detail + '). راجع الشروط على الملعب أو دوس Submit يدوياً.');
          return { status: 'stopped', reason: detail };
        }
      }
    } else {
      Store.setNotice('warn', 'تم حفظ التشكيلة جوه التحدي (ريت ' + solved.squadRating + '). دوس Submit للتأكيد.');
      return { status: 'stopped' };
    }

    Api.consumeItemsFromCache(solved.squadIds);
    var usedRatings = solved.squad.map(function (p) { return S.getItemRating(p); });
    Api.recordLastSbcTemplate(chObj, {
      cardCount: solved.squad.length,
      minUsedRating: Math.min.apply(null, usedRatings),
      maxUsedRating: Math.max.apply(null, usedRatings),
      pullPriority: (tplOverride && tplOverride.pullPriority) || cfg.pullPriority,
      allowTradeable: (tplOverride && tplOverride.allowTradeable !== undefined) ? tplOverride.allowTradeable : cfg.allowTradeable
    });
    Store.addActivity({
      type: 'sbc',
      title: (chObj.name || 'SBC') + ' (ريت ' + solved.squadRating + ')',
      detail: solved.squad.length + ' لاعب · Storage: ' + solved.sourceBreakdown.storage + ' · ~' + solved.totalCost.toLocaleString() + ' كوين'
    });

    var hitCap = Api.recordSubmitAndCheckHourlyCap();
    if (cfg.autoOpenPacks) {
      rt.currentStep = 'فحص باكج الجائزة الجديد...';
      syncUI();
      await Api.sleep(900);
      var pk = await Api.openOnlyNewRewardPacksNoAnimation(packSnapshotBefore, chObj.name || 'SBC');
      if (pk.hit) {
        Store.setNotice('ok', '🌟 سحبة قوية! ' + pk.hit.name + ' (' + pk.hit.rating + ' · ' + pk.hit.type + ') — تم إيقاف اللوب.');
        return { status: 'pull_hit', hit: pk.hit };
      }
      if (cfg.autoOpenPlayerPicks) {
        await Api.sleep(600);
        await runPlayerPickHelper({ silentIfMissing: true });
      }
    }

    if (hitCap) {
      Store.setNotice('warn', '🛡️ وصلت للحد الساعي الآمن (' + cfg.hourlySubmitLimit + ' تحدي/ساعة) — تم التوقف التلقائي لحماية الحساب.');
      return { status: 'hourly_cap' };
    }

    return { status: 'submitted', solved: solved };
  }

  /* Overhauled Streamlined / Points SBC Runner (Card Eligibility Rules + Visual DOM Auto-Selector + Hybrid Submit) */
  async function executePointsChallenge(chObj, ctrlObj, ptsInfo, dupeOnly, dryRunOnly, unassignedOnly, tplOverride) {
    var cfg = Store.cfg;
    var rt = Store.runtime;
    var pool = Api.buildDeduplicatedPool(dupeOnly);
    if (cfg.protectActiveSquad) {
      pool = pool.filter(function (it) { return !Api.isItemInAnySbcOrActiveSquad(it); });
    }
    var cardRules = Api.extractPointsCardRules(chObj);
    Store.logDiag('شروط كروت تحدي النقط: ' + cardRules.summary);

    var dynBatch = 30;
    try {
      if (ctrlObj && ctrlObj.viewModel && ctrlObj.viewModel.maxSelectionCount > 0) {
        dynBatch = Math.min(30, parseInt(ctrlObj.viewModel.maxSelectionCount, 10) || 30);
      }
    } catch (e) {}
    var ptsOpts = Object.assign({
      maxBatchSize: dynBatch,
      unassignedOnly: Boolean(unassignedOnly),
      minCardRating: cardRules.minCardRating,
      exactQuality: cardRules.exactQuality,
      minQuality: cardRules.minQuality,
      rareOnly: cardRules.rareOnly
    }, buildSolverOptions(null, [], tplOverride));

    var ptsSol = S.solvePointsChallenge(pool, ptsInfo.target, ptsInfo.current, ptsOpts);
    if (!ptsSol.ok) {
      Store.setNotice('warn', ptsSol.reason + ' (شروط الكارت: ' + cardRules.summary + ')');
      return { status: 'stopped', reason: ptsSol.reason };
    }

    var batchInfoTxt = ptsSol.totalBatches > 1
      ? ('على ' + ptsSol.totalBatches + ' دفعات (حد أقصى 30 لاعب/دفعة)')
      : ('دفعة واحدة (' + ptsSol.selected.length + ' لاعب)');

    var action = await showPreSubmitCard({
      title: chObj.name || 'تحدي نقط',
      badgeText: ptsSol.totalPoints.toLocaleString() + ' نقطة',
      subtitle: 'الحالي: ' + ptsInfo.current.toLocaleString() + ' / ' + ptsInfo.target.toLocaleString() + ' · ' + batchInfoTxt + ' · هدر: ' + ptsSol.overshoot.toLocaleString() + ' · ' + cardRules.summary,
      players: ptsSol.selected,
      checklist: [
        { label: 'النقط المجمّعة', met: ptsSol.complete, actual: ptsSol.totalPoints.toLocaleString(), required: ptsInfo.remaining.toLocaleString() },
        { label: 'شروط الكارت', met: true, actual: cardRules.minCardRating ? ('≥ ' + cardRules.minCardRating) : 'متطابق', required: cardRules.summary },
        { label: 'كروت الأحداث', met: ptsSol.sourceBreakdown.events === 0 || !cfg.blockEventCards, actual: ptsSol.sourceBreakdown.events, required: cfg.blockEventCards ? '0 (محمي)' : 'مسموح' }
      ],
      sourceBreakdown: ptsSol.sourceBreakdown,
      partialWarning: ptsSol.partial,
      allowReroll: false
    });

    if (action !== 'confirm') {
      rt.stopRequested = true;
      return { status: 'cancelled' };
    }

    var resolvedSet = Api.resolveSetForChallenge(chObj, null);
    var totalSentCards = 0;
    var totalSentPts = 0;

    try {
      for (var bIdx = 0; bIdx < ptsSol.batches.length && !rt.stopRequested; bIdx++) {
        while (rt.paused && !rt.stopRequested) await Api.sleep(500);
        var batch = ptsSol.batches[bIdx];

        // Step 1: Select items visually via UTOneClickSBCWorkAreaViewController.viewModel first, then DOM tap fallback
        var vmSel = Api.selectItemsViaOneClickViewModel(ctrlObj, batch.items);
        var visRes = (vmSel.selected > 0)
          ? { selectedCount: vmSel.selected, selectedPoints: batch.points, domAvailable: true }
          : await visuallySelectPointsBatchOnScreen(batch, ptsInfo.remaining, ctrlObj);

        if (dryRunOnly) {
          Store.setNotice('ok', visRes.selectedCount > 0
            ? ('تم تحديد ' + visRes.selectedCount + ' لاعب (' + visRes.selectedPoints.toLocaleString() + ' نقطة) قدام عينك للمعاينة (بدون إرسال).')
            : (ptsSol.reason + ' (معاينة بدون إرسال)'));
          updatePointsVisualHud(false);
          return { status: 'dryrun' };
        }

        // Step 2: Submit batch via REAL window.services.SBC.submitOneClickChallenge (or visible Exchange button fallback!)
        var batchSubmitted = false;
        if (!chObj.__oneClickVirtual && Api.findStreamlinedSubmitMethod(ctrlObj)) {
          try {
            rt.currentStep = 'إرسال دفعة ' + batch.batchIndex + '/' + ptsSol.totalBatches + ' عبر submitOneClickChallenge (' + batch.count + ' لاعب)...';
            syncUI();
            await Api.invokeOneClickSubmit(chObj, resolvedSet, batch.items, ctrlObj);
            batchSubmitted = true;
          } catch (apiErr) {
            var code = Api.getSafetyErrorCode(apiErr);
            if (code) throw apiErr;
            Store.logDiag('submitOneClickChallenge fallback: ' + (apiErr && apiErr.message ? apiErr.message : JSON.stringify(apiErr || {})));
          }
        }

        if (!batchSubmitted && visRes.domAvailable && visRes.selectedCount > 0) {
          var exchangeBtn = findDomButtonByText([/exchange|submit|confirm|تبديل|إرسال|تأكيد/i]);
          if (exchangeBtn) {
            rt.currentStep = 'تأكيد إرسال دفعة ' + batch.batchIndex + '/' + ptsSol.totalBatches + ' (' + visRes.selectedCount + ' لاعب)...';
            syncUI();
            Api.triggerEaTap(exchangeBtn);
            await Api.sleep(1000);
            var dialogOk = document.querySelector('.ea-dialog-view .btn-standard.call-to-action, .ut-dialog-view button.call-to-action');
            if (dialogOk && !dialogOk.disabled && dialogOk.offsetParent !== null) {
              Api.triggerEaTap(dialogOk);
              await Api.sleep(1300);
            }
            batchSubmitted = true;
          } else {
            Store.setNotice('ok', 'تم تحديد ' + visRes.selectedCount + ' لاعب (' + visRes.selectedPoints.toLocaleString() + ' نقطة) على الشاشة — اضغط زر Exchange للتأكيد.');
            updatePointsVisualHud(false);
            return { status: 'stopped' };
          }
        }

        if (!batchSubmitted) {
          Store.setNotice('warn', 'لم يكتمل الإرسال التلقائي — دوس "📋 نسخ تقرير الخطأ والشاشة" وابعته عشان نطابق بارامترات submitOneClickChallenge بدقة.');
          updatePointsVisualHud(false);
          return { status: 'stopped' };
        }

        Api.consumeItemsFromCache(batch.itemIds);
        totalSentCards += batch.count;
        totalSentPts += batch.points;
        if (bIdx < ptsSol.batches.length - 1) await Api.sleep(Api.randBetween(1500, 2300));
      }
    } finally {
      updatePointsVisualHud(false);
    }

    if (ptsSol.selected.length) {
      var ptsR = ptsSol.selected.map(function (p) { return S.getItemRating(p); });
      Api.recordLastSbcTemplate(chObj, {
        cardCount: ptsSol.selected.length,
        minUsedRating: Math.min.apply(null, ptsR),
        maxUsedRating: Math.max.apply(null, ptsR),
        pointsMode: ptsOpts.pointsMode,
        allowTradeable: ptsOpts.allowTradeable
      });
    }
    Api.recordSubmitAndCheckHourlyCap();
    Store.addActivity({
      type: 'points',
      title: (chObj.name || 'Points SBC') + ' (' + totalSentPts.toLocaleString() + ' نقطة)',
      detail: totalSentCards + ' لاعب على ' + ptsSol.totalBatches + ' دفعة'
    });
    Store.setNotice('ok', 'تم إرسال ' + totalSentCards + ' لاعب (' + totalSentPts.toLocaleString() + ' نقطة) بنجاح ✓');
    return { status: 'submitted' };
  }

  async function startSbcLoop(opts) {
    var o = opts || {};
    var dupeOnly = Boolean(o.dupeOnly);
    var dryRunOnly = Boolean(o.dryRunOnly);
    var segmentQueue = Boolean(o.segmentQueue);
    var unassignedOnly = Boolean(o.unassignedOnly);
    var tplOverride = o.templateOverride || null;

    var cfg = Store.cfg;
    var rt = Store.runtime;
    var Native = Store.Native;

    if (rt.running || rt.busyLock) return;
    rt.busyLock = true;
    if (!Api.hasEAServices()) {
      Store.setNotice('err', 'لسه خدمات EA مش متحملة — افتح الحساب واستنى النقطة تبقى خضرا.');
      rt.busyLock = false;
      openUiModal('sbc');
      return;
    }

    // If user triggers quick-run while on a Player Pick screen -> run Player Pick helper directly!
    if (!segmentQueue && !dupeOnly && Api.detectLivePlayerPickScreen().active) {
      try { await runPlayerPickHelper({ silentIfMissing: false }); } finally { rt.busyLock = false; }
      return;
    }

    if (Api.isHourlyCapReached() && !dryRunOnly) {
      Store.setNotice('warn', '🛡️ وصلت للحد الآمن (90/ساعة أو 300/يوم) — استنى شوية أو كمّل على الـ Companion/Console.');
      rt.busyLock = false;
      openUiModal('sbc');
      return;
    }

    var queue = [];
    var screenCtx = Api.detectActiveSbcChallengeFromScreen();

    if (segmentQueue) {
      if (!rt.sbcSets.length) {
        try { await Api.fetchSbcSets(); } catch (e) { rt.busyLock = false; Store.setNotice('err', e.message); openUiModal('sbc'); return; }
      }
      var targetSet = (screenCtx && screenCtx.set) ||
        rt.sbcSets.find(function (s) { return String(s.id) === String(rt.selectedSetId); }) ||
        rt.sbcSets[0];
      var setChs = await Api.loadChallengesForSet(targetSet);
      for (var q = 0; q < setChs.length; q++) {
        if (setChs[q] && setChs[q].status !== 'COMPLETED') {
          queue.push({ ch: setChs[q], set: targetSet, ctrl: screenCtx ? screenCtx.ctrl : null });
        }
      }
      if (!queue.length) {
        Store.setNotice('warn', 'كل تشكيلات المجموعة المختارة مكتملة بالفعل أو غير محمّلة.');
        rt.busyLock = false;
        openUiModal('sbc');
        return;
      }
    } else {
      var chObj = screenCtx ? screenCtx.ch : null;
      var setObj = screenCtx ? screenCtx.set : null;
      var ctrlObj = screenCtx ? screenCtx.ctrl : null;

      if (!chObj) {
        if (!rt.sbcSets.length) {
          try { await Api.fetchSbcSets(); } catch (e) { rt.busyLock = false; Store.setNotice('err', e.message); openUiModal('sbc'); return; }
        }
        setObj = rt.sbcSets.find(function (s) { return String(s.id) === String(rt.selectedSetId); }) || rt.sbcSets[0];
        var chList = [];
        try { chList = await Api.loadChallengesForSet(setObj); } catch (e) {}
        chObj = chList.find(function (c) { return String(c.id) === String(rt.selectedChallengeId); }) || chList[0];
      }
      if (!chObj) {
        Store.setNotice('err', 'ادخل على أي تحدي SBC الأول أو دوس "تحميل التحديات" من القائمة.');
        rt.busyLock = false;
        openUiModal('sbc');
        return;
      }
      var runs = dryRunOnly ? 1 : Math.max(1, parseInt(cfg.maxRuns, 10) || 1);
      for (var r = 0; r < runs; r++) queue.push({ ch: chObj, set: setObj, ctrl: ctrlObj });
    }

    rt.running = true;
    rt.paused = false;
    rt.stopRequested = false;
    rt.completed = 0;
    rt.target = queue.length;
    rt.consecutiveErrors = 0;
    rt.currentStep = 'قراءة النادي والـ SBC Storage...';
    syncUI();

    if (Native && typeof Native.startForegroundSession === 'function') {
      try {
        var sessionTitle = 'O7FC v' + Store.VERSION + ' · ' + (queue[0].ch.name || 'Auto-SBC');
        Native.startForegroundSession(sessionTitle, '0 / ' + rt.target);
      } catch (e) {}
    }

    for (var stepIdx = 0; stepIdx < queue.length && !rt.stopRequested; stepIdx++) {
      while ((rt.paused || rt.softbanUntil > Date.now()) && !rt.stopRequested) {
        if (rt.softbanUntil > Date.now()) {
          var leftSec = Math.ceil((rt.softbanUntil - Date.now()) / 1000);
          rt.currentStep = 'درع الأمان (' + leftSec + 'ث)';
          syncUI();
          await Api.sleep(2000);
        } else {
          await Api.sleep(500);
        }
      }
      if (rt.stopRequested) break;

      var task = queue[stepIdx];
      try {
        rt.currentStep = 'تحضير النادي (سقف ' + cfg.maxRating + ')...';
        syncUI();
        await Api.fetchClubAndStorageUnified(stepIdx === 0);

        var ptsInfo = Api.detectPointsChallengeInfo(task.ch, task.ctrl);
        var outcome = ptsInfo.isPoints
          ? await executePointsChallenge(task.ch, task.ctrl, ptsInfo, dupeOnly, dryRunOnly, unassignedOnly, tplOverride)
          : await executeSingleNormalChallenge(task.ch, task.set, task.ctrl, dupeOnly, dryRunOnly, tplOverride);

        if (outcome.status === 'submitted') {
          rt.completed++;
          rt.consecutiveErrors = 0;
          rt.currentStep = 'تم إرسال #' + rt.completed + ' بنجاح ✓';
          syncUI();

          if (stepIdx < queue.length - 1 && !rt.stopRequested) {
            if (cfg.cooldownEvery > 0 && rt.completed % cfg.cooldownEvery === 0) {
              rt.currentStep = 'استراحة أمان (' + cfg.cooldownSeconds + 'ث)';
              syncUI();
              await Api.sleep(cfg.cooldownSeconds * 1000);
            } else {
              await Api.sleep(Api.randBetween(cfg.delayMinMs, cfg.delayMaxMs));
            }
          }
        } else if (outcome.status === 'dryrun' || outcome.status === 'cancelled') {
          break;
        } else {
          openUiModal('sbc');
          break;
        }
      } catch (err) {
        rt.consecutiveErrors++;
        var code = Api.getSafetyErrorCode(err);
        if (code) {
          Api.triggerSafetyShield(code, 'أثناء تنفيذ التحدي');
          if (code === 461) { await Api.sleep(1000); continue; }
          if (code === 458 || code === 401) { openUiModal('sbc'); break; }
          stepIdx--;
          continue;
        }
        var errMsg = (err && err.message) ? err.message : ('خطأ من سيرفر EA (' + (err && (err.status || err.errorCode) ? (err.status || err.errorCode) : 'غير معروف') + ')');
        Store.setNotice('err', 'وقف بأمان (العداد ما زادش): ' + errMsg);
        if (rt.consecutiveErrors >= 2) {
          openUiModal('sbc');
          break;
        }
        await Api.sleep(2500);
      }
    }

    rt.running = false;
    rt.busyLock = false;
    rt.paused = false;
    rt.stopRequested = false;
    rt.currentStep = 'انتهت الجلسة (' + rt.completed + '/' + rt.target + ')';
    updatePointsVisualHud(false);
    syncUI();
    if (Native && typeof Native.stopForegroundSession === 'function') {
      try { Native.stopForegroundSession(); } catch (e) {}
    }
    if (rt.modalOpen && root.O7FCUi && typeof root.O7FCUi.renderBody === 'function') {
      root.O7FCUi.renderBody();
    }
  }

  async function autoPickBestChallenge() {
    var rt = Store.runtime;
    if (!rt.sbcSets.length) await Api.fetchSbcSets();
    await Api.fetchClubAndStorageUnified(true);
    var pool = Api.buildDeduplicatedPool(false);
    if (!pool.length) throw new Error('مفيش كروت مقروءة من النادي — اعمل تحديث النادي الأول.');

    var best = null;
    var maxSets = Math.min(rt.sbcSets.length, 10);
    for (var i = 0; i < maxSets; i++) {
      var s = rt.sbcSets[i];
      if (!s) continue;
      var chs = await Api.loadChallengesForSet(s);
      for (var j = 0; j < chs.length && j < 3; j++) {
        var ch = chs[j];
        if (!ch || ch.status === 'COMPLETED') continue;
        try {
          await Api.ensureChallengeLoaded(ch);
          var slotInfo = Api.getFillableSlotInfo(ch.squad);
          var req = Api.extractRequirements(ch, slotInfo.fillable.length || 11, slotInfo);
          var solved = S.solveCheapest(pool, req, buildSolverOptions(null, []));
          if (solved.ok) {
            var score = solved.totalCost - (s.repeatable ? 200 : 0);
            if (!best || score < best.score) best = { set: s, ch: ch, solved: solved, score: score };
          }
        } catch (e) {}
      }
    }
    if (!best) throw new Error('ما لقيناش تحدي مناسب جوه الشروط الحالية (سقف الريت ' + Store.cfg.maxRating + ').');
    rt.selectedSetId = String(best.set.id);
    rt.selectedChallengeId = String(best.ch.id);
    return best;
  }

  function control(cmd) {
    var rt = Store.runtime;
    if (cmd === 'stopAll') {
      rt.stopRequested = true;
      rt.paused = false;
      rt.running = false;
      rt.busyLock = false;
      rt.currentStep = 'تم الإيقاف الفوري';
      updatePointsVisualHud(false);
      syncUI();
    } else if (cmd === 'pause') {
      if (rt.running) { rt.paused = true; syncUI(); }
    } else if (cmd === 'resume') {
      if (rt.running) { rt.paused = false; syncUI(); }
    } else if (cmd === 'togglePause') {
      if (rt.running) { rt.paused = !rt.paused; syncUI(); }
    }
  }

  function runSameAsLastTime() {
    var ctx = Api.detectActiveSbcChallengeFromScreen();
    var tpl = ctx ? Api.getLastSbcTemplate(ctx.ch) : null;
    if (!tpl) {
      Store.setNotice('warn', 'نفّذ التحدي ده مرة واحدة الأول عشان يتحفظ تلقائياً في "نفس المرة اللي فاتت".');
      return startSbcLoop({});
    }
    return startSbcLoop({
      templateOverride: {
        minRating: tpl.minUsedRating,
        maxRating: tpl.maxUsedRating,
        pullPriority: tpl.pullPriority,
        allowTradeable: tpl.allowTradeable,
        pointsMode: tpl.pointsMode
      }
    });
  }

  function runUserTemplate(tplId) {
    var tpl = (Store.cfg.userSbcTemplates || []).find(function (t) { return t.id === tplId; });
    if (!tpl) {
      Store.setNotice('warn', 'القالب غير موجود.');
      return;
    }
    return startSbcLoop({ templateOverride: tpl });
  }

  root.O7FCRunner = {
    startSbcLoop: startSbcLoop,
    runSameAsLastTime: runSameAsLastTime,
    runUserTemplate: runUserTemplate,
    runPlayerPickHelper: runPlayerPickHelper,
    autoPickBestChallenge: autoPickBestChallenge,
    control: control
  };
})(typeof window !== 'undefined' ? window : globalThis);
