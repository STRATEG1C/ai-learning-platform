import { useLayoutEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, Outlet, useLocation, useParams } from 'react-router';
import { DevFooterLink } from '@/app/DevFooterLink';
import { Header } from '@/app/Header';
import { useFillScreen } from '@/app/routeHandle';
import { Sidebar } from '@/app/sidebar/Sidebar';
import { AllCompleteCelebration } from '@/features/progress/AllCompleteCelebration';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { localizePath } from '@/i18n/localizePath';
import { DEFAULT_LOCALE, isLocale, type Locale } from '@/i18n/locales';
import styles from './LocaleLayout.module.css';

export function LocaleLayout() {
  const { lang } = useParams();
  const { pathname, search, hash } = useLocation();

  if (!isLocale(lang)) {
    return (
      <Navigate to={{ pathname: localizePath(pathname, DEFAULT_LOCALE), search, hash }} replace />
    );
  }
  return <LocaleShell lang={lang} />;
}

function LocaleShell({ lang }: { lang: Locale }) {
  const { t, i18n } = useTranslation();
  const setLocale = useSettingsStore((state) => state.setLocale);
  const fillScreen = useFillScreen();

  useLayoutEffect(() => {
    if (i18n.language !== lang) void i18n.changeLanguage(lang);
    setLocale(lang);
    document.documentElement.lang = lang;
  }, [lang, i18n, setLocale]);

  return (
    <div className={styles.shell} data-fill-screen={fillScreen || undefined}>
      <a href="#main" className={styles.skipLink}>
        {t('a11y.skipToContent')}
      </a>
      <Header />
      <AllCompleteCelebration />
      <div className={styles.body}>
        <Sidebar />
        <main id="main" className={styles.main} tabIndex={-1}>
          <Outlet />
        </main>
      </div>
      <footer className={styles.footer}>
        {t('footer.text')}
        {import.meta.env.DEV && <DevFooterLink lang={lang} />}
      </footer>
    </div>
  );
}
