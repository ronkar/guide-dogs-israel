import React, { createContext, useContext, useState, useEffect } from 'react';

/* ── Translations ─────────────────────────────────────────── */
export const T = {
  he: {
    dir: 'rtl',
    /* Header */
    nav: [
      { label: 'אודות',            href: '#about'     },
      { label: 'הכלבים שלנו',      href: '#dogs'      },
      { label: 'איך אפשר לתרום',   href: '#donate'    },
      { label: 'בואו לגדל גור',    href: '#puppy'     },
      { label: 'מעורבות והתנדבות', href: '#volunteer' },
      { label: 'צרו קשר',          href: '#contact'   },
      { label: 'מרכז הידע',        href: '#knowledge' },
    ],
    phone: '08-9408213',
    donate: 'לתרומות',
    menuOpen: 'פתח תפריט',
    menuClose: 'סגור תפריט',

    /* Hero */
    heroTitle: 'מרכז ישראלי\nלכלבי נחייה',
    heroSubtitle: 'מובילים בהכשרת כלבי נחייה, כלבי שירות לאדם עם פוסט טראומה וכלבי תמיכה רגשית. משנים חיים ומעניקים עצמאות לאנשים הזקוקים לנו.',
    heroBtn1: 'קבל מידע נוסף ←',
    heroBtn2: 'בואו להתנדב',
    formTitle: 'תמכו בכלבים יוצאי הדופן שלנו',
    formPlaceholder: 'סכום אחר',
    formBtn: 'תרמו ותמכו',
    formNote: 'התרומה שלכם עוזרת לנו להמשיך להכשיר כלבי שירות ולשנות חיים',
    formBadge1: 'תשלום מאובטח',
    formBadge2: 'ע"ר מוכר',
    successTitle: 'תודה על תרומתך!',
    successMsg: (amt) => `תרומתך של ₪${amt.toLocaleString()} תעזור לנו להמשיך לשנות חיים.`,
    donateAgain: 'תרום שוב',
    sending: 'שולח...',

    /* Services band */
    servicesBand: 'אנו מכשירים ומתאימים כלבים לשלושה תחומי שירות מרכזיים. כל כלב עובר אימון מקצועי ומותאם באופן אישי לצורכי המשתמש.',
    readMore: 'קבל מידע נוסף ←',
    services: [
      {
        icon: '🦮',
        title: 'כלבי נחייה לאנשים עם עיוורון',
        desc: 'כלבינו מוכשרים לנווט בצורה בטוחה בסביבה עירונית ומורכבת, ומעניקים עצמאות ושלמות לאנשים עם לקויות ראייה.',
        color: '#0056A7', bg: '#EBF4FF', borderColor: '#0056A722',
        img: 'https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=700&auto=format&fit=crop&q=75',
      },
      {
        icon: '🐾',
        title: 'כלבי שירות לאדם עם פוסט טראומה',
        desc: 'כלבים מיוחדים המוכשרים לזהות ולהפחית סימפטומים של פוסט טראומה, ולסייע לוותיקים ואנשים שעברו חוויות קשות.',
        color: '#FF7F02', bg: '#FFF3E8', borderColor: '#FF7F0222',
        img: 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=700&auto=format&fit=crop&q=75',
      },
      {
        icon: '💛',
        title: 'כלבי תמיכה רגשית',
        desc: 'כלבים המוכשרים לספק תמיכה רגשית ונוחות לאנשים עם אתגרים נפשיים, בבתי ספר, בתי חולים ומסגרות טיפוליות.',
        color: '#FBB900', bg: '#FFFBEA', borderColor: '#FBB90022',
        img: 'https://images.unsplash.com/photo-1601758003122-53c40e686a19?w=700&auto=format&fit=crop&q=75',
      },
    ],

    /* Content cards */
    cardsTitle: 'כיצד אנו פועלים',
    cardsSubtitle: 'גלו את עולם הכלבים שלנו ואיך אתם יכולים להיות חלק מהשינוי',
    cards: [
      { title: 'איך אפשר לתמוך בנו',   desc: 'כל תרומה עושה את ההבדל. עזרו לנו להמשיך לשנות חיים ולספק תקווה לכלבים ולאנשים הזקוקים לנו.', emoji: '🤝', color: '#0056A7', img: 'https://images.unsplash.com/photo-1601758003122-53c40e686a19?w=600&auto=format&fit=crop&q=75', href: '#donate' },
      { title: 'החזון שלנו',             desc: 'גלו את החזון שמניע אותנו קדימה — לשנות חיים של כלבים ובני אדם כאחד. הצטרפו למסע שלנו.',       emoji: '🌟', color: '#FF7F02', img: 'https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=600&auto=format&fit=crop&q=75', href: '#about' },
      { title: 'קמפיינים / עיגול לטובה', desc: 'כל תרומה, גדולה כקטנה, עוזרת לנו להמשיך לשנות חיים ולספק תקווה לאנשים הזקוקים לנו.',         emoji: '💰', color: '#FBB900', img: 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=600&auto=format&fit=crop&q=75', href: '#campaigns' },
      { title: 'לגדל גור נחייה',         desc: 'הצטרפו לתכנית גידול גורים שלנו ועזרו לגדל את כלב הנחייה הבא שישנה חייו של מישהו.',               emoji: '🐶', color: '#0056A7', img: 'https://images.unsplash.com/photo-1530281700549-e82e7bf110d6?w=600&auto=format&fit=crop&q=75', href: '#puppy' },
      { title: 'שקיפות מלאה',            desc: 'אנו מחויבים לשקיפות מלאה בפעולותינו הכספיות והתפעוליות. ראו כיצד כל שקל מנוצל.',               emoji: '📊', color: '#FF7F02', img: 'https://images.unsplash.com/photo-1560807707-8cc77767d783?w=600&auto=format&fit=crop&q=75', href: '#transparency' },
      { title: 'משרות פתוחות',           desc: 'הצטרפו לצוות שלנו ועזרו לנו לשנות חיים. בדקו את המשרות הפתוחות שלנו.',                         emoji: '💼', color: '#FBB900', img: 'https://images.unsplash.com/photo-1575425186775-b8de9a427e67?w=600&auto=format&fit=crop&q=75', href: '#jobs' },
      { title: 'התנדבות במרכז',          desc: 'הגיעו להתנדב אצלנו! כל שעת התנדבות עוזרת לנו לטפל ולאמן את הכלבים שלנו.',                       emoji: '❤️', color: '#0056A7', img: 'https://images.unsplash.com/photo-1552053831-71594a27632d?w=600&auto=format&fit=crop&q=75', href: '#volunteer' },
      { title: 'לתרום ולהשפיע',          desc: 'הציצו לחיי היומיום של הכלבים שלנו במרכז. ראו איך אנחנו מטפלים, מאמנים ומכינים אותם לחיים חדשים.', emoji: '🎯', color: '#FF7F02', img: 'https://images.unsplash.com/photo-1450778869180-41d0601e046e?w=600&auto=format&fit=crop&q=75', href: '#donate' },
    ],

    /* Footer */
    footerDesc: 'מובילים בהכשרת כלבי נחייה, כלבי שירות לאדם עם פוסט טראומה וכלבי תמיכה רגשית. משנים חיים ומעניקים עצמאות.',
    footerAddress: 'דרך השדות 6, בית עובד, 7680000',
    footerReg: 'ע"ר מס׳ 58-016-896-1',
    footerCopy: (y) => `© כל הזכויות שמורות למרכז הישראלי לכלבי נחייה לעיוורים ${y}`,
    footerPolicy: ['הצהרת נגישות', 'מדיניות פרטיות', 'תנאי שימוש'],
    footerCols: [
      { title: 'אודות המרכז', links: [{ label: 'החזון שלנו', href: '#about' }, { label: 'ההיסטוריה שלנו', href: '#history' }, { label: 'הצוות שלנו', href: '#team' }, { label: 'שקיפות מלאה', href: '#transparency' }] },
      { title: 'הכלבים שלנו', links: [{ label: 'כלבי נחייה', href: '#dogs' }, { label: 'כלבי שירות PTSD', href: '#ptsd' }, { label: 'כלבי תמיכה רגשית', href: '#emotional' }, { label: 'תהליך ההכשרה', href: '#training' }] },
      { title: 'מעורבות',     links: [{ label: 'בואו לגדל גור', href: '#puppy' }, { label: 'התנדבות במרכז', href: '#volunteer' }, { label: 'משרות פתוחות', href: '#jobs' }, { label: 'שגרירים', href: '#ambassadors' }] },
      { title: 'תמיכה',       links: [{ label: 'איך לתרום', href: '#donate' }, { label: 'קמפיינים', href: '#campaigns' }, { label: 'עיגול לטובה', href: '#round' }, { label: 'מידע לתורם', href: '#donor-info' }] },
    ],
  },

  en: {
    dir: 'ltr',
    /* Header */
    nav: [
      { label: 'About',       href: '#about'     },
      { label: 'Our Dogs',    href: '#dogs'      },
      { label: 'How to Donate', href: '#donate'  },
      { label: 'Raise a Pup', href: '#puppy'     },
      { label: 'Volunteer',   href: '#volunteer' },
      { label: 'Contact',     href: '#contact'   },
      { label: 'Knowledge',   href: '#knowledge' },
    ],
    phone: '08-9408213',
    donate: 'Donate',
    menuOpen: 'Open menu',
    menuClose: 'Close menu',

    /* Hero */
    heroTitle: 'Israeli Center\nfor Guide Dogs',
    heroSubtitle: 'Leading trainers of guide dogs, PTSD service dogs, and emotional support dogs. Changing lives and providing independence to those in need.',
    heroBtn1: '→ Learn More',
    heroBtn2: 'Volunteer',
    formTitle: 'Support Our Extraordinary Dogs',
    formPlaceholder: 'Custom amount',
    formBtn: 'Donate Now',
    formNote: 'Your donation helps us train service dogs and change lives',
    formBadge1: 'Secure Payment',
    formBadge2: 'Registered NGO',
    successTitle: 'Thank you!',
    successMsg: (amt) => `Your donation of ₪${amt.toLocaleString()} will help us continue changing lives.`,
    donateAgain: 'Donate Again',
    sending: 'Sending...',

    /* Services band */
    servicesBand: 'We train and match dogs to three key service areas. Every dog undergoes professional, individually tailored training for each user\'s needs.',
    readMore: '→ Learn More',
    services: [
      {
        icon: '🦮',
        title: 'Guide Dogs for the Blind',
        desc: 'Our dogs are trained to safely navigate complex urban environments, giving independence and wholeness to people with visual impairments.',
        color: '#0056A7', bg: '#EBF4FF', borderColor: '#0056A722',
        img: 'https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=700&auto=format&fit=crop&q=75',
      },
      {
        icon: '🐾',
        title: 'PTSD Service Dogs',
        desc: 'Specially trained dogs that detect and reduce PTSD symptoms, helping veterans and people who have experienced trauma.',
        color: '#FF7F02', bg: '#FFF3E8', borderColor: '#FF7F0222',
        img: 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=700&auto=format&fit=crop&q=75',
      },
      {
        icon: '💛',
        title: 'Emotional Support Dogs',
        desc: 'Dogs trained to provide emotional support to people with mental health challenges, in schools, hospitals and therapeutic settings.',
        color: '#FBB900', bg: '#FFFBEA', borderColor: '#FBB90022',
        img: 'https://images.unsplash.com/photo-1601758003122-53c40e686a19?w=700&auto=format&fit=crop&q=75',
      },
    ],

    /* Content cards */
    cardsTitle: 'How We Work',
    cardsSubtitle: 'Discover our world and how you can be part of the change',
    cards: [
      { title: 'How to Support Us',   desc: 'Every donation makes a difference. Help us continue changing lives and providing hope to dogs and people in need.',     emoji: '🤝', color: '#0056A7', img: 'https://images.unsplash.com/photo-1601758003122-53c40e686a19?w=600&auto=format&fit=crop&q=75', href: '#donate' },
      { title: 'Our Vision',          desc: 'Discover the vision that drives us forward — to change the lives of dogs and humans alike. Join our journey.',         emoji: '🌟', color: '#FF7F02', img: 'https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=600&auto=format&fit=crop&q=75', href: '#about' },
      { title: 'Campaigns & Giving',  desc: 'Every donation, large or small, helps us continue to change lives and provide hope to those in need.',                  emoji: '💰', color: '#FBB900', img: 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=600&auto=format&fit=crop&q=75', href: '#campaigns' },
      { title: 'Raise a Guide Pup',   desc: 'Join our puppy-raising program and help raise the next guide dog that will change someone\'s life.',                   emoji: '🐶', color: '#0056A7', img: 'https://images.unsplash.com/photo-1530281700549-e82e7bf110d6?w=600&auto=format&fit=crop&q=75', href: '#puppy' },
      { title: 'Full Transparency',   desc: 'We are committed to full transparency in our financial and operational activities. See how every shekel is used.',       emoji: '📊', color: '#FF7F02', img: 'https://images.unsplash.com/photo-1560807707-8cc77767d783?w=600&auto=format&fit=crop&q=75', href: '#transparency' },
      { title: 'Open Positions',      desc: 'Join our team and help us change lives. Check out our open positions today.',                                          emoji: '💼', color: '#FBB900', img: 'https://images.unsplash.com/photo-1575425186775-b8de9a427e67?w=600&auto=format&fit=crop&q=75', href: '#jobs' },
      { title: 'Volunteer with Us',   desc: 'Come volunteer at our center! Every hour of volunteering helps us care for and train our dogs.',                        emoji: '❤️', color: '#0056A7', img: 'https://images.unsplash.com/photo-1552053831-71594a27632d?w=600&auto=format&fit=crop&q=75', href: '#volunteer' },
      { title: 'Donate & Impact',     desc: 'Peek into the daily lives of our dogs at the center. See how we care for, train and prepare them for new lives.',      emoji: '🎯', color: '#FF7F02', img: 'https://images.unsplash.com/photo-1450778869180-41d0601e046e?w=600&auto=format&fit=crop&q=75', href: '#donate' },
    ],

    /* Footer */
    footerDesc: 'Leading trainers of guide dogs, PTSD service dogs, and emotional support dogs. Changing lives and providing independence.',
    footerAddress: '6 Derech Hasadot, Beit Oved, 7680000',
    footerReg: 'NGO No. 58-016-896-1',
    footerCopy: (y) => `© All rights reserved — Israeli Center for Guide Dogs ${y}`,
    footerPolicy: ['Accessibility', 'Privacy Policy', 'Terms of Use'],
    footerCols: [
      { title: 'About Us',      links: [{ label: 'Our Vision', href: '#about' }, { label: 'Our History', href: '#history' }, { label: 'Our Team', href: '#team' }, { label: 'Transparency', href: '#transparency' }] },
      { title: 'Our Dogs',      links: [{ label: 'Guide Dogs', href: '#dogs' }, { label: 'PTSD Dogs', href: '#ptsd' }, { label: 'Emotional Support', href: '#emotional' }, { label: 'Training Process', href: '#training' }] },
      { title: 'Get Involved',  links: [{ label: 'Raise a Pup', href: '#puppy' }, { label: 'Volunteer', href: '#volunteer' }, { label: 'Open Positions', href: '#jobs' }, { label: 'Ambassadors', href: '#ambassadors' }] },
      { title: 'Support',       links: [{ label: 'How to Donate', href: '#donate' }, { label: 'Campaigns', href: '#campaigns' }, { label: 'Round-Up', href: '#round' }, { label: 'Donor Info', href: '#donor-info' }] },
    ],
  },
};

/* ── Context ──────────────────────────────────────────────── */
const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState('he');
  const t = T[lang];

  // Update <html> dir + lang attributes
  useEffect(() => {
    document.documentElement.dir  = t.dir;
    document.documentElement.lang = lang;
  }, [lang, t.dir]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLang() {
  return useContext(LanguageContext);
}
