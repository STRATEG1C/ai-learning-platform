import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/Button';
import { Panel } from '@/components/Panel';
import { useCourse } from '@/data/hooks';
import type { LessonMeta } from '@/domain/types';
import { useProgressActions } from '@/features/progress/hooks';
import styles from './DevTools.module.css';

/** Developer tools (development builds only). They use the normal progress actions. */
export function DevTools() {
  const { t } = useTranslation();
  const { sections, lessons } = useCourse();
  const { recordQuiz, completeBoss } = useProgressActions();
  const [sectionId, setSectionId] = useState(sections[0]?.id ?? '');
  const [untilId, setUntilId] = useState(lessons[0]?.id ?? '');
  const regular = lessons.filter((l) => l.type === 'lesson');
  const [quizId, setQuizId] = useState(regular[0]?.id ?? '');
  const [correct, setCorrect] = useState(2);

  function pass(lesson: LessonMeta) {
    if (lesson.type === 'boss') completeBoss(lesson.id);
    else recordQuiz(lesson.id, { correct: 1, total: 1 });
  }

  function passUpTo() {
    const end = lessons.findIndex((l) => l.id === untilId);
    lessons.slice(0, end + 1).forEach(pass);
  }

  const lessonLabel = (l: LessonMeta) => `${l.id} ${l.title}`;

  return (
    <Panel aria-labelledby="settings-dev" className={styles.panel}>
      <h2 id="settings-dev" className={styles.title}>
        {t('settings.dev.title')}
      </h2>

      <div className={styles.tool}>
        <label className={styles.field}>
          {t('settings.dev.passSection')}
          <select value={sectionId} onChange={(e) => setSectionId(e.target.value)}>
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </label>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => lessons.filter((l) => l.sectionId === sectionId).forEach(pass)}
        >
          {t('settings.dev.passSectionButton')}
        </Button>
      </div>

      <div className={styles.tool}>
        <label className={styles.field}>
          {t('settings.dev.passUpTo')}
          <select value={untilId} onChange={(e) => setUntilId(e.target.value)}>
            {lessons.map((l) => (
              <option key={l.id} value={l.id}>
                {lessonLabel(l)}
              </option>
            ))}
          </select>
        </label>
        <Button size="sm" variant="secondary" onClick={passUpTo}>
          {t('settings.dev.passUpToButton')}
        </Button>
      </div>

      <div className={styles.tool}>
        <label className={styles.field}>
          {t('settings.dev.setQuizLesson')}
          <select value={quizId} onChange={(e) => setQuizId(e.target.value)}>
            {regular.map((l) => (
              <option key={l.id} value={l.id}>
                {lessonLabel(l)}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.field}>
          {t('settings.dev.setQuizCorrect')}
          <input
            type="number"
            min={0}
            max={3}
            value={correct}
            onChange={(e) => setCorrect(Math.min(3, Math.max(0, Number(e.target.value) || 0)))}
          />
        </label>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => recordQuiz(quizId, { correct, total: 3 })}
        >
          {t('settings.dev.setQuizButton')}
        </Button>
      </div>
    </Panel>
  );
}
