/* ==========================================================================
   CUSTOM CURSOR
   A solid dot that tracks the pointer tightly, and a larger ring that trails
   behind it, growing over anything interactive.

   Only ever constructed on a fine pointer with motion allowed and GSAP
   present. On touch, under reduced motion, or with the CDN blocked, the
   native cursor is left completely alone.
   ========================================================================== */

window.PF = window.PF || {};

(function (PF) {
  'use strict';

  var u = PF.util;

  PF.cursor = {};

  PF.cursor.init = function () {
    if (!PF.env.cursorOK) { return; }

    var dot  = document.getElementById('cursorDot');
    var ring = document.getElementById('cursorRing');
    if (!dot || !ring) { return; }

    var g = window.gsap;
    var html = document.documentElement;

    /* The four setters are created ONCE, here. Creating quickTo instances
       inside the pointermove handler is the classic source of cursor jank —
       it allocates two tweens per frame. */
    var dotX  = g.quickTo(dot,  'x', { duration: 0.12, ease: 'power3.out' });
    var dotY  = g.quickTo(dot,  'y', { duration: 0.12, ease: 'power3.out' });
    var ringX = g.quickTo(ring, 'x', { duration: 0.42, ease: 'power3.out' });
    var ringY = g.quickTo(ring, 'y', { duration: 0.42, ease: 'power3.out' });

    var visible = false;

    u.on(window, 'pointermove', function (e) {
      // The handler does nothing but forward coordinates.
      dotX(e.clientX);  dotY(e.clientY);
      ringX(e.clientX); ringY(e.clientY);

      if (!visible) {
        visible = true;
        html.classList.add('has-cursor');
      }
    }, { passive: true });

    // Leaving the window entirely should not strand the cursor at the edge.
    u.on(document, 'mouseleave', function () {
      g.to([dot, ring], { autoAlpha: 0, duration: .2 });
    });
    u.on(document, 'mouseenter', function () {
      g.to([dot, ring], { autoAlpha: 1, duration: .2 });
    });

    u.on(window, 'pointerdown', function () { html.classList.add('cursor-down'); });
    u.on(window, 'pointerup',   function () { html.classList.remove('cursor-down'); });

    /* Hover states are delegated rather than bound per element, so cards and
       links added later still get them, and there are no listener leaks. */
    var HOVER_SEL = 'a, button, [role="button"], .card__portfolio, .chip__portfolio, ' +
                    '.skills__portfolio-trigger, .contact__portfolio-social';
    var TEXT_SEL = 'input, textarea, select';

    u.on(document, 'pointerover', function (e) {
      if (!e.target.closest) { return; }
      html.classList.toggle('cursor-hover', !!e.target.closest(HOVER_SEL));
      html.classList.toggle('cursor-text',  !!e.target.closest(TEXT_SEL));
    }, { passive: true });

    // A pointer that leaves the document without a matching `over` would
    // otherwise leave the grown ring stuck open.
    u.on(document, 'pointerout', function (e) {
      if (!e.relatedTarget) {
        html.classList.remove('cursor-hover', 'cursor-text');
      }
    }, { passive: true });
  };

})(window.PF);
