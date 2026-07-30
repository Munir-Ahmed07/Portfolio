/* ==========================================================================
   ACCORDION
   The Skills list. Animates panel height with GSAP when available, degrades
   to an instant `hidden` toggle when not, and follows the WAI-ARIA APG
   keyboard pattern either way.

   `aria-expanded` is the single source of truth for the open state — there is
   no parallel `.is-open` class to drift out of sync with it, and the CSS keys
   the chevron rotation off the attribute directly.
   ========================================================================== */

window.PF = window.PF || {};

(function (PF) {
  'use strict';

  var u = PF.util;

  PF.accordion = {};

  PF.accordion.init = function () {
    var root = document.getElementById('skillsAccordion');
    if (!root) { return; }

    var triggers = u.qsa('.skills__portfolio-trigger', root);
    if (!triggers.length) { return; }

    var g = PF.env.hasGsap ? window.gsap : null;

    /* Height changes here make every ScrollTrigger below this section stale,
       and Lenis caches the document height with no resize event to tell it
       otherwise. Both need nudging — debounced, because a fast click-through
       of four rows would otherwise force four full layout passes. */
    var settle = u.debounce(function () {
      if (PF.scroll && PF.scroll.remeasure) { PF.scroll.remeasure(); }
    }, 60);

    function panelOf(trigger) {
      return document.getElementById(trigger.getAttribute('aria-controls'));
    }

    /* Runs the proficiency bars once, the first time a panel is opened. */
    function playBars(panel) {
      if (panel.dataset.played === 'true') { return; }
      panel.dataset.played = 'true';

      var fills = u.qsa('.skills__portfolio-bar-track i', panel);
      if (!fills.length) { return; }

      if (!g || !PF.env.motionOK) { return; }  // CSS resting state is already correct

      g.fromTo(fills,
        { scaleX: 0 },
        {
          // scaleX, never width: a transform is compositor-only, width forces
          // a layout pass on every frame.
          scaleX: function (i, el) {
            return u.cssNumber(el.parentElement, '--level', 1);
          },
          transformOrigin: 'left center',
          duration: .9,
          ease: 'expo.out',
          stagger: .06
        });
    }

    function open(trigger) {
      var panel = panelOf(trigger);
      if (!panel) { return; }

      trigger.setAttribute('aria-expanded', 'true');
      panel.hidden = false;

      if (!g || !PF.env.motionOK) {
        playBars(panel);
        settle();
        return;
      }

      g.set(panel, { height: 0, overflow: 'hidden' });
      g.to(panel, {
        height: 'auto',
        duration: .55,
        ease: 'power3.inOut',
        onComplete: function () {
          // Release the fixed height so the panel can reflow with the viewport.
          g.set(panel, { height: 'auto', clearProps: 'overflow' });
          playBars(panel);
          settle();
        }
      });

      g.fromTo(u.qsa('.skills__portfolio-bar', panel),
        { autoAlpha: 0, y: 10 },
        { autoAlpha: 1, y: 0, duration: .5, ease: 'power2.out', stagger: .05, delay: .15 });
    }

    function close(trigger) {
      var panel = panelOf(trigger);
      if (!panel) { return; }

      trigger.setAttribute('aria-expanded', 'false');

      if (!g || !PF.env.motionOK) {
        panel.hidden = true;
        settle();
        return;
      }

      g.to(panel, {
        height: 0,
        overflow: 'hidden',
        duration: .4,
        ease: 'power3.inOut',
        onComplete: function () {
          panel.hidden = true;
          g.set(panel, { clearProps: 'height,overflow' });
          settle();
        }
      });
    }

    function isOpen(trigger) {
      return trigger.getAttribute('aria-expanded') === 'true';
    }

    triggers.forEach(function (trigger, i) {
      u.on(trigger, 'click', function () {
        var wasOpen = isOpen(trigger);

        // Single-open, but the open row can be closed — an all-collapsed list
        // is a valid state, and disabling the open trigger confuses people.
        triggers.forEach(function (other) {
          if (other !== trigger && isOpen(other)) { close(other); }
        });

        if (wasOpen) { close(trigger); } else { open(trigger); }
      });

      u.on(trigger, 'keydown', function (e) {
        var next = null;

        switch (e.key) {
          case 'ArrowDown': next = triggers[(i + 1) % triggers.length]; break;
          case 'ArrowUp':   next = triggers[(i - 1 + triggers.length) % triggers.length]; break;
          case 'Home':      next = triggers[0]; break;
          case 'End':       next = triggers[triggers.length - 1]; break;
          default: return;   // Enter and Space are handled natively by <button>
        }

        e.preventDefault();
        next.focus();
      });
    });

    // The first row ships open in the markup so the section is not a wall of
    // closed rows before JS runs. Play its bars once the page is ready.
    var initiallyOpen = triggers.filter(isOpen);
    initiallyOpen.forEach(function (trigger) {
      var panel = panelOf(trigger);
      if (panel) { PF.accordion.pendingBars = panel; }
    });

    PF.accordion.playInitial = function () {
      if (PF.accordion.pendingBars) { playBars(PF.accordion.pendingBars); }
    };
  };

})(window.PF);
