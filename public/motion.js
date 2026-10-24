/* RAPLIART motion layer: GSAP + ScrollTrigger + Lenis, with reduced-motion support. */
(() => {
  'use strict';
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const init = () => {
    if (reduced) {
      document.documentElement.classList.add('reduce-motion');
      return;
    }

    // Lenis provides smooth scrolling when its CDN bundle is available.
    let lenis = null;
    if (typeof window.Lenis === 'function') {
      try {
        lenis = new window.Lenis({
          duration: 1.05,
          smoothWheel: true,
          wheelMultiplier: 0.9,
          touchMultiplier: 1.15,
          anchors: true
        });
        if (window.gsap && window.ScrollTrigger) {
          window.gsap.registerPlugin(window.ScrollTrigger);
          lenis.on('scroll', window.ScrollTrigger.update);
          window.gsap.ticker.add((time) => lenis.raf(time * 1000));
          window.gsap.ticker.lagSmoothing(0);
        } else {
          const raf = (time) => { lenis.raf(time); requestAnimationFrame(raf); };
          requestAnimationFrame(raf);
        }
      } catch (err) { console.warn('RAPLIART: Lenis gagal dimulai; memakai scroll browser.', err); }
    } else {
      document.documentElement.style.scrollBehavior = 'smooth';
    }

    const gsap = window.gsap;
    if (!gsap) {
      document.documentElement.classList.add('motion-fallback');
      return;
    }
    gsap.set(document.body, { opacity: 1 });

    // Restrained, premium entrance motion; avoids rewriting existing page logic.
    const selectors = [
      'header', '.topbar', '.navbar', '.sidebar', '.page-header',
      '.profile-card', '.composer', '.post-card', '.story-item', '.story-card',
      '.settings-card', '.setting-card', '.settings-section', '.music-player',
      '.panel', '.card', 'main > h1', 'main > h2'
    ];
    const nodes = [...new Set(selectors.flatMap(sel => [...document.querySelectorAll(sel)]))]
      .filter(el => !el.closest('template') && el.getBoundingClientRect().width > 0);

    if (nodes.length) {
      gsap.fromTo(nodes,
        { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.62, stagger: 0.055, ease: 'power2.out', clearProps: 'transform,opacity' }
      );
    }

    // Reveal longer-page sections only when they enter the viewport.
    if (window.ScrollTrigger) {
      gsap.registerPlugin(window.ScrollTrigger);
      document.querySelectorAll('.reveal-on-scroll, [data-reveal]').forEach((el) => {
        gsap.fromTo(el, { y: 18, opacity: 0 }, {
          y: 0, opacity: 1, duration: 0.65, ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 88%', once: true }
        });
      });
    }

    // Small interaction feedback without changing click handlers.
    document.querySelectorAll('button, .btn, [role="button"]').forEach((el) => {
      el.addEventListener('pointerenter', () => {
        if (window.matchMedia('(hover: hover)').matches) gsap.to(el, { y: -1, duration: 0.16, overwrite: 'auto' });
      });
      el.addEventListener('pointerleave', () => gsap.to(el, { y: 0, duration: 0.2, overwrite: 'auto' }));
    });

    // Keep Lenis instance reachable for debugging and future page transitions.
    window.rapliartLenis = lenis;
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
