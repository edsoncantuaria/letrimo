<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { ApiError, post } from '$lib/api';
  import AuthShell from '$lib/components/AuthShell.svelte';
  import PasswordField from '$lib/components/PasswordField.svelte';
  import { type Errors, validate } from '$lib/forms';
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
    if (senha !== senha2) errors = { ...errors, senha2: 'As senhas não são iguais.' };
    if (Object.values(errors).some(Boolean))
      return document.getElementById(errors.senha ? 'senha' : 'senha2')?.focus();
    busy = true;
    try {
      await post('/auth/redefinir', { token, senha });
      await goto('/entrar?senha=ok');
    } catch (error) {
      invalid = error instanceof ApiError && error.code === 'token_invalido';
      if (!invalid)
        errors = { senha: error instanceof ApiError ? error.message : 'Não foi possível salvar.' };
    } finally {
      busy = false;
    }
  }
</script>

<svelte:head><title>Nova senha — Letrimo</title></svelte:head>

<AuthShell
  lines={['Quase lá.', 'Escolha uma senha nova.', 'E volte para a cabine.']}
  note="Depois de salvar, o link usado deixa de funcionar."
>
  <h1>Nova senha</h1>
  {#if invalid || !token}
    <div class="notice notice-bad banner" role="alert">
      <div>
        <strong>Este link expirou ou já foi usado.</strong><span class="muted"
          >Peça um novo link para criar a senha.</span
        >
      </div>
    </div>
    <a class="btn btn-primary" style="width:100%" href="/recuperar">Pedir novo link</a>
  {:else}
    <p class="lead">Escolha uma senha que você não usa em outros lugares.</p>
    <form onsubmit={submit} novalidate>
      <PasswordField label="Senha nova" bind:value={senha} error={errors.senha} showStrength />
      <PasswordField id="senha2" label="Repita a senha" bind:value={senha2} error={errors.senha2} />
      <button class="btn btn-primary" type="submit" class:is-loading={busy}
        ><span class="btn-label">Salvar senha</span></button
      >
    </form>
  {/if}
</AuthShell>
