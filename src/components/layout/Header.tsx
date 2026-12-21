import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { GNB_ITEMS, type HeaderTheme } from '@/constants/navigation';
import { ROUTES } from '@/constants/routes';
import './Header.css';

interface HeaderProps {
  theme: HeaderTheme;
}

export function Header({ theme }: HeaderProps) {
  const [compact, setCompact] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuOpenedAtScrollY = useRef(0);
  const { pathname, search, hash } = useLocation();

  const closeMobileMenu = useCallback(() => {
    const menu = menuRef.current;
    if (menu?.matches(':popover-open')) menu.hidePopover();
    setMenuOpen(false);
  }, []);

  useLayoutEffect(() => {
    const compactHeader = window.matchMedia('(width < 768px)');
    const sync = () => setCompact(compactHeader.matches);
    sync();
    compactHeader.addEventListener('change', sync);
    return () => compactHeader.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    closeMobileMenu();
  }, [pathname, search, hash, compact, closeMobileMenu]);

  useEffect(() => {
    if (!compact || !menuOpen) return;
    const handleScroll = () => {
      if (Math.abs(window.scrollY - menuOpenedAtScrollY.current) >= 20) {
        closeMobileMenu();
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [compact, menuOpen, closeMobileMenu]);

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

      <Link to={ROUTES.PARTNERSHIP} className="rv-header__cta">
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
      </Link>
    </>
  );

  return (
    <header className={`rv-header rv-header--${theme}`}>
      <div className="rv-header__inner">
        <Link
          to={ROUTES.ROOT}
          className="rv-header__logo"
          aria-label="RV 홈으로 이동"
          onClick={closeMobileMenu}
        >
          <img src="/assets/images/common/logo.svg" alt="RV" width={85} height={35} />
        </Link>
        {compact ? (
          <>
            <button
              aria-controls="rv-header-menu"
              aria-expanded={menuOpen}
              type="button"
              className="rv-header__toggle"
              popoverTarget="rv-header-menu"
              aria-label="주요 메뉴 열기 및 닫기"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M2 5h20M2 12h20M2 19h20" />
              </svg>
            </button>
            <div
              ref={menuRef}
              id="rv-header-menu"
              popover="auto"
              onToggle={(event) => {
                const isOpen = event.currentTarget.matches(':popover-open');
                setMenuOpen(isOpen);
                if (isOpen) menuOpenedAtScrollY.current = window.scrollY;
              }}
              onClick={(event) => {
                if (event.target instanceof Element && event.target.closest('a')) {
                  closeMobileMenu();
                }
              }}
            >
              {navigation}
            </div>
          </>
        ) : navigation}
      </div>
    </header>
  );
}
