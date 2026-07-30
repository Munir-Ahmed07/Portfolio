/* ==========================================================================
   EFFECTS
   Pointer-driven flourishes and the hero entrance. All of it is optional
   polish — nothing here is required for the page to work, which is why it
   boots last and bails out first.
   ========================================================================== */

window.PF = window.PF || {};

(function (PF) {
  'use strict';

  var u = PF.util;

  PF.effects = {};

  /* ---------- Magnetic buttons ------------------------------------------ */

  /* Buttons drift a few pixels toward the cursor while it is over them, then
     spring back. Desktop pointer only — on touch there is no hover state for
     this to belong to. */
  PF.effects.initMagnetic = function () {
    if (!PF.env.hasGsap || !PF.env.motionOK || !PF.env.finePointer.matches) { return; }

    var g = window.gsap;
    var STRENGTH = 0.28;   // fraction of the distance from centre to travel

    u.qsa('[data-magnetic]').forEach(function (el) {
      var xTo = g.quickTo(el, 'x', { duration: 0.4, ease: 'power3.out' });
      var yTo = g.quickTo(el, 'y', { duration: 0.4, ease: 'power3.out' });

      u.on(el, 'pointermove', function (e) {
        var r = el.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * STRENGTH);
        yTo((e.clientY - (r.top + r.height / 2)) * STRENGTH);
      });

      u.on(el, 'pointerleave', function () {
        g.to(el, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1, 0.4)' });
      });
    });
  };

  /* ---------- Hero portrait tilt ----------------------------------------- */

  PF.effects.initTilt = function () {
    if (!PF.env.hasGsap || !PF.env.motionOK || !PF.env.finePointer.matches) { return; }

    var el = document.querySelector('[data-tilt]');
    if (!el) { return; }

    var g = window.gsap;
    var MAX = 7;   // degrees

    var rotX = g.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3.out' });
    var rotY = g.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3.out' });

    g.set(el, { transformPerspective: 900, transformOrigin: 'center center' });

    // Tracks the whole hero rather than the image, so the portrait responds
    // as the cursor crosses the copy too.
    var scope = document.querySelector('.hero__portfolio') || el;

    u.on(scope, 'pointermove', function (e) {
      var r = scope.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width  - 0.5;
      var py = (e.clientY - r.top)  / r.height - 0.5;
      rotY(px * MAX * 2);
      rotX(-py * MAX);
    });

    u.on(scope, 'pointerleave', function () {
      g.to(el, { rotationX: 0, rotationY: 0, duration: 0.9, ease: 'power3.out' });
    });
  };

  /* ---------- Hero entrance ---------------------------------------------- */

  /* Deliberately a plain timeline, never a ScrollTrigger. The hero is on
     screen at scroll 0, so a trigger would fire behind the preloader overlay
     and be finished before anyone saw it. This is played by main.js only
     after the overlay has lifted. */
  PF.effects.heroIntro = function () {
    if (!PF.env.hasGsap || !PF.env.motionOK) { return; }

    var items = u.qsa('[data-hero-in]');
    if (!items.length) { return; }

    window.gsap.to(items, {
      opacity: 1,
      y: 0,
      duration: 1,
      ease: 'expo.out',
      stagger: 0.09
    });
  };

})(window.PF);
