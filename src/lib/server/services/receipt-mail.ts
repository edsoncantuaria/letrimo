import { brl } from '../../shared/plans';
import type { Mail } from '../providers/smtp';
import type { ReceiptDto } from './billing';

const FORMAS = {
  tudo: 'Pagamento à vista',
  parcelas: 'Parcelado no cartão',
  metade: 'Metade agora, o resto em 30 dias',
} as const;

export function receiptMail(to: string, receipt: ReceiptDto, appUrl: string): Mail {
  const lines = [
    `Recibo ${receipt.numero}`,
    `Plano ${receipt.plano}, ${receipt.meses} meses`,
    `Forma: ${FORMAS[receipt.modo]}${receipt.modo === 'parcelas' ? ` em ${receipt.parcelas}x` : ''}`,
    `Total do plano: ${brl(receipt.totalCents, 'pt-BR')}`,
    `Pago: ${brl(receipt.pagoCents, 'pt-BR')}`,
  ];
  if (receipt.restoCents > 0 && receipt.vence) {
    lines.push(
      `Saldo de ${brl(receipt.restoCents, 'pt-BR')} com vencimento em ${new Date(receipt.vence).toLocaleDateString('pt-BR')}`,
    );
  }
  lines.push('', `Ver o recibo: ${appUrl}/recibo/${receipt.numero}`);
  return { to, subject: `Recibo ${receipt.numero} — Letrimo`, text: lines.join('\n') };
}
