import { useEffect, useRef, useState, type RefObject } from 'react';
import { gsap, useGSAP } from '@/hooks/useGsapScrollTrigger';
import {
  getDisplayTargetScrollY,
  getLifestyleTargetScrollY,
  supportsDisplayPinExperience,
  supportsLifestylePinExperience,
} from './homeSectionFrame';
import { registerScenePinEngage } from './homeSectionPinEngage';
import { attachLifestyleWheelSteps } from './homeLifestyleWheelSteps';
import { attachDisplayWheelPlay } from './homeDisplayWheelPlay';
import {
  createHomePinOrchestrator,
  whenHomeLayoutReady,
} from './sectionScrollPin';

// Continuous hero progress across all slides: 0.0 ~ 3.0
// 0.0~1.0 = slide 1, 1.0~2.0 = slide 2, 2.0~3.0 = slide 3
export const WHEEL_PIXELS_PER_SLIDE = 1200;
export const MAX_WHEEL_PIXELS_PER_EVENT = 360;

/** Per-indicator fill from continuous hero progress (0 … slideCount). */
export function heroGaugeProgress(progressValue: number, index: number): number {
  return Math.max(0, Math.min(1, progressValue - index));
}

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

export function useHomeAnimations(
  scope: RefObject<HTMLElement | null>,
  lifestyleScope?: RefObject<HTMLElement | null>,
  displayScope?: RefObject<HTMLElement | null>,
) {
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const requestSlide = useRef<(index: number) => void>(() => {});
  const homePinRef = useRef(createHomePinOrchestrator());
  const homePin = homePinRef.current;
  const lifestyleSceneCompleteRef = useRef(false);

  useEffect(() => {
    homePin.forceCleanup();
    return () => {
      homePin.forceCleanup();
    };
  }, [homePin]);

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
    // Continuous progress spans [0, visuals.length]: each unit is one slide.
    const maxProgress = visuals.length;
    // Pending slide transition requested while busy; resolved after finish().
    let pendingTransition: number | undefined;
    let pendingExitScrollPx = 0;
    let pending: { index: number | 'exit'; readyAt: number } | undefined;
    let transition: gsap.core.Timeline | undefined;
    let ambient: gsap.core.Timeline | undefined;
    let settleTransition: (() => void) | undefined;

    function currentIndexFrom(prog: number) {
      return Math.min(Math.max(Math.floor(prog), 0), visuals.length - 1);
    }

    function renderProgress() {
      const value = progress.value;
      gauges.forEach((gauge, index) => {
        gauge.style.setProperty('--hero-progress', String(heroGaugeProgress(value, index)));
      });
    }

    function setTarget(value: number) {
      progress.target = Math.max(0, Math.min(maxProgress, value));
      renderProgress();
    }

    function heroProgressComplete() {
      return progress.value >= maxProgress - 1e-3 && progress.target >= maxProgress - 1e-3;
    }

    function settleLastSlideVisual() {
      const last = visuals.length - 1;
      transition?.kill();
      ambient?.kill();
      settleTransition = undefined;
      pendingTransition = undefined;
      busy = false;
      setIsAnimating(false);
      gsap.set(visuals, { autoAlpha: 0 });
      gsap.set(copies, { autoAlpha: 0 });
      gsap.set([visuals[last], copies[last]], { autoAlpha: 1 });
      gsap.set(copies[last].querySelectorAll('.home-hero__line-motion'), { y: 0, opacity: 1 });
      current = last;
      setActiveSlideIndex(last);
    }

    /** Unlock page scroll and apply wheel input that was absorbed while locked. */
    function releaseHeroScroll(_forwardPx: number) {
      if (!locked) return;
      pendingExitScrollPx = 0;
      pending = undefined;
      progress.value = progress.target = maxProgress;
      renderProgress();
      if (current !== visuals.length - 1 || busy) {
        settleLastSlideVisual();
      }
      unlock();
      /* SCENE 02는 자연 스크롤로 목표 지점까지 내려간 뒤 핀 — 한꺼번에 scrollBy 하지 않음 */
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
        current = index;
        setActiveSlideIndex(index);
        progress.value = Math.max(progress.value, index);
        lastFrame = performance.now();
        settleTransition = undefined;
        busy = false;
        setIsAnimating(false);
        // Resolve pending transition requested during busy.
        if (pendingTransition !== undefined) {
          const target = pendingTransition;
          pendingTransition = undefined;
          progress.target = Math.max(progress.target, target);
          renderProgress();
          const next = currentIndexFrom(progress.target);
          if (next !== current && next >= 0 && next < visuals.length) {
            play(next);
            return;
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

      // Auto-advance target while hero is active (including during slide transitions).
      if (locked && progress.target < maxProgress && now - lastInput >= HERO_MOTION.inputResumeMs) {
        setTarget(progress.target + elapsed / (HERO_MOTION.slideDuration * 1000));
      }

      // Smooth interpolation: displayed value follows target (~0.12s), continues even while busy.
      if (progress.value !== progress.target) {
        const endRush =
          progress.target >= maxProgress - 1e-3 && pendingExitScrollPx > 0;
        const maxStep = elapsed / (endRush ? 36 : 120);
        progress.value += Math.sign(progress.target - progress.value) * Math.min(Math.abs(progress.target - progress.value), maxStep);
        renderProgress();
      }

      if (
        pendingExitScrollPx > 0 &&
        progress.target >= maxProgress - 1e-3 &&
        progress.value >= maxProgress - 0.02 &&
        progress.value < maxProgress - 1e-3
      ) {
        progress.value = maxProgress;
        renderProgress();
      }

      if (progress.value === progress.target) {
        renderProgress();
      }

      if (busy) return;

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
          if (heroProgressComplete()) unlock();
          pending = undefined;
          return;
        }
        pending = undefined;
      }
    });
    gsap.ticker.add(tick);

    /** @returns true when page scroll should take over (forward: releaseHeroScroll; backward: unlock only). */
    function applyInput(pixels: number): boolean {
      lastInput = performance.now();

      if (pixels < 0 && progress.target <= 0 && progress.value <= 0) {
        return true;
      }

      // Always apply immediately, even while busy — no buffering, no drop.
      if (pixels !== 0) {
        setTarget(progress.target + pixels / WHEEL_PIXELS_PER_SLIDE);
      }

      if (progress.target >= maxProgress - 1e-3) {
        progress.target = maxProgress;
        const last = visuals.length - 1;
        if (pixels > 0 && current === last) {
          progress.value = maxProgress;
          renderProgress();
        }
      }

      if (pixels > 0 && progress.target >= maxProgress - 1e-3 && !heroProgressComplete()) {
        pendingExitScrollPx = Math.min(2400, pendingExitScrollPx + pixels);
      }

      // User-driven forward scroll after HERO complete — not tied to transition onComplete or busy.
      if (pixels > 0 && heroProgressComplete()) {
        return true;
      }

      if (busy) {
        pendingTransition = progress.target;
        return false;
      }
      if (pending === undefined) {
        const nextIdx = currentIndexFrom(progress.target);
        if (nextIdx !== current && nextIdx >= 0 && nextIdx < visuals.length) {
          play(nextIdx);
        }
      }
      return false;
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
      if (!scrollShortViewport(delta)) {
        if (applyInput(delta)) {
          if (delta > 0) releaseHeroScroll(delta);
          else unlock();
          return;
        }
      }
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
      if (!scrollShortViewport(delta)) {
        if (applyInput(delta)) {
          if (delta > 0) releaseHeroScroll(delta);
          else unlock();
          return;
        }
      }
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
      if (!scrollShortViewport(delta)) {
        if (applyInput(delta)) {
          if (delta > 0) releaseHeroScroll(delta);
          else unlock();
          return;
        }
      }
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

  // SCENE 02 — LIFESTYLE 애니메이션 (MOVE → FIT → STAY 순차 등장)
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

    gsap.set(cards, { y: 24, opacity: 0 });

    let lifestyleComplete = false;
    let lifestyleWheelSteps: ReturnType<typeof attachLifestyleWheelSteps> | undefined;
    let lifestylePinEngage: ReturnType<typeof registerScenePinEngage> | undefined;

    const finishLifestyle = () => {
      if (lifestyleComplete) return;
      lifestyleComplete = true;
      lifestyleSceneCompleteRef.current = true;
      lifestyleWheelSteps?.detach();
      lifestyleWheelSteps = undefined;
      if (homePin.getSession() === 'lifestyle') {
        homePin.completeSession();
      }
    };

    const startLifestyleWheelSession = () => {
      if (lifestyleComplete || lifestyleWheelSteps) return;
      gsap.set(cards, { y: 24, opacity: 0 });
      lifestyleWheelSteps = attachLifestyleWheelSteps({
        orchestrator: homePin,
        cards,
        onAllCardsShown: finishLifestyle,
        onCancelled: () => {
          lifestyleWheelSteps = undefined;
        },
      });
    };

    lifestylePinEngage = registerScenePinEngage({
      section: element,
      sessionId: 'lifestyle',
      orchestrator: homePin,
      getTargetScrollY: () => getLifestyleTargetScrollY(element),
      supportsPin: () => supportsLifestylePinExperience(element),
      isComplete: () => lifestyleComplete,
      canStart: () => !homePin.heroLocked(),
      onPinned: () => startLifestyleWheelSession(),
      pinMode: 'align-only',
      onScrollPlay: () => {
        if (lifestyleComplete || supportsLifestylePinExperience(element)) return;
        gsap.to(cards, {
          y: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.9,
          ease: 'power3.out',
          delay: 0.15,
          onComplete: finishLifestyle,
        });
      },
    });

    void whenHomeLayoutReady(element).then(() => lifestylePinEngage?.refresh());

    return () => {
      lifestylePinEngage?.kill();
      lifestyleWheelSteps?.detach();
      homePin.endIfSession('lifestyle');
    };
  }, lifestyleScope ? { scope: lifestyleScope } : {});

  // SCENE 03 — RV DISPLAY (와이드 Reveal / Sweep, 하단 순차 등장, 블루 펄스)
  useGSAP((_context, contextSafe) => {
    const element = displayScope?.current;
    if (!element || !contextSafe) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const wideReveal = element.querySelector<HTMLElement>('.home-display__wide-reveal');
    const wideImg = element.querySelector<HTMLElement>('.home-display__wide-reveal img');
    const sweep = element.querySelector<HTMLElement>('.home-display__wide-sweep');
    const wideCopyMotion = element.querySelector<HTMLElement>('.home-display__wide-copy-motion');
    const productMotion = element.querySelector<HTMLElement>('.home-display__product .home-display__motion');
    const storyMotion = element.querySelector<HTMLElement>('.home-display__story-card .home-display__motion');
    const specMotions = gsap.utils.toArray<HTMLElement>('.home-display__spec-card .home-display__motion', element);
    const batteryMotion = element.querySelector<HTMLElement>('.home-display__battery .home-display__motion');
    const batteryGlow = element.querySelector<HTMLElement>('.home-display__battery-glow');

    if (
      !wideReveal || !wideImg || !sweep || !wideCopyMotion ||
      !productMotion || !storyMotion || !batteryMotion || !batteryGlow
    ) {
      return;
    }

    const copyLines = wideCopyMotion.querySelectorAll<HTMLElement>('.home-display__wide-title, .home-display__wide-desc');

    const motionTargets = [productMotion, storyMotion, ...specMotions, batteryMotion];

    if (media.matches) {
      gsap.set([wideReveal, wideImg, sweep, wideCopyMotion, copyLines, ...motionTargets, batteryGlow], {
        clearProps: 'all',
      });
      return;
    }

    gsap.set(wideReveal, { clipPath: 'inset(0 100% 0 0)' });
    gsap.set(wideImg, { scale: 1.05, transformOrigin: '50% 50%' });
    gsap.set(sweep, { xPercent: -120, opacity: 0 });
    gsap.set(copyLines, { opacity: 0, y: 20 });
    gsap.set(motionTargets, { opacity: 0, y: 24 });
    gsap.set(batteryGlow, { opacity: 0 });

    const enterDelay = 0.3;
    const rowStagger = 0.3;
    const bottomAt = 2.85;
    let displayTl: gsap.core.Timeline | undefined;
    let displayComplete = false;
    let displayWheelPlay: ReturnType<typeof attachDisplayWheelPlay> | undefined;
    let displayPinEngage: ReturnType<typeof registerScenePinEngage> | undefined;

    const finishDisplay = () => {
      if (displayComplete) return;
      displayComplete = true;
      displayWheelPlay?.detach();
      displayWheelPlay = undefined;
      if (homePin.getSession() === 'display') {
        homePin.completeSession();
      }
    };

    displayTl = gsap.timeline({
      paused: true,
      delay: enterDelay,
      onComplete: () => finishDisplay(),
    });
    displayTl
      .to(wideReveal, { clipPath: 'inset(0 0% 0 0)', duration: 1.35, ease: 'power3.out' }, 0)
      .to(wideImg, { scale: 1, duration: 1.35, ease: 'power3.out' }, 0)
      .to(sweep, { opacity: 0.85, duration: 0.35, ease: 'power1.out' }, 0.55)
      .to(sweep, { xPercent: 130, duration: 1.75, ease: 'power1.inOut' }, 0.55)
      .to(sweep, { opacity: 0, duration: 0.45, ease: 'power1.in' }, 2.1)
      .to(
        copyLines,
        { opacity: 1, y: 0, duration: 0.9, stagger: 0.18, ease: 'power3.out' },
        0.65,
      )
      .to(productMotion, { opacity: 1, y: 0, duration: 0.95, ease: 'power3.out' }, bottomAt)
      .to(storyMotion, { opacity: 1, y: 0, duration: 0.95, ease: 'power3.out' }, bottomAt + rowStagger)
      .to(
        specMotions,
        { opacity: 1, y: 0, duration: 0.95, stagger: rowStagger, ease: 'power3.out' },
        bottomAt + rowStagger * 2,
      )
      .to(
        batteryMotion,
        { opacity: 1, y: 0, duration: 0.95, ease: 'power3.out' },
        bottomAt + rowStagger * (2 + specMotions.length),
      );

    specMotions.forEach((motionEl, cardIndex) => {
      const parts = motionEl.querySelectorAll<HTMLElement>(
        '.home-display__spec-name, .home-display__spec-capacity, .home-display__spec-runtime',
      );
      gsap.set(parts, { opacity: 0, y: 10 });
      displayTl!.to(
        parts,
        { opacity: 1, y: 0, duration: 0.45, stagger: 0.08, ease: 'power3.out' },
        bottomAt + rowStagger * 2 + cardIndex * rowStagger + 0.12,
      );
    });

    const pulseAt = bottomAt + rowStagger * (2 + specMotions.length) + 0.95 + 0.45;
    displayTl
      .fromTo(
        batteryGlow,
        { opacity: 0 },
        { opacity: 0.38, duration: 1.15, ease: 'sine.inOut' },
        pulseAt,
      )
      .to(batteryGlow, { opacity: 0, duration: 1.25, ease: 'sine.inOut' });

    const startDisplayWheelSession = () => {
      if (displayComplete || displayWheelPlay) return;
      displayTl!.pause(0);
      displayWheelPlay = attachDisplayWheelPlay({
        orchestrator: homePin,
        timeline: displayTl!,
        onCancelled: () => {
          displayWheelPlay = undefined;
        },
      });
    };

    displayPinEngage = registerScenePinEngage({
      section: element,
      sessionId: 'display',
      orchestrator: homePin,
      getTargetScrollY: () => getDisplayTargetScrollY(element),
      supportsPin: () => supportsDisplayPinExperience(element),
      isComplete: () => displayComplete,
      canStart: () => !homePin.heroLocked() && lifestyleSceneCompleteRef.current,
      onPinned: () => startDisplayWheelSession(),
      pinMode: 'align-only',
      onScrollPlay: () => {
        if (displayComplete) return;
        displayTl?.play(0);
      },
    });

    void whenHomeLayoutReady(element).then(() => displayPinEngage?.refresh());

    return () => {
      displayPinEngage?.kill();
      displayWheelPlay?.detach();
      displayTl?.kill();
      homePin.endIfSession('display');
    };
  }, displayScope ? { scope: displayScope } : {});

  return { activeSlideIndex, isAnimating, selectSlide: (index: number) => requestSlide.current(index) };
}
