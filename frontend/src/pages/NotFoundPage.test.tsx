import { act, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { makeFixtureRepository } from '@/test/fixtureContent';
import { renderApp, renderWithProviders } from '@/test/renderWithProviders';
import { seedProgress } from '@/test/seedProgress';
import { NotFoundPage } from './NotFoundPage';

const repository = () => makeFixtureRepository({ withBoss: true });
const perfect = { correct: 3, total: 3 };

describe('NotFoundPage', () => {
  it('inside the shell: the scene text, the map link and the link to the current lesson', async () => {
    seedProgress({ quiz: { '1.01': perfect } });
    renderApp('/en/nothing/here', repository());
    expect(
      await screen.findByRole('heading', { level: 1, name: 'You wandered off the map' }),
    ).toBeVisible();
    expect(
      screen.getByText("This path isn't on the map. Let's head back to the trail."),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'Back to the course map' })).toHaveAttribute(
      'href',
      '/en?view=map',
    );
    // 1.01 is completed, so the current lesson is 1.02.
    expect(await screen.findByRole('link', { name: 'Continue your lesson' })).toHaveAttribute(
      'href',
      '/en/python-basics/variables',
    );
  });

  it('outside the shell: works without a language in the URL', async () => {
    // The link waits for the course, so the first render goes inside an awaited act().
    await act(async () => {
      renderWithProviders(<NotFoundPage />, '/nothing', repository());
    });
    expect(await screen.findByRole('link', { name: 'Continue your lesson' })).toHaveAttribute(
      'href',
      '/en/python-basics/setup',
    );
    expect(screen.getByRole('link', { name: 'Back to the course map' })).toHaveAttribute(
      'href',
      '/en?view=map',
    );
  });

  it('has no link to a lesson when everything is completed', async () => {
    seedProgress({
      quiz: { '1.01': perfect, '1.02': perfect, '2.01': perfect },
      bosses: { '2.B': true },
    });
    renderApp('/en/nothing/here', repository());
    await screen.findByRole('heading', { level: 1, name: 'You wandered off the map' });
    expect(screen.queryByRole('link', { name: 'Continue your lesson' })).not.toBeInTheDocument();
  });

  it('draws a picture that screen readers skip', async () => {
    renderApp('/en/nothing/here', repository());
    await screen.findByRole('heading', { level: 1, name: 'You wandered off the map' });
    expect(document.querySelector('main svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('is translated', async () => {
    renderApp('/uk/nothing/here', repository());
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Тут карта закінчується' }),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'Назад до карти курсу' })).toHaveAttribute(
      'href',
      '/uk?view=map',
    );
  });
});
