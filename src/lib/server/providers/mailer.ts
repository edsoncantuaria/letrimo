import type { Env } from '../env';
import { type Mail, type SocketFactory, sendMail, smtpConfig, workersSocket } from './smtp';

/** Envia pelo SMTP configurado. `false` quando falta configuração ou o envio falha. */
export async function deliverMail(
  env: Env,
  mail: Mail,
  open: SocketFactory = workersSocket,
): Promise<boolean> {
  const cfg = smtpConfig(env);
  if (!cfg) return false;
  try {
    await sendMail(cfg, mail, open);
    return true;
  } catch (error) {
    console.error('smtp_falhou', error instanceof Error ? error.message : 'erro desconhecido');
    return false;
  }
}
