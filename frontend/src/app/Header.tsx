import { useTranslation } from 'react-i18next';
import { NavLink, useParams } from 'react-router';
import { LanguageSwitcher } from '@/app/LanguageSwitcher';
import { Logo } from '@/app/Logo';
import { ThemeSwitcher } from '@/app/ThemeSwitcher';
import { XpChip } from '@/features/progress/XpChip';
import styles from './Header.module.css';

export function Header() {
  const { t } = useTranslation();
  const { lang } = useParams();
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    [styles.link, isActive ? styles.active : ''].filter(Boolean).join(' ');

  return (
    <header className={styles.header}>
      <Logo />
      <nav aria-label={t('nav.label')} className={styles.nav}>
        <NavLink to={`/${lang}/profile`} className={linkClass}>
          {t('nav.profile')}
        </NavLink>
        <NavLink to={`/${lang}/settings`} className={linkClass}>
          {t('nav.settings')}
        </NavLink>
      </nav>
      <div className={styles.controls}>
        <XpChip />
        <LanguageSwitcher />
        <ThemeSwitcher />
      </div>
    </header>
  );
}
