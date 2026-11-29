import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Reservation } from '@clearcharge/shared';
import { describe, expect, it } from 'vitest';
import { reservation, stations } from './fixtures';
import { fail, type Handlers, never, ok, renderApp, type Reply } from './render-app';

/** A tiny in-memory backend, so tests see the list refresh after a change. */
function server(initial: Reservation[] = [], overrides: Handlers = {}): Handlers {
  let reservations = initial;
  return {
    'GET /api/chargers': () => ok(stations),
    'GET /api/reservations': () => ok(reservations),
    'GET /api/reservations/occupancy': () =>
      ok(
        reservations
          .filter(({ status }) => status === 'ACTIVE')
          .map(({ id, station, startTime, endTime }) => ({
            id,
            stationId: station.id,
            startTime,
            endTime,
            isMine: true,
          })),
      ),
    'POST /api/reservations': () => {
      const created = reservation();
      reservations = [...reservations, created];
      return ok(created, 201);
    },
    [`DELETE /api/reservations/${reservation().id}`]: () => {
      reservations = reservations.map((item) => ({ ...item, status: 'CANCELLED' }));
      return ok(reservations[0]);
    },
    ...overrides,
  };
}

const fillForm = async () => {
  const user = userEvent.setup();
  await user.selectOptions(
    await screen.findByLabelText('Charging station'),
    'LDN-01 · Kings Cross Hub',
  );
  const date = screen.getByLabelText('Date');
  await user.clear(date);
  await user.type(date, '2099-06-15');
  await user.selectOptions(screen.getByLabelText('Start time'), '10:30');
  await user.selectOptions(screen.getByLabelText('Duration'), '2');
  return user;
};
const submit = () => screen.getByRole('button', { name: 'Reserve' });

describe('creating a reservation', () => {
  it('sends UK time as UTC, confirms and refreshes the list', async () => {
    const fetchMock = renderApp('/reservations', server());
    const user = await fillForm();
    await user.click(submit());

    expect(await screen.findByText('Reserved: Kings Cross Hub')).toBeInTheDocument();
    const upcoming = await screen.findByRole('region', { name: 'Upcoming' });
    expect(within(upcoming).getByText('Kings Cross Hub')).toBeInTheDocument();

    const post = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST');
    // June is summer time in London: 10:30 there is 09:30 UTC.
    expect(JSON.parse(String(post?.[1]?.body))).toEqual({
      stationId: stations[0]?.id,
      startTime: '2099-06-15T09:30:00.000Z',
      durationHours: 2,
    });
  });

  it('explains a conflict and keeps the form filled', async () => {
    renderApp(
      '/reservations',
      server([], { 'POST /api/reservations': () => fail(409, 'RESERVATION_CONFLICT') }),
    );
    const user = await fillForm();
    await user.click(submit());

    expect(await screen.findByText(/already reserved at that time/)).toBeInTheDocument();
    expect(screen.getByLabelText('Date')).toHaveValue('2099-06-15');
  });

  it.each([
    ['a missing station', '2099-06-15', false, 'Choose a charging station'],
    ['a missing date', '', true, 'Choose a date'],
    ['a start in the past', '2020-01-01', true, 'The start must be in the future'],
  ])('rejects %s without calling the server', async (_, dateValue, withStation, message) => {
    const fetchMock = renderApp('/reservations', server());
    const user = await fillForm();
    if (!withStation) await user.selectOptions(screen.getByLabelText('Charging station'), '');
    const date = screen.getByLabelText('Date');
    await user.clear(date);
    if (dateValue) await user.type(date, dateValue);
    await user.click(submit());

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false);
  });

  it('rejects a local time skipped by the clock change', async () => {
    renderApp('/reservations', server());
    const user = await fillForm();
    const date = screen.getByLabelText('Date');
    await user.clear(date);
    // Clocks in London go forward on the last Sunday of March.
    await user.type(date, '2099-03-29');
    await user.selectOptions(screen.getByLabelText('Start time'), '01:30');
    await user.click(submit());
    expect(await screen.findByText(/clocks go forward/)).toBeInTheDocument();
  });
});

describe('managing reservations', () => {
  it('shows loading, then the empty state', async () => {
    renderApp('/reservations', server());
    expect(await screen.findByText('No upcoming reservations')).toBeInTheDocument();
  });

  it('shows a loading state', async () => {
    renderApp('/reservations', { 'GET /api/chargers': never });
    expect(await screen.findByRole('status', { name: 'Loading' })).toBeInTheDocument();
  });

  it('cancels only after confirmation', async () => {
    const fetchMock = renderApp('/reservations', server([reservation()]));
    const deleted = () => fetchMock.mock.calls.some(([, init]) => init?.method === 'DELETE');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: /^Cancel reservation/ }));
    await user.click(await screen.findByRole('button', { name: 'Keep it' }));
    expect(deleted()).toBe(false);

    await user.click(screen.getByRole('button', { name: /^Cancel reservation/ }));
    await user.click(await screen.findByRole('button', { name: 'Yes, cancel it' }));

    expect(await screen.findByText('Reservation cancelled')).toBeInTheDocument();
    expect(await screen.findByText('No upcoming reservations')).toBeInTheDocument();
    expect(screen.getByText('History (1)')).toBeInTheDocument();
  });

  it('confirms a cancellation even when the list refreshes before the calendar', async () => {
    const slowCalendar = () => new Promise<Reply>((resolve) => setTimeout(resolve, 500, ok([])));
    renderApp(
      '/reservations',
      server([reservation()], { 'GET /api/reservations/occupancy': slowCalendar }),
    );
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: /^Cancel reservation/ }));
    await user.click(await screen.findByRole('button', { name: 'Yes, cancel it' }));
    expect(await screen.findByText('No upcoming reservations')).toBeInTheDocument();
    expect(await screen.findByText('Reservation cancelled')).toBeInTheDocument();
  });

  it('explains a failed cancellation', async () => {
    const item = reservation();
    renderApp(
      '/reservations',
      server([item], {
        [`DELETE /api/reservations/${item.id}`]: () => fail(409, 'RESERVATION_ENDED'),
      }),
    );
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: /^Cancel reservation/ }));
    await user.click(await screen.findByRole('button', { name: 'Yes, cancel it' }));
    expect(await screen.findByText(/has ended, so it cannot be cancelled/)).toBeInTheDocument();
  });

  it('moves finished reservations to history without a cancel button', async () => {
    renderApp(
      '/reservations',
      server([
        reservation({
          startTime: '2020-01-01T10:00:00.000Z',
          endTime: '2020-01-01T12:00:00.000Z',
        }),
      ]),
    );
    expect(await screen.findByText('History (1)')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Cancel reservation/ })).not.toBeInTheDocument();
  });

  it('shows the reservation in the calendar', async () => {
    renderApp('/reservations', server([reservation()]));
    const calendar = await screen.findByTestId('calendar');
    await waitFor(() => expect(within(calendar).getByText('LDN-01 · yours')).toBeInTheDocument());
  });
});
