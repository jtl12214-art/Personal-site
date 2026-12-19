import { useEffect, useRef, useState } from 'react';
import { PartnershipForm } from './PartnershipForm';
import './partnership.css';

function useRevealOnView<T extends HTMLElement>(options?: { threshold?: number; rootMargin?: string }) {
  const ref = useRef<T | null>(null);
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return true;
    return (
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  });
  const threshold = options?.threshold ?? 0.08;
  const rootMargin = options?.rootMargin ?? '0px';

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= threshold) {
            setVisible(true);
            observer.unobserve(entry.target);
            break;
          }
        }
      },
      { threshold, rootMargin },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible, threshold, rootMargin]);

  return { ref, visible };
}

export function PartnershipPage() {
  const { ref: heroRef, visible: heroVisible } = useRevealOnView<HTMLElement>({ threshold: 0.12 });
  const { ref: formRef, visible: formVisible } = useRevealOnView<HTMLElement>({
    threshold: 0.06,
    rootMargin: '0px 0px -64px 0px',
  });

  return (
    <main className="partnership-page">
      <section
        ref={heroRef}
        className={`partnership-hero${heroVisible ? ' is-visible' : ''}`}
        aria-labelledby="partnership-hero-title"
      >
        <div className="partnership-container partnership-hero__inner">
          <p className="partnership-hero__label">BUSINESS &amp; PARTNERSHIP</p>
          <h1 id="partnership-hero-title" className="partnership-hero__title">
            새로운 가능성을 함께 만들어갑니다.
          </h1>
          <p className="partnership-hero__desc">
            RV와 함께할 다양한 사업 및 제휴 제안을 기다립니다.
          </p>
        </div>
      </section>

      <section
        ref={formRef}
        className={`partnership-form-section${formVisible ? ' is-visible' : ''}`}
        aria-label="사업 및 제휴 문의 양식"
      >
        <div className="partnership-form-wrap">
          <PartnershipForm />
        </div>
      </section>
    </main>
  );
}