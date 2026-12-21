<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { ApiError, post } from '$lib/api';
  import AuthShell from '$lib/components/AuthShell.svelte';
  import Field from '$lib/components/Field.svelte';
  import PasswordField from '$lib/components/PasswordField.svelte';
  import { type Errors, safeNext, validate } from '$lib/forms';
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
        ? { title: 'Muitas tentativas.', text: 'Espere alguns minutos ou recupere a senha.' }
        : { title: 'E-mail ou senha incorretos.', text: 'Confira os dados ou recupere a senha.' };
    } finally {
      busy = false;
    }
  }
</script>

<svelte:head><title>Entrar — Letrimo</title></svelte:head>

<AuthShell
  lines={['A pauta já está na fila.', 'Abra a cabine.', 'Leia antes de ir ao ar.']}
  note="Cada roteiro cita a fonte e passa por revisão humana antes de publicar."
>
  <h1>Entrar</h1>
  <p class="lead">Volte para a sua fila de roteiros.</p>
  {#if reset}
    <div class="notice banner" role="status">
      <div>
        <strong>Senha atualizada.</strong><span class="muted">Entre com a senha nova.</span>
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
      label="E-mail"
      type="email"
      autocomplete="email"
      inputmode="email"
      bind:value={email}
      error={errors.email}
    />
    <PasswordField
      label="Senha"
      autocomplete="current-password"
      bind:value={senha}
      error={errors.senha}
    />
    <div class="row-links"><span></span><a href="/recuperar">Recuperar senha</a></div>
    <button class="btn btn-primary" type="submit" class:is-loading={busy}
      ><span class="btn-label">Entrar</span></button
    >
  </form>
  <p class="alt">Ainda não tem conta? <a href="/criar-conta">Criar conta</a></p>
</AuthShell>
