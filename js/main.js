/* ==========================================================================
   main.js — behaviour for the portfolio.
   Plain JavaScript, no frameworks or libraries.

   Every init function bails out quietly if its markup is missing, so the
   page keeps working if a section is removed from index.html.
   ========================================================================== */

(function () {
  'use strict';

  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var DESKTOP_QUERY = '(min-width: 860px)';

  /* ------------------------------------------------------------------------
     Mobile drawer
     ------------------------------------------------------------------------ */
  function initMobileNav() {
    var toggle = document.getElementById('navToggle');
    var drawer = document.getElementById('mobileDrawer');
    var backdrop = document.getElementById('navBackdrop');
    var closeBtn = document.getElementById('navClose');

    if (!toggle || !drawer || !backdrop) return;

    var isOpen = false;

    function open() {
      if (isOpen) return;
      isOpen = true;

      // Clipping the root freezes the page in place; see html.is-locked in
      // base.css. Nothing to save or restore, so the scroll position cannot
      // be lost on the way back out.
      document.documentElement.classList.add('is-locked');

      drawer.hidden = false;
      backdrop.hidden = false;

      // Next frame, so the transition has a starting state to animate from.
      requestAnimationFrame(function () {
        drawer.classList.add('is-open');
        backdrop.classList.add('is-open');
      });

      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', 'Close navigation menu');

      // preventScroll matters: focusing scrolls the element into view by
      // default, which would yank the frozen page to a different offset.
      if (closeBtn) closeBtn.focus({ preventScroll: true });
      document.addEventListener('keydown', onKeydown);
    }

    function close() {
      if (!isOpen) return;
      isOpen = false;

      drawer.classList.remove('is-open');
      backdrop.classList.remove('is-open');

      document.documentElement.classList.remove('is-locked');

      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open navigation menu');
      // Without preventScroll this jumps the page back to the header.
      toggle.focus({ preventScroll: true });

      document.removeEventListener('keydown', onKeydown);

      // Hide only once the slide-out has finished, so it stays animatable.
      window.setTimeout(function () {
        if (isOpen) return;
        drawer.hidden = true;
        backdrop.hidden = true;
      }, 300);
    }

    function onKeydown(event) {
      if (event.key === 'Escape') close();
    }

    toggle.addEventListener('click', function () {
      if (isOpen) {
        close();
      } else {
        open();
      }
    });

    backdrop.addEventListener('click', close);
    if (closeBtn) closeBtn.addEventListener('click', close);

    // Any in-drawer link closes the menu before the page scrolls.
    drawer.addEventListener('click', function (event) {
      if (event.target.closest('a[href^="#"]')) close();
    });

    // Rotating a phone into a tablet-width viewport reveals the desktop nav.
    window.matchMedia(DESKTOP_QUERY).addEventListener('change', function (event) {
      if (event.matches) close();
    });
  }

  /* ------------------------------------------------------------------------
     Header shadow once scrolled
     ------------------------------------------------------------------------ */
  function initHeaderScroll() {
    var header = document.getElementById('siteHeader');
    if (!header) return;

    var ticking = false;

    function update() {
      header.classList.toggle('is-stuck', window.scrollY > 20);
      ticking = false;
    }

    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    }, { passive: true });

    update();
  }

  /* ------------------------------------------------------------------------
     Active nav link follows the section in view
     ------------------------------------------------------------------------ */
  function initScrollSpy() {
    var links = document.querySelectorAll('.header__portfolio-nav-link[href^="#"]');
    if (!links.length || !('IntersectionObserver' in window)) return;

    var drawerLinks = document.querySelectorAll('.header__portfolio-drawer-link[href^="#"]');
    var sections = [];

    links.forEach(function (link) {
      var section = document.querySelector(link.getAttribute('href'));
      if (section) sections.push(section);
    });

    if (!sections.length) return;

    function setActive(id) {
      function apply(link) {
        var match = link.getAttribute('href') === '#' + id;
        link.classList.toggle('is-active', match);
        if (match) {
          link.setAttribute('aria-current', 'page');
        } else {
          link.removeAttribute('aria-current');
        }
      }

      links.forEach(apply);
      drawerLinks.forEach(apply);
    }

    var observer = new IntersectionObserver(function (entries) {
      // Pick the entry closest to the top of the viewport among those visible.
      var best = null;

      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        if (!best || entry.boundingClientRect.top < best.boundingClientRect.top) {
          best = entry;
        }
      });

      if (best) setActive(best.target.id);
    }, {
      // Band across the upper-middle of the viewport.
      rootMargin: '-45% 0px -45% 0px',
      threshold: 0
    });

    sections.forEach(function (section) {
      observer.observe(section);
    });
  }

  /* ------------------------------------------------------------------------
     Reveal on scroll
     ------------------------------------------------------------------------ */
  function initReveal() {
    var items = document.querySelectorAll('.reveal__portfolio');
    if (!items.length) return;

    // With motion turned down, or without observer support, just show them.
    if (prefersReducedMotion.matches || !('IntersectionObserver' in window)) {
      items.forEach(function (item) {
        item.classList.add('is-visible');
      });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
      // threshold 0 rather than a ratio: an element taller than the viewport
      // can never reach a high ratio, and would otherwise never reveal.
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });

    items.forEach(function (item) {
      observer.observe(item);
    });
  }

  /* ------------------------------------------------------------------------
     Work carousel — dots on mobile, inert on the desktop grid
     ------------------------------------------------------------------------ */
  function initWorkCarousel() {
    var track = document.getElementById('workTrack');
    var dotsWrap = document.getElementById('workDots');
    if (!track || !dotsWrap) return;

    var cards = Array.prototype.slice.call(track.children);
    if (cards.length < 2) return;

    var desktop = window.matchMedia(DESKTOP_QUERY);
    var dots = [];
    var current = 0;
    var ticking = false;

    cards.forEach(function (card, index) {
      var dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'work__portfolio-dot' + (index === 0 ? ' is-active' : '');
      dot.setAttribute('aria-label', 'Show project ' + (index + 1) + ' of ' + cards.length);
      dot.addEventListener('click', function () {
        track.scrollTo({
          left: card.offsetLeft - track.offsetLeft,
          behavior: prefersReducedMotion.matches ? 'auto' : 'smooth'
        });
      });
      dotsWrap.appendChild(dot);
      dots.push(dot);
    });

    function setActive(index) {
      if (index === current) return;
      current = index;
      dots.forEach(function (dot, i) {
        dot.classList.toggle('is-active', i === index);
      });
    }

    function update() {
      ticking = false;
      if (desktop.matches) return;

      // Whichever card's left edge is nearest the track's left edge wins.
      var origin = track.scrollLeft;
      var nearest = 0;
      var shortest = Infinity;

      cards.forEach(function (card, index) {
        var distance = Math.abs(card.offsetLeft - track.offsetLeft - origin);
        if (distance < shortest) {
          shortest = distance;
          nearest = index;
        }
      });

      setActive(nearest);
    }

    track.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    }, { passive: true });

    // Keyboard users reach the projects by tabbing through the cards, which
    // scrolls the snap container natively, and the dots are real buttons.
    // No arrow-key handler here on purpose: keydown would bubble up from a
    // focused link inside a card and steal the arrow keys from page scrolling.

    // Reset to the first card when the grid takes over, so returning to a
    // narrow viewport does not leave the dots out of sync.
    desktop.addEventListener('change', function (event) {
      if (event.matches) {
        track.scrollLeft = 0;
        setActive(0);
      }
    });

    update();
  }

  /* ------------------------------------------------------------------------
     Count up the About stats, once
     ------------------------------------------------------------------------ */
  function initCounters() {
    var values = document.querySelectorAll('.about__portfolio-stat-value[data-count]');
    if (!values.length) return;

    if (prefersReducedMotion.matches || !('IntersectionObserver' in window)) return;

    function run(el) {
      var target = parseInt(el.getAttribute('data-count'), 10);
      if (isNaN(target)) return;

      // The markup already holds the correct final label, so restore it
      // verbatim on the last frame rather than trusting the computed value.
      var finalText = el.textContent;
      var suffix = el.getAttribute('data-suffix') || '';
      var duration = 1100;
      var start = null;

      function frame(now) {
        if (start === null) start = now;

        var progress = Math.min(1, (now - start) / duration);

        if (progress >= 1) {
          el.textContent = finalText;
          return;
        }

        // Ease-out so it decelerates into the final number.
        var eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.round(target * eased) + suffix;
        requestAnimationFrame(frame);
      }

      el.textContent = '0' + suffix;
      requestAnimationFrame(frame);
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        run(entry.target);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.6 });

    values.forEach(function (value) {
      observer.observe(value);
    });
  }

  /* ------------------------------------------------------------------------
     Back to top
     ------------------------------------------------------------------------ */
  function initBackToTop() {
    var button = document.getElementById('backToTop');
    if (!button) return;

    var ticking = false;

    function update() {
      button.classList.toggle('is-visible', window.scrollY > 400);
      ticking = false;
    }

    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    }, { passive: true });

    button.addEventListener('click', function () {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion.matches ? 'auto' : 'smooth'
      });
    });

    update();
  }

  /* ------------------------------------------------------------------------
     Footer year
     ------------------------------------------------------------------------ */
  function initFooterYear() {
    var year = document.getElementById('footerYear');
    if (year) year.textContent = new Date().getFullYear();
  }

  /* ------------------------------------------------------------------------
     Go
     ------------------------------------------------------------------------ */
  initMobileNav();
  initHeaderScroll();
  initScrollSpy();
  initReveal();
  initWorkCarousel();
  initCounters();
  initBackToTop();
  initFooterYear();
}());
