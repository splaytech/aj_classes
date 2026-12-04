import { describe, expect, it } from 'vitest';

import { mayRedeemFrom } from '../../../../supabase/functions/invite-redeem/origin.ts';

const SITE = 'https://ajclasses.com.au';
const isListed = (origin: string | null) => origin === SITE;

describe('who may redeem an invite (mobile app backend B1)', () => {
  it('lets the site and a caller with no Origin (the app) through', () => {
    expect(mayRedeemFrom(SITE, isListed)).toBe(true);
    expect(mayRedeemFrom(null, isListed)).toBe(true);
  });

  it.each(['https://evil.example', 'null', '', `${SITE}.evil.example`])(
    'still refuses the origin "%s"',
    (origin) => {
      expect(mayRedeemFrom(origin, isListed)).toBe(false);
    },
  );
});
