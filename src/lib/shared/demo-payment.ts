/** Textos do aviso de checkout de teste. Só pt-BR é exibido; EN e ES ficam prontos para os idiomas. */
const CARD = '5031 4332 1540 6351';
const CPF = '12345678909';

export const DEMO_PAYMENT = {
  'pt-BR': {
    title: 'Pagamento de demonstração',
    text: 'Esta demonstração usa o checkout de teste. Nenhum valor real é cobrado. Para simular a aprovação, pague com um cartão de teste do Mercado Pago:',
    items: [
      `Cartão Mastercard de teste ${CARD}, validade futura qualquer, CVV 123`,
      'Nome do titular APRO para aprovar e OTHE para simular recusa',
      `CPF de teste ${CPF}`,
    ],
    proceed: 'Continuar para o pagamento',
    cancel: 'Cancelar',
  },
  en: {
    title: 'Demo payment',
    text: 'This demo uses the test checkout. No real money is charged. To simulate approval, pay with a Mercado Pago test card:',
    items: [
      `Mastercard test card ${CARD}, any future expiry date, CVV 123`,
      'Cardholder name APRO to approve and OTHE to simulate a decline',
      `Test CPF ${CPF}`,
    ],
    proceed: 'Continue to payment',
    cancel: 'Cancel',
  },
  es: {
    title: 'Pago de demostración',
    text: 'Esta demostración usa el checkout de prueba. No se cobra ningún valor real. Para simular la aprobación, paga con una tarjeta de prueba de Mercado Pago:',
    items: [
      `Tarjeta Mastercard de prueba ${CARD}, cualquier vencimiento futuro, CVV 123`,
      'Nombre del titular APRO para aprobar y OTHE para simular el rechazo',
      `CPF de prueba ${CPF}`,
    ],
    proceed: 'Continuar al pago',
    cancel: 'Cancelar',
  },
} as const;
