import { Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { LanguageSwitcher } from '@/app/LanguageSwitcher';
import { Logo } from '@/app/Logo';
import { NavLinks } from '@/app/NavLinks';
import { SidebarButton } from '@/app/sidebar/SidebarButton';
import { ThemeSwitcher } from '@/app/ThemeSwitcher';
import { XpChip } from '@/features/progress/XpChip';
import styles from './PhoneHeader.module.css';

const MENU_ID = 'phone-menu';

/** One row: logo, XP chip and a menu button. The menu is a disclosure under the header. */
export function PhoneHeader() {
  const { t } = useTranslation();
  const location = useLocation();
  // The menu is open for one location only, so navigating closes it without an effect.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === location.key;
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLElement>('a')?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setOpenAt(null);
      buttonRef.current?.focus();
    }
    function handlePointerDown(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (menuRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      setOpenAt(null);
    }
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [open]);

  const Icon = open ? X : Menu;
  return (
    <header className={styles.header}>
      <div className={styles.bar}>
        <div className={styles.start}>
          <SidebarButton />
          <Logo />
        </div>
        <div className={styles.end}>
          <XpChip />
          <button
            ref={buttonRef}
            type="button"
            className={styles.menuButton}
            aria-label={open ? t('nav.closeMenu') : t('nav.menu')}
            aria-expanded={open}
            aria-controls={MENU_ID}
            onClick={() => setOpenAt(open ? null : location.key)}
          >
            <Icon size={24} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div id={MENU_ID} ref={menuRef} className={styles.menu} hidden={!open}>
        <nav aria-label={t('nav.label')} className={styles.nav}>
          <NavLinks />
        </nav>
        <div className={styles.settings}>
          <LanguageSwitcher />
          <ThemeSwitcher />
        </div>
      </div>
    </header>
  );
}
