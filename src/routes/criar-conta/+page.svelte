<script lang="ts">
  import { goto } from '$app/navigation';
  import { ApiError, post } from '$lib/api';
  import AuthShell from '$lib/components/AuthShell.svelte';
  import Field from '$lib/components/Field.svelte';
  import PasswordField from '$lib/components/PasswordField.svelte';
  import { type Errors, validate } from '$lib/forms';
  import { t } from '$lib/i18n';
  import { registerInput } from '$lib/shared/validators';

  let nome = $state('');
  let email = $state('');
  let senha = $state('');
  let termos = $state(false);
  let errors = $state<Errors>({});
  let failure = $state('');
  let busy = $state(false);

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    failure = '';
    const parsed = validate(registerInput, { nome, email, senha, termos });
    errors = 'errors' in parsed ? parsed.errors : {};
    if ('errors' in parsed)
      return document
        .getElementById(['nome', 'email', 'senha', 'termos'].find((id) => errors[id]) ?? 'nome')
        ?.focus();
    busy = true;
    try {
      await post('/auth/registrar', parsed.data);
      await goto('/pauta');
    } catch (error) {
      if (error instanceof ApiError && error.code === 'email_em_uso')
        errors = { email: error.message };
      else failure = error instanceof ApiError ? error.message : t('signup.failed');
    } finally {
      busy = false;
    }
  }
</script>

<svelte:head><title>{t('auth.signUp')} — Letrimo</title></svelte:head>

<AuthShell note={t('signup.note')}>
  <h1>{t('auth.signUp')}</h1>
  <p class="lead">{t('signup.lead')}</p>
  {#if failure}<div class="notice notice-bad banner" role="alert">
      <div><strong>{failure}</strong></div>
    </div>{/if}
  <form onsubmit={submit} novalidate>
    <Field
      id="nome"
      label={t('signup.name')}
      autocomplete="name"
      bind:value={nome}
      error={errors.nome}
    />
    <Field
      id="email"
      label={t('auth.email')}
      type="email"
      autocomplete="email"
      inputmode="email"
      bind:value={email}
      error={errors.email}
    />
    <PasswordField bind:value={senha} error={errors.senha} showStrength />
    <label class="check">
      <input type="checkbox" id="termos" bind:checked={termos} aria-describedby="termos-err" />
      <span
        >{t('signup.acceptPre')}
        <a href="/termos" target="_blank" rel="noopener">{t('signup.acceptTerms')}</a>
        {t('signup.acceptAnd')}
        <a href="/privacidade" target="_blank" rel="noopener">{t('signup.acceptPrivacy')}</a>.</span
      >
    </label>
    <span
      class="err"
      id="termos-err"
      style="margin-bottom:var(--s2);display:{errors.termos ? 'block' : 'none'}"
      role={errors.termos ? 'alert' : undefined}>{errors.termos}</span
    >
    <button class="btn btn-primary" type="submit" class:is-loading={busy}
      ><span class="btn-label">{t('auth.signUp')}</span></button
    >
  </form>
  <p class="alt">{t('signup.haveAccount')} <a href="/entrar">{t('auth.signIn')}</a></p>
</AuthShell>
