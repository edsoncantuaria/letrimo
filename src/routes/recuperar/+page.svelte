<script lang="ts">
  import { ApiError, post } from '$lib/api';
  import AuthShell from '$lib/components/AuthShell.svelte';
  import Field from '$lib/components/Field.svelte';
  import { type Errors, validate } from '$lib/forms';
  import { t } from '$lib/i18n';
  import { forgotInput } from '$lib/shared/validators';
  import { toast } from '$lib/ui.svelte';

  let email = $state('');
  let errors = $state<Errors>({});
  let failure = $state('');
  let sent = $state(false);
  let busy = $state(false);

  async function request(): Promise<boolean> {
    failure = '';
    busy = true;
    try {
      await post('/auth/esqueci', { email });
      return true;
    } catch (error) {
      failure = error instanceof ApiError ? error.message : t('forgot.failed');
      return false;
    } finally {
      busy = false;
    }
  }

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    const parsed = validate(forgotInput, { email });
    errors = 'errors' in parsed ? parsed.errors : {};
    if ('errors' in parsed) return document.getElementById('email')?.focus();
    sent = await request();
  }

  async function again(): Promise<void> {
    if (await request()) toast(t('forgot.resent'));
  }
</script>

<svelte:head><title>{t('forgot.pageTitle')} — Letrimo</title></svelte:head>

<AuthShell note={t('forgot.note')}>
  <h1>{sent ? t('forgot.sentTitle') : t('forgot.pageTitle')}</h1>
  {#if sent}
    <div role="status">
      <p class="lead">
        {t('forgot.sentPre')} <b>{email.trim()}</b>
        {t('forgot.sentPost')}
      </p>
      {#if failure}<div class="notice notice-bad banner" role="alert">
          <div><strong>{failure}</strong></div>
        </div>{/if}
      <button class="btn" style="width:100%" onclick={again} class:is-loading={busy}
        ><span class="btn-label">{t('forgot.again')}</span></button
      >
    </div>
  {:else}
    <p class="lead">{t('forgot.lead')}</p>
    {#if failure}
      <div class="notice notice-bad banner" role="alert">
        <div>
          <strong>{t('forgot.failed')}</strong><span class="muted"
            >{failure} {t('forgot.unchanged')}</span
          >
        </div>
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
      <button class="btn btn-primary" type="submit" class:is-loading={busy}
        ><span class="btn-label">{t('forgot.send')}</span></button
      >
    </form>
  {/if}
  <p class="alt"><a href="/entrar">{t('forgot.back')}</a></p>
</AuthShell>
