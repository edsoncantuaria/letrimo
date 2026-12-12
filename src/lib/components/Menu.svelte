<script lang="ts">
  import { tick } from 'svelte';

  export interface MenuItem {
    label: string;
    onselect?: () => void;
    href?: string;
    danger?: boolean;
    sep?: boolean;
    class?: string;
  }

  let {
    items,
    label = 'Mais ações',
    icon = 'dots',
    up = false,
  }: { items: MenuItem[]; label?: string; icon?: 'dots' | 'user'; up?: boolean } = $props();
  let open = $state(false);
  let wrap: HTMLDivElement | undefined = $state();
  let trigger: HTMLButtonElement | undefined = $state();

  async function toggle(): Promise<void> {
    open = !open;
    if (open) {
      await tick();
      wrap?.querySelector<HTMLElement>('[role=menuitem]')?.focus();
    }
  }

  function close(returnFocus = false): void {
    open = false;
    if (returnFocus) trigger?.focus();
  }

  function choose(item: MenuItem): void {
    close();
    item.onselect?.();
  }
</script>

<svelte:window
  onclick={(e) => open && !wrap?.contains(e.target as Node) && close()}
  onkeydown={(e) => open && e.key === 'Escape' && close(true)}
/>

<div class="menu-wrap" bind:this={wrap}>
  <button
    type="button"
    class="icon-btn"
    bind:this={trigger}
    aria-haspopup="menu"
    aria-expanded={open}
    aria-label={label}
    onclick={toggle}
  >
    {#if icon === 'user'}
      <svg viewBox="0 0 24 24"
        ><circle cx="12" cy="8.5" r="3.6" /><path
          d="M5 20c.8-3.6 3.6-5.4 7-5.4s6.2 1.8 7 5.4"
        /></svg
      >
    {:else}
      <svg viewBox="0 0 24 24"
        ><circle cx="5" cy="12" r="1.2" /><circle cx="12" cy="12" r="1.2" /><circle
          cx="19"
          cy="12"
          r="1.2"
        /></svg
      >
    {/if}
  </button>
  {#if open}
    <div class="menu" class:up role="menu">
      {#each items as item, i (i)}
        {#if item.sep}
          <hr />
        {:else if item.href}
          <a role="menuitem" href={item.href} class={item.class} onclick={() => close()}
            >{item.label}</a
          >
        {:else}
          <button
            role="menuitem"
            type="button"
            class="{item.danger ? 'danger' : ''} {item.class ?? ''}"
            onclick={() => choose(item)}>{item.label}</button
          >
        {/if}
      {/each}
    </div>
  {/if}
</div>
