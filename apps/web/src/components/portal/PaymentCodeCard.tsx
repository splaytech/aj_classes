// A person's own payment code, and (for a parent) their children's codes, with where to pay. Shown
// on the home pages and the Account page. It loads its own data and shows nothing until it has it.

import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { BUSINESS, PAYMENT_CODE_CARD, ROUTES } from '@/constants';
import { usePaymentCodes } from '@/lib/use-payment-codes';

import { SectionCard } from './Panels';

export function PaymentCodeCard() {
  const codes = usePaymentCodes();
  if (!codes || (codes.own === null && codes.children.length === 0)) return null;
  const texts = PAYMENT_CODE_CARD;

  return (
    <SectionCard title={texts.heading}>
      <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
        <Typography>{texts.intro}</Typography>
        {codes.own !== null && <CodeLine label={texts.own} code={codes.own} />}
        {codes.children.length > 0 && (
          <>
            <Typography>{texts.childrenIntro}</Typography>
            {codes.children.map((child) => (
              <CodeLine key={child.code} label={texts.childCode(child.name)} code={child.code} />
            ))}
          </>
        )}
        <Typography>{texts.payId(BUSINESS.abn)}</Typography>
        <Button variant="outlined" href={ROUTES.pay}>
          {texts.more}
        </Button>
      </Stack>
    </SectionCard>
  );
}

function CodeLine({ label, code }: { label: string; code: string }) {
  return (
    <Stack>
      <Typography variant="body2" color="textSecondary">
        {label}
      </Typography>
      <Typography variant="h5" component="p" sx={{ fontWeight: 700 }}>
        {code}
      </Typography>
    </Stack>
  );
}
