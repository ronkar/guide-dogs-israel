import React, { useState, useId } from 'react';
import { useLang } from '../context/LanguageContext';

const AMOUNTS = [100, 200, 400, 900, 2000, 4000];

export default function Hero() {
  const { t } = useLang();
  const formId = useId();
  const [selected,      setSelected]      = useState(200);
  const [custom,        setCustom]        = useState('');
  const [customFocused, setCustomFocused] = useState(false);
  const [donated,       setDonated]       = useState(false);
  const [loading,       setLoading]       = useState(false);

  const finalAmount = custom ? (parseInt(custom, 10) || 0) : selected;

  const handleDonate = async (e) => {
    e.preventDefault();
    if (!finalAmount) return;
    setLoading(true);
    try {
      await fetch('/api/donate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: finalAmount }),
      });
    } catch (_) {}
    setDonated(true);
    setLoading(false);
  };

  const resetForm = () => { setDonated(false); setCustom(''); setSelected(200); };
  const titleLines = t.heroTitle.split('\n');

  return (
    <section
      id="donate"
      className="hero"
      aria-labelledby="hero-heading"
    >
      <div className="hero-bg" aria-hidden="true" role="presentation" />
      <div className="hero-overlay" aria-hidden="true" />

      <div className="hero-inner">

        {/* Text block */}
        <div className="hero-text">
          <h1 id="hero-heading">
            {titleLines.map((line, i) => (
              <React.Fragment key={i}>{line}{i < titleLines.length - 1 && <br />}</React.Fragment>
            ))}
          </h1>
          <p className="hero-subtitle">{t.heroSubtitle}</p>
          <div className="hero-btns">
            <a href="#about"     className="hero-btn-primary">{t.heroBtn1}</a>
            <a href="#volunteer" className="hero-btn-secondary">{t.heroBtn2}</a>
          </div>
        </div>

        {/* Donation Form */}
        <div
          className="hero-form"
          role="region"
          aria-label={t.formTitle}
          aria-live="polite"
        >
          {donated ? (
            <div className="donate-success" role="status" aria-live="assertive">
              <div className="donate-success-icon" aria-hidden="true">💙</div>
              <h2 className="donate-success-title">{t.successTitle}</h2>
              <p>{t.successMsg(finalAmount)}</p>
              <button className="donate-again-btn" onClick={resetForm} autoFocus>
                {t.donateAgain}
              </button>
            </div>
          ) : (
            <form onSubmit={handleDonate} noValidate aria-labelledby={`${formId}-title`}>
              <h2 id={`${formId}-title`} className="hero-form-title">{t.formTitle}</h2>
              <div className="hero-form-divider" aria-hidden="true" />

              <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
                <legend className="sr-only">{t.dir === 'rtl' ? 'בחר סכום לתרומה' : 'Select donation amount'}</legend>
                <div className="amount-grid" role="group">
                  {AMOUNTS.map(amt => (
                    <button
                      key={amt}
                      type="button"
                      className={`amount-btn${selected === amt && !custom ? ' active' : ''}`}
                      onClick={() => { setSelected(amt); setCustom(''); }}
                      aria-pressed={selected === amt && !custom}
                      aria-label={`${t.dir === 'rtl' ? 'תרום' : 'Donate'} ₪${amt.toLocaleString()}`}
                    >
                      ₪{amt.toLocaleString()}
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className={`custom-input-wrap${customFocused ? ' focused' : ''}`}>
                <label htmlFor={`${formId}-custom`} className="sr-only">{t.formPlaceholder}</label>
                <input
                  id={`${formId}-custom`}
                  type="number"
                  placeholder={t.formPlaceholder}
                  value={custom}
                  min="1"
                  max="999999"
                  onChange={e => { setCustom(e.target.value); setSelected(null); }}
                  onFocus={() => setCustomFocused(true)}
                  onBlur={() => setCustomFocused(false)}
                  aria-label={t.formPlaceholder}
                />
                <span className="input-prefix" aria-hidden="true">ILS ₪</span>
              </div>

              <button
                type="submit"
                className="donate-btn"
                disabled={loading || !finalAmount}
                aria-busy={loading}
                aria-describedby={`${formId}-note`}
              >
                {loading
                  ? <><span className="sr-only">{t.sending}</span><span aria-hidden="true">{t.sending}</span></>
                  : `${t.formBtn}${finalAmount ? ` ₪${finalAmount.toLocaleString()}` : ''}`
                }
              </button>

              <p id={`${formId}-note`} className="donate-note">{t.formNote}</p>

              <div className="trust-badges" aria-label={t.dir === 'rtl' ? 'אישורי אמינות' : 'Trust indicators'}>
                <span className="trust-badge"><span aria-hidden="true">🔒</span> {t.formBadge1}</span>
                <span className="trust-badge"><span aria-hidden="true">✅</span> {t.formBadge2}</span>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
