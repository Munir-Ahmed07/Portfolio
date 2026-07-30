IMAGE SLOTS — how to swap in your own pictures
==============================================

Every image below is a PLACEHOLDER. To use your own picture, simply
OVERWRITE the file with the same name. You do NOT need to touch any
HTML or CSS — the filenames are already wired up.


YOUR PHOTO (3 slots)
--------------------

  me-hero.png     700 x 800 px    Big photo in the hero, top-right of the page.
  me-about.png    560 x 640 px    Photo inside the "About Me" card.
  me-cta.png      560 x 640 px    Photo on the orange "Got a store to build?" banner.

  You can use the SAME photo in all three slots — just save it three times
  under the three names above.

  TIP: the original design uses a cut-out character with no background, so a
  PNG with a TRANSPARENT background looks best (especially me-cta.png, which
  sits on the orange banner and is meant to overflow the banner's edge).
  Free background remover: https://www.remove.bg

  Keep the photo roughly portrait (taller than wide) and make sure your head
  is near the top of the frame — the CSS bottom-aligns these images.


PROJECT SCREENSHOTS (3 slots)
-----------------------------

  project-1.png   720 x 480 px    First card in the "Selected Work" section.
  project-2.png   720 x 480 px    Second card.
  project-3.png   720 x 480 px    Third card.

  Use a 3:2 landscape screenshot of each Shopify store you built.
  The project titles, descriptions, tech tags and links are edited in
  index.html — search for `work__portfolio-card`.


OTHER FILES
-----------

  ../favicon.svg              The small icon shown in the browser tab.
  ../cv/Munir-Ahmed-CV.png    The file the "Download CV" buttons point to.

  To hand out a PDF instead of a PNG, drop your PDF in ../cv/ and then
  update the two `href` values in index.html (hero button + footer button)
  from `assets/cv/Munir-Ahmed-CV.png` to `assets/cv/Munir-Ahmed-CV.pdf`.
