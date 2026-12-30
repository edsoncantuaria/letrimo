/** Estado global da casca: toast, modal de confirmação e busca da página. */
export const toastState = $state({ message: '', on: false, error: false });
let toastTimer: ReturnType<typeof setTimeout> | undefined;

function show(message: string, error: boolean): void {
  clearTimeout(toastTimer);
  toastState.message = message;
  toastState.error = error;
  toastState.on = true;
}

export function toast(message: string): void {
  show(message, false);
  toastTimer = setTimeout(() => (toastState.on = false), 3600);
}

/** Erro fica na tela até a pessoa fechar. */
export function toastError(message: string): void {
  show(message, true);
}

export function dismissToast(): void {
  toastState.on = false;
}

export interface ConfirmOptions {
  titulo: string;
  texto: string;
  acao: string;
  perigo?: boolean;
}

export const confirmState = $state<{
  open: boolean;
  options: ConfirmOptions;
  resolve?: (ok: boolean) => void;
}>({
  open: false,
  options: { titulo: '', texto: '', acao: '' },
});

/** Modal próprio do produto (nunca confirm() nativo). Resolve true quando a pessoa confirma. */
export function confirmar(options: ConfirmOptions): Promise<boolean> {
  confirmState.options = { perigo: true, ...options };
  confirmState.open = true;
  return new Promise((resolve) => {
    confirmState.resolve = resolve;
  });
}

export const search = $state({ q: '', placeholder: '' });

export const matchesSearch = (...parts: string[]): boolean => {
  const q = search.q.trim().toLowerCase();
  return !q || parts.join(' ').toLowerCase().includes(q);
};
