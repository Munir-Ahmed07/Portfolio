/* ==========================================================================
   SCROLL
   Lenis smooth scrolling wired to ScrollTrigger, plus every scroll-driven
   animation on the page.

   This is the highest-risk file in the build. The ordering notes below are
   not stylistic — each one is a specific way the page breaks if ignored.
   ========================================================================== */

window.PF = window.PF || {};

(function (PF) {
  'use strict';

  var u = PF.util;

  var lenis = null;
  var mm = null;          // gsap.matchMedia context
  var started = false;
  var lastHeight = 0;

  PF.scroll = {};

  /* ---------- Bootstrap ------------------------------------------------- */

  PF.scroll.init = function () {
    var g = window.gsap;
    var ST = window.ScrollTrigger;
    if (!g || !ST) { return; }

    // ignoreMobileResize stops the iOS URL bar showing/hiding from firing a
    // full refresh mid-scroll.
    ST.config({ ignoreMobileResize: true });

    // No Lenis under reduced motion — the browser's own scrolling is what the
    // visitor asked for.
    if (PF.env.hasLenis && PF.env.motionOK) {
      lenis = new window.Lenis({
        lerp: 0.1,
        wheelMultiplier: 1,
        smoothWheel: true,
        // Native touch scrolling beats a JS-lerped one on a phone: it keeps
        // the platform's own momentum and rubber-banding.
        syncTouch: false
      });

      // Parked until the preloader hands off, so nothing scrolls behind the
      // overlay.
      lenis.stop();

      /* Lenis in default (window) mode scrolls the real document, so
         ScrollTrigger's default scroller is already correct. Do NOT reach for
         scrollerProxy here — that is the Locomotive recipe, and with Lenis it
         double-counts offsets and kills position:sticky on the header. */
      lenis.on('scroll', ST.update);

      g.ticker.add(function (time) { lenis.raf(time * 1000); });
      g.ticker.lagSmoothing(0);
    }

    // Late images, the webfont swap and accordion height changes all move the
    // document without firing a resize event. One watcher covers all three.
    if ('ResizeObserver' in window) {
      lastHeight = document.body.scrollHeight;
      var ro = new ResizeObserver(u.debounce(function () {
        var h = document.body.scrollHeight;
        // Ignore sub-pixel noise, or the observer refreshes itself in a loop.
        if (Math.abs(h - lastHeight) < 2) { return; }
        lastHeight = h;
        PF.scroll.remeasure();
      }, 150));
      ro.observe(document.body);
    }

    if (document.fonts && document.fonts.ready) {
      // The 300-weight split heading is a different width from the fallback,
      // so every trigger below the fold shifts when the font swaps in.
      document.fonts.ready.then(function () { PF.scroll.remeasure(); })['catch'](function () {});
    }
  };

  PF.scroll.start = function () {
    started = true;
    if (lenis) { lenis.start(); }
  };

  PF.scroll.isActive = function () { return !!lenis && started; };

  PF.scroll.setPaused = function (paused) {
    if (!lenis) { return; }
    if (paused) { lenis.stop(); } else if (started) { lenis.start(); }
  };

  PF.scroll.to = function (targetEl) {
    var offset = -(document.getElementById('siteHeader') || { offsetHeight: 0 }).offsetHeight;

    if (lenis) {
      lenis.scrollTo(targetEl, { offset: offset, duration: 1.1 });
      return;
    }

    var top = 0;
    if (typeof targetEl !== 'number') {
      top = targetEl.getBoundingClientRect().top + window.pageYOffset + offset;
    }
    window.scrollTo({ top: top, behavior: PF.env.motionOK ? 'smooth' : 'auto' });
  };

  /* Re-measures everything after the document height changes. Debounced by
     callers — ScrollTrigger.refresh() forces layout on every trigger, so it
     must never run inside a scroll or pointermove handler. */
  PF.scroll.remeasure = function () {
    if (lenis && lenis.resize) { lenis.resize(); }
    if (window.ScrollTrigger) { window.ScrollTrigger.refresh(); }
  };

  /* ---------- Scroll-driven animations ----------------------------------- */

  PF.scroll.buildTriggers = function () {
    var g = window.gsap;
    var ST = window.ScrollTrigger;
    if (!g || !ST) { return; }

    /* Everything conditional goes through gsap.matchMedia(). When the visitor
       flips the OS motion setting or rotates a tablet across 860px, the whole
       context reverts itself — killing stale triggers and restoring inline
       styles. A hand-rolled `if (mq.matches)` leaks both. */
    mm = g.matchMedia();

    mm.add({
      motion: '(prefers-reduced-motion: no-preference)',
      desktop: '(min-width: 860px)'
    }, function (context) {
      var motion = context.conditions.motion;
      var desktop = context.conditions.desktop;

      if (!motion) { return; }

      /* --- Single-element reveals ------------------------------------- */
      u.qsa('.reveal__portfolio').forEach(function (el) {
        g.to(el, {
          opacity: 1,
          y: 0,
          duration: .9,
          ease: 'expo.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 88%',
            once: true,
            invalidateOnRefresh: true
          }
        });
      });

      /* --- Staggered children ----------------------------------------- */
      u.qsa('.reveal-stagger__portfolio').forEach(function (parent) {
        var kids = Array.prototype.slice.call(parent.children);
        if (!kids.length) { return; }

        g.to(kids, {
          opacity: 1,
          y: 0,
          duration: .8,
          ease: 'expo.out',
          stagger: .09,
          scrollTrigger: {
            trigger: parent,
            start: 'top 85%',
            once: true,
            invalidateOnRefresh: true
          }
        });
      });

      /* --- Section dividers: the animated line effect ------------------ */
      u.qsa('[data-divider]').forEach(function (line) {
        g.to(line, {
          scaleX: 1,
          duration: 1.2,
          ease: 'expo.out',
          scrollTrigger: {
            trigger: line,
            start: 'top 92%',
            once: true,
            invalidateOnRefresh: true,
            // The brighter leading edge is a ::after pseudo-element, which
            // cannot be tweened directly — CSS animates it off this class.
            onEnter: function () { line.classList.add('is-drawn'); }
          }
        });
      });

      /* --- Background grid lines --------------------------------------- */
      var gridSpans = u.qsa('.gridlines__portfolio span');
      if (gridSpans.length) {
        g.to(gridSpans, {
          scaleY: 1,
          duration: 1.6,
          ease: 'expo.out',
          stagger: .08,
          delay: .2
        });
      }

      /* --- Stat counters ------------------------------------------------ */
      u.qsa('[data-count]').forEach(function (el) {
        var end = parseFloat(el.getAttribute('data-count'));
        if (isNaN(end)) { return; }

        var decimals = parseInt(el.getAttribute('data-decimals'), 10) || 0;
        var suffix = el.getAttribute('data-suffix') || '';
        var finalText = el.textContent;   // authored value, restored on revert
        var obj = { v: 0 };

        ST.create({
          trigger: el,
          start: 'top 92%',
          once: true,
          onEnter: function () {
            g.to(obj, {
              v: end,
              duration: 1.4,
              ease: 'power2.out',
              onUpdate: function () {
                el.textContent = obj.v.toFixed(decimals) + suffix;
              },
              onComplete: function () { el.textContent = finalText; }
            });
          }
        });

        // If the context reverts mid-count, put the real number back.
        context.add(function () {
          return function () { el.textContent = finalText; };
        });
      });

      /* --- Hero parallax (desktop, pointer devices only) ---------------- */
      var photo = document.getElementById('heroPhoto');
      if (photo && desktop) {
        g.to(photo, {
          yPercent: -12,
          ease: 'none',
          scrollTrigger: {
            trigger: '.hero__portfolio',
            start: 'top top',
            end: 'bottom top',
            scrub: 0.6,
            invalidateOnRefresh: true
          }
        });
      }
    });
  };

  /* ---------- Fallback: no GSAP ------------------------------------------ */

  /* Runs when the CDN is unreachable. Uses IntersectionObserver so reveals
     still happen, and simply un-hides everything if even that is missing. */
  PF.scroll.fallback = function () {
    var targets = u.qsa('.reveal__portfolio, .reveal-stagger__portfolio > *');
    if (!targets.length) { return; }

    if (!('IntersectionObserver' in window)) {
      targets.forEach(function (el) { el.classList.add('is-inview'); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) { return; }
        entry.target.classList.add('is-inview');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0 });

    targets.forEach(function (el) { io.observe(el); });
  };

})(window.PF);
