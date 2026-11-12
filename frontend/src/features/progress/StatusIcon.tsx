import { Circle, CircleCheck, Contrast } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { VisuallyHidden } from '@/components/VisuallyHidden';
import type { LessonStatus } from '@/domain/types';
import styles from './StatusIcon.module.css';

const ICONS = { new: Circle, 'in-progress': Contrast, completed: CircleCheck } as const;
const KEYS = {
  new: 'status.new',
  'in-progress': 'status.inProgress',
  completed: 'status.completed',
} as const;

/**
 * An empty, half or checked circle. The status text is read by screen readers only.
 * With `hideText` the icon is pure decoration, for places that already say the status.
 */
export function StatusIcon({
  status,
  hideText = false,
}: {
  status: LessonStatus;
  hideText?: boolean;
}) {
  const { t } = useTranslation();
  const Icon = ICONS[status];
  return (
    <span className={styles.icon} data-status={status}>
      <Icon size="100%" aria-hidden="true" />
      {!hideText && <VisuallyHidden>{t(KEYS[status])}</VisuallyHidden>}
    </span>
  );
}
