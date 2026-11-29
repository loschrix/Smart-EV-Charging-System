import i18next from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';
import { en } from './en';
import { pl } from './pl';

const STORAGE_KEY = 'clearcharge.language';

declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: typeof en };
  }
}

const detectLanguage = () => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === 'en' || stored === 'pl') return stored;
  return navigator.language.startsWith('pl') ? 'pl' : 'en';
};

i18next.on('languageChanged', (language) => {
  document.documentElement.lang = language;
});

void i18next.use(initReactI18next).init({
  resources: { en: { translation: en }, pl: { translation: pl } },
  lng: detectLanguage(),
  fallbackLng: 'en',
  // React already escapes every value it renders.
  interpolation: { escapeValue: false },
});

export function useLocale() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;

  const formatPercent = (value: number) =>
    new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }).format(
      value / 100,
    );

  const formatDelta = (value: number) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: 1, signDisplay: 'exceptZero' }).format(
      value,
    );

  const toggleLanguage = () => {
    const next = locale === 'pl' ? 'en' : 'pl';
    localStorage.setItem(STORAGE_KEY, next);
    void i18n.changeLanguage(next);
  };

  return { t, locale, formatPercent, formatDelta, toggleLanguage };
}

export type Translate = ReturnType<typeof useLocale>['t'];

export default i18next;
