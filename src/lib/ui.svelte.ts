/** Estado global da casca: toast, modal de confirmação e busca da página. */
export const toastState = $state({ message: '', on: false });
let toastTimer: ReturnType<typeof setTimeout> | undefined;

export function toast(message: string): void {
  toastState.message = message;
  toastState.on = true;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toastState.on = false), 3600);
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
