import { quintOut } from 'svelte/easing';
import type { TransitionConfig } from 'svelte/transition';

const reduced = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

const pop =
  (duration: number) =>
  (_node: Element): TransitionConfig => ({
    duration: reduced() ? 0 : duration,
    easing: quintOut,
    css: (t) => `opacity: ${t}; transform: scale(${0.96 + 0.04 * t})`,
  });

/** Menu e popover: abrem do gatilho (150 ms) e fecham mais rápido (110 ms). */
export const popIn = pop(150);
export const popOut = pop(110);

/** Mantém o popover dentro da janela: vira para cima ou alinha pela outra borda. */
export function fitViewport(node: HTMLElement): void {
  const rect = node.getBoundingClientRect();
  if (rect.bottom > window.innerHeight && rect.top > rect.height) {
    node.style.top = 'auto';
    node.style.bottom = 'calc(100% + 4px)';
  }
  if (rect.right > window.innerWidth) {
    node.style.left = 'auto';
    node.style.right = '0';
  } else if (rect.left < 0) {
    node.style.left = '0';
    node.style.right = 'auto';
  }
}
