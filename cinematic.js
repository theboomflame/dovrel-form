// Reveal an editorial heading or image once, independently of the content and navigation.
(() => {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches || !('IntersectionObserver' in window)) return;
  const targets = document.querySelectorAll('[data-scene]');
  if (!targets.length) return;
  const observer = new IntersectionObserver((entries, io) => {
    if (motion.matches) { io.disconnect(); return; }
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('scene-entered');
      io.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -7% 0px', threshold: 0.06 });
  for (const target of targets) observer.observe(target);
})();

