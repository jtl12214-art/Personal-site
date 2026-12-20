import { useEffect, useRef, useState, type RefObject } from 'react';
import { gsap, ScrollTrigger, useGSAP } from '@/hooks/useGsapScrollTrigger';
import * as homeSectionFrame from './homeSectionFrame';
import { registerScenePinEngage } from './homeSectionPinEngage';
import { attachLifestyleWheelSteps } from './homeLifestyleWheelSteps';
import { attachDisplayWheelPlay, attachSegmentWheelPlay } from './homeDisplayWheelPlay';
import {
  homeDiagNextTimelineId,
  homeDiagProbeTimeline,
  homeDiagRecord,
  homeDiagSetStateProvider,
  installHomeSceneDiagnostics,
} from './homeSceneDiagnostics';
import {
  createHomePinOrchestrator,
  whenHomeLayoutReady,
  type HomePinSession,
} from './sectionScrollPin';
import {
  isHomeMobileLightExperience,
  supportsHomeHeroTouchSwipe,
  supportsHomePcRichInteraction,
} from './homeAnimationPolicy';
import { attachHeroTouchSwipe } from './homeHeroSwipe';
import {
  prepareMobileHeroLayerStyles,
  runMobileHeroCrossfade,
  snapMobileHeroLayers,
} from './homeMobileHeroCrossfade';

// Hero gauge fill: `currentSlideIndex + dwellProgress` (0…1 per slide).
export const WHEEL_PIXELS_PER_SLIDE = 1200;
export const MAX_WHEEL_PIXELS_PER_EVENT = 360;

/** Per-indicator fill from slide index + in-slide dwell (0…1). */
export function heroGaugeProgress(progressValue: number, index: number): number {
  return Math.max(0, Math.min(1, progressValue - index));
}

/** 모바일 HERO 자동 순환 — 슬라이드 체류 시간(전환 0.3s 제외) */
export const MOBILE_HERO_DWELL_S = 5;
export const MOBILE_HERO_FADE_S = 0.3;

export const HERO_MOTION = {
  autoDwellS: 4.5,
  wheelExitMinDelta: 48,
  wheelExitAccumWindowMs: 120,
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
  /** Normalized wheel delta (px) treated as one mouse notch for dwell progress. */
  wheelDwellNotchPx: 100,
  /** ~10% current-slide progress per notch (tune in Chrome). */
  wheelDwellProgressPerNotch: 0.1,
  wheelDwellProgressMaxPerEvent: 0.12,
  /** Display progress chases auto+wheel target (ms half-life). */
  wheelDwellSmoothHalfLifeMs: 90,
  wheelDwellChaseMultiplier: 2.4,
} as const;

type SavedStyle = [CSSStyleDeclaration, string, string, string];

function logHomeSceneInitError(scene: string, error: unknown) {
  console.error(`[RV HOME] ${scene} animation init failed`, error);
}

export function useHomeAnimations(
  scope: RefObject<HTMLElement | null>,
  lifestyleScope?: RefObject<HTMLElement | null>,
  displayScope?: RefObject<HTMLElement | null>,
  trustScope?: RefObject<HTMLElement | null>,
  newsroomScope?: RefObject<HTMLElement | null>,
  exploreScope?: RefObject<HTMLElement | null>,
) {
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const requestSlide = useRef<(index: number) => void>(() => {});
  const homePinRef = useRef(createHomePinOrchestrator());
  const homePin = homePinRef.current;
  const lifestyleSceneCompleteRef = useRef(false);
  const displaySceneCompleteRef = useRef(false);

  useEffect(() => {
    installHomeSceneDiagnostics();
    homeDiagSetStateProvider(() => ({
      lifestyleSceneComplete: lifestyleSceneCompleteRef.current,
      displaySceneComplete: displaySceneCompleteRef.current,
      pinSession: homePin.getSession(),
      pinFrozen: homePin.isViewportFrozen(),
      pinFrozenScrollY: homePin.getFrozenScrollY(),
    }));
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
    const heroDocumentScrollLockEnabled = () => supportsHomePcRichInteraction();
    const events = new AbortController();

    if (isHomeMobileLightExperience()) {
      lifestyleSceneCompleteRef.current = true;
      displaySceneCompleteRef.current = true;
      let mobileCurrent = 0;
      let mobileBusy = false;
      let mobileDisposed = false;
      let cancelMobileCrossfade: (() => void) | null = null;
      let mobileTarget: number | null = null;
      let autoplayTimer: ReturnType<typeof setTimeout> | null = null;
      let autoplayPageHidden = false;
      let autoplayHeroInView = true;

      const syncAutoplaySuspended = () => {
        if (autoplayPageHidden || !autoplayHeroInView) clearAutoplayTimer();
        else scheduleAutoplay();
      };
      const mobileNavIndex = () => (mobileTarget ?? mobileCurrent);

      homeDiagRecord('hero', 'mobile.init', {
        reducedMotion: media.matches,
        transitionEngine: media.matches ? 'instant' : 'css-opacity',
        innerWidth: window.innerWidth,
      });

      const clearAutoplayTimer = () => {
        if (autoplayTimer !== null) {
          clearTimeout(autoplayTimer);
          autoplayTimer = null;
        }
      };

      const scheduleAutoplay = () => {
        clearAutoplayTimer();
        if (mobileDisposed || mobileBusy || autoplayPageHidden || !autoplayHeroInView) {
          return;
        }
        autoplayTimer = setTimeout(() => {
          autoplayTimer = null;
          if (mobileDisposed || mobileBusy || autoplayPageHidden || !autoplayHeroInView) {
            return;
          }
          const next = (mobileNavIndex() + 1) % visuals.length;
          goMobileSlide(next);
        }, MOBILE_HERO_DWELL_S * 1000);
      };

      if (!media.matches) {
        hero.classList.add('home-hero--slide-motion');
      }
      prepareMobileHeroLayerStyles(visuals, copies);
      snapMobileHeroLayers(visuals, copies, 0);
      gsap.set(hero.querySelectorAll('.home-hero__line-motion'), { clearProps: 'all' });
      gsap.set(hero.querySelectorAll('.home-hero__glow, .home-hero__ripples span'), {
        opacity: 0,
        visibility: 'hidden',
      });

      const finishMobileSlide = (index: number) => {
        cancelMobileCrossfade?.();
        cancelMobileCrossfade = null;
        snapMobileHeroLayers(visuals, copies, index);
        mobileCurrent = index;
        mobileTarget = null;
        setActiveSlideIndex(index);
        mobileBusy = false;
        setIsAnimating(false);
        scheduleAutoplay();
      };

      const beginMobileCrossfade = (index: number) => {
        const prev = mobileCurrent;
        mobileTarget = index;
        mobileBusy = true;
        setIsAnimating(true);
        setActiveSlideIndex(index);
        clearAutoplayTimer();

        cancelMobileCrossfade?.();
        cancelMobileCrossfade = null;
        snapMobileHeroLayers(visuals, copies, prev);

        if (media.matches) {
          homeDiagRecord('hero', 'mobile.transition', {
            mode: 'instant',
            engine: 'accessibility',
            from: prev,
            to: index,
          });
          finishMobileSlide(index);
          return;
        }

        homeDiagRecord('hero', 'mobile.transition', {
          mode: 'fade',
          engine: 'css-opacity',
          from: prev,
          to: index,
        });

        cancelMobileCrossfade = runMobileHeroCrossfade({
          hero,
          visuals,
          copies,
          from: prev,
          to: index,
          onComplete: () => {
            cancelMobileCrossfade = null;
            if (!mobileDisposed) finishMobileSlide(index);
          },
        });
      };

      const goMobileSlide = contextSafe((index: number) => {
        if (mobileDisposed || index < 0 || index >= visuals.length) return;
        if (!mobileBusy && index === mobileCurrent) return;
        if (mobileBusy && index === mobileTarget) return;
        beginMobileCrossfade(index);
      });

      requestSlide.current = contextSafe((index: number) => {
        clearAutoplayTimer();
        goMobileSlide(index);
      });
      setActiveSlideIndex(0);
      scheduleAutoplay();

      const slideCount = visuals.length;
      if (supportsHomeHeroTouchSwipe()) {
        attachHeroTouchSwipe({
          root: hero,
          signal: events.signal,
          onSwipeNext: () =>
            requestSlide.current((mobileNavIndex() + 1) % slideCount),
          onSwipePrev: () =>
            requestSlide.current((mobileNavIndex() - 1 + slideCount) % slideCount),
        });
      }

      const onVisibilityChange = () => {
        autoplayPageHidden = document.hidden;
        syncAutoplaySuspended();
      };
      document.addEventListener('visibilitychange', onVisibilityChange, { signal: events.signal });

      const heroInViewObserver = new IntersectionObserver(
        (entries) => {
          autoplayHeroInView = entries.some((e) => e.isIntersecting);
          syncAutoplaySuspended();
        },
        { threshold: 0.2 },
      );
      heroInViewObserver.observe(hero);

      const onMobileMqChange = () => {
        if (!window.matchMedia('(max-width: 767px)').matches) {
          clearAutoplayTimer();
          heroInViewObserver.disconnect();
        }
      };
      const mobileMq = window.matchMedia('(max-width: 767px)');
      mobileMq.addEventListener('change', onMobileMqChange, { signal: events.signal });

      return () => {
        mobileDisposed = true;
        events.abort();
        clearAutoplayTimer();
        heroInViewObserver.disconnect();
        cancelMobileCrossfade?.();
        hero.classList.remove('home-hero--slide-motion');
        requestSlide.current = () => {};
      };
    }

    const savedStyles: SavedStyle[] = [];
    let current = 0;
    let busy = false;
    let started = false;
    let locked = false;
    let disposed = false;
    let heroInitialCycleComplete = false;
    let heroAutoplayPaused = false;
    let lastFrame = performance.now();
    let touchY = 0;
    let touchX = 0;
    let slideDwellProgress = 0;
    let dwellAutoProgress = 0;
    let dwellWheelProgress = 0;
    const gaugeFill: number[] = visuals.map(() => 0);
    const lastSlideIndex = visuals.length - 1;
    let pendingTransition: number | undefined;
    /** While crossfade runs, dwell + wheel apply to this slide (current updates on finish). */
    let dwellSlideIndex: number | null = null;
    let pendingHeroComplete = false;
    let transition: gsap.core.Timeline | undefined;
    let ambient: gsap.core.Timeline | undefined;
    let settleTransition: (() => void) | undefined;
    let inputLock: AbortController | null = null;

    function resetDwellWheelState() {
      dwellAutoProgress = 0;
      dwellWheelProgress = 0;
      slideDwellProgress = 0;
    }

    function resetAllGauges() {
      gaugeFill.fill(0);
      resetDwellWheelState();
    }

    function dwellCombinedTarget() {
      return Math.min(1, dwellAutoProgress + dwellWheelProgress);
    }

    function canWheelAccelerateDwell() {
      return (
        locked &&
        !heroInitialCycleComplete &&
        started &&
        !disposed &&
        !heroAutoplayPaused &&
        !media.matches
      );
    }

    function activeDwellGaugeIndex() {
      return dwellSlideIndex ?? current;
    }

    function advanceInitialCycleDwell(elapsed: number) {
      const dwellStep = elapsed / (HERO_MOTION.autoDwellS * 1000);
      dwellAutoProgress = Math.min(1, dwellAutoProgress + dwellStep);
      const target = dwellCombinedTarget();
      const smoothT = 1 - 0.5 ** (elapsed / HERO_MOTION.wheelDwellSmoothHalfLifeMs);
      const gap = target - slideDwellProgress;
      if (Math.abs(gap) > 1e-5) {
        const chase =
          gap > 0
            ? Math.min(1, smoothT * HERO_MOTION.wheelDwellChaseMultiplier)
            : smoothT;
        slideDwellProgress += gap * chase;
      }
      slideDwellProgress = Math.min(1, Math.max(slideDwellProgress, dwellAutoProgress));
    }

    function wheelPixelsToDwellProgress(deltaPx: number) {
      if (deltaPx <= 0) return 0;
      const scaled =
        (deltaPx / HERO_MOTION.wheelDwellNotchPx) * HERO_MOTION.wheelDwellProgressPerNotch;
      return Math.min(HERO_MOTION.wheelDwellProgressMaxPerEvent, scaled);
    }

    function addWheelDwellProgress(deltaPx: number) {
      if (deltaPx <= 0 || !canWheelAccelerateDwell()) return;
      const room = Math.max(0, 1 - dwellCombinedTarget());
      if (room <= 0) return;
      dwellWheelProgress += Math.min(wheelPixelsToDwellProgress(deltaPx), room);
    }

    function syncGaugeFillForSelect(targetIndex: number) {
      for (let i = 0; i < gaugeFill.length; i += 1) {
        if (i < targetIndex) gaugeFill[i] = 1;
        else if (i > targetIndex) gaugeFill[i] = 0;
      }
      gaugeFill[targetIndex] = 0;
      resetDwellWheelState();
    }

    function renderProgress() {
      const gaugeIndex = activeDwellGaugeIndex();
      gauges.forEach((gauge, index) => {
        let fill = gaugeFill[index] ?? 0;
        if (index === gaugeIndex) {
          fill = Math.max(fill, slideDwellProgress);
        }
        gauge.style.setProperty('--hero-progress', String(Math.min(1, fill)));
      });
    }

    function abortHeroMotion() {
      transition?.kill();
      ambient?.kill();
      settleTransition = undefined;
      pendingTransition = undefined;
      busy = false;
      setIsAnimating(false);
      gsap.set(visuals, { autoAlpha: 0 });
      gsap.set(copies, { autoAlpha: 0 });
      gsap.set([visuals[current], copies[current]], { autoAlpha: 1 });
      gsap.set(copies[current].querySelectorAll('.home-hero__line-motion'), { y: 0, opacity: 1 });
    }

    /** First 01→02→03 finished: permanent pin release; gauges stay at 100% until 03→01 play(). */
    function completeHeroInitialCycle() {
      if (heroInitialCycleComplete) return;
      heroInitialCycleComplete = true;
      for (let i = 0; i <= lastSlideIndex; i += 1) gaugeFill[i] = 1;
      slideDwellProgress = 1;
      renderProgress();
      unlock();
    }

    function setTemporaryStyle(style: CSSStyleDeclaration, property: string, value: string) {
      savedStyles.push([style, property, style.getPropertyValue(property), style.getPropertyPriority(property)]);
      style.setProperty(property, value);
    }
    function lock() {
      if (locked || disposed || heroInitialCycleComplete) return;
      if (!heroDocumentScrollLockEnabled()) return;
      locked = true;
      if (Math.abs(window.scrollY) > 1) {
        window.scrollTo(0, 0);
      }
      setTemporaryStyle(document.documentElement.style, 'scrollbar-gutter', 'stable');
      setTemporaryStyle(document.documentElement.style, 'overflow-y', 'scroll');
      hero.dataset.scrollLocked = 'true';
      lastFrame = performance.now();
      attachHeroInputLock();
    }
    function detachHeroInputLock() {
      inputLock?.abort();
      inputLock = null;
    }

    function attachHeroInputLock() {
      detachHeroInputLock();
      inputLock = new AbortController();
      const signal = inputLock.signal;

      const clampHeroDocumentScroll = () => {
        if (!locked || disposed) return;
        if (Math.abs(window.scrollY) > 1) {
          window.scrollTo(0, 0);
        }
      };

      window.addEventListener('scroll', clampHeroDocumentScroll, { passive: false, signal });
      window.addEventListener(
        'wheel',
        (event) => {
          if (event.ctrlKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
          const raw =
            event.deltaY *
            (event.deltaMode === 1
              ? HERO_MOTION.linePixels
              : event.deltaMode === 2
                ? window.innerHeight
                : 1);
          const delta = Math.max(
            -MAX_WHEEL_PIXELS_PER_EVENT,
            Math.min(MAX_WHEEL_PIXELS_PER_EVENT, raw),
          );
          if (delta > 0) addWheelDwellProgress(delta);
          if (
            delta > 0 &&
            !heroInitialCycleComplete &&
            current >= lastSlideIndex &&
            dwellCombinedTarget() >= 1 - 1e-4
          ) {
            completeHeroInitialCycle();
            slideDwellProgress = 0;
            queueMicrotask(() => {
              if (!disposed) play(0);
            });
            return;
          }
          if (!scrollShortViewport(delta)) {
            applyInput(delta);
          }
          event.preventDefault();
        },
        { passive: false, capture: true, signal },
      );
      window.addEventListener(
        'touchmove',
        (event) => {
          if (event.touches.length !== 1) return;
          const dy = touchY - event.touches[0].clientY;
          const dx = touchX - event.touches[0].clientX;
          touchY = event.touches[0].clientY;
          touchX = event.touches[0].clientX;
          if (Math.abs(dx) > Math.abs(dy)) return;
          const delta = Math.max(
            -MAX_WHEEL_PIXELS_PER_EVENT,
            Math.min(MAX_WHEEL_PIXELS_PER_EVENT, dy),
          );
          if (!scrollShortViewport(delta)) {
            applyInput(delta);
          }
          event.preventDefault();
        },
        { passive: false, capture: true, signal },
      );
      window.addEventListener(
        'keydown',
        (event) => {
          if (event.ctrlKey || event.altKey || event.metaKey || event.defaultPrevented) return;
          const target = event.target;
          if (target instanceof Element && target.closest('input, textarea, select, [contenteditable="true"]')) {
            return;
          }
          if (event.key === ' ' && target instanceof Element && target.closest('button')) return;
          const direction = ['ArrowDown', 'ArrowRight', 'PageDown', 'End', ' '].includes(event.key)
            ? 1
            : ['ArrowUp', 'ArrowLeft', 'PageUp', 'Home'].includes(event.key)
              ? -1
              : 0;
          if (!direction) return;
          const signedDirection = event.key === ' ' && event.shiftKey ? -1 : direction;
          const delta = signedDirection * HERO_MOTION.keyboardPixels;
          if (!scrollShortViewport(delta)) {
            applyInput(delta);
          }
          event.preventDefault();
        },
        { signal },
      );
    }

    function unlock() {
      if (!locked) return;
      locked = false;
      detachHeroInputLock();
      delete hero.dataset.scrollLocked;
      inner.scrollTop = 0;
      for (const [style, property, value, priority] of savedStyles.splice(0).reverse()) {
        if (value) style.setProperty(property, value, priority);
        else style.removeProperty(property);
      }
    }

    const play = contextSafe((index: number, initial = false) => {
      if (disposed) return;
      if (!initial && index === current && !busy) return;
      transition?.kill();
      ambient?.kill();
      pendingTransition = undefined;
      const previous = current;
      const wrapToFirstSlide = !initial && index === 0 && previous === lastSlideIndex;
      if (wrapToFirstSlide) {
        resetAllGauges();
      }
      busy = true;
      setIsAnimating(true);
      if (!initial) {
        setActiveSlideIndex(index);
        if (!wrapToFirstSlide) {
          gaugeFill[previous] = 1;
        }
        resetDwellWheelState();
        dwellSlideIndex = index;
        lastFrame = performance.now();
      }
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
        dwellSlideIndex = null;
        settleTransition = undefined;
        busy = false;
        setIsAnimating(false);
        if (pendingHeroComplete) {
          pendingHeroComplete = false;
          completeHeroInitialCycle();
          slideDwellProgress = 0;
          resetDwellWheelState();
          queueMicrotask(() => {
            if (!disposed) play(0);
          });
          return;
        }
        if (pendingTransition !== undefined) {
          const target = pendingTransition;
          pendingTransition = undefined;
          if (target !== current) {
            play(target);
            return;
          }
        }
        lastFrame = performance.now();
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
      if (index < 0 || index >= visuals.length) return;
      if (!started) {
        if (!supportsHomeHeroTouchSwipe()) return;
        started = true;
        if (index === 0 && current === visuals.length - 1) {
          resetAllGauges();
        } else {
          syncGaugeFillForSelect(index);
        }
        renderProgress();
        play(index, true);
        return;
      }
      if (index === 0 && current === visuals.length - 1) {
        resetAllGauges();
      } else {
        syncGaugeFillForSelect(index);
      }
      renderProgress();
      if (index === current && !busy) return;
      play(index);
    });

    if (supportsHomeHeroTouchSwipe()) {
      const slideCount = visuals.length;
      attachHeroTouchSwipe({
        root: hero,
        signal: events.signal,
        onSwipeNext: () => requestSlide.current((current + 1) % slideCount),
        onSwipePrev: () => requestSlide.current((current - 1 + slideCount) % slideCount),
      });
    }

    const enter = contextSafe(() => {
      if (disposed) return;
      const rect = hero.getBoundingClientRect();
      heroAutoplayPaused = rect.bottom <= 0 || rect.top >= window.innerHeight;

      if (heroInitialCycleComplete) return;

      if (Math.abs(rect.top) > 1 || Math.abs(window.scrollY) > 1) return;
      lock();
      if (!started) {
        started = true;
        play(0, true);
      }
    });
    window.addEventListener('scroll', enter, { passive: true, signal: events.signal });
    if (
      Math.abs(hero.getBoundingClientRect().top) <= 1 &&
      Math.abs(window.scrollY) <= 1
    ) {
      lock();
      started = true;
      play(0, true);
    }
    enter();

    const tick = contextSafe(() => {
      const now = performance.now();
      const elapsed = Math.max(0, Math.min(64, now - lastFrame));
      lastFrame = now;
      if (disposed || document.hidden || !started) return;

      if (busy) {
        if (
          dwellSlideIndex !== null &&
          !heroInitialCycleComplete &&
          locked &&
          !heroAutoplayPaused &&
          !media.matches
        ) {
          advanceInitialCycleDwell(elapsed);
          const dwellIndex = dwellSlideIndex;
          if (dwellCombinedTarget() >= 1 - 1e-4) {
            gaugeFill[dwellIndex] = 1;
            if (dwellIndex >= lastSlideIndex) {
              pendingHeroComplete = true;
            } else {
              pendingTransition = dwellIndex + 1;
            }
          }
        }
        renderProgress();
        return;
      }

      const pinBlocksAutoplay =
        !heroInitialCycleComplete && !locked && heroDocumentScrollLockEnabled();
      if (pinBlocksAutoplay || heroAutoplayPaused) {
        renderProgress();
        return;
      }

      if (media.matches) {
        renderProgress();
        return;
      }

      const dwellStep = elapsed / (HERO_MOTION.autoDwellS * 1000);

      if (heroInitialCycleComplete) {
        slideDwellProgress += dwellStep;
      } else {
        advanceInitialCycleDwell(elapsed);
      }

      const targetReady = dwellCombinedTarget() >= 1 - 1e-4;
      const dwellComplete = heroInitialCycleComplete
        ? slideDwellProgress >= 1 - 1e-4
        : targetReady;
      if (dwellComplete) {
        gaugeFill[current] = 1;
        if (!heroInitialCycleComplete && current >= lastSlideIndex) {
          completeHeroInitialCycle();
          slideDwellProgress = 0;
          queueMicrotask(() => {
            if (!disposed) play(0);
          });
          return;
        }
        const next = (current + 1) % visuals.length;
        slideDwellProgress = 0;
        if (next === 0) resetAllGauges();
        play(next);
        return;
      }
      renderProgress();
    });
    gsap.ticker.add(tick);

    /** Locked phase: wheel dwell boost only; unlock only via completeHeroInitialCycle(). */
    function applyInput(_pixels: number): boolean {
      return false;
    }
    function scrollShortViewport(delta: number) {
      const remaining = inner.scrollHeight - inner.clientHeight;
      if (remaining <= 1 || (delta > 0 && inner.scrollTop >= remaining - 1) ||
        (delta < 0 && inner.scrollTop <= 0)) return false;
      inner.scrollTop = Math.min(remaining, Math.max(0, inner.scrollTop + delta));
      return true;
    }
    window.addEventListener('touchstart', (event) => {
      if (event.touches.length !== 1) return;
      touchY = event.touches[0].clientY;
      touchX = event.touches[0].clientX;
    }, { passive: true, signal: events.signal });
    document.addEventListener('visibilitychange', () => {
      transition?.paused(document.hidden);
      ambient?.paused(document.hidden);
      lastFrame = performance.now();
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
      detachHeroInputLock();
      gsap.ticker.remove(tick);
      abortHeroMotion();
      unlock();
      gauges.forEach((gauge) => gauge.style.removeProperty('--hero-progress'));
      requestSlide.current = () => {};
      // useGSAP reverts all context/contextSafe styles in StrictMode and on unmount.
    };
  }, { scope });

  // SCENE 02 — LIFESTYLE 애니메이션 (MOVE → FIT → STAY 순차 등장)
  useGSAP((_context, contextSafe) => {
    let cleanup: (() => void) | undefined;
    try {
    const element = lifestyleScope?.current;
    if (!element || !contextSafe) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const cards = gsap.utils.toArray<HTMLElement>('.home-lifestyle__card', element);
    if (cards.length === 0) return;

    if (isHomeMobileLightExperience()) {
      lifestyleSceneCompleteRef.current = true;
      gsap.set(cards, { clearProps: 'all' });
      return;
    }

    if (media.matches) {
      gsap.set(cards, { clearProps: 'transform,opacity' });
      return;
    }

    gsap.set(cards, { y: 24, opacity: 0 });

    let lifestyleComplete = false;
    let lifestyleScrollPlaying = false;
    let lifestyleWheelSteps: ReturnType<typeof attachLifestyleWheelSteps> | undefined;
    let lifestylePinEngage: ReturnType<typeof registerScenePinEngage> | undefined;

    const finishLifestyle = () => {
      if (lifestyleComplete) return;
      lifestyleComplete = true;
      lifestyleSceneCompleteRef.current = true;
      homeDiagRecord('lifestyle', 'lifestyle.finish', {}, { bucket: 'lifestyle', field: 'finishLifestyle' });
      lifestyleWheelSteps?.detach();
      lifestyleWheelSteps = undefined;
      if (homePin.getSession() === 'lifestyle') {
        homePin.completeSession();
      }
    };

    const playLifestyleOnScroll = (): boolean => {
      if (lifestyleComplete || lifestyleScrollPlaying) return false;
      if (homeSectionFrame.supportsLifestylePinExperience(element)) return false;
      lifestyleScrollPlaying = true;
      homeDiagRecord('lifestyle', 'lifestyle.onScrollPlay', {}, { bucket: 'engage', field: 'onScrollPlay' });
      gsap.killTweensOf(cards);
      gsap.to(cards, {
        y: 0,
        opacity: 1,
        duration: 0.8,
        stagger: 0.9,
        ease: 'power3.out',
        delay: 0.15,
        onComplete: () => {
          lifestyleScrollPlaying = false;
          finishLifestyle();
        },
      });
      return true;
    };

    const settleLifestyleOnScroll = () => {
      if (lifestyleComplete) return;
      gsap.killTweensOf(cards);
      lifestyleScrollPlaying = false;
      gsap.set(cards, { y: 0, opacity: 1 });
      finishLifestyle();
    };

    const startLifestyleWheelSession = () => {
      if (lifestyleComplete || lifestyleWheelSteps) return;
      gsap.set(cards, { y: 24, opacity: 0 });
      lifestyleWheelSteps = attachLifestyleWheelSteps({
        orchestrator: homePin,
        cards,
        onAllCardsShown: finishLifestyle,
        revealFirstCardOnAttach: true,
        onCancelled: () => {
          lifestyleWheelSteps?.detach();
          lifestyleWheelSteps = undefined;
        },
      });
    };

    lifestylePinEngage = registerScenePinEngage({
      section: element,
      sessionId: 'lifestyle',
      orchestrator: homePin,
      getTargetScrollY: () => homeSectionFrame.getLifestyleTargetScrollY(element),
      supportsPin: () => homeSectionFrame.supportsLifestylePinExperience(element),
      isComplete: () => lifestyleComplete,
      canStart: () => !homePin.heroLocked(),
      onPinned: () => startLifestyleWheelSession(),
      pinMode: 'align-only',
      alignOvershootMax: homeSectionFrame.LIFESTYLE_PIN_ALIGN_OVERSHOOT_MAX,
      scrollTriggerStart: 'top 88%',
      onScrollPlay: playLifestyleOnScroll,
      onScrollSettle: settleLifestyleOnScroll,
    });

    void whenHomeLayoutReady(element).then(() => lifestylePinEngage?.refresh());

    cleanup = () => {
      lifestylePinEngage?.kill();
      lifestyleWheelSteps?.detach();
      lifestyleWheelSteps = undefined;
      homePin.endIfSession('lifestyle');
    };
    } catch (error) {
      logHomeSceneInitError('SCENE 02', error);
    }
    return () => cleanup?.();
  }, lifestyleScope ? { scope: lifestyleScope } : {});

  // SCENE 03 — RV DISPLAY (와이드 Reveal / Sweep, 하단 순차 등장, 블루 펄스)
  useGSAP((_context, contextSafe) => {
    let cleanup: (() => void) | undefined;
    try {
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
    const productBlock = element.querySelector<HTMLElement>('.home-display__product');
    const storyCard = element.querySelector<HTMLElement>('.home-display__story-card');
    const specCardShells = gsap.utils.toArray<HTMLElement>('.home-display__spec-card', element);
    const batteryBlock = element.querySelector<HTMLElement>('.home-display__battery');

    if (
      !wideReveal || !wideImg || !sweep || !wideCopyMotion ||
      !productMotion || !storyMotion || !batteryMotion || !batteryGlow ||
      !productBlock || !storyCard || !batteryBlock
    ) {
      return;
    }

    const copyLines = wideCopyMotion.querySelectorAll<HTMLElement>('.home-display__wide-title, .home-display__wide-desc');

    const motionTargets = [productMotion, storyMotion, ...specMotions, batteryMotion];
    const bottomShellsGroup2: HTMLElement[] = [productBlock, storyCard];
    const bottomShellsGroup3: HTMLElement[] = [...specCardShells, batteryBlock];
    const bottomShells = [...bottomShellsGroup2, ...bottomShellsGroup3];

    if (isHomeMobileLightExperience()) {
      displaySceneCompleteRef.current = true;
      gsap.set(
        [wideReveal, wideImg, sweep, wideCopyMotion, copyLines, ...motionTargets, ...bottomShells, batteryGlow],
        { clearProps: 'all' },
      );
      return;
    }

    if (media.matches) {
      gsap.set(
        [wideReveal, wideImg, sweep, wideCopyMotion, copyLines, ...motionTargets, ...bottomShells, batteryGlow],
        { clearProps: 'all' },
      );
      return;
    }

    gsap.set(wideReveal, {
      scaleX: 0,
      transformOrigin: '0% 50%',
      force3D: true,
    });
    gsap.set(wideImg, { scale: 1.05, transformOrigin: '50% 50%', force3D: true });
    gsap.set(sweep, { xPercent: -120, opacity: 0 });
    gsap.set(copyLines, { opacity: 0, y: 20 });
    gsap.set(motionTargets, { opacity: 0, y: 24 });
    gsap.set(bottomShells, { autoAlpha: 0 });
    gsap.set(batteryGlow, { opacity: 0 });

    const revealDur = 1.12;
    const scaleDur = 1.25;
    const copyDur = 0.75;
    const copyStagger = 0.18;
    const copyAt = 0.48;
    const sweepAt = 0.42;
    const sweepDur = 1.5;
    const bottomDur = 0.8;
    const group2Start = 1.2;
    let displayTl: gsap.core.Timeline | undefined;
    let displayComplete = false;
    let displayScrollPlaying = false;
    let displayWheelPlay: ReturnType<typeof attachDisplayWheelPlay> | undefined;
    let displayPinEngage: ReturnType<typeof registerScenePinEngage> | undefined;

    const motionLayerTargets = [
      wideReveal,
      wideImg,
      sweep,
      ...copyLines,
      ...motionTargets,
      ...bottomShells,
      batteryGlow,
    ];

    const finishDisplay = () => {
      if (displayComplete) return;
      displayComplete = true;
      displaySceneCompleteRef.current = true;
      homeDiagRecord('display', 'display.finishDisplay', {}, {
        bucket: 'display',
        field: 'finishDisplay',
      });
      displayWheelPlay?.detach();
      displayWheelPlay = undefined;
      gsap.set(motionLayerTargets, { clearProps: 'willChange' });
      if (homePin.getSession() === 'display') {
        homePin.completeSession();
      }
      gsap.killTweensOf(batteryGlow);
      gsap
        .timeline()
        .fromTo(
          batteryGlow,
          { opacity: 0 },
          { opacity: 0.38, duration: 1.0, ease: 'sine.inOut' },
        )
        .to(batteryGlow, { opacity: 0, duration: 1.1, ease: 'sine.inOut' });
    };

    displayTl = gsap.timeline({ paused: true });
    const displayTimelineId = homeDiagNextTimelineId('display');
    homeDiagProbeTimeline(displayTl, { scene: 'display', timelineId: displayTimelineId });
    displayTl
      .to(wideReveal, { scaleX: 1, duration: revealDur, ease: 'power3.out' }, 0)
      .to(wideImg, { scale: 1, duration: scaleDur, ease: 'power3.out' }, 0)
      .to(sweep, { opacity: 0.85, duration: 0.35, ease: 'power1.out' }, sweepAt)
      .to(sweep, { xPercent: 130, duration: sweepDur, ease: 'power1.inOut' }, sweepAt)
      .to(sweep, { opacity: 0, duration: 0.4, ease: 'power1.in' }, sweepAt + sweepDur)
      .to(
        copyLines,
        { opacity: 1, y: 0, duration: copyDur, stagger: copyStagger, ease: 'power3.out' },
        copyAt,
      )
      .to(bottomShellsGroup2, { autoAlpha: 1, duration: bottomDur, ease: 'power3.out' }, group2Start)
      .to(productMotion, { opacity: 1, y: 0, duration: bottomDur, ease: 'power3.out' }, group2Start)
      .to(storyMotion, { opacity: 1, y: 0, duration: bottomDur, ease: 'power3.out' }, group2Start)
      .to(
        bottomShellsGroup3,
        { autoAlpha: 1, duration: bottomDur, ease: 'power3.out' },
        group2Start + bottomDur,
      )
      .to(
        specMotions,
        { opacity: 1, y: 0, duration: bottomDur, ease: 'power3.out' },
        group2Start + bottomDur,
      )
      .to(
        batteryMotion,
        { opacity: 1, y: 0, duration: bottomDur, ease: 'power3.out' },
        group2Start + bottomDur,
      );

    const group3Start = group2Start + bottomDur;
    specMotions.forEach((motionEl, cardIndex) => {
      const parts = motionEl.querySelectorAll<HTMLElement>(
        '.home-display__spec-name, .home-display__spec-capacity, .home-display__spec-runtime',
      );
      gsap.set(parts, { opacity: 0, y: 10 });
      displayTl!.to(
        parts,
        { opacity: 1, y: 0, duration: 0.45, stagger: 0.08, ease: 'power3.out' },
        group3Start + 0.12 + cardIndex * 0.08,
      );
    });

    const copyLineCount = Math.max(1, copyLines.length);
    const group1End = Math.max(
      revealDur,
      copyAt + copyDur + copyStagger * (copyLineCount - 1),
      sweepAt + sweepDur,
    );
    /** GROUP 02 모션 종료(product/story). GROUP 03 트윈은 동일 시각에 시작하므로 세그먼트 경계를 분리한다. */
    const group2MotionEnd = group2Start + bottomDur;
    const group3End = group3Start + bottomDur;
    /** 필수 콘텐츠 완료 = GROUP 03 등장 종료 (펄스는 잠금 해제 후 별도 재생) */
    const completeAtTime = group3End;
    const segmentEndTimes = [group1End, group2MotionEnd, group3End];

    const warmDisplayMotionLayers = () => {
      gsap.set(motionLayerTargets, { willChange: 'transform, opacity' });
      element.querySelectorAll('img').forEach((img) => {
        if (img instanceof HTMLImageElement && img.decode) {
          void img.decode().catch(() => undefined);
        }
      });
    };

    const playDisplayOnScroll = (): boolean => {
      if (displayComplete || displayScrollPlaying || !displayTl) return false;
      const pinTargetScrollY = homeSectionFrame.getDisplayTargetScrollY(element);
      const pinPathActive =
        homeSectionFrame.supportsDisplayPinExperience(element) &&
        pinTargetScrollY !== null &&
        !homePin.heroLocked() &&
        lifestyleSceneCompleteRef.current;
      if (pinPathActive) return false;
      displayScrollPlaying = true;
      homeDiagRecord('display', 'display.onScrollPlay-play0', { timelineId: displayTimelineId }, {
        bucket: 'display',
        field: 'onScrollPlay',
      });
      warmDisplayMotionLayers();
      displayTl.eventCallback('onComplete', () => {
        displayScrollPlaying = false;
        finishDisplay();
      });
      displayTl.play(0);
      return true;
    };

    const settleDisplayOnScroll = () => {
      if (displayComplete || !displayTl) return;
      displayTl.pause();
      displayScrollPlaying = false;
      displayTl.progress(1, false);
      finishDisplay();
    };

    const onDisplayScrollSettleRequest = () => settleDisplayOnScroll();
    window.addEventListener('rv-home-display-scroll-settle', onDisplayScrollSettleRequest);

    const startDisplayWheelSession = () => {
      if (displayComplete || displayWheelPlay || !displayTl) return;
      homeDiagRecord(
        'display',
        'display.startWheelSession',
        { timelineId: displayTimelineId, tlTimeBefore: displayTl.time() },
        { bucket: 'display', field: 'startWheelSession' },
      );
      displayTl.progress(0, false);
      displayTl.pause();
      warmDisplayMotionLayers();
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (displayComplete || displayWheelPlay || !displayTl) return;
          displayTl.time(0.001, false);
          displayTl.time(0, false);
          displayWheelPlay = attachDisplayWheelPlay({
            orchestrator: homePin,
            sessionId: 'display',
            timeline: displayTl,
            segmentEndTimes,
            completeAtTime,
            autoCommitFirstSegment: true,
            segmentAutoDwellMs: 1000,
            segmentRealtimeSpans: [
              { segmentIndex: 2, fromSec: group2MotionEnd, toSec: group3End },
            ],
            onSessionComplete: () => finishDisplay(),
            onCancelled: () => {
              displayWheelPlay = undefined;
            },
          });
        });
      });
    };

    const onLifestylePinEnded = () => {
      if (displayComplete) return;
      requestAnimationFrame(() => {
        displayPinEngage?.retryEngage();
      });
    };
    window.addEventListener('rv-home-pin-ended', onLifestylePinEnded);

    displayPinEngage = registerScenePinEngage({
      section: element,
      sessionId: 'display',
      orchestrator: homePin,
      getTargetScrollY: () => homeSectionFrame.getDisplayTargetScrollY(element),
      supportsPin: () => homeSectionFrame.supportsDisplayPinExperience(element),
      isComplete: () => displayComplete,
      canStart: () => !homePin.heroLocked() && lifestyleSceneCompleteRef.current,
      onPinned: () => startDisplayWheelSession(),
      pinMode: 'align-only',
      alignOvershootMax: homeSectionFrame.DISPLAY_PIN_ALIGN_OVERSHOOT_MAX,
      onScrollPlay: playDisplayOnScroll,
      onScrollSettle: settleDisplayOnScroll,
    });

    void whenHomeLayoutReady(element).then(() => displayPinEngage?.refresh());

    cleanup = () => {
      homeDiagRecord('display', 'display.useGSAP-cleanup', { timelineId: displayTimelineId }, {
        bucket: 'display',
        field: 'useGsapCleanup',
      });
      window.removeEventListener('rv-home-pin-ended', onLifestylePinEnded);
      window.removeEventListener('rv-home-display-scroll-settle', onDisplayScrollSettleRequest);
      displayPinEngage?.kill();
      displayWheelPlay?.detach();
      displayTl?.kill();
      homePin.endIfSession('display');
    };
    } catch (error) {
      logHomeSceneInitError('SCENE 03', error);
    }
    return () => cleanup?.();
  }, displayScope ? { scope: displayScope } : {});

  // SCENE 04 — TRUST (배경·Glass·실적 순차, 4그룹 휠)
  useGSAP((_context, contextSafe) => {
    let cleanup: (() => void) | undefined;
    try {
    const element = trustScope?.current;
    if (!element || !contextSafe) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const bg = element.querySelector<HTMLElement>('.home-trust__bg');
    const title = element.querySelector<HTMLElement>('.home-trust__title');
    const desc = element.querySelector<HTMLElement>('.home-trust__desc');
    const panel = element.querySelector<HTMLElement>('.home-trust__panel');
    const sweep = element.querySelector<HTMLElement>('.home-trust__panel-sweep');
    const stats = gsap.utils.toArray<HTMLElement>('.home-trust__stat', element);
    if (!bg || !title || !desc || !panel || !sweep || stats.length < 3) return;

    if (isHomeMobileLightExperience()) {
      gsap.set([bg, title, desc, panel, sweep, ...stats], { clearProps: 'all' });
      stats.forEach((stat) => {
        gsap.set(
          stat.querySelectorAll(
            '.home-trust__label, .home-trust__divider, .home-trust__value, .home-trust__caption',
          ),
          { clearProps: 'all' },
        );
      });
      return;
    }

    if (media.matches) {
      gsap.set([bg, title, desc, panel, sweep, ...stats], { clearProps: 'all' });
      return;
    }

    gsap.set(bg, { opacity: 0, scale: 1.025, force3D: true });
    gsap.set([title, desc], { opacity: 0, y: 18, force3D: true });
    gsap.set(panel, { opacity: 0, y: 14, force3D: true });
    gsap.set(sweep, { xPercent: -120, opacity: 0 });
    stats.forEach((stat) => {
      const label = stat.querySelector<HTMLElement>('.home-trust__label');
      const divider = stat.querySelector<HTMLElement>('.home-trust__divider');
      const value = stat.querySelector<HTMLElement>('.home-trust__value');
      const caption = stat.querySelector<HTMLElement>('.home-trust__caption');
      if (!label || !divider || !value || !caption) return;
      gsap.set([label, value], { opacity: 0, y: 16 });
      gsap.set(caption, { opacity: 0 });
      gsap.set(divider, { opacity: 0, scaleX: 0, transformOrigin: '50% 50%' });
      gsap.set(value, { scale: 0.98, transformOrigin: '50% 50%' });
    });

    const bgDur = 1.0;
    const copyDur = 0.7;
    const copyStagger = 0.13;
    const copyAt = 0.32;
    const panelAt = 0.62;
    const panelDur = 0.8;
    const groupDur = 0.8;
    const innerStagger = 0.1;
    const groupGap = 0.18;

    const g1End = Math.max(bgDur, copyAt + copyDur + copyStagger, panelAt + panelDur);

    let trustTl = gsap.timeline({ paused: true });
    trustTl
      .to(bg, { opacity: 1, scale: 1, duration: bgDur, ease: 'power2.out' }, 0)
      .to(
        [title, desc],
        { opacity: 1, y: 0, duration: copyDur, stagger: copyStagger, ease: 'power3.out' },
        copyAt,
      )
      .to(panel, { opacity: 1, y: 0, duration: panelDur, ease: 'power3.out' }, panelAt);

    const addStatGroup = (statEl: HTMLElement, start: number) => {
      const label = statEl.querySelector<HTMLElement>('.home-trust__label')!;
      const divider = statEl.querySelector<HTMLElement>('.home-trust__divider')!;
      const value = statEl.querySelector<HTMLElement>('.home-trust__value')!;
      const caption = statEl.querySelector<HTMLElement>('.home-trust__caption')!;
      trustTl
        .to(label, { opacity: 1, y: 0, duration: 0.28, ease: 'power3.out' }, start)
        .to(
          divider,
          { opacity: 1, scaleX: 1, duration: 0.35, ease: 'power2.out' },
          start + innerStagger,
        )
        .to(
          value,
          { opacity: 1, y: 0, scale: 1, duration: 0.32, ease: 'power3.out' },
          start + innerStagger * 2,
        )
        .to(
          caption,
          { opacity: 1, duration: 0.28, ease: 'power3.out' },
          start + innerStagger * 3,
        );
      return start + groupDur;
    };

    const g2Start = g1End + 0.08;
    const g2End = addStatGroup(stats[0], g2Start);
    const g3Start = g2End + groupGap;
    const g3End = addStatGroup(stats[1], g3Start);
    const g4Start = g3End + groupGap;
    const g4End = addStatGroup(stats[2], g4Start);
    const completeAtTime = g4End;

    trustTl
      .to(sweep, { opacity: 0.55, duration: 0.25, ease: 'power1.out' }, completeAtTime)
      .to(sweep, { xPercent: 130, duration: 1.2, ease: 'power1.inOut' }, completeAtTime)
      .to(sweep, { opacity: 0, duration: 0.35, ease: 'power1.in' }, completeAtTime + 1.2);

    const segmentEndTimes = [g1End, g2End, g3End, completeAtTime];

    const trustTimelineId = homeDiagNextTimelineId('trust');
    homeDiagProbeTimeline(trustTl, { scene: 'trust', timelineId: trustTimelineId });

    let trustComplete = false;
    let trustScrollPlaying = false;
    let trustWheelPlay: ReturnType<typeof attachSegmentWheelPlay> | undefined;
    let trustPinEngage: ReturnType<typeof registerScenePinEngage> | undefined;
    const motionLayers = [bg, title, desc, panel, sweep, ...stats];

    const runTrustPanelSweep = () => {
      gsap.killTweensOf(sweep);
      gsap
        .timeline()
        .set(sweep, { xPercent: -120, opacity: 0 })
        .to(sweep, { opacity: 0.55, duration: 0.2, ease: 'power1.out' })
        .to(sweep, { xPercent: 130, duration: 1.2, ease: 'power1.inOut' }, '<')
        .to(sweep, { opacity: 0, duration: 0.35, ease: 'power1.in' });
    };

    const finishTrust = (opts?: { skipPanelSweep?: boolean }) => {
      if (trustComplete) return;
      trustComplete = true;
      homeDiagRecord('trust', 'trust.finishTrust', { timelineId: trustTimelineId }, {
        bucket: 'trust',
        field: 'finishTrust',
      });
      trustWheelPlay?.detach();
      trustWheelPlay = undefined;
      gsap.set(motionLayers, { clearProps: 'willChange' });
      if (homePin.getSession() === 'trust') {
        homePin.completeSession();
      }
      if (!opts?.skipPanelSweep) {
        runTrustPanelSweep();
      }
    };

    const playTrustOnScroll = (): boolean => {
      if (trustComplete || trustScrollPlaying || !trustTl) return false;
      const pinTargetScrollY = homeSectionFrame.getTrustTargetScrollY(element);
      const pinPathActive =
        homeSectionFrame.supportsTrustPinExperience(element) &&
        pinTargetScrollY !== null &&
        !homePin.heroLocked() &&
        displaySceneCompleteRef.current;
      if (pinPathActive) return false;
      if (!displaySceneCompleteRef.current) {
        window.dispatchEvent(new Event('rv-home-display-scroll-settle'));
      }
      trustScrollPlaying = true;
      homeDiagRecord('trust', 'trust.onScrollPlay-play0', { timelineId: trustTimelineId }, {
        bucket: 'trust',
        field: 'onScrollPlay',
      });
      warmTrustMotionLayers();
      trustTl.eventCallback('onComplete', () => {
        trustScrollPlaying = false;
        finishTrust();
      });
      trustTl.play(0);
      return true;
    };

    const settleTrustOnScroll = () => {
      if (trustComplete || !trustTl) return;
      trustTl.pause();
      trustScrollPlaying = false;
      trustTl.progress(1, false);
      finishTrust({ skipPanelSweep: true });
    };

    const warmTrustMotionLayers = () => {
      gsap.set(motionLayers, { willChange: 'transform, opacity' });
      element.querySelectorAll('img').forEach((img) => {
        if (img instanceof HTMLImageElement && img.decode) {
          void img.decode().catch(() => undefined);
        }
      });
    };

    const startTrustWheelSession = () => {
      if (trustComplete || trustWheelPlay || !trustTl) return;
      homeDiagRecord(
        'trust',
        'trust.startWheelSession',
        { timelineId: trustTimelineId, tlTimeBefore: trustTl.time() },
        { bucket: 'trust', field: 'startWheelSession' },
      );
      trustTl.progress(0, false);
      trustTl.pause();
      warmTrustMotionLayers();
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (trustComplete || trustWheelPlay || !trustTl) return;
          trustTl.time(0.001, false);
          trustTl.time(0, false);
          trustWheelPlay = attachSegmentWheelPlay({
            orchestrator: homePin,
            sessionId: 'trust',
            timeline: trustTl,
            segmentEndTimes,
            completeAtTime,
            autoCommitFirstSegment: true,
            segmentAutoDwellMs: 800,
            onSessionComplete: () => finishTrust(),
            onCancelled: () => {
              trustWheelPlay = undefined;
            },
          });
        });
      });
    };

    const onPriorPinEnded = (event: Event) => {
      if (trustComplete) return;
      const detail = (event as CustomEvent<HomePinSession>).detail;
      if (detail !== 'display') return;
      requestAnimationFrame(() => {
        const canStart =
          !homePin.heroLocked() && displaySceneCompleteRef.current;
        if (!canStart) {
          homeDiagRecord(
            'trust',
            'trust.retry-after-display-pin-end-blocked',
            { canStart, displaySceneComplete: displaySceneCompleteRef.current },
            { bucket: 'trust', field: 'canStartBlocked' },
          );
        } else {
          homeDiagRecord('trust', 'trust.retry-after-display-pin-end', { canStart });
        }
        trustPinEngage?.retryEngage();
      });
    };
    window.addEventListener('rv-home-pin-ended', onPriorPinEnded);

    trustPinEngage = registerScenePinEngage({
      section: element,
      sessionId: 'trust',
      orchestrator: homePin,
      getTargetScrollY: () => homeSectionFrame.getTrustTargetScrollY(element),
      supportsPin: () => homeSectionFrame.supportsTrustPinExperience(element),
      isComplete: () => trustComplete,
      canStart: () => {
        if (homePin.heroLocked()) return false;
        if (displaySceneCompleteRef.current) return true;
        if (homeSectionFrame.supportsTrustPinExperience(element)) return false;
        const displaySection = displayScope?.current;
        if (!displaySection) return false;
        return displaySection.getBoundingClientRect().bottom <= window.innerHeight * 0.35;
      },
      onPinned: () => startTrustWheelSession(),
      pinMode: 'align-only',
      alignOvershootMax: homeSectionFrame.TRUST_PIN_ALIGN_OVERSHOOT_MAX,
      onScrollPlay: playTrustOnScroll,
      onScrollSettle: settleTrustOnScroll,
    });

    void whenHomeLayoutReady(element).then(() => trustPinEngage?.refresh());

    cleanup = () => {
      homeDiagRecord('trust', 'trust.useGSAP-cleanup', { timelineId: trustTimelineId });
      window.removeEventListener('rv-home-pin-ended', onPriorPinEnded);
      trustPinEngage?.kill();
      trustWheelPlay?.detach();
      trustTl?.kill();
      homePin.endIfSession('trust');
    };
    } catch (error) {
      logHomeSceneInitError('SCENE 04', error);
    }
    return () => cleanup?.();
  }, trustScope ? { scope: trustScope } : {});

  // SCENE 05 — NEWSROOM (일반 스크롤, 1회 등장 + CSS Hover)
  useGSAP((_context, contextSafe) => {
    let cleanup: (() => void) | undefined;
    try {
    const element = newsroomScope?.current;
    if (!element || !contextSafe) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const title = element.querySelector<HTMLElement>('.home-newsroom__title');
    const desc = element.querySelector<HTMLElement>('.home-newsroom__desc');
    const more = element.querySelector<HTMLElement>('.home-newsroom__more');
    const head = element.querySelector<HTMLElement>('.home-newsroom__head');
    const grid = element.querySelector<HTMLElement>('.home-newsroom__grid');
    const cards = gsap.utils.toArray<HTMLElement>('.home-newsroom__card', element);
    const imageReveals = gsap.utils.toArray<HTMLElement>(
      '.home-newsroom__image-reveal',
      element,
    );
    const cardImages = gsap.utils.toArray<HTMLElement>(
      '.home-newsroom__image-reveal .home-newsroom__image',
      element,
    );
    if (
      !head ||
      !grid ||
      !title ||
      !desc ||
      !more ||
      cards.length === 0 ||
      imageReveals.length !== cards.length ||
      cardImages.length !== cards.length
    ) {
      return;
    }

    const motionTargets = [title, desc, more, ...cards, ...imageReveals, ...cardImages];

    if (isHomeMobileLightExperience()) {
      gsap.set(motionTargets, { clearProps: 'all' });
      return;
    }

    if (media.matches) {
      gsap.set(motionTargets, { clearProps: 'all' });
      return;
    }

    const headTargets = [title, desc, more];
    gsap.set(headTargets, { opacity: 0, y: 20 });
    gsap.set(cards, { opacity: 0, y: 28 });
    gsap.set(imageReveals, {
      scaleX: 0,
      transformOrigin: '0% 50%',
      force3D: true,
    });
    gsap.set(cardImages, { scale: 1.08, transformOrigin: '50% 50%', force3D: true });

    const headTl = gsap.timeline({ paused: true });
    headTl.to(headTargets, {
      opacity: 1,
      y: 0,
      duration: 0.8,
      stagger: 0.12,
      ease: 'power3.out',
    });

    const cardsTl = gsap.timeline({
      paused: true,
      onComplete: () => {
        gsap.set([...imageReveals, ...cardImages], { clearProps: 'transform' });
      },
    });
    cardsTl
      .to(
        cards,
        { opacity: 1, y: 0, duration: 0.9, stagger: 0.45, ease: 'power3.out' },
        0,
      )
      .to(
        imageReveals,
        { scaleX: 1, duration: 1.0, stagger: 0.45, ease: 'power3.out' },
        0,
      )
      .to(
        cardImages,
        { scale: 1, duration: 1.08, stagger: 0.45, ease: 'power3.out' },
        0,
      );

    const pinBlocksNewsroom = () =>
      homePin.isViewportFrozen() && homePin.getSession() !== null;

    const predecodeImages = () => {
      element.querySelectorAll('img').forEach((img) => {
        if (img instanceof HTMLImageElement && img.decode) {
          void img.decode().catch(() => undefined);
        }
      });
    };

    let headPlayed = false;
    let cardsPlayed = false;

    const whenPinReleased = (run: () => void) => {
      const tick = () => {
        if (pinBlocksNewsroom()) {
          requestAnimationFrame(tick);
          return;
        }
        run();
      };
      tick();
    };

    const createSceneEnter = (
      triggerEl: HTMLElement,
      start: string,
      run: () => void,
    ) =>
      ScrollTrigger.create({
        trigger: triggerEl,
        start,
        once: true,
        onEnter: () => whenPinReleased(run),
      });

    const headSt = createSceneEnter(head, 'top 86%', () => {
      if (headPlayed) return;
      headPlayed = true;
      predecodeImages();
      headTl.play(0);
    });

    const cardsSt = createSceneEnter(grid, 'top 90%', () => {
      if (cardsPlayed) return;
      cardsPlayed = true;
      if (!headPlayed) {
        headPlayed = true;
        headTl.progress(1, false);
      }
      predecodeImages();
      cardsTl.play(0);
    });

    cleanup = () => {
      headSt.kill();
      cardsSt.kill();
      headTl.kill();
      cardsTl.kill();
    };
    } catch (error) {
      logHomeSceneInitError('SCENE 05', error);
      const el = newsroomScope?.current;
      if (el) {
        gsap.set(
          gsap.utils.toArray<HTMLElement>(
            '.home-newsroom__title, .home-newsroom__desc, .home-newsroom__more, .home-newsroom__card, .home-newsroom__image-reveal, .home-newsroom__image-reveal .home-newsroom__image',
            el,
          ),
          { clearProps: 'all' },
        );
      }
    }
    return () => cleanup?.();
  }, newsroomScope ? { scope: newsroomScope } : {});

  // SCENE 06 — EXPLORE RV (일반 스크롤, 하단 링크 1회 동시 등장)
  useGSAP((_context, contextSafe) => {
    let cleanup: (() => void) | undefined;
    try {
    const element = exploreScope?.current;
    if (!element || !contextSafe) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const links = element.querySelector<HTMLElement>('.home-explore__links');
    const items = gsap.utils.toArray<HTMLElement>('.home-explore__item', element);
    if (!links || items.length === 0) return;

    if (isHomeMobileLightExperience() || media.matches) {
      gsap.set(items, { clearProps: 'all' });
      return;
    }

    gsap.set(items, { autoAlpha: 0, y: 16 });

    const linksTl = gsap.timeline({
      paused: true,
      onComplete: () => {
        gsap.set(items, { clearProps: 'transform' });
      },
    });
    linksTl.to(items, {
      autoAlpha: 1,
      y: 0,
      duration: 0.6,
      ease: 'power2.out',
    });

    let linksPlayed = false;

    const playLinks = () => {
      if (linksPlayed) return;
      linksPlayed = true;
      linksTl.play(0);
    };

    /** 일반 스크롤 진입 — NEWSROOM 감상 중 조기 실행 방지용 */
    const LINKS_ENTER_START = 'top 70%';
    /** 문서 최하단 근처에서만 사용 (top 70%에 도달하지 못한 짧은 뷰포트 대비) */
    const BOTTOM_SCROLL_REVEAL_GAP_PX = 40;

    const isAtDocumentScrollEnd = () => {
      const max = ScrollTrigger.maxScroll(window);
      if (max <= 8) return true;
      return max - window.scrollY <= BOTTOM_SCROLL_REVEAL_GAP_PX;
    };

    const tryRevealAtScrollEnd = () => {
      if (linksPlayed || !isAtDocumentScrollEnd()) return;
      const rect = links.getBoundingClientRect();
      if (rect.bottom <= 0 || rect.top >= window.innerHeight) return;
      playLinks();
    };

    const linksSt = ScrollTrigger.create({
      trigger: links,
      start: LINKS_ENTER_START,
      once: true,
      onEnter: playLinks,
    });

    const scrollEndSt = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: tryRevealAtScrollEnd,
    });

    const onRefresh = () => tryRevealAtScrollEnd();
    ScrollTrigger.addEventListener('refresh', onRefresh);

    cleanup = () => {
      ScrollTrigger.removeEventListener('refresh', onRefresh);
      scrollEndSt.kill();
      linksSt.kill();
      linksTl.kill();
    };
    } catch (error) {
      logHomeSceneInitError('SCENE 06', error);
      const el = exploreScope?.current;
      if (el) {
        gsap.set(gsap.utils.toArray<HTMLElement>('.home-explore__item', el), { clearProps: 'all' });
      }
    }
    return () => cleanup?.();
  }, exploreScope ? { scope: exploreScope } : {});

  return {
    activeSlideIndex,
    isAnimating,
    selectSlide: (index: number) => requestSlide.current(index),
  };
}
