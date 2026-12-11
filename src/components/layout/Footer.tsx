import { Link } from 'react-router-dom';
import { FOOTER_ITEMS } from '@/constants/navigation';
import { ROUTES } from '@/constants/routes';
import './Footer.css';

export function Footer() {
  return (
    <footer className="rv-footer">
      <div className="rv-container rv-footer__inner">
        <div className="rv-footer__top">
          <div className="rv-footer__brand">
            <Link to={ROUTES.ROOT} className="rv-footer__logo" aria-label="RV 홈으로 이동">
              <img src="/assets/images/common/logo.svg" alt="RV" width={85} height={35} />
            </Link>
            <p className="rv-footer__message">공간과 일상의 변화를 생각하는 기업, RV.</p>
          </div>
        </div>

        <div className="rv-footer__bottom">
          <p className="rv-footer__copyright">© 2026 RV. All rights reserved.</p>

          <nav className="rv-footer__nav" aria-label="푸터 메뉴">
            <ul className="rv-footer__menu">
              {FOOTER_ITEMS.map((item) => (
                <li key={item.label}>
                  <Link to={item.to} className="rv-footer__link">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
