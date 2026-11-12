import { Suspense } from 'react';
import { act, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { makeFixtureRepository } from '@/test/fixtureContent';
import { renderWithProviders } from '@/test/renderWithProviders';
import { seedProgress } from '@/test/seedProgress';
import { useCourse } from '@/data/hooks';
import { LessonRow } from './LessonRow';

function Row({ id, isCurrent = false }: { id: string; isCurrent?: boolean }) {
  const { lessons } = useCourse();
  const lesson = lessons.find((l) => l.id === id);
  if (!lesson) throw new Error(`No lesson ${id}`);
  return <LessonRow lesson={lesson} biome="meadow" isCurrent={isCurrent} />;
}

async function renderRow(id: string, isCurrent = false) {
  // The row suspends while the course loads, so the first render goes inside an awaited act().
  await act(async () => {
    renderWithProviders(
      <Suspense fallback={null}>
        <Row id={id} isCurrent={isCurrent} />
      </Suspense>,
      '/en',
      makeFixtureRepository({ withBoss: true }),
    );
  });
  return screen.findByRole('link');
}

describe('LessonRow', () => {
  it('shows the plain XP for a new lesson', async () => {
    const row = await renderRow('1.01');
    expect(row).toHaveTextContent('40 XP');
    expect(row).toHaveTextContent('30 min');
    expect(row).toHaveAttribute('href', '/en/python-basics/setup');
  });

  it('shows earned XP and the latest score for a lesson in progress', async () => {
    seedProgress({ quiz: { '1.01': { correct: 1, total: 3 } } });
    const row = await renderRow('1.01');
    expect(row).toHaveTextContent('13 / 40 XP');
    expect(row).toHaveTextContent('1 / 3');
  });

  it('shows the full XP with a check for a completed lesson', async () => {
    seedProgress({ quiz: { '1.01': { correct: 3, total: 3 } } });
    const row = await renderRow('1.01');
    expect(row).toHaveTextContent('40 XP');
    expect(row).not.toHaveTextContent('/');
    expect(row).toHaveAttribute('data-status', 'completed');
  });

  it('marks a boss with a badge', async () => {
    const row = await renderRow('2.B');
    expect(row).toHaveTextContent('Boss');
    expect(row).toHaveAttribute('data-boss', 'true');
    expect(row).toHaveTextContent('200 XP');
  });

  it('is one link whose name has the id, title and status', async () => {
    seedProgress({ quiz: { '1.01': { correct: 1, total: 3 } } });
    const row = await renderRow('1.01', true);
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(row).toHaveAccessibleName(
      /^Lesson\s*In progress\s*1\.01\s*Setup\s*You are here\s*13 \/ 40 XP\s*1 \/ 3\s*30 min$/,
    );
    expect(row).toHaveTextContent('You are here');
    expect(row).toHaveAttribute('aria-current', 'step');
  });

  it('has a name that contains the visible id and title in order (WCAG 2.5.3)', async () => {
    const row = await renderRow('1.01');
    expect(row).not.toHaveAttribute('aria-label');
    const name = row.getAttribute('aria-label') ?? row.textContent ?? '';
    expect(name.indexOf('1.01')).toBeGreaterThanOrEqual(0);
    expect(name.indexOf('Setup')).toBeGreaterThan(name.indexOf('1.01'));
    expect(row).toHaveAccessibleName(/1\.01\s*Setup/);
  });

  it('has no "You are here" when it is not the current lesson', async () => {
    const row = await renderRow('1.01');
    expect(row).not.toHaveTextContent('You are here');
    expect(row).not.toHaveAttribute('aria-current');
  });
});
