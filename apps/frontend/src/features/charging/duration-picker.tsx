import { DURATION_OPTIONS } from '@clearcharge/shared';
import { useLocale } from '@/i18n';

interface DurationPickerProps {
  value: number;
  onChange: (hours: number) => void;
}

/** Native radio buttons, so arrow keys and screen readers work as expected. */
export function DurationPicker({ value, onChange }: DurationPickerProps) {
  const { t } = useLocale();
  return (
    <fieldset>
      <legend className="font-display text-lg font-semibold">{t('charging.duration')}</legend>
      <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {DURATION_OPTIONS.map((hours) => (
          <label
            key={hours}
            className="has-checked:bg-primary has-checked:text-primary-foreground has-checked:border-primary has-focus-visible:outline-ring hover:bg-muted cursor-pointer rounded-xl border py-3 text-center font-semibold transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
          >
            <input
              type="radio"
              name="duration"
              className="sr-only"
              checked={hours === value}
              onChange={() => onChange(hours)}
            />
            {t('common.hours', { count: hours })}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
