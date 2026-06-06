import React, { useState, useEffect, useRef } from 'react';
import { useLang } from '../context/LanguageContext';

export default function Header() {
  const { lang, setLang, t } = useLang();
  const [scrolled,  setScrolled]  = useState(false);
  const [menuOpen,  setMenuOpen]  = useState(false);
  const menuRef   = useRef(null);
  const hamburgerRef = useRef(null);
  const isRTL = t.dir === 'rtl';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onResize = () => { if (window.innerWidth > 1024) setMenuOpen(false); };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Close mobile menu on Escape
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && menuOpen) {
        setMenuOpen(false);
        hamburgerRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  // Trap focus inside mobile menu when open
  useEffect(() => {
    if (menuOpen && menuRef.current) {
      const firstFocusable = menuRef.current.querySelector('button, a');
      firstFocusable?.focus();
    }
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      {/* Skip navigation link — first focusable element */}
      <a href="#main-content" className="skip-link">
        {isRTL ? 'דלג לתוכן הראשי' : 'Skip to main content'}
      </a>

      <header
        className={`header${scrolled ? ' scrolled' : ''}`}
        role="banner"
        dir={t.dir}
      >
        <div className="header-inner">

          {/* Logo */}
          <a href="/" className="header-logo" aria-label={isRTL ? 'מרכז ישראלי לכלבי נחייה — עמוד הבית' : 'Israeli Center for Guide Dogs — Home'}>
            <div className="header-logo-icon" aria-hidden="true">🐕</div>
            <div className="header-logo-text">
              <div className="line1">{isRTL ? 'מרכז ישראלי' : 'Israeli Center'}</div>
              <div className="line2">{isRTL ? 'לכלבי נחייה' : 'for Guide Dogs'}</div>
            </div>
          </a>

          {/* Desktop Nav */}
          <nav
            className="header-nav"
            aria-label={isRTL ? 'ניווט ראשי' : 'Main navigation'}
            role="navigation"
          >
            {t.nav.map(item => (
              <a key={item.label} href={item.href}>{item.label}</a>
            ))}
          </nav>

          {/* Actions */}
          <div className="header-actions" role="group" aria-label={isRTL ? 'פעולות כותרת' : 'Header actions'}>

            {/* Language toggle */}
            <div
              className="lang-toggle"
              role="group"
              aria-label={isRTL ? 'בחירת שפה' : 'Language selection'}
            >
              {[{ code: 'he', label: 'HE', ariaLabel: isRTL ? 'עברית' : 'Hebrew' },
                { code: 'en', label: 'EN', ariaLabel: isRTL ? 'אנגלית' : 'English' }]
                .map(({ code, label, ariaLabel }) => (
                <button
                  key={code}
                  className={`lang-btn ${lang === code ? 'active' : 'inactive'}`}
                  onClick={() => setLang(code)}
                  aria-pressed={lang === code}
                  aria-label={ariaLabel}
                  title={ariaLabel}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Phone */}
            <a
              href={`tel:${t.phone.replace(/-/g, '')}`}
              className="header-phone"
              dir="ltr"
              aria-label={`${isRTL ? 'טלפון' : 'Phone'}: ${t.phone}`}
            >
              <span aria-hidden="true">📞</span>
              <span>{t.phone}</span>
            </a>

            {/* Donate CTA */}
            <a href="#donate" className="header-donate" role="button">
              {t.donate}
            </a>

            {/* Hamburger */}
            <button
              ref={hamburgerRef}
              className="hamburger"
              onClick={() => setMenuOpen(o => !o)}
              aria-label={menuOpen
                ? (isRTL ? 'סגור תפריט' : 'Close menu')
                : (isRTL ? 'פתח תפריט' : 'Open menu')}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
            >
              <span aria-hidden="true" style={{ transform: menuOpen ? 'rotate(45deg) translate(5px, 5px)'  : 'none' }} />
              <span aria-hidden="true" style={{ opacity:   menuOpen ? 0 : 1 }} />
              <span aria-hidden="true" style={{ transform: menuOpen ? 'rotate(-45deg) translate(5px, -5px)' : 'none' }} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      <nav
        id="mobile-nav"
        ref={menuRef}
        className={`mobile-menu${menuOpen ? ' open' : ''}`}
        aria-label={isRTL ? 'תפריט נייד' : 'Mobile menu'}
        aria-hidden={!menuOpen}
        role="navigation"
        dir={t.dir}
      >
        {/* Language toggle — visible on mobile */}
        <div className="mobile-lang-row" role="group" aria-label={isRTL ? 'בחירת שפה' : 'Language selection'}>
          <span className="mobile-lang-label" aria-hidden="true">
            {isRTL ? 'שפה:' : 'Language:'}
          </span>
          <div className="lang-toggle">
            {[{ code: 'he', label: 'HE', ariaLabel: isRTL ? 'עברית' : 'Hebrew' },
              { code: 'en', label: 'EN', ariaLabel: isRTL ? 'אנגלית' : 'English' }]
              .map(({ code, label, ariaLabel }) => (
              <button
                key={code}
                className={`lang-btn ${lang === code ? 'active' : 'inactive'}`}
                onClick={() => { setLang(code); closeMenu(); }}
                aria-pressed={lang === code}
                aria-label={ariaLabel}
                tabIndex={menuOpen ? 0 : -1}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mobile-menu-divider" role="separator" />

        {t.nav.map(item => (
          <a
            key={item.label}
            href={item.href}
            onClick={closeMenu}
            tabIndex={menuOpen ? 0 : -1}
          >
            {item.label}
          </a>
        ))}

        <a
          href={`tel:${t.phone.replace(/-/g, '')}`}
          className="mobile-menu-phone"
          onClick={closeMenu}
          dir="ltr"
          aria-label={`${isRTL ? 'טלפון' : 'Phone'}: ${t.phone}`}
          tabIndex={menuOpen ? 0 : -1}
        >
          <span aria-hidden="true">📞</span> {t.phone}
        </a>

        <a
          href="#donate"
          className="mobile-menu-donate"
          onClick={closeMenu}
          tabIndex={menuOpen ? 0 : -1}
          role="button"
        >
          {t.donate}
        </a>
      </nav>
    </>
  );
}
