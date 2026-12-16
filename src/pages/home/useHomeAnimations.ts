import { useRef, useState, type RefObject } from 'react';
import { gsap, ScrollTrigger, useGSAP } from '@/hooks/useGsapScrollTrigger';

// Continuous hero progress across all slides: 0.0 ~ 3.0
// 0.0~1.0 = slide 1, 1.0~2.0 = slide 2, 2.0~3.0 = slide 3
export const WHEEL_PIXELS_PER_SLIDE = 1200;
export const MAX_WHEEL_PIXELS_PER_EVENT = 360;

export const HERO_MOTION = {
  slideDuration: 3,
  transition: 0.5,
  lineDuration: 0.4,
  lineStagger: 0.08,
  lineOffset: 14,
  lineExit: 0.3,
  internalDuration: 4.8,
  rippleStagger: 0.24,
  glowOpacity: 0.08,
  rippleOpacity: 0.1,
  enterEase: 'power2.out',
  exitEase: 'power1.in',
  crossfadeEase: 'sine.inOut',
  internalEase: 'sine.inOut',
  wheelQuietMs: 260,
  inputResumeMs: 350,
  boundaryHoldMs: 100,
  keyboardPixels: 180,
  linePixels: 16,
} as const;

type SavedStyle = [CSSStyleDeclaration, string, string, string];

export function useHomeAnimations(scope: RefObject<HTMLElement | null>, lifestyleScope?: RefObject<HTMLElement | null>) {
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const requestSlide = useRef<(index: number) => void>(() => {});

  useGSAP((_context, contextSafe) => {
    const element = scope.current;
    if (!element || !contextSafe) return;
    const hero: HTMLElement = element;
    const visuals = gsap.utils.toArray<HTMLElement>('.home-hero__visual', hero);
    const copies = gsap.utils.toArray<HTMLElement>('.home-hero__copy', hero);
    const gauges = gsap.utils.toArray<HTMLElement>('.home-hero__progress', hero);
    const inner = hero.querySelector<HTMLElement>('.home-hero__inner')!;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const events = new AbortController();
    const savedStyles: SavedStyle[] = [];
    let current = 0;
    let busy = false;
    let started = false;
    let locked = false;
    let disposed = false;
    let released = false;
    let departed = false;
    let lastInput = -Infinity;
    let lastFrame = performance.now();
    let touchY = 0;
    let touchX = 0;
    // Continuous hero progress across all slides: 0.0 ~ 3.0
    // 0.0~1.0 = slide 1, 1.0~2.0 = slide 2, 2.0~3.0 = slide 3
    const progress = { value: 0, target: 0 };
    // Previously completed slide gauges stay at 100% until reverse navigation.
    const completedGauges = new Set<number>();
    // Pending slide transition requested while busy; resolved after finish().
    let pendingTransition: number | undefined;
    let pending: { index: number | 'exit'; readyAt: number } | undefined;
    let transition: gsap.core.Timeline | undefined;
    let ambient: gsap.core.Timeline | undefined;
    let settleTransition: (() => void) | undefined;

    function currentIndexFrom(prog: number) {
      return Math.min(Math.max(Math.floor(prog), 0), visuals.length - 1);
    }

    function slideProgress(prog: number) {
      const frac = prog - Math.floor(prog);
      return Math.max(0, Math.min(1, frac));
    }

    function renderProgress() {
      const cur = currentIndexFrom(progress.value);
      gauges.forEach((gauge, index) => {
        if (completedGauges.has(index)) {
          gauge.style.setProperty('--hero-progress', '1');
        } else if (index === cur) {
          gauge.style.setProperty('--hero-progress', String(slideProgress(progress.value)));
        } else {
          gauge.style.setProperty('--hero-progress', '0');
        }
      });
    }

    function setTarget(value: number) {
      progress.target = Math.max(0, Math.min(visuals.length - 1, value));
      renderProgress();
    }

    function setTemporaryStyle(style: CSSStyleDeclaration, property: string, value: string) {
      savedStyles.push([style, property, style.getPropertyValue(property), style.getPropertyPriority(property)]);
      style.setProperty(property, value);
    }
    function lock() {
      if (locked || disposed) return;
      locked = true;
      released = false;
      departed = false;
      setTemporaryStyle(document.documentElement.style, 'scrollbar-gutter', 'stable');
      setTemporaryStyle(document.documentElement.style, 'overflow-y', 'hidden');
      setTemporaryStyle(document.body.style, 'overflow-y', 'hidden');
      hero.dataset.scrollLocked = 'true';
      lastFrame = performance.now();
    }
    function unlock() {
      if (!locked) return;
      locked = false;
      released = true;
      pending = undefined;
      delete hero.dataset.scrollLocked;
      for (const [style, property, value, priority] of savedStyles.splice(0).reverse()) {
        if (value) style.setProperty(property, value, priority);
        else style.removeProperty(property);
      }
    }

    const play = contextSafe((index: number, initial = false) => {
      if (disposed || busy || (!initial && index === current)) return;
      pending = undefined;
      transition?.kill();
      ambient?.kill();
      const previous = current;
      busy = true;
      setIsAnimating(true);
      gsap.set(visuals, { zIndex: 0 });
      gsap.set(visuals[index], { zIndex: 1 });
      const lines = copies[index].querySelectorAll('.home-hero__line-motion');
      const oldLines = copies[previous].querySelectorAll('.home-hero__line-motion');
      const glow = visuals[index].querySelector('.home-hero__glow');
      const ripples = visuals[index].querySelectorAll('.home-hero__ripples span');
      const finish = contextSafe(() => {
        if (disposed) return;
        gsap.set(visuals.filter((_, i) => i !== index), { autoAlpha: 0 });
        gsap.set(copies.filter((_, i) => i !== index), { autoAlpha: 0 });
        const prev = current;
        current = index;
        setActiveSlideIndex(index);
        progress.value = index;
        lastFrame = performance.now();
        settleTransition = undefined;
        busy = false;
        setIsAnimating(false);
        // Resolve pending transition requested during busy.
        if (pendingTransition !== undefined) {
          const target = pendingTransition;
          pendingTransition = undefined;
          const next = currentIndexFrom(target);
          if (next !== current && next >= 0 && next < visuals.length) {
            progress.target = target;
            renderProgress();
          }
        }
        // Forward navigation: keep the gauge of the slide we just left at 100%.
        if (index > prev) {
          completedGauges.add(prev);
        } else if (index < prev) {
          for (let i = index + 1; i < visuals.length; i++) {
            completedGauges.delete(i);
          }
        }
        renderProgress();
      });
      settleTransition = finish;
      if (media.matches) {
        gsap.set([visuals[index], copies[index]], { autoAlpha: 1 });
        gsap.set(lines, { y: 0, opacity: 1 });
        finish();
      } else {
        gsap.set(copies[index], { autoAlpha: 1 });
        transition = gsap.timeline({ onComplete: finish });
        if (!initial) {
          transition.to(oldLines, {
            y: -HERO_MOTION.lineOffset / 2, opacity: 0,
            duration: HERO_MOTION.lineExit, ease: HERO_MOTION.exitEase,
          }, 0);
        }
        // Fade the new image over the opaque old image: never expose a blank frame.
        transition.fromTo(visuals[index], { autoAlpha: initial ? 1 : 0 }, {
          autoAlpha: 1, duration: HERO_MOTION.transition, ease: HERO_MOTION.crossfadeEase,
        }, 0).fromTo(lines, { y: HERO_MOTION.lineOffset, opacity: 0 }, {
          y: 0, opacity: 1, duration: HERO_MOTION.lineDuration,
          stagger: HERO_MOTION.lineStagger, ease: HERO_MOTION.enterEase,
        }, HERO_MOTION.lineExit);
        // Ambient motion does not keep the navigation busy. No image scaling.
        ambient = gsap.timeline();
        ambient.to(hero.querySelectorAll('.home-hero__glow, .home-hero__ripples span'), {
          opacity: 0, duration: HERO_MOTION.lineExit, ease: HERO_MOTION.exitEase,
        }, 0).fromTo(glow, { opacity: 0 }, {
          opacity: HERO_MOTION.glowOpacity, duration: HERO_MOTION.internalDuration / 2,
          ease: HERO_MOTION.internalEase,
        }, HERO_MOTION.lineExit).to(glow, {
          opacity: 0, duration: HERO_MOTION.internalDuration / 2, ease: HERO_MOTION.internalEase,
        });
        if (ripples.length) {
          ambient.fromTo(ripples, { scale: 0.88, opacity: 0 }, {
            scale: 1.15, duration: HERO_MOTION.internalDuration,
            stagger: HERO_MOTION.rippleStagger, ease: HERO_MOTION.internalEase,
          }, HERO_MOTION.lineExit).to(ripples, {
            opacity: HERO_MOTION.rippleOpacity, duration: HERO_MOTION.internalDuration / 3,
            stagger: HERO_MOTION.rippleStagger, ease: HERO_MOTION.internalEase,
          }, HERO_MOTION.lineExit).to(ripples, {
            opacity: 0, duration: HERO_MOTION.internalDuration * 2 / 3,
            stagger: HERO_MOTION.rippleStagger, ease: HERO_MOTION.internalEase,
          }, HERO_MOTION.lineExit + HERO_MOTION.internalDuration / 3);
        }
      }
      if (document.hidden) { transition?.pause(); ambient?.pause(); }
    });

    requestSlide.current = contextSafe((index: number) => {
      if (!started || index < 0 || index >= visuals.length) return;
      lastInput = performance.now();
      setTarget(index);
      if (busy) {
        pendingTransition = progress.target;
        return;
      }
      if (pending === undefined) {
        const next = currentIndexFrom(progress.target);
        if (next !== current) {
          play(next);
        }
      }
    });
    const enter = contextSafe(() => {
      if (disposed) return;
      const top = hero.getBoundingClientRect().top;
      if (released && top < -1) departed = true;
      if (top < -1 || top > 1 || (released && !departed)) return;
      lock();
      if (!started) { started = true; play(0, true); }
    });
    // Observation only: returning naturally to the top re-arms the HERO.
    window.addEventListener('scroll', enter, { passive: true, signal: events.signal });
    enter();

    const tick = contextSafe(() => {
      const now = performance.now();
      const elapsed = Math.max(0, Math.min(64, now - lastFrame));
      lastFrame = now;
      if (disposed || document.hidden || !started) return;

      // Smooth interpolation: displayed value follows target (~0.12s), continues even while busy.
      if (progress.value !== progress.target) {
        const maxStep = elapsed / 120;
        progress.value += Math.sign(progress.target - progress.value) * Math.min(Math.abs(progress.target - progress.value), maxStep);
        renderProgress();
      }

      if (busy) return;

      // Auto-advance target continuously.
      if (!locked && progress.target < visuals.length - 1 && now - lastInput >= HERO_MOTION.inputResumeMs) {
        setTarget(progress.target + elapsed / (HERO_MOTION.slideDuration * 1000));
      }

      // Trigger slide transition when target crosses an integer boundary.
      const targetIndex = currentIndexFrom(progress.target);
      if (targetIndex !== current && pending === undefined) {
        play(targetIndex);
      }

      // Handle pending boundary (exit etc.).
      if (pending) {
        if (now < pending.readyAt) return;
        const t = pending.index;
        if (t === 'exit') {
          if (progress.value >= visuals.length - 1) unlock();
          pending = undefined;
          return;
        }
        pending = undefined;
      }
    });
    gsap.ticker.add(tick);

    function applyInput(pixels: number) {
      lastInput = performance.now();
      // Always apply immediately, even while busy — no buffering, no drop.
      const next = progress.target + pixels / WHEEL_PIXELS_PER_SLIDE;
      setTarget(next);
      if (busy) {
        pendingTransition = progress.target;
        return;
      }
      if (pending === undefined) {
        const nextIdx = currentIndexFrom(progress.target);
        if (nextIdx !== current && nextIdx >= 0 && nextIdx < visuals.length) {
          play(nextIdx);
        }
      }
    }
    function scrollShortViewport(delta: number) {
      const remaining = inner.scrollHeight - inner.clientHeight;
      if (remaining <= 1 || (delta > 0 && inner.scrollTop >= remaining - 1) ||
        (delta < 0 && inner.scrollTop <= 0)) return false;
      inner.scrollTop = Math.min(remaining, Math.max(0, inner.scrollTop + delta));
      return true;
    }
    window.addEventListener('wheel', (event) => {
      if (!locked || event.ctrlKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const now = performance.now();
      const raw = event.deltaY * (event.deltaMode === 1 ? HERO_MOTION.linePixels : event.deltaMode === 2 ? window.innerHeight : 1);
      const delta = Math.max(-MAX_WHEEL_PIXELS_PER_EVENT, Math.min(MAX_WHEEL_PIXELS_PER_EVENT, raw));
      lastInput = now;
      if (!scrollShortViewport(delta)) applyInput(delta);
      // Cancel before the browser can move the document, including inertia tails.
      event.preventDefault();
    }, { passive: false, signal: events.signal });
    window.addEventListener('touchstart', (event) => {
      if (event.touches.length !== 1) return;
      touchY = event.touches[0].clientY;
      touchX = event.touches[0].clientX;
    }, { passive: true, signal: events.signal });
    window.addEventListener('touchmove', (event) => {
      if (!locked || event.touches.length !== 1) return;
      const dy = touchY - event.touches[0].clientY;
      const dx = touchX - event.touches[0].clientX;
      touchY = event.touches[0].clientY;
      touchX = event.touches[0].clientX;
      if (Math.abs(dx) > Math.abs(dy)) return;
      lastInput = performance.now();
      const delta = Math.max(-MAX_WHEEL_PIXELS_PER_EVENT, Math.min(MAX_WHEEL_PIXELS_PER_EVENT, dy));
      if (!scrollShortViewport(delta)) applyInput(delta);
      event.preventDefault();
    }, { passive: false, signal: events.signal });
    window.addEventListener('keydown', (event) => {
      if (!locked || event.ctrlKey || event.altKey || event.metaKey || event.defaultPrevented) return;
      const target = event.target;
      if (target instanceof Element && target.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (event.key === ' ' && target instanceof Element && target.closest('button')) return;
      const direction = ['ArrowDown', 'ArrowRight', 'PageDown', 'End', ' '].includes(event.key) ? 1 :
        ['ArrowUp', 'ArrowLeft', 'PageUp', 'Home'].includes(event.key) ? -1 : 0;
      if (!direction) return;
      const signedDirection = event.key === ' ' && event.shiftKey ? -1 : direction;
      lastInput = performance.now();
      const delta = signedDirection * HERO_MOTION.keyboardPixels;
      if (!scrollShortViewport(delta)) applyInput(delta);
      event.preventDefault();
    }, { signal: events.signal });
    // Explicit keyboard focus outside the scene must never be trapped offscreen.
    document.addEventListener('focusin', (event) => {
      if (locked && event.target instanceof Element && !hero.contains(event.target) &&
        !event.target.closest('.rv-header')) unlock();
    }, { signal: events.signal });
    document.addEventListener('visibilitychange', () => {
      transition?.paused(document.hidden);
      ambient?.paused(document.hidden);
      lastFrame = performance.now();
      if (!document.hidden && pending) pending.readyAt = lastFrame + HERO_MOTION.boundaryHoldMs;
    }, { signal: events.signal });
    media.addEventListener('change', contextSafe(() => {
      if (!media.matches) return;
      transition?.kill();
      ambient?.kill();
      settleTransition?.();
      busy = false;
      setIsAnimating(false);
      gsap.set(visuals, { autoAlpha: 0 });
      gsap.set(copies, { autoAlpha: 0 });
      gsap.set([visuals[current], copies[current]], { autoAlpha: 1 });
      gsap.set(hero.querySelectorAll('.home-hero__line-motion'), { y: 0, opacity: 1 });
      gsap.set(hero.querySelectorAll('.home-hero__glow, .home-hero__ripples span'), { opacity: 0 });
    }), { signal: events.signal });

    return () => {
      disposed = true;
      events.abort();
      gsap.ticker.remove(tick);
      transition?.kill();
      ambient?.kill();
      settleTransition = undefined;
      unlock();
      gauges.forEach((gauge) => gauge.style.removeProperty('--hero-progress'));
      requestSlide.current = () => {};
      // useGSAP reverts all context/contextSafe styles in StrictMode and on unmount.
    };
  }, { scope });

  // SCENE 02 — LIFESTYLE 애니메이션 (좌→우 순차 등장)
  useGSAP((_context, contextSafe) => {
    const element = lifestyleScope?.current;
    if (!element || !contextSafe) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const cards = gsap.utils.toArray<HTMLElement>('.home-lifestyle__card', element);
    if (cards.length === 0) return;

    if (media.matches) {
      gsap.set(cards, { clearProps: 'transform,opacity' });
      return;
    }

    let lifestyleTl: gsap.core.Timeline | undefined;
    const st = ScrollTrigger.create({
      trigger: element,
      start: 'top 85%',
      once: true,
      toggleActions: 'play none none none',
      onEnter: () => {
        lifestyleTl = gsap.timeline();
        lifestyleTl.fromTo(cards,
          { y: 24, scale: 1.04, opacity: 0 },
          { y: 0, scale: 1, opacity: 1, duration: 0.6, stagger: 0.25, ease: 'power2.out' }
        );
      },
    });

    return () => {
      lifestyleTl?.kill();
      st.kill();
    };
  }, lifestyleScope ? { scope: lifestyleScope } : {});

  return { activeSlideIndex, isAnimating, selectSlide: (index: number) => requestSlide.current(index) };
}
