/** Mensagens em linguagem humana para cada código de erro da API. Servidor e telas usam a mesma tabela. */
export const ERROR_MESSAGES: Record<string, string> = {
  nao_autenticado: 'Entre na sua conta para continuar.',
  origem_invalida: 'O pedido veio de outro site e foi recusado.',
  dados_invalidos: 'Confira os campos destacados.',
  credenciais_invalidas: 'E-mail ou senha incorretos.',
  muitas_tentativas: 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.',
  email_em_uso: 'Já existe uma conta com esse e-mail.',
  email_indisponivel: 'Não conseguimos enviar o e-mail agora. Nada foi alterado.',
  token_invalido: 'Este link expirou ou já foi usado. Peça um novo.',
  nao_encontrada: 'Não encontrei esse item. Ele pode ter sido removido.',
  estado_invalido: 'Essa ação não vale para o estado atual do item. Atualize a tela.',
  plano_expirado: 'O seu período de teste ou plano acabou. Escolha um plano para continuar.',
  limite_do_plano: 'Você chegou ao limite do plano. Veja os planos para ampliar.',
  fonte_duplicada: 'Essa fonte já está cadastrada.',
  ia_nao_configurada: 'A IA não está configurada neste ambiente.',
  ia_indisponivel:
    'Não foi possível gerar o roteiro agora. Nada foi alterado; tente de novo em instantes.',
  sem_canal: 'Conecte um canal do Telegram antes de enviar.',
  horario_passado: 'Escolha um horário no futuro.',
  telegram_nao_configurado: 'O bot do Telegram não está configurado neste ambiente.',
  canal_invalido: 'Não encontrei esse canal no Telegram.',
  sem_permissao: 'O bot do Vozin precisa ser administrador do canal, com permissão de publicar.',
  telegram_indisponivel: 'Não foi possível falar com o Telegram. Nada foi enviado.',
  canal_em_uso: 'Esse canal já está conectado a outra conta.',
  pagamento_nao_configurado: 'O pagamento não está configurado neste ambiente.',
  pagamento_indisponivel: 'Não foi possível falar com o provedor de pagamento. Nada foi cobrado.',
  sem_saldo: 'Esse recibo não tem saldo a pagar.',
};

export const messageFor = (code: string): string =>
  ERROR_MESSAGES[code] ?? 'Algo deu errado. Tente de novo.';
