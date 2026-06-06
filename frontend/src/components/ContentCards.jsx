import React from 'react';
import { useLang } from '../context/LanguageContext';

export default function ContentCards() {
  const { t } = useLang();

  return (
    <section id="about" className="content-cards" aria-labelledby="cards-heading">
      <div className="content-cards-header">
        <h2 id="cards-heading">{t.cardsTitle}</h2>
        <p>{t.cardsSubtitle}</p>
      </div>

      <ul className="cards-grid" role="list">
        {t.cards.map((card, i) => (
          <li key={i} role="listitem">
            <a
              href={card.href}
              className="info-card"
              aria-labelledby={`card-title-${i}`}
              aria-describedby={`card-desc-${i}`}
            >
              <div className="info-card-img">
                <img
                  src={card.img}
                  alt=""
                  role="presentation"
                  loading="lazy"
                />
                <div className="info-card-badge" aria-hidden="true">{card.emoji}</div>
              </div>
              <div className="info-card-body">
                <h3 id={`card-title-${i}`}>{card.title}</h3>
                <p id={`card-desc-${i}`}>{card.desc}</p>
                <span
                  className="info-card-link"
                  style={{ color: card.color }}
                  aria-hidden="true"
                >
                  {t.readMore}
                </span>
              </div>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
