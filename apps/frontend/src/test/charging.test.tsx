import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { bestWindow, stations } from './fixtures';
import { fail, never, ok, renderApp } from './render-app';

const durationOf = (url: string) =>
  Number(new URL(url, 'http://localhost').searchParams.get('duration'));

const handlers = {
  'GET /api/energy/best-window': ({ url }: { url: string }) => ok(bestWindow(durationOf(url))),
};

describe('best charging time page', () => {
  it('shows start, end and clean share of a window that crosses midnight', async () => {
    renderApp('/charging', handlers);
    const result = within(await screen.findByTestId('best-window'));
    expect(result.getByText('22:30')).toBeInTheDocument();
    expect(result.getByText('Mon 30 Nov')).toBeInTheDocument();
    expect(result.getByText('01:30')).toBeInTheDocument();
    expect(result.getByText('Tue 1 Dec')).toBeInTheDocument();
    expect(result.getByText('81.4%')).toBeInTheDocument();
    expect(
      result.getByText(/74 possible 3 h windows.*11\.3 percentage points/),
    ).toBeInTheDocument();
    expect(result.getByText(/covers 79 of 96 half hours/)).toBeInTheDocument();
  });

  it('offers exactly 1 to 6 full hours and asks again after a change', async () => {
    const fetchMock = renderApp('/charging', handlers);
    const options = await screen.findAllByRole('radio');
    expect(options).toHaveLength(6);

    await userEvent.click(screen.getByRole('radio', { name: '6 h' }));
    expect(await screen.findByText('04:30')).toBeInTheDocument();
    expect(fetchMock.mock.lastCall?.[0]).toBe('/api/energy/best-window?duration=6');
  });

  it('explains when the forecast is too short', async () => {
    renderApp('/charging', {
      'GET /api/energy/best-window': () => fail(422, 'INSUFFICIENT_FORECAST'),
    });
    expect(await screen.findByText('Not enough forecast data')).toBeInTheDocument();
    expect(screen.queryByTestId('best-window')).not.toBeInTheDocument();
  });

  it('shows loading and error states', async () => {
    renderApp('/charging', { 'GET /api/energy/best-window': never });
    expect(await screen.findByRole('status', { name: 'Loading' })).toBeInTheDocument();
  });

  it('shows an error when the server is unreachable', async () => {
    renderApp('/charging', {});
    expect(await screen.findByRole('alert')).toHaveTextContent('cannot reach the server');
  });

  it('carries the window into the reservation form', async () => {
    renderApp('/charging', {
      ...handlers,
      'GET /api/chargers': () => ok(stations),
      'GET /api/reservations': () => ok([]),
      'GET /api/reservations/occupancy': () => ok([]),
    });
    await userEvent.click(await screen.findByRole('link', { name: 'Reserve this window' }));
    expect(await screen.findByLabelText('Date')).toHaveValue('2026-11-30');
    expect(screen.getByLabelText('Start time')).toHaveValue('22:30');
    expect(screen.getByLabelText('Duration')).toHaveValue('3');
  });
});
