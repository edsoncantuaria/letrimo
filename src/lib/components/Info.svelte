<script lang="ts">
  import { t } from '$lib/i18n';
  import { popIn, popOut } from '$lib/motion';
  import Icon from './Icon.svelte';

  let {
    id,
    children,
    label = t('info.label'),
  }: { id: string; children: import('svelte').Snippet; label?: string } = $props();
  let open = $state(false);
  let button: HTMLButtonElement | undefined = $state();
  let box: HTMLSpanElement | undefined = $state();
  let pos = $state({ left: 12, top: 0 });

  function toggle(): void {
    open = !open;
    if (!open || !button) return;
    const r = button.getBoundingClientRect();
    queueMicrotask(() => {
      const w = box?.offsetWidth ?? 300;
      const h = box?.offsetHeight ?? 80;
      const below = r.bottom + 4;
      pos = {
        left: Math.max(12, Math.min(r.left - 8, innerWidth - w - 12)),
        top: below + h > innerHeight - 80 ? r.top - h - 4 : below,
      };
    });
  }
</script>

<svelte:window
  onclick={(e) =>
    open &&
    !button?.contains(e.target as Node) &&
    !box?.contains(e.target as Node) &&
    (open = false)}
  onkeydown={(e) => open && e.key === 'Escape' && ((open = false), button?.focus())}
  onscroll={() => (open = false)}
/>

<button
  type="button"
  class="info"
  bind:this={button}
  aria-label={label}
  aria-expanded={open}
  aria-controls={id}
  onclick={toggle}
>
  <Icon name="info" />
</button>
{#if open}
  <span
    class="pop"
    {id}
    role="tooltip"
    bind:this={box}
    style="left:{pos.left}px;top:{pos.top}px"
    in:popIn
    out:popOut>{@render children()}</span
  >
{/if}
