<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { ApiError, post } from '$lib/api';
  import AuthShell from '$lib/components/AuthShell.svelte';
  import PasswordField from '$lib/components/PasswordField.svelte';
  import { type Errors, validate } from '$lib/forms';
  import { t } from '$lib/i18n';
  import { resetInput } from '$lib/shared/validators';

  let senha = $state('');
  let senha2 = $state('');
  let errors = $state<Errors>({});
  let invalid = $state(false);
  let busy = $state(false);
  const token = $derived(page.url.searchParams.get('token') ?? '');

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    const parsed = validate(resetInput, { token: token || 'x'.repeat(20), senha });
    errors = 'errors' in parsed ? { senha: parsed.errors.senha ?? '' } : {};
    if (senha !== senha2) errors = { ...errors, senha2: t('valid.passwordMatch') };
    if (Object.values(errors).some(Boolean))
      return document.getElementById(errors.senha ? 'senha' : 'senha2')?.focus();
    busy = true;
    try {
      await post('/auth/redefinir', { token, senha });
      await goto('/entrar?senha=ok');
    } catch (error) {
      invalid = error instanceof ApiError && error.code === 'token_invalido';
      if (!invalid)
        errors = { senha: error instanceof ApiError ? error.message : t('reset.failed') };
    } finally {
      busy = false;
    }
  }
</script>

<svelte:head><title>{t('auth.newPassword')} — Letrimo</title></svelte:head>

<AuthShell note={t('reset.note')}>
  <h1>{t('auth.newPassword')}</h1>
  {#if invalid || !token}
    <div class="notice notice-bad banner" role="alert">
      <div>
        <strong>{t('reset.expired')}</strong><span class="muted">{t('reset.expiredText')}</span>
      </div>
    </div>
    <a class="btn btn-primary" style="width:100%" href="/recuperar">{t('reset.requestNew')}</a>
  {:else}
    <p class="lead">{t('reset.lead')}</p>
    <form onsubmit={submit} novalidate>
      <PasswordField
        label={t('auth.newPassword')}
        bind:value={senha}
        error={errors.senha}
        showStrength
      />
      <PasswordField
        id="senha2"
        label={t('auth.repeatPassword')}
        bind:value={senha2}
        error={errors.senha2}
      />
      <button class="btn btn-primary" type="submit" class:is-loading={busy}
        ><span class="btn-label">{t('reset.save')}</span></button
      >
    </form>
  {/if}
</AuthShell>
