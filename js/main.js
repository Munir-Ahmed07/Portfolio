/* ==========================================================================
   MAIN — boot orchestrator

   NOTE FOR FUTURE EDITORS: these are classic scripts on purpose, not ES
   modules. This site has no build step and is meant to open by double-clicking
   index.html; `type="module"` fails under file:// with an opaque CORS error.
   Please do not "modernise" this to imports without also adding a dev server.

   The ordering in onReady() is load-bearing. Each step is commented with what
   breaks if it moves.
   ========================================================================== */

window.PF = window.PF || {};

(function (PF) {
  'use strict';

  var html = document.documentElement;

  function boot() {
    // DOMContentLoaded and the already-parsed path can both land here.
    if (window.__pfBooted) { return; }
    window.__pfBooted = true;

    /* --- 1. The layer that never depends on a CDN ----------------------
       Everything here works with GSAP and Lenis absent, so it runs first and
       unconditionally. If the network dies after this point, the site is
       still fully functional. */
    PF.nav.initHeader();
    PF.nav.initDrawer();
    PF.nav.initSpy();
    PF.nav.initAnchors();
    PF.nav.initToTop();
    PF.nav.initFooterYear();
    PF.accordion.init();
    PF.contact.init();

    /* --- 2. The motion layer, created but parked ----------------------- */
    if (PF.env.hasGsap) {
      window.gsap.registerPlugin(window.ScrollTrigger);

      PF.scroll.init();            // Lenis constructed in a stopped state
      PF.scroll.buildTriggers();   // sets the initial hidden states, invisibly
                                   // behind the preloader overlay
      PF.cursor.init();
      PF.effects.initMagnetic();
      PF.effects.initTilt();
    } else {
      // CDN unreachable. Drop the gate class so motion.css stops hiding
      // anything, and fall back to an IntersectionObserver for reveals.
      html.classList.add('no-gsap');
      PF.scroll.fallback();
    }

    /* --- 3. The preloader owns the handoff ------------------------------ */
    PF.preloader.init(onReady);
  }

  function onReady() {
    // a. The 6s watchdog in <head> is no longer needed.
    if (window.__pfWatchdog) {
      clearTimeout(window.__pfWatchdog);
      window.__pfWatchdog = null;
    }

    // b. Unlock scrolling FIRST. This restores the scrollbar, which on Windows
    //    widens the content by ~15px, rewraps text, and therefore changes the
    //    height of everything below the fold.
    html.classList.remove('is-loading');

    // c. Hand scrolling to Lenis now that there is something to scroll.
    if (PF.scroll.start) { PF.scroll.start(); }

    // d. Only once the overlay is actually gone and the layout has settled is
    //    it safe to measure. Refreshing any earlier bakes in the no-scrollbar
    //    widths, and every reveal then fires at the wrong scroll position.
    PF.preloader.exit(function () {
      if (window.ScrollTrigger) { window.ScrollTrigger.refresh(); }

      PF.effects.heroIntro();
      if (PF.accordion.playInitial) { PF.accordion.playInitial(); }

      html.classList.add('is-ready');
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }

  /* Back-navigation restores the DOM from the bfcache but does not necessarily
     re-fire `load`. Without this the overlay can reappear and never leave. */
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) { return; }
    html.classList.remove('is-loading');
    if (PF.preloader.forceFinish) { PF.preloader.forceFinish(); }
  });

})(window.PF);
