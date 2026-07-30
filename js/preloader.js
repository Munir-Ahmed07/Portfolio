/* ==========================================================================
   PRELOADER
   Counts to 100 against real load signals, then wipes away and hands off.

   The one rule this file exists to enforce: the visitor can never be trapped
   behind the overlay. Every asset promise is caught, `finish()` is idempotent,
   there is a hard 4s ceiling here, and index.html has a 6s watchdog above
   that in case this script never runs at all.
   ========================================================================== */

window.PF = window.PF || {};

(function (PF) {
  'use strict';

  var MIN_MS = 650;   // even a warm cache gets a beat, so the brand registers
  var MAX_MS = 4000;  // hard ceiling: finish regardless of what is outstanding

  var overlay, bar, count;
  var target = 0;      // where the real signals say we are
  var shown = 0;       // where the counter has eased to
  var startedAt = 0;
  var done = false;
  var rafId = null;
  var onReady = null;

  function bump(amount) {
    target = Math.min(100, target + amount);
  }

  function tick() {
    // Ease toward the target so the number always moves, even while a single
    // slow asset holds the real value still.
    shown = shown + (target - shown) * 0.08;
    if (target - shown < 0.5) { shown = target; }

    if (count) { count.textContent = Math.round(shown) + '%'; }
    if (bar) { bar.style.transform = 'scaleX(' + (shown / 100) + ')'; }

    var elapsed = Date.now() - startedAt;

    if ((shown >= 99.5 && elapsed >= MIN_MS) || elapsed >= MAX_MS) {
      finish();
      return;
    }
    rafId = window.requestAnimationFrame(tick);
  }

  function finish() {
    if (done) { return; }
    done = true;
    if (rafId) { window.cancelAnimationFrame(rafId); rafId = null; }

    if (count) { count.textContent = '100%'; }
    if (bar) { bar.style.transform = 'scaleX(1)'; }

    if (typeof onReady === 'function') {
      var cb = onReady;
      onReady = null;
      cb();
    }
  }

  PF.preloader = {

    init: function (ready) {
      onReady = ready;
      overlay = document.getElementById('preloader');
      bar = document.getElementById('preloaderBar');
      count = document.getElementById('preloaderCount');
      startedAt = Date.now();

      if (!overlay) { finish(); return; }

      // --- Real signals, each weighted. All failures are swallowed: a font
      //     that never resolves or an image that 404s must not hold the gate.
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () { bump(25); })['catch'](function () { bump(25); });
      } else {
        bump(25);
      }

      var hero = document.querySelector('.hero__portfolio-photo');
      if (hero && hero.decode) {
        hero.decode().then(function () { bump(35); })['catch'](function () { bump(35); });
      } else if (hero && !hero.complete) {
        hero.addEventListener('load',  function () { bump(35); }, { once: true });
        hero.addEventListener('error', function () { bump(35); }, { once: true });
      } else {
        bump(35);
      }

      if (document.readyState === 'complete') {
        bump(40);
      } else {
        window.addEventListener('load', function () { bump(40); }, { once: true });
      }

      // Under reduced motion there is no counter to watch, so hold only long
      // enough for the wordmark to register and move on.
      if (!PF.env.motionOK) {
        setTimeout(finish, 400);
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    },

    /* Wipes the overlay upward and removes it from the DOM, then calls back.
       The callback is what triggers ScrollTrigger.refresh() — it must not run
       until the overlay is actually gone and the scrollbar is back. */
    exit: function (after) {
      var callAfter = function () {
        if (overlay && overlay.parentNode) { overlay.parentNode.removeChild(overlay); }
        if (typeof after === 'function') { after(); }
      };

      if (!overlay) { callAfter(); return; }

      if (!PF.env.hasGsap || !PF.env.motionOK) {
        overlay.classList.add('is-done');
        overlay.style.transition = 'opacity .25s linear';
        setTimeout(callAfter, PF.env.motionOK ? 260 : 60);
        return;
      }

      var tl = window.gsap.timeline({ onComplete: callAfter });

      tl.to(overlay.querySelector('.preloader__portfolio-line'), {
        y: -24, autoAlpha: 0, duration: .5, ease: 'power3.inOut'
      });
      tl.to(overlay.querySelector('.preloader__portfolio-meta'), {
        y: -16, autoAlpha: 0, duration: .4, ease: 'power3.inOut'
      }, '<0.05');
      tl.to(overlay, {
        clipPath: 'inset(0% 0% 100% 0%)',
        duration: .9,
        ease: 'expo.inOut'
      }, '-=0.2');
    },

    /* Escape hatch for bfcache restores, where the DOM comes back but the
       load event may not fire again. */
    forceFinish: function () {
      target = 100;
      finish();
    }
  };

})(window.PF);
