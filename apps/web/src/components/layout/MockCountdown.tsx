// A ticking clock for the bar: time left until a mock test opens or closes. Digits are hidden from
// screen readers (they would speak every second); the timer's name gives the time in words and
// changes once a minute.

import { MOCK_CLOCK } from '@/constants';
import { remainingInWords, splitRemaining } from '@/lib/countdown';
import { useNow } from '@/lib/use-now';

import styles from './MockNoticeBar.module.css';

type MockCountdownProps = { until: string; label: string };

const pad = (value: number) => String(value).padStart(2, '0');

export function MockCountdown({ until, label }: MockCountdownProps) {
  const now = useNow();
  if (!now) return null;

  const left = splitRemaining(new Date(until).getTime() - now.getTime());
  if (left.days + left.hours + left.minutes + left.seconds === 0) return null;

  const units = [
    [left.days, MOCK_CLOCK.days],
    [left.hours, MOCK_CLOCK.hours],
    [left.minutes, MOCK_CLOCK.minutes],
    [left.seconds, MOCK_CLOCK.seconds],
  ] as const;

  return (
    <div className={styles.clock} role="timer" aria-label={`${label} ${remainingInWords(left)}`}>
      <span className={styles.clockLabel} aria-hidden="true">
        {label}
      </span>
      {units.map(([value, name]) => (
        <span key={name} className={styles.unit} aria-hidden="true">
          <b>{pad(value)}</b>
          <small>{name}</small>
        </span>
      ))}
    </div>
  );
}
