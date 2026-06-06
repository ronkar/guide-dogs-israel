import React, { useState, useEffect, useRef } from 'react';
import { useLang } from '../context/LanguageContext';

const LABELS = {
  he: {
    btn: 'נגישות',
    title: 'אפשרויות נגישות',
    fontSize: 'גודל טקסט',
    bigger: 'הגדל',
    smaller: 'הקטן',
    reset: 'אפס',
    contrast: 'ניגודיות גבוהה',
    on: 'פעיל',
    off: 'כבוי',
    animation: 'הפחת תנועה',
    links: 'הדגש קישורים',
    cursor: 'סמן גדול',
    close: 'סגור',
    resetAll: 'אפס הכל',
    a11y: 'הצהרת נגישות',
  },
  en: {
    btn: 'Accessibility',
    title: 'Accessibility Options',
    fontSize: 'Font size',
    bigger: 'Larger',
    smaller: 'Smaller',
    reset: 'Reset',
    contrast: 'High contrast',
    on: 'On',
    off: 'Off',
    animation: 'Reduce motion',
    links: 'Highlight links',
    cursor: 'Large cursor',
    close: 'Close',
    resetAll: 'Reset all',
    a11y: 'Accessibility statement',
  },
};

export default function AccessibilityWidget() {
  const { lang } = useLang();
  const L = LABELS[lang] || LABELS.he;

  const [open,       setOpen]       = useState(false);
  const [fontSize,   setFontSize]   = useState(100); // percent
  const [contrast,   setContrast]   = useState(false);
  const [noMotion,   setNoMotion]   = useState(false);
  const [hlLinks,    setHlLinks]    = useState(false);
  const [bigCursor,  setBigCursor]  = useState(false);

  const panelRef = useRef(null);
  const btnRef   = useRef(null);

  // Apply font-size to <html>
  useEffect(() => {
    document.documentElement.style.fontSize = `${fontSize}%`;
  }, [fontSize]);

  // Apply high-contrast class
  useEffect(() => {
    document.documentElement.classList.toggle('a11y-contrast', contrast);
  }, [contrast]);

  // Apply reduce-motion class
  useEffect(() => {
    document.documentElement.classList.toggle('a11y-no-motion', noMotion);
  }, [noMotion]);

  // Apply highlight-links class
  useEffect(() => {
    document.documentElement.classList.toggle('a11y-hl-links', hlLinks);
  }, [hlLinks]);

  // Apply big cursor class
  useEffect(() => {
    document.documentElement.classList.toggle('a11y-big-cursor', bigCursor);
  }, [bigCursor]);

  // Close on Escape
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && open) { setOpen(false); btnRef.current?.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  // Close on click outside
  useEffect(() => {
    const onClick = (e) => {
      if (open && panelRef.current && !panelRef.current.contains(e.target) && !btnRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  const resetAll = () => {
    setFontSize(100);
    setContrast(false);
    setNoMotion(false);
    setHlLinks(false);
    setBigCursor(false);
    document.documentElement.style.fontSize = '';
    ['a11y-contrast','a11y-no-motion','a11y-hl-links','a11y-big-cursor'].forEach(c =>
      document.documentElement.classList.remove(c)
    );
  };

  const Toggle = ({ label, value, onChange }) => (
    <label style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0.55rem 0', borderBottom: '1px solid rgba(255,255,255,0.08)',
      cursor: 'pointer', gap: '1rem',
    }}>
      <span style={{ fontSize: '0.9rem', color: '#e0e0e0' }}>{label}</span>
      <div
        role="switch"
        aria-checked={value}
        tabIndex={0}
        onClick={() => onChange(!value)}
        onKeyDown={e => (e.key === ' ' || e.key === 'Enter') && onChange(!value)}
        style={{
          width: 46, height: 26, borderRadius: 13, flexShrink: 0,
          background: value ? '#FF7F02' : '#555',
          position: 'relative', transition: 'background 0.25s', cursor: 'pointer',
          outline: 'none',
        }}
      >
        <div style={{
          position: 'absolute', top: 3, width: 20, height: 20,
          borderRadius: '50%', background: '#fff',
          transition: 'inset-inline-start 0.25s, left 0.25s',
          left: value ? 23 : 3,
          boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
        }} />
        <span style={{ position: 'absolute', opacity: 0, width: 1, height: 1, overflow: 'hidden' }}>
          {value ? L.on : L.off}
        </span>
      </div>
    </label>
  );

  return (
    <>
      {/* Global accessibility CSS injected dynamically */}
      <style>{`
        .a11y-contrast { filter: contrast(1.55) brightness(1.05); }
        .a11y-no-motion *, .a11y-no-motion *::before, .a11y-no-motion *::after {
          animation-duration: 0.01ms !important;
          transition-duration: 0.01ms !important;
        }
        .a11y-hl-links a:not(.header-donate):not(.mobile-menu-donate) {
          text-decoration: underline !important;
          text-decoration-color: #FF7F02 !important;
          text-underline-offset: 3px;
        }
        .a11y-big-cursor, .a11y-big-cursor * { cursor: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'%3E%3Cpath fill='%23000' d='M5 3l18 12-7 2-4 9z'/%3E%3Cpath fill='%23fff' d='M6 5l16 10.5-5.5 1.5-4 9z'/%3E%3C/svg%3E") 0 0, auto !important; }
      `}</style>

      {/* Floating trigger button */}
      <button
        ref={btnRef}
        onClick={() => setOpen(o => !o)}
        aria-label={L.btn}
        aria-expanded={open}
        aria-haspopup="dialog"
        style={{
          position: 'fixed',
          bottom: '1.5rem',
          insetInlineEnd: '1.5rem',   /* RTL=שמאל | LTR=ימין */
          zIndex: 9000,
          background: '#0056A7',
          color: '#fff',
          border: '2px solid rgba(255,255,255,0.2)',
          borderRadius: 50,
          width: 56, height: 56,
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer',
          boxShadow: '0 4px 20px rgba(0,86,167,0.5)',
          transition: 'transform 0.2s, background 0.2s',
          gap: 1,
        }}
        onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.1)'; e.currentTarget.style.background = '#003f80'; }}
        onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)';   e.currentTarget.style.background = '#0056A7'; }}
      >
        <span aria-hidden="true" style={{ fontSize: '1.4rem', lineHeight: 1 }}>♿</span>
        <span style={{ fontSize: '0.45rem', fontWeight: 700, letterSpacing: 0.3, opacity: 0.85 }}>
          {L.btn.toUpperCase()}
        </span>
      </button>

      {/* Panel */}
      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={L.title}
          style={{
            position: 'fixed',
            bottom: '5rem',
            insetInlineStart: '1.5rem',
            zIndex: 9001,
            background: '#1a1a2e',
            color: '#e0e0e0',
            borderRadius: 12,
            padding: '1.25rem 1.35rem',
            width: 270,
            boxShadow: '0 12px 48px rgba(0,0,0,0.45)',
            border: '1px solid rgba(255,255,255,0.1)',
          }}
        >
          {/* Title */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 800, color: '#fff', margin: 0 }}>
              <span aria-hidden="true">♿ </span>{L.title}
            </h2>
            <button
              onClick={() => setOpen(false)}
              aria-label={L.close}
              style={{ background: 'none', border: 'none', color: '#aaa', fontSize: '1.25rem', cursor: 'pointer', padding: '0.1rem 0.3rem', lineHeight: 1 }}
            >×</button>
          </div>

          {/* Font size */}
          <div style={{ marginBottom: '0.75rem', paddingBottom: '0.75rem', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
            <p style={{ fontSize: '0.82rem', color: '#aaa', marginBottom: '0.5rem' }}>{L.fontSize}: <strong style={{ color: '#fff' }}>{fontSize}%</strong></p>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {[
                { label: L.smaller, delta: -10, disabled: fontSize <= 80  },
                { label: L.reset,   delta: null, disabled: fontSize === 100 },
                { label: L.bigger,  delta: +10, disabled: fontSize >= 150  },
              ].map(({ label, delta, disabled }) => (
                <button
                  key={label}
                  onClick={() => delta !== null ? setFontSize(f => Math.min(150, Math.max(80, f + delta))) : setFontSize(100)}
                  disabled={disabled}
                  aria-label={`${L.fontSize}: ${label}`}
                  style={{
                    flex: 1, padding: '0.42rem 0.25rem',
                    background: disabled ? '#2a2a3e' : '#0056A7',
                    color: disabled ? '#555' : '#fff',
                    border: 'none', borderRadius: 5,
                    fontSize: '0.8rem', fontWeight: 700,
                    cursor: disabled ? 'not-allowed' : 'pointer',
                    transition: 'background 0.2s', fontFamily: 'inherit',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Toggles */}
          <Toggle label={L.contrast}  value={contrast}  onChange={setContrast}  />
          <Toggle label={L.animation} value={noMotion}  onChange={setNoMotion}  />
          <Toggle label={L.links}     value={hlLinks}   onChange={setHlLinks}   />
          <Toggle label={L.cursor}    value={bigCursor} onChange={setBigCursor} />

          {/* Actions */}
          <div style={{ marginTop: '0.9rem', display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={resetAll}
              style={{
                flex: 1, padding: '0.52rem', background: '#2a2a3e', color: '#ccc',
                border: '1px solid rgba(255,255,255,0.12)', borderRadius: 5,
                fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
              }}
            >{L.resetAll}</button>
            <a
              href="#"
              style={{
                flex: 1, padding: '0.52rem', background: '#FF7F02', color: '#fff',
                borderRadius: 5, fontSize: '0.82rem', fontWeight: 700,
                textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >{L.a11y}</a>
          </div>
        </div>
      )}
    </>
  );
}
