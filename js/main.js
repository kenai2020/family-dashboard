// Entry point. Order matters: each module attaches to the shared window.App.
//
// Upstream's main.js imports data.js synchronously (it builds window.DATA inline with fake mock
// data, no fetch involved). We replace that with real-data.js, which fetches data/dashboard.json
// and must finish before app.js and the view modules run (they all read window.DATA once at
// import time). Top-level await + dynamic import() gets us that ordering.
//
// CACHE-BUSTING: bump CB below whenever any file imported here changes content but keeps its
// path -- browsers have repeatedly served a stale cached copy of these modules under their
// unversioned URLs even well after a fresh deploy landed on GitHub Pages.
var CB = 'v=55';
import './icons.js?v=45';
await import('./real-data.js?' + CB);
await window.DATA_READY;
await import('./app.js?' + CB);
await import('./slideshow.js?' + CB);
await import('./sleep.js?' + CB);
await import('./birthday.js?' + CB);
await import('./xmas.js?' + CB);
await import('./views/home.js?' + CB);
await import('./views/calendar.js?' + CB);
await import('./views/tasks.js?' + CB);
await import('./views/shopping.js?' + CB);
await import('./views/meals.js?' + CB);
await import('./views/control-simple.js?' + CB);
await import('./views/photos.js?' + CB);
await import('./views/weather.js?' + CB);

// app.js normally starts itself on 'DOMContentLoaded', but that event already fired long before
// this dynamic import chain finished (the fetch in real-data.js takes a moment), so its listener
// never gets attached in time. Start it ourselves instead -- the DOM is already ready by now.
window.App.start();

// Kiosk fullscreen: browsers only allow entering fullscreen from a user gesture, so request it on
// the very first tap anywhere. Harmless where the browser doesn't support/allow it (requestFullscreen
// is just missing or the promise rejects, both swallowed below) -- this is a bonus on top of
// "Add to Home Screen" picking up manifest.json's "display": "fullscreen", not a replacement for it.
(function () {
  function goFullscreen() {
    document.removeEventListener('pointerdown', goFullscreen);
    var el = document.documentElement;
    if (document.fullscreenElement || !el.requestFullscreen) return;
    el.requestFullscreen().catch(function () { /* ignore -- not every browser/context allows it */ });
  }
  document.addEventListener('pointerdown', goFullscreen, { once: true });
})();
