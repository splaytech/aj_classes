// The price cards of one year level, with the Science add-on where that year has it.

import { ButtonLink } from '@/components/ui';
import { FEES, SECTION_IDS, sectionLink } from '@/constants';
import type { FeeYear } from '@/constants';

import styles from './FeeYearPanel.module.css';

type Props = { data: FeeYear; hidden: boolean };

export function FeeYearPanel({ data, hidden }: Props) {
  const label = FEES.yearLabel(data.year);

  return (
    <div className={styles.panel} hidden={hidden} role="region" aria-label={label}>
      <div className={styles.cards}>
        {data.options.map((option) => (
          <article
            key={option.name}
            className={option.badge ? `${styles.card} ${styles.featured}` : styles.card}
          >
            {option.badge && <p className={styles.badge}>{option.badge}</p>}
            <p className={styles.yearTag}>{label}</p>
            <h3 className={styles.name}>{option.name}</h3>
            <p className={styles.price}>{FEES.price(option.total)}</p>
            <p className={styles.note}>{FEES.priceNote}</p>
            <p className={styles.perClass}>{FEES.perClass(FEES.price(option.perClass))}</p>
            <ul className={styles.points}>
              {option.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            <ButtonLink
              href={sectionLink(SECTION_IDS.contact)}
              variant={option.badge || data.options.length === 1 ? 'primary' : 'secondary'}
            >
              {FEES.cta}
            </ButtonLink>
          </article>
        ))}
      </div>
      {data.science && (
        <div className={styles.science}>
          <div>
            <h3>{FEES.science.heading}</h3>
            <p>{FEES.science.text}</p>
            <p>{FEES.perClass(FEES.price(data.science.perClass))}</p>
          </div>
          <p className={styles.sciencePrice}>
            <strong>{FEES.price(data.science.total)}</strong>
            <span>{FEES.priceNote}</span>
          </p>
        </div>
      )}
    </div>
  );
}
