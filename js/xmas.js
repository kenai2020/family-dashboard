// Christmas countdown takeover: a full-screen, continuously-animated screen shown over
// everything during idle moments on a day in the lookup below -- same shape as birthday.js
// (that's the pattern this was modeled on), including the shared #takeover layer and the
// tap-anywhere-dismisses-and-reopens-next-idle-stretch behavior.
//
// Scope note (2026-12): only built out for 2026-12-12 through 2026-12-25 -- the days actually
// left between when this was written and Christmas -- rather than the whole month, since there's
// no need for art on days that have already passed. Extend XMAS_DAYS below for next December.
(function () {
  'use strict';

  // ---------------------------------------------------------------- per-day content
  // Each entry: bg/ink (takeover colors), toGo (big number), label (small caps line under it),
  // icons (3 keys into ICONS below), caption (the line under the icon row), confetti (Christmas
  // Day only -- everything else just gets the ambient snow).
  var XMAS_DAYS = {
    12: { toGo: '13', label: 'Days to go', bg: '#2F6B4F', ink: '#FFF7E8', icons: ['ornament', 'lights', 'snowflake'], caption: 'Hang a few more lights.' },
    13: { toGo: '12', label: 'Days to go', bg: '#1F5C52', ink: '#F2EEE6', icons: ['wreath', 'bell', 'snowflake'], caption: 'Hang the wreath on the door.' },
    14: { toGo: '11', label: 'Days to go', bg: '#8C2F39', ink: '#FFF3E6', icons: ['gingerbread', 'candycane', 'mug'], caption: 'Bake something sweet.' },
    15: { toGo: '10', label: 'Days to go', bg: '#6B4226', ink: '#FFF3E6', icons: ['mug', 'book', 'pinecone'], caption: 'Curl up with a Christmas story.' },
    16: { toGo: '9', label: 'Days to go', bg: '#B23A52', ink: '#FFF3E6', icons: ['hat', 'snowman', 'snowflake'], caption: "Bundle up — it's chilly out." },
    17: { toGo: '8', label: 'Days to go', bg: '#1B2A4A', ink: '#F2EEE6', icons: ['stocking', 'moon', 'star'], caption: 'Hang the stockings with care.' },
    18: { toGo: '7', label: 'Days to go', bg: '#4B2E57', ink: '#F2EEE6', icons: ['candycane', 'bell', 'ornament'], caption: 'One week left!' },
    19: { toGo: '6', label: 'Days to go', bg: '#3A7A5C', ink: '#FFD9A8', icons: ['gift', 'pinecone', 'snowflake'], caption: 'Start wrapping the gifts.' },
    20: { toGo: '5', label: 'Days to go', bg: '#C14E33', ink: '#FFF3E6', icons: ['gingerbread', 'mug', 'star'], caption: 'Cookies and cocoa kind of day.' },
    21: { toGo: '4', label: 'Days to go', bg: '#263159', ink: '#F2EEE6', icons: ['moon', 'snowflake', 'pinecone'], caption: 'Longest night of the year.' },
    22: { toGo: '3', label: 'Days to go', bg: '#A43352', ink: '#FFF3E6', icons: ['wreath', 'candycane', 'bell'], caption: 'Almost time!' },
    23: { toGo: '2', label: 'Days to go', bg: '#3B5E42', ink: '#FFF7E8', icons: ['gift', 'ornament', 'star'], caption: 'Last-minute wrapping time.' },
    24: { toGo: '1', label: 'Day to go', bg: '#2B1B3D', ink: '#F2EEE6', icons: ['moon', 'star', 'icicle'], caption: 'Christmas Eve magic, almost here.' },
    25: { toGo: '0', label: 'Merry Christmas!', bg: '#C23B33', ink: '#FFFBF2', icons: ['tree', 'gift', 'bell'], caption: "Today's the day — enjoy every minute.", confetti: true }
  };

  function todays() {
    var n = App.now();
    if (n.getMonth() !== 11) return null; // December only
    return XMAS_DAYS[n.getDate()] || null;
  }

  // ---------------------------------------------------------------- icon library (inline stroke
  // SVGs, no emoji -- reused across days in different trios/colors so 14 days feel distinct
  // without needing 42 one-off drawings)
  var ICONS = {
    ornament: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="38" r="20"></circle><rect x="27" y="8" width="10" height="10" rx="2"></rect><path d="M32 18 V 8"></path></svg>',
    lights: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 44 Q 20 20, 32 32 Q 44 44, 56 20"></path><circle cx="8" cy="44" r="4" fill="currentColor" stroke="none"></circle><circle cx="32" cy="32" r="4" fill="currentColor" stroke="none"></circle><circle cx="56" cy="20" r="4" fill="currentColor" stroke="none"></circle></svg>',
    snowflake: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M32 6 L32 58 M10 16 L54 48 M54 16 L10 48"></path><path d="M32 6 L26 14 M32 6 L38 14 M32 58 L26 50 M32 58 L38 50"></path></svg>',
    gingerbread: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="20" r="10"></circle><rect x="16" y="30" width="32" height="26" rx="13"></rect><path d="M16 40 L6 32 M48 40 L58 32 M22 56 L18 64 M42 56 L46 64"></path><circle cx="27" cy="19" r="1.6" fill="currentColor"></circle><circle cx="37" cy="19" r="1.6" fill="currentColor"></circle></svg>',
    candycane: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M40 56 V26 A10 10 0 1 0 20 26"></path></svg>',
    icicle: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M22 8 V30 M32 8 V40 M42 8 V26"></path><path d="M22 30 L22 40 L18 48 M32 40 L32 48 L28 56 M42 26 L42 36 L38 44"></path></svg>',
    stocking: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 H42 V20 C42 20 52 24 52 36 C52 48 42 56 28 56 L16 56 C8 56 6 46 10 38 C13 32 20 30 20 24 Z"></path><path d="M20 20 H42"></path></svg>',
    hat: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M14 42 C14 22 22 11 32 11 C42 11 50 22 50 42"></path><path d="M20 29 H44 M17 35.5 H47"></path><path d="M9 42 H55"></path><circle cx="32" cy="7" r="4" fill="currentColor" stroke="none"></circle></svg>',
    moon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M40 10 a18 18 0 1 0 14 28 A18 18 0 0 1 40 10 Z"></path></svg>',
    star: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M32 6 L37 25 L57 25 L41 37 L46 56 L32 44 L18 56 L23 37 L7 25 L27 25 Z"></path></svg>',
    tree: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M32 6 L44 26 L38 26 L50 44 L40 44 L48 58 L16 58 L24 44 L14 44 L26 26 L20 26 Z"></path><rect x="28" y="58" width="8" height="6"></rect></svg>',
    gift: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><rect x="12" y="26" width="40" height="32" rx="2"></rect><path d="M12 38 H52 M32 26 V58"></path><path d="M22 26 C14 26 14 14 22 14 C26 14 28 20 32 26 C36 20 38 14 42 14 C50 14 50 26 42 26"></path></svg>',
    bell: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M32 10 C20 10 18 30 14 42 C12 48 12 50 18 50 L46 50 C52 50 52 48 50 42 C46 30 44 10 32 10 Z"></path><path d="M24 50 C24 56 40 56 40 50"></path><circle cx="32" cy="8" r="3" fill="currentColor"></circle></svg>',
    wreath: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"><circle cx="32" cy="30" r="20"></circle><path d="M32 6 V13 M32 47 V54 M8 30 H15 M49 30 H56 M15 13 L20 18 M44 42 L49 47 M49 13 L44 18 M15 47 L20 42"></path><path d="M24 48 L32 58 L40 48" stroke-width="4"></path></svg>',
    mug: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M14 26 H42 V44 a14 14 0 0 1 -28 0 Z"></path><path d="M42 30 H50 a8 8 0 0 1 0 16 H42"></path><path d="M22 18 C22 14 26 14 26 10 M32 18 C32 14 36 14 36 10"></path></svg>',
    book: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M32 14 C26 10 16 10 10 14 V46 C16 42 26 42 32 46 C38 42 48 42 54 46 V14 C48 10 38 10 32 14 Z"></path><path d="M32 14 V46"></path></svg>',
    pinecone: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M32 8 C44 16 44 48 32 58 C20 48 20 16 32 8 Z"></path><path d="M22 20 H42 M20 30 H44 M20 40 H44 M22 50 H42"></path></svg>',
    snowman: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="46" r="14"></circle><circle cx="32" cy="26" r="10"></circle><circle cx="32" cy="12" r="5"></circle></svg>'
  };

  // ---------------------------------------------------------------- ambient snow (pure CSS loop,
  // same shape as birthday.js's confettiFx -- safe to leave running all day, no per-frame JS)
  function rand(min, max) { return min + Math.random() * (max - min); }
  function snowFx() {
    var out = '';
    for (var i = 0; i < 26; i++) {
      var dur = rand(6, 13), delay = -rand(0, dur), left = rand(-2, 102), size = rand(5, 12), op = rand(.4, .9);
      out += '<i class="xm-flake" style="left:' + left + '%;width:' + size.toFixed(0) + 'px;height:' + size.toFixed(0) + 'px;opacity:' + op.toFixed(2) + ';' +
        'animation-duration:' + dur.toFixed(2) + 's;animation-delay:' + delay.toFixed(2) + 's"></i>';
    }
    return out;
  }
  var CONFETTI_COLORS = ['#FFFFFF', '#FFD23F', '#3DDC97', '#FF8A3D'];
  function confettiFx() {
    var out = '';
    for (var i = 0; i < 30; i++) {
      var dur = rand(4.5, 8), delay = -rand(0, dur), left = rand(-2, 102), hue = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      out += '<i class="tk-confetti" style="left:' + left + '%;background:' + hue + ';' +
        'animation-duration:' + dur.toFixed(2) + 's;animation-delay:' + delay.toFixed(2) + 's;' +
        'transform:rotate(' + Math.round(rand(0, 360)) + 'deg)"></i>';
    }
    return out;
  }

  // ---------------------------------------------------------------- the takeover itself
  var layer, isOpen = false;
  function render(day) {
    layer.setAttribute('style', 'background:' + day.bg + ';color:' + day.ink);
    var icons = day.icons.map(function (k) { return '<div class="tk-xmas-icon">' + (ICONS[k] || '') + '</div>'; }).join('');
    layer.innerHTML =
      '<div class="tk-xmas-fx">' + snowFx() + (day.confetti ? confettiFx() : '') + '</div>' +
      '<div class="tk-xmas-msg">' +
      '<div class="tk-xmas-num serif">' + App.esc(day.toGo) + '</div>' +
      '<div class="tk-xmas-label">' + App.esc(day.label) + '</div>' +
      '<div class="tk-xmas-icons">' + icons + '</div>' +
      '<div class="tk-xmas-caption serif">' + App.esc(day.caption) + '</div>' +
      '</div>';
  }
  function open() {
    var day = todays();
    if (isOpen || !day) return;
    isOpen = true;
    render(day);
    layer.className = 'takeover takeover--xmas is-open';
  }
  function close() {
    if (!isOpen) return;
    isOpen = false;
    layer.className = 'takeover';
    layer.innerHTML = '';
    layer.removeAttribute('style');
  }

  // ---------------------------------------------------------------- idle detection (same pattern
  // as birthday.js -- independent of app.js's own idle/mode system)
  var IDLE_SECONDS = 45;
  var idleSec = 0;
  App.on('second', function () {
    if (isOpen) return;
    idleSec++;
    // Skip while the frame is actually asleep (solid black over everything already) or a sheet /
    // another takeover has the screen -- no point rendering underneath something opaque, and no
    // point fighting birthday.js for the shared #takeover layer on the rare day they'd both want it.
    if (idleSec >= IDLE_SECONDS && todays() &&
        !document.querySelector('.sheet-layer.is-open') &&
        !layer.classList.contains('is-open') &&
        !document.getElementById('sleepOverlay').classList.contains('is-open')) {
      open();
    }
  });
  document.addEventListener('pointerdown', function () { idleSec = 0; }, true);

  // Manual trigger for testing (mirrors App.sleepNow's manual override in sleep.js) -- lets you
  // pull up today's countdown screen on demand from the console instead of waiting out the idle
  // timer, e.g. `App.xmasPreview()`.
  function boot() {
    layer = document.getElementById('takeover');
    layer.addEventListener('click', function () { idleSec = 0; close(); });
    App.xmasPreview = open;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
