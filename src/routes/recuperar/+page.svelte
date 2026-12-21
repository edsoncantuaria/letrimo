<script lang="ts">
  import { ApiError, post } from '$lib/api';
  import AuthShell from '$lib/components/AuthShell.svelte';
  import Field from '$lib/components/Field.svelte';
  import { type Errors, validate } from '$lib/forms';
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
      failure =
        error instanceof ApiError ? error.message : 'Não foi possível enviar o e-mail agora.';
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
    if (await request()) toast('Link enviado de novo.');
  }
</script>

<svelte:head><title>Recuperar senha — Letrimo</title></svelte:head>

<AuthShell
  lines={['Acontece.', 'Hora de refazer a senha.', 'Link de uso único.']}
  note="O link chega por e-mail, vale por 30 minutos e só funciona uma vez."
>
  <h1>{sent ? 'Confira seu e-mail' : 'Recuperar senha'}</h1>
  {#if sent}
    <div role="status">
      <p class="lead">
        Se <b>{email.trim()}</b> tiver conta, o link chega em instantes. Vale por 30 minutos e funciona
        uma vez.
      </p>
      {#if failure}<div class="notice notice-bad banner" role="alert">
          <div><strong>{failure}</strong></div>
        </div>{/if}
      <button class="btn" style="width:100%" onclick={again} class:is-loading={busy}
        ><span class="btn-label">Enviar de novo</span></button
      >
    </div>
  {:else}
    <p class="lead">Digite o e-mail da conta para receber um link e criar uma senha nova.</p>
    {#if failure}
      <div class="notice notice-bad banner" role="alert">
        <div>
          <strong>Não foi possível enviar o e-mail agora.</strong><span class="muted"
            >{failure} Nada foi alterado.</span
          >
        </div>
      </div>
    {/if}
    <form onsubmit={submit} novalidate>
      <Field
        id="email"
        label="E-mail"
        type="email"
        autocomplete="email"
        inputmode="email"
        bind:value={email}
        error={errors.email}
      />
      <button class="btn btn-primary" type="submit" class:is-loading={busy}
        ><span class="btn-label">Enviar link</span></button
      >
    </form>
  {/if}
  <p class="alt"><a href="/entrar">Voltar para entrar</a></p>
</AuthShell>
