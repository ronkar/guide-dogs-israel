import React from 'react';
import { LanguageProvider, useLang } from './context/LanguageContext';
import Header from './components/Header';
import Hero from './components/Hero';
import Services from './components/Services';
import ContentCards from './components/ContentCards';
import Footer from './components/Footer';
import AccessibilityWidget from './components/AccessibilityWidget';
import './index.css';

function AppInner() {
  const { t } = useLang();
  return (
    <div dir={t.dir} style={{ fontFamily: "'Assistant', 'Segoe UI', Arial, sans-serif" }}>
      <Header />
      <main id="main-content" tabIndex={-1} aria-label={t.dir === 'rtl' ? 'תוכן ראשי' : 'Main content'}>
        <Hero />
        <Services />
        <ContentCards />
      </main>
      <Footer />
      <AccessibilityWidget />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AppInner />
    </LanguageProvider>
  );
}
