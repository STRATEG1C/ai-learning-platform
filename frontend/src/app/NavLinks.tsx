import { useTranslation } from 'react-i18next';
import { NavLink, useParams } from 'react-router';
import styles from './NavLinks.module.css';

/** The Profile and Settings links, shared by the desktop nav and the phone menu. */
export function NavLinks() {
  const { t } = useTranslation();
  const { lang } = useParams();
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    [styles.link, isActive ? styles.active : ''].filter(Boolean).join(' ');
  return (
    <>
      <NavLink to={`/${lang}/profile`} className={linkClass}>
        {t('nav.profile')}
      </NavLink>
      <NavLink to={`/${lang}/settings`} className={linkClass}>
        {t('nav.settings')}
      </NavLink>
    </>
  );
}
