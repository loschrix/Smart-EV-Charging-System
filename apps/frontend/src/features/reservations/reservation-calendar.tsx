import plLocale from '@fullcalendar/core/locales/pl';
import listPlugin from '@fullcalendar/list';
import luxonPlugin from '@fullcalendar/luxon3';
import FullCalendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import { type ChargingStation, TIME_ZONE } from '@clearcharge/shared';
import { useState } from 'react';
import { ErrorState } from '@/components/states';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { useLocale } from '@/i18n';
import { type TimeRange, useOccupancy } from '@/lib/queries';

/** Four validated colours; any further station is grey and told apart by its code. */
const LAST_COLOR = 4;
const stationColor = (index: number) => `var(--station-${Math.min(index, LAST_COLOR)})`;

/** Seven days from today instead of Monday to Sunday: past days cannot be booked. */
const VIEWS = {
  sevenDayGrid: { type: 'timeGrid', duration: { days: 7 } },
  sevenDayList: { type: 'list', duration: { days: 7 } },
};

const isNarrowScreen = () => window.matchMedia('(max-width: 768px)').matches;

export function ReservationCalendar({ stations }: { stations: ChargingStation[] }) {
  const { t, locale } = useLocale();
  const [range, setRange] = useState<TimeRange | null>(null);
  const { data: slots = [], error, refetch } = useOccupancy(range);

  // FullCalendar reports the same dates on every render, so an equal range must not set state.
  const showRange = (from: string, to: string) =>
    setRange((shown) => (shown?.from === from && shown.to === to ? shown : { from, to }));

  const events = slots.map((slot) => {
    const index = stations.findIndex(({ id }) => id === slot.stationId);
    const color = stationColor(index);
    return {
      id: slot.id,
      start: slot.startTime,
      end: slot.endTime,
      title: `${stations[index]?.code ?? '?'} · ${t(slot.isMine ? 'reservations.mine' : 'reservations.taken')}`,
      backgroundColor: slot.isMine
        ? `color-mix(in srgb, ${color} 30%, var(--card))`
        : 'var(--card)',
      borderColor: color,
    };
  });

  return (
    <Card>
      <CardTitle>{t('reservations.calendar')}</CardTitle>
      <CardDescription>{t('reservations.calendarHint')}</CardDescription>
      <ul className="my-4 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
        {stations.map(({ id, code, name }, index) => (
          <li key={id} className="flex items-center gap-2">
            <span
              className="size-3 rounded-sm"
              style={{ background: stationColor(index) }}
              aria-hidden
            />
            {code} · {name}
          </li>
        ))}
      </ul>
      {error && <ErrorState error={error} onRetry={() => void refetch()} />}
      <div data-testid="calendar">
        <FullCalendar
          plugins={[timeGridPlugin, listPlugin, luxonPlugin]}
          views={VIEWS}
          initialView={isNarrowScreen() ? 'sevenDayList' : 'sevenDayGrid'}
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'sevenDayGrid,sevenDayList',
          }}
          buttonText={{
            sevenDayGrid: t('reservations.week'),
            sevenDayList: t('reservations.list_view'),
          }}
          locales={[plLocale]}
          locale={locale === 'pl' ? 'pl' : 'en-gb'}
          timeZone={TIME_ZONE}
          allDaySlot={false}
          nowIndicator
          slotEventOverlap={false}
          slotLabelFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
          eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
          height={620}
          events={events}
          datesSet={({ start, end }) => showRange(start.toISOString(), end.toISOString())}
        />
      </div>
    </Card>
  );
}
