import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { parseBlock, type BlockKind } from '@/data/blocks';
import { CheckBlock } from './CheckBlock';
import { Facts } from './Facts';
import { Flow } from './Flow';
import { Scene } from './Scene';
import { Tabs } from './Tabs';
import { Timeline } from './Timeline';
import styles from './blocks.module.css';

/** A ```timeline, ```facts, ```flow, ```tabs, ```check or ```scene block of a lesson. */
export function LessonBlock({ kind, source }: { kind: BlockKind; source: string }) {
  const { t } = useTranslation();
  const parsed = useMemo(() => {
    try {
      return { ok: true as const, block: renderBlock(kind, source) };
    } catch (error) {
      return {
        ok: false as const,
        message: error instanceof Error ? error.message : String(error),
      };
    }
  }, [kind, source]);
  if (parsed.ok) return parsed.block;
  return (
    <aside className={styles.error} role="note">
      <p>{t('lesson.blocks.loadError')}</p>
      {import.meta.env.DEV && <pre className={styles.errorDetail}>{parsed.message}</pre>}
    </aside>
  );
}

function renderBlock(kind: BlockKind, source: string) {
  switch (kind) {
    case 'timeline':
      return <Timeline items={parseBlock('timeline', source)} />;
    case 'facts':
      return <Facts items={parseBlock('facts', source)} />;
    case 'flow':
      return <Flow steps={parseBlock('flow', source)} />;
    case 'tabs':
      return <Tabs data={parseBlock('tabs', source)} />;
    case 'check':
      return <CheckBlock question={parseBlock('check', source)} />;
    case 'scene':
      return <Scene data={parseBlock('scene', source)} />;
  }
}
