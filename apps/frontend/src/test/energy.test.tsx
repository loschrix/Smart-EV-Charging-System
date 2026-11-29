import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { bestWindow, energyMix } from './fixtures';
import { fail, never, ok, renderApp } from './render-app';

const dashboard = {
  'GET /api/energy/mix': () => ok(energyMix),
  'GET /api/energy/best-window': () => ok(bestWindow(3)),
  'GET /api/reservations': () => ok([]),
};

describe('dashboard', () => {
  it('shows the current mix, the cleanest day and the best window', async () => {
    renderApp('/', dashboard);
    expect((await screen.findAllByText('61.2%')).length).toBeGreaterThan(0);
    expect(screen.getByText('Tomorrow, Mon 30 Nov')).toBeInTheDocument();
    expect(await screen.findByText('Mon 30 Nov, 22:30 – Tue 1 Dec, 01:30')).toBeInTheDocument();
    expect(await screen.findByText('Nothing booked yet')).toBeInTheDocument();
  });

  it('marks exactly one day as the cleanest', async () => {
    renderApp('/', dashboard);
    expect(await screen.findAllByText('Cleanest')).toHaveLength(1);
  });

  it('keeps the rest working when the energy provider is down', async () => {
    renderApp('/', {
      ...dashboard,
      'GET /api/energy/mix': () => fail(503, 'ENERGY_API_UNAVAILABLE'),
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('energy data provider is down');
    expect(await screen.findByText('Nothing booked yet')).toBeInTheDocument();
  });

  it('does not invent a value for a day without data', async () => {
    renderApp('/', {
      ...dashboard,
      'GET /api/energy/mix': () =>
        ok({
          ...energyMix,
          current: null,
          cleanestDate: null,
          days: energyMix.days.map((day) => ({
            ...day,
            cleanPercentage: null,
            sources: [],
            intervals: [],
            coverage: { available: 0, expected: 48, isComplete: false },
          })),
        }),
    });
    expect(await screen.findAllByText('No forecast yet')).toHaveLength(3);
    expect(screen.getByText('No data for the current half hour.')).toBeInTheDocument();
    expect(screen.getByText('Not enough data to compare')).toBeInTheDocument();
  });
});

describe('energy mix page', () => {
  it('lists every source for three days and the clean total', async () => {
    renderApp('/energy', dashboard);
    const table = await screen.findByRole('table');
    expect(within(table).getByRole('row', { name: 'Wind 50% 72.5% 64%' })).toBeInTheDocument();
    expect(within(table).getByRole('row', { name: 'Gas 50% 27.5% 36%' })).toBeInTheDocument();
    expect(
      within(table).getByRole('row', { name: 'Clean energy total 50% 72.5% 64%' }),
    ).toBeInTheDocument();
  });

  it('compares with today and flags the partial day', async () => {
    renderApp('/energy', dashboard);
    expect(await screen.findByText('+22.5 pp vs today')).toBeInTheDocument();
    expect(screen.getByText('Partial: 31 of 48 half hours')).toBeInTheDocument();
  });

  it('shows a loading state', async () => {
    renderApp('/energy', { 'GET /api/energy/mix': never });
    expect(await screen.findByRole('status', { name: 'Loading' })).toBeInTheDocument();
  });

  it('explains a slow start of the server', async () => {
    renderApp('/energy', { 'GET /api/energy/mix': never });
    expect(
      await screen.findByText(/server is waking up/, {}, { timeout: 8000 }),
    ).toBeInTheDocument();
  });

  it('recovers through the retry button', async () => {
    let calls = 0;
    renderApp('/energy', {
      'GET /api/energy/mix': () => {
        calls += 1;
        return calls === 1 ? fail(502, 'ENERGY_API_INVALID_RESPONSE') : ok(energyMix);
      },
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('table')).toBeInTheDocument();
  });

  it('switches to Polish', async () => {
    renderApp('/energy', dashboard);
    await userEvent.click(screen.getByRole('button', { name: 'Przełącz na polski' }));
    expect(await screen.findByRole('heading', { name: 'Miks energii' })).toBeInTheDocument();
    expect(screen.getAllByText('72,5%').length).toBeGreaterThan(0);
  });
});
