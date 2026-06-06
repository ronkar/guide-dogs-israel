import React from 'react';
import { useLang } from '../context/LanguageContext';

const SOCIAL = [
  { name: 'Facebook',  icon: 'f',  href: '#', ariaLabel: 'Facebook' },
  { name: 'Instagram', icon: '📷', href: '#', ariaLabel: 'Instagram' },
  { name: 'YouTube',   icon: '▶',  href: '#', ariaLabel: 'YouTube'   },
];

export default function Footer() {
  const { t } = useLang();
  const year  = new Date().getFullYear();
  const isRTL = t.dir === 'rtl';

  return (
    <footer
      className="footer"
      role="contentinfo"
      aria-label={isRTL ? 'כותרת תחתונה' : 'Footer'}
    >
      <div className="footer-main">

        {/* Brand column */}
        <div className="footer-brand">
          <div className="footer-brand-logo">
            <div className="footer-brand-logo-icon" aria-hidden="true">🐕</div>
            <strong>
              {isRTL ? 'מרכז ישראלי לכלבי נחייה' : 'Israeli Center for Guide Dogs'}
            </strong>
          </div>
          <p>{t.footerDesc}</p>
          <address className="footer-info" aria-label={isRTL ? 'פרטי קשר' : 'Contact details'}>
            <span>
              <span className="footer-info-icon" aria-hidden="true">📍</span>
              {t.footerAddress}
            </span>
            <span>
              <span className="footer-info-icon" aria-hidden="true">📞</span>
              <a
                href={`tel:${t.phone.replace(/-/g,'')}`}
                dir="ltr"
                style={{ color: 'inherit' }}
                aria-label={`${isRTL ? 'טלפון' : 'Phone'}: ${t.phone}`}
              >
                {t.phone}
              </a>
            </span>
            <span>
              <span className="footer-info-icon" aria-hidden="true">🏛</span>
              {t.footerReg}
            </span>
          </address>

          <div className="footer-social" aria-label={isRTL ? 'רשתות חברתיות' : 'Social media'} role="list">
            {SOCIAL.map(s => (
              <a
                key={s.name}
                href={s.href}
                aria-label={s.ariaLabel}
                role="listitem"
                rel="noopener noreferrer"
              >
                <span aria-hidden="true">{s.icon}</span> {s.name}
              </a>
            ))}
          </div>
        </div>

        {/* Link columns */}
        {t.footerCols.map((col, i) => (
          <nav
            key={i}
            className="footer-col"
            aria-label={col.title}
          >
            <h2 className="footer-col-heading">{col.title}</h2>
            <ul>
              {col.links.map(link => (
                <li key={link.label}>
                  <a href={link.href}>{link.label}</a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <hr className="footer-divider" aria-hidden="true" />

      <div className="footer-bottom">
        <small className="footer-bottom-copy">{t.footerCopy(year)}</small>
        <nav className="footer-links" aria-label={isRTL ? 'קישורי מדיניות' : 'Policy links'}>
          {t.footerPolicy.map(l => <a key={l} href="#">{l}</a>)}
        </nav>
      </div>
    </footer>
  );
}
