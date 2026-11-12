import { useState } from 'react';
import { Button } from '@/components/Button';
import { Panel } from '@/components/Panel';
import { useCourse } from '@/data/hooks';
import type { LessonMeta } from '@/domain/types';
import { useProgressActions } from '@/features/progress/hooks';
import { useDevTranslation } from '@/i18n/devStrings';
import styles from './DevTools.module.css';

/** Developer tools (development builds only). They use the normal progress actions. */
export function DevTools() {
  const { t, ready } = useDevTranslation();
  const { sections, lessons } = useCourse();
  const { recordQuiz, completeBoss } = useProgressActions();
  const [sectionId, setSectionId] = useState(sections[0]?.id ?? '');
  const [untilId, setUntilId] = useState(lessons[0]?.id ?? '');
  const regular = lessons.filter((l) => l.type === 'lesson');
  const [quizId, setQuizId] = useState(regular[0]?.id ?? '');
  const [correct, setCorrect] = useState(2);
  const quizSize = Math.max(1, regular.find((l) => l.id === quizId)?.quizSize ?? 1);

  function pass(lesson: LessonMeta) {
    if (lesson.type === 'boss') completeBoss(lesson.id);
    else {
      const size = Math.max(1, lesson.quizSize);
      recordQuiz(lesson.id, { correct: size, total: size });
    }
  }

  function passUpTo() {
    const end = lessons.findIndex((l) => l.id === untilId);
    lessons.slice(0, end + 1).forEach(pass);
  }

  const lessonLabel = (l: LessonMeta) => `${l.id} ${l.title}`;

  if (!ready) return null;

  return (
    <Panel aria-labelledby="settings-dev" className={styles.panel}>
      <h2 id="settings-dev" className={styles.title}>
        {t('tools.title')}
      </h2>

      <div className={styles.tool}>
        <label className={styles.field}>
          {t('tools.passSection')}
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
          {t('tools.passSectionButton')}
        </Button>
      </div>

      <div className={styles.tool}>
        <label className={styles.field}>
          {t('tools.passUpTo')}
          <select value={untilId} onChange={(e) => setUntilId(e.target.value)}>
            {lessons.map((l) => (
              <option key={l.id} value={l.id}>
                {lessonLabel(l)}
              </option>
            ))}
          </select>
        </label>
        <Button size="sm" variant="secondary" onClick={passUpTo}>
          {t('tools.passUpToButton')}
        </Button>
      </div>

      <div className={styles.tool}>
        <label className={styles.field}>
          {t('tools.setQuizLesson')}
          <select value={quizId} onChange={(e) => setQuizId(e.target.value)}>
            {regular.map((l) => (
              <option key={l.id} value={l.id}>
                {lessonLabel(l)}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.field}>
          {t('tools.setQuizCorrect')}
          <input
            type="number"
            min={0}
            max={quizSize}
            value={correct}
            onChange={(e) =>
              setCorrect(Math.min(quizSize, Math.max(0, Number(e.target.value) || 0)))
            }
          />
        </label>
        <Button
          size="sm"
          variant="secondary"
          onClick={() =>
            recordQuiz(quizId, { correct: Math.min(correct, quizSize), total: quizSize })
          }
        >
          {t('tools.setQuizButton')}
        </Button>
      </div>
    </Panel>
  );
}
