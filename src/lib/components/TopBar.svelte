<script lang="ts">
  import { post, del, errorMessage } from '$lib/api';
  import { confirmar, search, toastError } from '$lib/ui.svelte';
  import Brand from './Brand.svelte';
  import Icon from './Icon.svelte';
  import Menu from './Menu.svelte';

  const SECTIONS = [
    ['pauta', 'Pauta', 'file-text'],
    ['cabine', 'Cabine', 'monitor'],
    ['saida', 'Saída', 'send'],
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
      toastError(errorMessage(error));
    }
  }
</script>

<a class="skip" href="#main">Pular para o conteúdo</a>
<header class="topbar">
  <Brand />
  <nav class="topnav" aria-label="Seções">
    {#each SECTIONS as [path, label, icon] (path)}
      <a href="/{path}" aria-current={current === path ? 'page' : undefined}>
        <Icon name={icon} size={16} />
        <span>{label}</span>
      </a>
    {/each}
  </nav>
  {#if search.placeholder}
    <label class="search">
      <span class="sr">Buscar</span>
      <Icon name="search" />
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
      { label: 'Excluir conta', icon: 'trash-2', danger: true, onselect: apagar },
      { label: 'Sair', icon: 'log-out', onselect: leave },
    ]}
  />
</header>
