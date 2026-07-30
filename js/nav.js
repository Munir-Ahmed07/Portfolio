/* ==========================================================================
   NAV
   Header scroll state, the mobile drawer, scroll-spy, anchor routing and the
   back-to-top button.

   Nothing in this file depends on GSAP or Lenis — it is the layer that keeps
   working when the CDN does not.
   ========================================================================== */

window.PF = window.PF || {};

(function (PF) {
  'use strict';

  var u = PF.util;

  /* ---------- Header scroll state -------------------------------------- */

  PF.nav = {};

  PF.nav.initHeader = function () {
    var header = document.getElementById('siteHeader');
    if (!header) { return; }

    var update = u.rafThrottle(function () {
      var y = window.pageYOffset || document.documentElement.scrollTop;
      header.classList.toggle('is-stuck', y > 20);
      header.classList.toggle('is-shrunk', y > 120);
    });

    u.on(window, 'scroll', update, { passive: true });
    update();
  };

  /* ---------- Mobile drawer -------------------------------------------- */

  PF.nav.initDrawer = function () {
    var toggle   = document.getElementById('navToggle');
    var drawer   = document.getElementById('navDrawer');
    var backdrop = document.getElementById('navBackdrop');
    if (!toggle || !drawer || !backdrop) { return; }

    var open = false;
    var links = u.qsa('.header__portfolio-drawer-link', drawer);

    function setOpen(next) {
      if (open === next) { return; }
      open = next;

      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');

      if (open) {
        drawer.hidden = false;
        backdrop.hidden = false;
        // Force a reflow so the transition runs from the closed transform
        // rather than snapping straight to open.
        void drawer.offsetWidth;
      }

      drawer.classList.toggle('is-open', open);
      backdrop.classList.toggle('is-open', open);
      document.documentElement.classList.toggle('is-locked', open);

      // The class lock alone does not always stop Lenis on touch devices.
      if (PF.scroll && PF.scroll.setPaused) { PF.scroll.setPaused(open); }

      if (open) {
        /* Two frames, not zero: the drawer is mid `visibility: hidden ->
           visible` transition, and focus() silently no-ops on an element that
           is not yet rendered. One rAF queues behind the style recalc, the
           second lands after it has been applied. */
        window.requestAnimationFrame(function () {
          window.requestAnimationFrame(function () {
            if (open && links[0]) { links[0].focus({ preventScroll: true }); }
          });
        });
      } else {
        toggle.focus({ preventScroll: true });
        // Wait for the slide-out before removing it from the a11y tree.
        setTimeout(function () {
          if (!open) { drawer.hidden = true; backdrop.hidden = true; }
        }, 600);
      }
    }

    u.on(toggle, 'click', function () { setOpen(!open); });
    u.on(backdrop, 'click', function () { setOpen(false); });

    links.forEach(function (link) {
      u.on(link, 'click', function () { setOpen(false); });
    });

    u.on(document, 'keydown', function (e) {
      if (!open) { return; }

      if (e.key === 'Escape') { setOpen(false); return; }

      /* Focus trap. The drawer covers the page, so tabbing out of it and into
         the content behind would strand a keyboard user somewhere they cannot
         see. Cycle within the drawer instead. */
      if (e.key !== 'Tab') { return; }

      var focusable = u.qsa('a[href], button:not([disabled])', drawer)
        .filter(function (el) { return el.offsetParent !== null; });
      if (!focusable.length) { return; }

      var first = focusable[0];
      var last = focusable[focusable.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      } else if (!drawer.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    });

    // Crossing into desktop layout with the drawer open would leave the
    // scroll lock on with nothing visible to close.
    PF.env.desktop.addEventListener('change', function (e) {
      if (e.matches) { setOpen(false); }
    });

    PF.nav.closeDrawer = function () { setOpen(false); };
  };

  /* ---------- Scroll spy ------------------------------------------------ */

  PF.nav.initSpy = function () {
    var links = u.qsa('.header__portfolio-nav-link, .header__portfolio-drawer-link');
    if (!links.length || !('IntersectionObserver' in window)) { return; }

    var sections = links
      .map(function (l) { return document.querySelector(l.getAttribute('href')); })
      .filter(Boolean);

    if (!sections.length) { return; }

    function activate(id) {
      links.forEach(function (link) {
        var on = link.getAttribute('href') === '#' + id;
        link.classList.toggle('is-active', on);
        if (on) { link.setAttribute('aria-current', 'page'); }
        else { link.removeAttribute('aria-current'); }
      });
    }

    // A band across the middle of the viewport: whichever section occupies it
    // is the one the visitor is reading.
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { activate(entry.target.id); }
      });
    }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });

    sections.forEach(function (s) { observer.observe(s); });
  };

  /* ---------- Anchor routing -------------------------------------------- */

  /* Hands in-page links to Lenis when it is running, so anchor jumps use the
     same easing as the rest of the page. Falls back to the native behaviour
     otherwise. */
  PF.nav.initAnchors = function () {
    u.on(document, 'click', function (e) {
      var link = e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!link) { return; }

      var hash = link.getAttribute('href');
      if (!hash || hash === '#' || hash.length < 2) { return; }

      var targetEl = document.querySelector(hash);
      if (!targetEl) { return; }

      if (PF.scroll && PF.scroll.to && PF.scroll.isActive()) {
        e.preventDefault();
        PF.scroll.to(targetEl);
        // Keep the address bar and browser history honest.
        if (history.replaceState) { history.replaceState(null, '', hash); }
      }
    });
  };

  /* ---------- Back to top ------------------------------------------------ */

  PF.nav.initToTop = function () {
    var btn = document.getElementById('toTop');
    if (!btn) { return; }

    var update = u.rafThrottle(function () {
      var y = window.pageYOffset || document.documentElement.scrollTop;
      btn.classList.toggle('is-visible', y > window.innerHeight * 0.8);
    });

    u.on(window, 'scroll', update, { passive: true });
    update();

    u.on(btn, 'click', function () {
      if (PF.scroll && PF.scroll.to && PF.scroll.isActive()) {
        PF.scroll.to(0);
      } else {
        window.scrollTo({
          top: 0,
          behavior: PF.env.motionOK ? 'smooth' : 'auto'
        });
      }
    });
  };

  /* ---------- Footer year ------------------------------------------------- */

  PF.nav.initFooterYear = function () {
    var el = document.getElementById('footerYear');
    if (el) { el.textContent = String(new Date().getFullYear()); }
  };

})(window.PF);
