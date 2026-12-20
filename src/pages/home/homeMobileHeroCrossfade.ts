/** useHomeAnimations `MOBILE_HERO_FADE_S`(0.3s)와 동일 */
const CROSSFADE_MS = 300;

export function snapMobileHeroLayers(
  visuals: HTMLElement[],
  copies: HTMLElement[],
  activeIndex: number,
): void {
  visuals.forEach((el, i) => {
    const on = i === activeIndex;
    el.classList.toggle('is-hero-active', on);
    el.classList.toggle('is-hero-inactive', !on);
    el.classList.remove('is-hero-foreground');
  });
  copies.forEach((el, i) => {
    const on = i === activeIndex;
    el.classList.toggle('is-hero-active', on);
    el.classList.toggle('is-hero-inactive', !on);
  });
}

export function prepareMobileHeroLayerStyles(visuals: HTMLElement[], copies: HTMLElement[]): void {
  [...visuals, ...copies].forEach((el) => {
    el.style.removeProperty('opacity');
    el.style.removeProperty('visibility');
    el.style.removeProperty('z-index');
  });
}

export function runMobileHeroCrossfade(options: {
  hero: HTMLElement;
  visuals: HTMLElement[];
  copies: HTMLElement[];
  from: number;
  to: number;
  onComplete: () => void;
}): () => void {
  const { hero, visuals, copies, from, to, onComplete } = options;
  let settled = false;
  let outerRaf = 0;
  let innerRaf = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const settle = () => {
    if (settled) return;
    settled = true;
    if (timer !== null) clearTimeout(timer);
    cancelAnimationFrame(outerRaf);
    cancelAnimationFrame(innerRaf);
    visuals[to]?.classList.remove('is-hero-foreground');
    snapMobileHeroLayers(visuals, copies, to);
    onComplete();
  };

  const cancel = () => {
    if (settled) return;
    settled = true;
    if (timer !== null) clearTimeout(timer);
    cancelAnimationFrame(outerRaf);
    cancelAnimationFrame(innerRaf);
    visuals.forEach((el) => el.classList.remove('is-hero-foreground'));
  };

  snapMobileHeroLayers(visuals, copies, from);
  visuals[from].classList.add('is-hero-active');
  visuals[from].classList.remove('is-hero-inactive');
  copies[from].classList.add('is-hero-active');
  copies[from].classList.remove('is-hero-inactive');
  visuals[to].classList.add('is-hero-inactive', 'is-hero-foreground');
  visuals[to].classList.remove('is-hero-active');
  copies[to].classList.add('is-hero-inactive');
  copies[to].classList.remove('is-hero-active');

  void hero.offsetHeight;

  outerRaf = requestAnimationFrame(() => {
    innerRaf = requestAnimationFrame(() => {
      visuals[from].classList.remove('is-hero-active');
      visuals[from].classList.add('is-hero-inactive');
      copies[from].classList.remove('is-hero-active');
      copies[from].classList.add('is-hero-inactive');
      visuals[to].classList.remove('is-hero-inactive');
      visuals[to].classList.add('is-hero-active');
      copies[to].classList.remove('is-hero-inactive');
      copies[to].classList.add('is-hero-active');
      timer = setTimeout(settle, CROSSFADE_MS + 40);
    });
  });

  return cancel;
}