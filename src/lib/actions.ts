/** Entrada suave dos blocos ao rolar: só opacity/transform, e uma vez só. */
export function reveal(node: HTMLElement): { destroy: () => void } {
  node.setAttribute('data-reveal', '');
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('in');
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0.15 },
  );
  observer.observe(node);
  return { destroy: () => observer.disconnect() };
}
