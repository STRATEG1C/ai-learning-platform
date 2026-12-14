import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '@/app/LanguageSwitcher';
import { Logo } from '@/app/Logo';
import { NavLinks } from '@/app/NavLinks';
import { PhoneHeader } from '@/app/PhoneHeader';
import { SidebarButton } from '@/app/sidebar/SidebarButton';
import { ThemeSwitcher } from '@/app/ThemeSwitcher';
import { XpChip } from '@/features/progress/XpChip';
import { DESKTOP_HEADER_QUERY } from '@/lib/breakpoints';
import { useMediaQuery } from '@/lib/useMediaQuery';
import styles from './Header.module.css';

/** Renders one layout or the other, never both, so no control appears twice for assistive tech. */
export function Header() {
  const isDesktop = useMediaQuery(DESKTOP_HEADER_QUERY);
  return isDesktop ? <DesktopHeader /> : <PhoneHeader />;
}

function DesktopHeader() {
  const { t } = useTranslation();
  return (
    <header className={styles.header}>
      <div className={styles.start}>
        <SidebarButton />
        <Logo />
      </div>
      <nav aria-label={t('nav.label')} className={styles.nav}>
        <NavLinks />
      </nav>
      <div className={styles.controls}>
        <XpChip />
        <LanguageSwitcher />
        <ThemeSwitcher />
      </div>
    </header>
  );
}
