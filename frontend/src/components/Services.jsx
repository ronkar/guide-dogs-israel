import React from 'react';
import { useLang } from '../context/LanguageContext';

export default function Services() {
  const { t } = useLang();

  return (
    <>
      {/* Subtitle band */}
      <section className="services-band" aria-labelledby="services-heading">
        <p id="services-heading" role="heading" aria-level="2">{t.servicesBand}</p>
      </section>

      {/* Icon strip */}
      <section id="dogs" className="services-icons" aria-label={t.dir === 'rtl' ? 'סוגי שירותים' : 'Service types'}>
        <div className="services-icons-grid" role="list">
          {t.services.map((s, i) => (
            <div
              key={i}
              className="service-icon-card"
              style={{ background: s.bg, border: `1.5px solid ${s.borderColor}` }}
              role="listitem"
            >
              <div className="s-icon" aria-hidden="true">{s.icon}</div>
              <h3 style={{ color: s.color }}>{s.title}</h3>
            </div>
          ))}
        </div>
      </section>

      {/* Service cards */}
      <section className="services-cards" aria-label={t.dir === 'rtl' ? 'פרטי שירותים' : 'Service details'}>
        <div className="services-cards-grid">
          {t.services.map((s, i) => (
            <article key={i} className="service-card" aria-labelledby={`service-title-${i}`}>
              <div className="service-card-img" style={{ background: s.bg }} aria-hidden="true">
                {s.img
                  ? <img src={s.img} alt="" role="presentation" loading="lazy" />
                  : <span>{s.icon}</span>
                }
              </div>
              <div className="service-card-body">
                <h3 id={`service-title-${i}`} style={{ color: s.color }}>{s.title}</h3>
                <p>{s.desc}</p>
                <a
                  href="#about"
                  className="more-link"
                  style={{ color: s.color }}
                  aria-label={`${t.readMore.replace(' ←','').replace('→ ','')} — ${s.title}`}
                >
                  {t.readMore}
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
