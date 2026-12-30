<script lang="ts">
  import { tick } from 'svelte';
  import { fitViewport, popIn, popOut } from '$lib/motion';
  import { t } from '$lib/i18n';
  import Icon, { type IconName } from './Icon.svelte';

  export interface MenuItem {
    label: string;
    onselect?: () => void;
    href?: string;
    danger?: boolean;
    sep?: boolean;
    class?: string;
    icon?: IconName;
    /** Título de um grupo de opções (não é clicável). */
    heading?: boolean;
    /** Opção de um grupo de escolha única. */
    checked?: boolean;
  }

  let {
    items,
    label = t('menu.more'),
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
      wrap?.querySelector<HTMLElement>('[role^=menuitem]')?.focus();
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
    <Icon name={icon === 'user' ? 'user' : 'more-horizontal'} />
  </button>
  {#if open}
    <div class="menu" class:up role="menu" use:fitViewport in:popIn out:popOut>
      {#each items as item, i (i)}
        {#if item.sep}
          <hr />
        {:else if item.heading}
          <div class="menu-heading" role="presentation">{item.label}</div>
        {:else if item.href}
          <a role="menuitem" href={item.href} class={item.class} onclick={() => close()}>
            {#if item.icon}<Icon name={item.icon} size={16} />{/if}{item.label}</a
          >
        {:else}
          <button
            role={item.checked === undefined ? 'menuitem' : 'menuitemradio'}
            aria-checked={item.checked}
            type="button"
            class="{item.danger ? 'danger' : ''} {item.class ?? ''}"
            onclick={() => choose(item)}
          >
            {#if item.icon}<Icon name={item.icon} size={16} />{/if}{item.label}
            {#if item.checked}<Icon name="check" size={16} />{/if}</button
          >
        {/if}
      {/each}
    </div>
  {/if}
</div>
