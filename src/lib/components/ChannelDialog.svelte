<script lang="ts">
  import { ApiError, put } from '$lib/api';
  import { channelInput } from '$lib/shared/validators';
  import type { ChannelDto } from '$server/services/channel';
  import Dialog from './Dialog.svelte';

  let {
    open = $bindable(false),
    onconnected,
  }: { open: boolean; onconnected: (channel: ChannelDto) => void } = $props();
  let handle = $state('');
  let error = $state('');
  let busy = $state(false);

  $effect(() => {
    if (open) {
      handle = '';
      error = '';
    }
  });

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    const parsed = channelInput.safeParse({ canal: handle });
    if (!parsed.success) {
      error = parsed.error.issues[0]?.message ?? 'Canal inválido.';
      return document.getElementById('canal-in')?.focus();
    }
    busy = true;
    error = '';
    try {
      onconnected(await put<ChannelDto>('/canal', parsed.data));
      open = false;
    } catch (failure) {
      error = failure instanceof ApiError ? failure.message : 'Não foi possível conectar o canal.';
    } finally {
      busy = false;
    }
  }
</script>

<Dialog bind:open titleId="mc-t">
  <form class="modal-in" onsubmit={submit} novalidate>
    <h2 id="mc-t">Conectar canal do Telegram</h2>
    <p>
      Adicione o bot do Letrimo como administrador do canal, com permissão de publicar, e informe o
      @ do canal.
    </p>
    <div class="field" class:has-err={!!error}>
      <label for="canal-in">Canal</label>
      <input
        class="input"
        id="canal-in"
        bind:value={handle}
        autocomplete="off"
        placeholder="@meu_canal"
        aria-invalid={error ? 'true' : undefined}
      />
      <span class="err" role={error ? 'alert' : undefined}>{error}</span>
    </div>
    <div class="modal-actions">
      <button type="button" class="btn" onclick={() => (open = false)}>Cancelar</button>
      <button type="submit" class="btn btn-primary" class:is-loading={busy}
        ><span class="btn-label">Conectar canal</span></button
      >
    </div>
  </form>
</Dialog>
