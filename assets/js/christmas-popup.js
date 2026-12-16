/* ============================================================
   10 DAYS OF CHRISTMAS POPUP — temporary promo, Dec 9–22, 2026.
   Builds its own markup, so each page only needs the <script> tag.
   Shows today's deal (Eastern time) once per deal: after a visitor
   has seen it, other pages stay quiet until the next deal starts.
   Turns itself off after Dec 22. Remove this file, its <script>
   tags and the .xmas-popup CSS in styles.css after the promo.

   Preview any day: add ?xmas=2026-12-14 to a page URL.
============================================================ */
(function () {
  'use strict';

  /* ---- The deals. Every field but date and name is optional:
       title  - heading in the popup, if it differs from the lineup name
       price  - the big number beside the heading
       offer  - one line under the heading ("Buy 50 units, get 10 free.")
       tiers  - [label, price] rows, for deals with several prices
       terms  - replaces "Purchase Dec. X only. Book for later."
       how    - replaces "Call, text, or stop by to purchase."
     A day with none of price/offer/tiers shows "Today's special" wording. ---- */
  var DEALS = [
    { date: '2026-12-09', name: 'Signature HydraFacial', price: '$99' },
    { date: '2026-12-10', name: 'Deluxe HydraFacial', price: '$149' },
    { date: '2026-12-11', name: 'Laser Hair Removal', offer: '3-session packages',
      tiers: [['Small areas', '$180'], ['Medium areas', '$300'], ['Large areas', '$600']] },
    { date: '2026-12-14', name: 'Dysport', offer: 'Buy 50 units, get 10 free.' },
    { date: '2026-12-15', name: 'IPL', price: '25% Off', offer: 'Choose face, neck, chest, arms or hands.' },
    { date: '2026-12-16', name: 'Chemical Peels', title: 'Chemical Peel', price: '$100',
      offer: 'Normally $125. Includes a take-home skincare kit.' },
    { date: '2026-12-17', name: 'Microneedling', price: '$180' },
    { date: '2026-12-18', name: 'IMAGE Skincare', price: '25% Off', offer: 'All IMAGE Skincare products.',
      terms: 'Purchase Dec. 18 only.' },
    { date: '2026-12-21', name: 'Gift Cards', tiers: [['Buy $50', 'Get $10'], ['Buy $100', 'Get $25']],
      terms: 'Purchase Dec. 21 only.' },
    { date: '2026-12-22', name: 'A Little Surprise', price: 'Free', offer: 'Travel-size IMAGE Skincare product',
      terms: 'Dec. 22 only, while supplies last.',
      how: 'Come in for a service or make any purchase in person to receive your gift.' }
  ];

  var DELAY_MS = 3500;
  var STORAGE_KEY = 'maxaraXmasSeen';
  var PHONE_DISPLAY = '(770) 796-7418';
  var PHONE_TEL = 'tel:+17707967418';

  var MONTH = 'Dec';
  var WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  function todayInGriffin() {
    // en-CA formats as YYYY-MM-DD
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
  }

  function previewDate() {
    try {
      var v = new URLSearchParams(window.location.search).get('xmas');
      return v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
    } catch (_) {
      return null;
    }
  }

  function dayNum(iso) { return parseInt(iso.slice(8), 10); }

  function weekday(iso) {
    var p = iso.split('-');
    return WEEKDAYS[new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay()];
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function track(event) {
    if (window.dataLayer && typeof window.dataLayer.push === 'function') {
      window.dataLayer.push({ event: event });
    }
  }

  /* ---- Work out what to show for a given date ---- */
  function stateFor(date) {
    var first = DEALS[0].date;
    var last = DEALS[DEALS.length - 1].date;
    if (date < first || date > last) return null;
    for (var i = 0; i < DEALS.length; i++) {
      if (DEALS[i].date === date) return { deal: DEALS[i], index: i, key: date };
      if (DEALS[i].date > date) return { next: DEALS[i], key: 'before-' + DEALS[i].date };
    }
    return null;
  }

  /* ---- Markup ---- */
  function lineupHTML(date) {
    return DEALS.map(function (d) {
      var cls = d.date === date ? ' is-today' : (d.date < date ? ' is-past' : '');
      return '<li class="xmas-popup__lineup-item' + cls + '">' +
        '<span class="xmas-popup__lineup-date">' + MONTH + ' ' + dayNum(d.date) + '</span>' +
        '<span class="xmas-popup__lineup-name">' + esc(d.name) + '</span></li>';
    }).join('');
  }

  function buildHTML(state, date) {
    var main;
    if (state.deal) {
      var d = state.deal;
      var dateText = MONTH + '. ' + dayNum(d.date);
      var hasOffer = d.price || d.offer || d.tiers;
      var terms = d.terms || (hasOffer ? 'Purchase ' + dateText + ' only. Book for later.'
                                       : 'Today&rsquo;s special, ' + dateText + ' only. Book for later.');
      main =
        '<p class="xmas-popup__day">Day ' + (state.index + 1) + ' &bull; ' + MONTH.toUpperCase() + ' ' + dayNum(d.date) + '</p>' +
        '<div class="xmas-popup__deal' + (d.price ? '' : ' xmas-popup__deal--no-price') + '">' +
          '<h2 class="xmas-popup__name" id="xmas-popup-title">' + esc(d.title || d.name) + '</h2>' +
          (d.price ? '<p class="xmas-popup__price">' + esc(d.price) + '</p>' : '') +
        '</div>' +
        (d.offer ? '<p class="xmas-popup__offer">' + esc(d.offer) + '</p>' : '') +
        (d.tiers ? '<ul class="xmas-popup__tiers">' + d.tiers.map(function (t) {
          return '<li><span>' + esc(t[0]) + '</span><span class="xmas-popup__tier-price">' + esc(t[1]) + '</span></li>';
        }).join('') + '</ul>' : '') +
        '<p class="xmas-popup__terms">' + terms + '</p>' +
        '<p class="xmas-popup__how">' + esc(d.how || 'Call, text, or stop by to purchase.') + '</p>';
    } else {
      var n = state.next;
      main =
        '<h2 class="xmas-popup__title" id="xmas-popup-title">10 Days of <em>Christmas</em></h2>' +
        '<p class="xmas-popup__tagline">We had every intention of doing twelve.</p>' +
        '<p class="xmas-popup__how">The next deal goes live ' + weekday(n.date) + ', ' + MONTH + '. ' + dayNum(n.date) +
          ': <span class="xmas-popup__next">' + esc(n.name) + '</span>.</p>';
    }

    return '' +
      '<div class="xmas-popup__backdrop" data-xmas-dismiss></div>' +
      '<div class="xmas-popup__dialog" tabindex="-1">' +
        '<button class="xmas-popup__close" type="button" aria-label="Close" data-xmas-dismiss>&times;</button>' +
        '<div class="xmas-popup__inner">' +
          '<p class="xmas-popup__brand">Maxar&aacute;<span>Aesthetics</span></p>' +
          main +
          '<p class="xmas-popup__phone"><a href="' + PHONE_TEL + '" data-xmas-call>' + PHONE_DISPLAY + '</a></p>' +
          '<p class="xmas-popup__address">504 S 8th St, Griffin</p>' +
          '<p class="xmas-popup__fine">Open to new and returning clients. Gift certificates available for in-person pickup through Tuesday, Dec. 22.</p>' +
          '<details class="xmas-popup__more"' + (state.deal ? '' : ' open') + '>' +
            '<summary>See all 10 days</summary>' +
            '<ul class="xmas-popup__lineup">' + lineupHTML(date) + '</ul>' +
          '</details>' +
          '<button class="xmas-popup__later" type="button" data-xmas-dismiss>Maybe later</button>' +
        '</div>' +
      '</div>';
  }

  /* ---- Behaviour ---- */
  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  ready(function () {
    var forced = previewDate();
    var date = forced || todayInGriffin();
    var state = stateFor(date);
    if (!state) return;

    if (!forced) {
      try {
        if (localStorage.getItem(STORAGE_KEY) === state.key) return;
      } catch (_) {}
    }

    var popup = document.createElement('div');
    popup.className = 'xmas-popup';
    popup.setAttribute('role', 'dialog');
    popup.setAttribute('aria-modal', 'true');
    popup.setAttribute('aria-labelledby', 'xmas-popup-title');
    popup.hidden = true;
    popup.innerHTML = buildHTML(state, date);
    document.body.appendChild(popup);

    var dialog = popup.querySelector('.xmas-popup__dialog');
    var lastFocused = null;

    function focusable() {
      return dialog.querySelectorAll('a[href], button:not([disabled]), summary');
    }

    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab') return;
      var f = focusable();
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }

    function open() {
      // Mark as seen the moment it shows, so other pages don't repeat it.
      if (!forced) {
        try { localStorage.setItem(STORAGE_KEY, state.key); } catch (_) {}
      }
      lastFocused = document.activeElement;
      popup.hidden = false;
      void popup.offsetWidth;
      popup.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      document.addEventListener('keydown', onKey);
      dialog.focus();
      track('xmas_popup_view');
    }

    function close() {
      popup.classList.remove('is-open');
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
      setTimeout(function () {
        popup.hidden = true;
        if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
      }, 500);
    }

    popup.addEventListener('click', function (e) {
      if (e.target.closest('[data-xmas-dismiss]')) { e.preventDefault(); close(); }
      else if (e.target.closest('[data-xmas-call]')) { track('xmas_popup_call_click'); }
    });

    // Count from the full page load, so the site's loading screen is gone first.
    function schedule() { setTimeout(open, forced ? 1800 : DELAY_MS); }
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule);
  });
})();
