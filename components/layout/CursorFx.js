import { useEffect } from 'react';
import { useRouter } from 'next/router';

// Poppin cursor helpers (the cursor images themselves are pure CSS in
// globals.css). Keeps the `pp-cursor` class off the admin panel when moving
// between pages, and adds a small confetti "pop" on mouse clicks. Mouse only,
// skipped with reduced motion, at most a few pops alive at once.
const isAdmin = (path) => /^\/admin(\/|$)/.test(path);

export default function CursorFx() {
  const { pathname } = useRouter();

  useEffect(() => {
    document.documentElement.classList.toggle('pp-cursor', !isAdmin(pathname));
  }, [pathname]);

  useEffect(() => {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let alive = 0;

    const onDown = (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      if (!finePointer.matches || reduceMotion.matches || alive >= 4) return;
      if (!document.documentElement.classList.contains('pp-cursor')) return;
      const pop = document.createElement('div');
      pop.className = 'pp-pop';
      pop.setAttribute('aria-hidden', 'true');
      pop.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
      let dots = '<b></b>';
      for (let i = 0; i < 8; i++) {
        const angle = i * 45 + Math.round(Math.random() * 24 - 12);
        const dist = 20 + Math.round(Math.random() * 12);
        dots += `<i style="--a:${angle}deg;--d:${dist}px"></i>`;
      }
      pop.innerHTML = dots;
      document.body.appendChild(pop);
      alive += 1;
      setTimeout(() => {
        pop.remove();
        alive -= 1;
      }, 650);
    };

    document.addEventListener('pointerdown', onDown, { passive: true });
    return () => document.removeEventListener('pointerdown', onDown);
  }, []);

  return null;
}
