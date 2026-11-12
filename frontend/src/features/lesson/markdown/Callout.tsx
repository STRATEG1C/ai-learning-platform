import { AlertTriangle, ChevronDown, Info, Lightbulb } from 'lucide-react';
import { useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { ExtraProps } from 'react-markdown';
import { omitNode } from './reactText';
import styles from './Callout.module.css';

const ICONS = { tip: Lightbulb, warning: AlertTriangle, note: Info } as const;
type CalloutKind = keyof typeof ICONS;

function isCalloutKind(value: unknown): value is CalloutKind {
  return value === 'tip' || value === 'warning' || value === 'note';
}

type WithCallout = { 'data-callout'?: string };

/** `<aside data-callout="tip|warning|note">`: a tinted box with an icon and a translated title. */
export function CalloutAside(props: ComponentPropsWithoutRef<'aside'> & ExtraProps & WithCallout) {
  const { t } = useTranslation();
  const { children, 'data-callout': kind, ...rest } = omitNode(props);
  if (!isCalloutKind(kind)) return <aside {...rest}>{children}</aside>;
  const Icon = ICONS[kind];
  const title = t(`lesson.callout.${kind}`);
  return (
    <aside
      {...rest}
      className={`${styles.callout} ${styles[kind]}`}
      data-callout={kind}
      aria-label={title}
    >
      <p className={styles.title} aria-hidden="true">
        <Icon size={20} aria-hidden="true" />
        <span>{title}</span>
      </p>
      <div className={styles.body}>{children}</div>
    </aside>
  );
}

/** `<details data-callout="solution">`: collapsed by default, with a chunky toggle bar. */
export function SolutionDetails(
  props: ComponentPropsWithoutRef<'details'> & ExtraProps & WithCallout,
) {
  const { t } = useTranslation();
  const { children, 'data-callout': kind, ...rest } = omitNode(props);
  const [open, setOpen] = useState(false);
  if (kind !== 'solution') return <details {...rest}>{children as ReactNode}</details>;
  return (
    <details
      className={styles.solution}
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className={styles.summary}>
        <span>{open ? t('lesson.solution.hide') : t('lesson.solution.show')}</span>
        <ChevronDown className={styles.chevron} size={20} aria-hidden="true" />
      </summary>
      <div className={styles.solutionBody}>{children}</div>
    </details>
  );
}
