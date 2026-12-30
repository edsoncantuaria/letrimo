<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { ApiError, post } from '$lib/api';
  import AuthShell from '$lib/components/AuthShell.svelte';
  import Field from '$lib/components/Field.svelte';
  import PasswordField from '$lib/components/PasswordField.svelte';
  import { type Errors, safeNext, validate } from '$lib/forms';
  import { t } from '$lib/i18n';
  import { loginInput } from '$lib/shared/validators';

  let email = $state('');
  let senha = $state('');
  let errors = $state<Errors>({});
  let banner = $state<{ title: string; text: string } | null>(null);
  let busy = $state(false);
  const reset = $derived(page.url.searchParams.get('senha') === 'ok');

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    banner = null;
    const parsed = validate(loginInput, { email, senha });
    errors = 'errors' in parsed ? parsed.errors : {};
    if ('errors' in parsed)
      return document.getElementById(errors.email ? 'email' : 'senha')?.focus();
    busy = true;
    try {
      await post('/auth/entrar', parsed.data);
      await goto(safeNext(page.url.searchParams.get('voltar'), '/cabine'));
    } catch (error) {
      const blocked = error instanceof ApiError && error.code === 'muitas_tentativas';
      banner = blocked
        ? { title: t('login.blocked'), text: t('login.blockedText') }
        : { title: t('login.wrong'), text: t('login.wrongText') };
    } finally {
      busy = false;
    }
  }
</script>

<svelte:head><title>{t('auth.signIn')} — Letrimo</title></svelte:head>

<AuthShell note={t('login.note')}>
  <h1>{t('auth.signIn')}</h1>
  <p class="lead">{t('login.lead')}</p>
  {#if reset}
    <div class="notice banner" role="status">
      <div>
        <strong>{t('login.updated')}</strong><span class="muted">{t('login.updatedText')}</span>
      </div>
    </div>
  {/if}
  {#if banner}
    <div class="notice notice-bad banner" role="alert">
      <div><strong>{banner.title}</strong><span class="muted">{banner.text}</span></div>
    </div>
  {/if}
  <form onsubmit={submit} novalidate>
    <Field
      id="email"
      label={t('auth.email')}
      type="email"
      autocomplete="email"
      inputmode="email"
      bind:value={email}
      error={errors.email}
    />
    <PasswordField
      label={t('auth.password')}
      autocomplete="current-password"
      bind:value={senha}
      error={errors.senha}
    />
    <div class="row-links"><span></span><a href="/recuperar">{t('login.recover')}</a></div>
    <button class="btn btn-primary" type="submit" class:is-loading={busy}
      ><span class="btn-label">{t('auth.signIn')}</span></button
    >
  </form>
  <p class="alt">{t('login.noAccount')} <a href="/criar-conta">{t('auth.signUp')}</a></p>
</AuthShell>
