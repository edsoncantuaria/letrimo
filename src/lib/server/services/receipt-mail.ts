import { type Locale, intlLocale, translate } from '../../i18n';
import { BALANCE_DAYS, type PlanId, brl } from '../../shared/plans';
import type { Mail } from '../providers/smtp';
import type { ReceiptDto } from './billing';

function paymentMode(receipt: ReceiptDto, locale: Locale): string {
  if (receipt.modo === 'tudo') return translate(locale, 'receipt.upfront');
  if (receipt.modo === 'metade') return translate(locale, 'checkout.half', { days: BALANCE_DAYS });
  return translate(locale, 'mail.installments', { n: receipt.parcelas });
}

export function receiptMail(to: string, receipt: ReceiptDto, appUrl: string, locale: Locale): Mail {
  const money = (cents: number) => brl(cents, intlLocale(locale));
  const plan = translate(locale, `plan.${receipt.planoId as PlanId}`);
  const lines = [
    translate(locale, 'billing.receipt', { number: receipt.numero }),
    translate(locale, 'mail.months', { plan, n: receipt.meses }),
    translate(locale, 'mail.method', { method: paymentMode(receipt, locale) }),
    translate(locale, 'mail.total', { amount: money(receipt.totalCents) }),
    translate(locale, 'mail.paid', { amount: money(receipt.pagoCents) }),
  ];
  if (receipt.restoCents > 0 && receipt.vence) {
    lines.push(
      translate(locale, 'mail.balance', {
        amount: money(receipt.restoCents),
        date: new Date(receipt.vence).toLocaleDateString(intlLocale(locale)),
      }),
    );
  }
  lines.push('', translate(locale, 'mail.view', { url: `${appUrl}/recibo/${receipt.numero}` }));
  return {
    to,
    subject: translate(locale, 'mail.subject', { number: receipt.numero }),
    text: lines.join('\n'),
  };
}
