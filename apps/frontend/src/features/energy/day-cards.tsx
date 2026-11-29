import type { EnergyMix } from '@clearcharge/shared';
import { DayCard } from './day-card';

export function DayCards({ mix }: { mix: EnergyMix }) {
  const todayPercentage = mix.days[0]?.cleanPercentage ?? null;
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {mix.days.map((day) => (
        <DayCard
          key={day.date}
          day={day}
          isCleanest={day.date === mix.cleanestDate}
          todayPercentage={todayPercentage}
        />
      ))}
    </div>
  );
}
