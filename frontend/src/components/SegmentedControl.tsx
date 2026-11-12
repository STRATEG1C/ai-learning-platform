import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { VisuallyHidden } from '@/components/VisuallyHidden';
import styles from './SegmentedControl.module.css';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

interface SegmentedControlProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: readonly SegmentedOption<T>[];
  /** Accessible name of the whole group. */
  label: string;
  /** Show only the icons; labels stay available to screen readers. */
  iconOnly?: boolean;
}

export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  label,
  iconOnly = false,
}: SegmentedControlProps<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function select(index: number) {
    const option = options[index];
    if (!option) return;
    onChange(option.value);
    refs.current[index]?.focus();
  }

  function handleKeyDown(event: KeyboardEvent, index: number) {
    const last = options.length - 1;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        select(index === last ? 0 : index + 1);
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        select(index === 0 ? last : index - 1);
        break;
      case 'Home':
        select(0);
        break;
      case 'End':
        select(last);
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  const checkedIndex = options.findIndex((option) => option.value === value);

  return (
    <div role="radiogroup" aria-label={label} className={styles.group}>
      {options.map((option, index) => {
        const checked = option.value === value;
        // Roving tabindex: only the checked option (or the first one) is in the tab order.
        const focusable = checked || (checkedIndex === -1 && index === 0);
        return (
          <button
            key={option.value}
            ref={(node) => {
              refs.current[index] = node;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={focusable ? 0 : -1}
            className={[styles.option, checked ? styles.checked : ''].filter(Boolean).join(' ')}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            {option.icon}
            {iconOnly ? <VisuallyHidden>{option.label}</VisuallyHidden> : option.label}
          </button>
        );
      })}
    </div>
  );
}
