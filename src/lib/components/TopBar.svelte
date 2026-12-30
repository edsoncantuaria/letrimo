<script lang="ts">
  import { post, del, errorMessage } from '$lib/api';
  import { LOCALES, LOCALE_CODES, chooseLang, lang, t } from '$lib/i18n';
  import { confirmar, search, toastError } from '$lib/ui.svelte';
  import Brand from './Brand.svelte';
  import Icon from './Icon.svelte';
  import Menu from './Menu.svelte';

  const SECTIONS = [
    ['pauta', 'nav.pauta', 'file-text'],
    ['cabine', 'nav.cabine', 'monitor'],
    ['saida', 'nav.saida', 'send'],
  ] as const;

  let { current, name }: { current: string; name: string } = $props();

  async function leave(): Promise<void> {
    await post('/auth/sair');
    window.location.assign('/');
  }

  async function apagar(): Promise<void> {
    const ok = await confirmar({
      titulo: t('account.deleteTitle'),
      texto: t('account.deleteText'),
      acao: t('account.delete'),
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

<a class="skip" href="#main">{t('nav.skip')}</a>
<header class="topbar">
  <Brand />
  <nav class="topnav" aria-label={t('nav.sections')}>
    {#each SECTIONS as [path, label, icon] (path)}
      <a href="/{path}" aria-current={current === path ? 'page' : undefined}>
        <Icon name={icon} size={16} />
        <span>{t(label)}</span>
      </a>
    {/each}
  </nav>
  {#if search.placeholder}
    <label class="search">
      <span class="sr">{t('nav.search')}</span>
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
    label={t('account.menu', { name })}
    items={[
      { label: t('nav.billing'), href: '/planos' },
      { sep: true, label: '' },
      { label: t('lang.label'), heading: true },
      ...LOCALES.map((locale) => ({
        label: LOCALE_CODES[locale],
        checked: locale === lang(),
        onselect: () => chooseLang(locale),
      })),
      { sep: true, label: '' },
      { label: t('account.delete'), icon: 'trash-2', danger: true, onselect: apagar },
      { label: t('account.signOut'), icon: 'log-out', onselect: leave },
    ]}
  />
</header>
