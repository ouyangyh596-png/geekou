import { useEffect } from 'react';

export function useRevealMotion(ref, deps) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const elements = [...root.querySelectorAll('.reveal')];
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    // Visible by default: only arm entrances once observation is available.
    if (typeof IntersectionObserver !== 'function' || motion.matches) {
      elements.forEach(element => element.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      entry.target.classList.remove('headline-pending');
      observer.unobserve(entry.target);
    }), { threshold: 0, rootMargin: '0px 0px -10% 0px' });
    elements.forEach(element => {
      if (element.classList.contains('is-visible')) return;
      if (element.classList.contains('headline-reveal')) {
        element.classList.add('headline-armed');
        const rect = element.getBoundingClientRect();
        const inFirstViewport = rect.bottom > 0 && rect.top < window.innerHeight * 0.9;
        if (inFirstViewport) {
          element.classList.add('is-visible');
          return;
        }
        element.classList.add('headline-pending');
      }
      observer.observe(element);
    });
    const settleForReducedMotion = () => {
      if (!motion.matches) return;
      observer.disconnect();
      elements.forEach(element => {
        element.classList.remove('headline-pending', 'headline-armed');
        element.classList.add('is-visible');
      });
    };
    motion.addEventListener('change', settleForReducedMotion);
    return () => {
      motion.removeEventListener('change', settleForReducedMotion);
      observer.disconnect();
      elements.forEach(element => element.classList.remove('headline-pending'));
    };
  }, deps);
}
