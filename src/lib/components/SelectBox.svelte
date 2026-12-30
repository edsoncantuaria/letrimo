<script lang="ts" generics="T extends string | number">
  import { fitViewport, popIn, popOut } from '$lib/motion';
  import Icon from './Icon.svelte';

  /** Seletor próprio (listbox acessível): substitui o <select> nativo. */
  let {
    id,
    value = $bindable(),
    options,
    label,
    onchange,
  }: {
    id?: string;
    value: T;
    options: { value: T; label: string }[];
    label?: string;
    onchange?: () => void;
  } = $props();

  let open = $state(false);
  let active = $state(0);
  let wrap: HTMLSpanElement | undefined = $state();
  const selected = $derived(options.find((o) => o.value === value));

  function pick(v: T): void {
    value = v;
    open = false;
    onchange?.();
    wrap?.querySelector<HTMLButtonElement>('button')?.focus();
  }
  function openList(): void {
    active = Math.max(
      0,
      options.findIndex((o) => o.value === value),
    );
    open = true;
  }
  function onDoc(e: MouseEvent): void {
    if (open && wrap && !wrap.contains(e.target as Node)) open = false;
  }
</script>

<svelte:document onmousedown={onDoc} />
<span class="pop-field" bind:this={wrap}>
  <button
    type="button"
    {id}
    class="select pop-btn"
    aria-haspopup="listbox"
    aria-expanded={open}
    aria-label={label ? `${label}: ${selected?.label ?? ''}` : (selected?.label ?? '')}
    onclick={() => (open ? (open = false) : openList())}
    onkeydown={(e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!open) openList();
        else
          active = Math.min(
            options.length - 1,
            Math.max(0, active + (e.key === 'ArrowDown' ? 1 : -1)),
          );
      } else if (open && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        const o = options[active];
        if (o) pick(o.value);
      } else if (e.key === 'Escape') open = false;
    }}
  >
    <span>{selected?.label ?? ''}</span>
    <span class="pop-chev"><Icon name="chevron-down" size={16} /></span>
  </button>
  {#if open}
    <span class="sel-pop" role="listbox" aria-label={label} use:fitViewport in:popIn out:popOut>
      {#each options as o, i (o.value)}
        <button
          type="button"
          role="option"
          aria-selected={o.value === value}
          class="sel-opt"
          class:active={i === active}
          onmouseenter={() => (active = i)}
          onclick={() => pick(o.value)}
        >
          <span>{o.label}</span>
          {#if o.value === value}<Icon name="check" size={16} />{/if}
        </button>
      {/each}
    </span>
  {/if}
</span>
