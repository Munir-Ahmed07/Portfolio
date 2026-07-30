/* ==========================================================================
   ENV
   Feature and preference detection, plus the handful of DOM helpers every
   other module uses. Nothing here touches the page — it only reports on it.
   ========================================================================== */

window.PF = window.PF || {};

(function (PF) {
  'use strict';

  function mq(query) {
    // Older Safari lacks addEventListener on MediaQueryList; a stub keeps the
    // call sites from having to branch.
    var m = window.matchMedia
      ? window.matchMedia(query)
      : { matches: false, addEventListener: function () {}, addListener: function () {} };

    if (!m.addEventListener && m.addListener) {
      m.addEventListener = function (_, fn) { m.addListener(fn); };
    }
    return m;
  }

  var reduce = mq('(prefers-reduced-motion: reduce)');
  var finePointer = mq('(hover: hover) and (pointer: fine)');

  PF.env = {
    reduce: reduce,
    finePointer: finePointer,
    desktop: mq('(min-width: 860px)'),

    get hasGsap()  { return typeof window.gsap !== 'undefined'; },
    get hasLenis() { return typeof window.Lenis !== 'undefined'; },

    get motionOK() { return !reduce.matches; },
    get cursorOK() { return finePointer.matches && !reduce.matches && typeof window.gsap !== 'undefined'; }
  };

  PF.util = {
    qs: function (sel, root) { return (root || document).querySelector(sel); },

    qsa: function (sel, root) {
      return Array.prototype.slice.call((root || document).querySelectorAll(sel));
    },

    on: function (el, type, fn, opts) {
      if (el) { el.addEventListener(type, fn, opts); }
    },

    /* Coalesces a stream of events down to one call per animation frame.
       Used for scroll and pointer handlers, never for anything that measures
       layout synchronously. */
    rafThrottle: function (fn) {
      var ticking = false;
      var lastArgs;
      return function () {
        lastArgs = arguments;
        if (ticking) { return; }
        ticking = true;
        window.requestAnimationFrame(function () {
          ticking = false;
          fn.apply(null, lastArgs);
        });
      };
    },

    debounce: function (fn, wait) {
      var t;
      return function () {
        var args = arguments;
        clearTimeout(t);
        t = setTimeout(function () { fn.apply(null, args); }, wait);
      };
    },

    clamp: function (v, min, max) { return v < min ? min : (v > max ? max : v); },

    lerp: function (a, b, t) { return a + (b - a) * t; },

    /* Reads a numeric custom property off an element, e.g. `--level: .95`. */
    cssNumber: function (el, prop, fallback) {
      var raw = getComputedStyle(el).getPropertyValue(prop);
      var n = parseFloat(raw);
      return isNaN(n) ? fallback : n;
    }
  };

  /* Keep the CSS tier in sync if the visitor flips the OS motion setting while
     the page is open. GSAP contexts revert themselves via gsap.matchMedia(). */
  PF.env.reduce.addEventListener('change', function (e) {
    document.documentElement.classList.toggle('reduce-motion', e.matches);
    if (e.matches) { document.documentElement.classList.remove('has-cursor'); }
  });

})(window.PF);
