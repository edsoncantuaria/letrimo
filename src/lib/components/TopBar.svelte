<script lang="ts">
  import { post } from '$lib/api';
  import { search } from '$lib/ui.svelte';
  import Brand from './Brand.svelte';
  import Menu from './Menu.svelte';

  const SECTIONS = [
    ['pauta', 'Pauta'],
    ['cabine', 'Cabine'],
    ['saida', 'Saída'],
  ] as const;

  let { current, name }: { current: string; name: string } = $props();

  async function leave(): Promise<void> {
    await post('/auth/sair');
    window.location.assign('/');
  }
</script>

<a class="skip" href="#main">Pular para o conteúdo</a>
<header class="topbar">
  <Brand />
  <nav class="topnav" aria-label="Seções">
    {#each SECTIONS as [path, label] (path)}
      <a href="/{path}" aria-current={current === path ? 'page' : undefined}>{label}</a>
    {/each}
  </nav>
  {#if search.placeholder}
    <label class="search">
      <span class="sr">Buscar</span>
      <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
      <input
        type="text"
        inputmode="search"
        bind:value={search.q}
        placeholder={search.placeholder}
        autocomplete="off"
      />
    </label>
  {/if}
  <Menu
    icon="user"
    label="Minha conta, {name}"
    items={[
      { label: 'Plano e cobrança', href: '/planos' },
      { sep: true, label: '' },
      { label: 'Sair', onselect: leave },
    ]}
  />
</header>
