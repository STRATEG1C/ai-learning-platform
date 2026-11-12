import { ArrowDown, ArrowUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/Button';
import styles from './YouAreHereButton.module.css';

interface YouAreHereButtonProps {
  direction: 'up' | 'down';
  onClick(): void;
}

/** Floats near the bottom of the screen while the current node is out of view. */
export function YouAreHereButton({ direction, onClick }: YouAreHereButtonProps) {
  const { t } = useTranslation();
  const Arrow = direction === 'up' ? ArrowUp : ArrowDown;
  return (
    <div className={styles.float}>
      <Button variant="primary" onClick={onClick} data-direction={direction}>
        <Arrow size={18} aria-hidden="true" />
        {t('map.backToLesson')}
      </Button>
    </div>
  );
}
