import { useLayoutEffect, useState } from 'react';
import { Link, NavLink, useMatch } from 'react-router-dom';
import { GNB_ITEMS, type HeaderTheme } from '@/constants/navigation';
import { ROUTES } from '@/constants/routes';
import './Header.css';

interface HeaderProps {
  theme: HeaderTheme;
}

export function Header({ theme }: HeaderProps) {
  const aboutMatch = useMatch(ROUTES.ABOUT);
  const flowMatch = useMatch(ROUTES.FLOW18);
  const pivotMatch = useMatch(ROUTES.PIVOT27);
  const responsiveHeader = Boolean(aboutMatch || flowMatch || pivotMatch);
  const [compact, setCompact] = useState(false);

  useLayoutEffect(() => {
    if (!responsiveHeader) return;
    const compactHeader = window.matchMedia('(max-width: 760px)');
    const sync = () => setCompact(compactHeader.matches);
    sync();
    compactHeader.addEventListener('change', sync);
    return () => compactHeader.removeEventListener('change', sync);
  }, [responsiveHeader]);

  const navigation = (
    <>
      <nav className="rv-header__nav" aria-label="주요 메뉴">
        <ul className="rv-header__menu">
          {GNB_ITEMS.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                className={({ isActive }) =>
                  `rv-header__link${isActive ? ' rv-header__link--active' : ''}`
                }
              >
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* 연결 대상 미확정: 링크/모달/기능 없음 */}
      <button type="button" className="rv-header__cta">
        <span>사업 · 제휴문의</span>
        <svg
          className="rv-header__cta-arrow"
          width="14"
          height="11"
          viewBox="0 0 14 11"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M0 5.5H14M7.875 11L14 5.5L7.875 0"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </>
  );

  return (
    <header className={`rv-header rv-header--${theme}`}>
      <div className="rv-header__inner">
        <Link to={ROUTES.ROOT} className="rv-header__logo" aria-label="RV 홈으로 이동">
          <img src="/assets/images/common/logo.svg" alt="RV" width={85} height={35} />
        </Link>
        {responsiveHeader && compact ? (
          <>
            <button type="button" className="about-menu-toggle" popoverTarget="about-menu" aria-label="주요 메뉴 열기 및 닫기">
              <svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M2 5h20M2 12h20M2 19h20" />
              </svg>
            </button>
            <div id="about-menu" popover="auto" onClick={(event) => {
              if (event.target instanceof Element && event.target.closest('a')) event.currentTarget.hidePopover();
            }}>
              {navigation}
            </div>
          </>
        ) : navigation}
      </div>
    </header>
  );
}
