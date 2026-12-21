<script lang="ts">
  import { Newspaper, ScrollText, Search, Send } from '@lucide/svelte';
  import { post, del, errorMessage } from '$lib/api';
  import { confirmar, search, toast } from '$lib/ui.svelte';
  import Brand from './Brand.svelte';
  import Menu from './Menu.svelte';

  const SECTIONS = [
    ['pauta', 'Pauta', Newspaper],
    ['cabine', 'Cabine', ScrollText],
    ['saida', 'Saída', Send],
  ] as const;

  let { current, name }: { current: string; name: string } = $props();

  async function leave(): Promise<void> {
    await post('/auth/sair');
    window.location.assign('/');
  }

  async function apagar(): Promise<void> {
    const ok = await confirmar({
      titulo: 'Excluir a conta?',
      texto:
        'Fontes, notícias, roteiros, histórico de envio e recibos somem para sempre. A sessão atual é encerrada.',
      acao: 'Excluir conta',
      perigo: true,
    });
    if (!ok) return;
    try {
      await del('/conta');
      window.location.assign('/');
    } catch (error) {
      toast(errorMessage(error));
    }
  }
</script>

<a class="skip" href="#main">Pular para o conteúdo</a>
<header class="topbar">
  <Brand />
  <nav class="topnav" aria-label="Seções">
    {#each SECTIONS as [path, label, Icon] (path)}
      <a href="/{path}" aria-current={current === path ? 'page' : undefined}>
        <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
        <span>{label}</span>
      </a>
    {/each}
  </nav>
  {#if search.placeholder}
    <label class="search">
      <span class="sr">Buscar</span>
      <Search size={18} strokeWidth={1.8} aria-hidden="true" />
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
    label="Conta, {name}"
    items={[
      { label: 'Plano e cobrança', href: '/planos' },
      { sep: true, label: '' },
      { label: 'Excluir conta', danger: true, onselect: apagar },
      { label: 'Sair', onselect: leave },
    ]}
  />
</header>
