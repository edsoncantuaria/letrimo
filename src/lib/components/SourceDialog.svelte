<script lang="ts">
  import { ApiError, post } from '$lib/api';
  import { type Errors, validate } from '$lib/forms';
  import { everyLabel } from '$lib/format';
  import { t } from '$lib/i18n';
  import { FEED_INTERVALS, sourceInput } from '$lib/shared/validators';
  import type { SourceDto } from '$server/services/sources';
  import Dialog from './Dialog.svelte';
  import SelectBox from './SelectBox.svelte';

  let {
    open = $bindable(false),
    oncreated,
  }: {
    open: boolean;
    oncreated: (result: { fonte: SourceDto | null; novas: number; erro: string | null }) => void;
  } = $props();
  let nome = $state('');
  let url = $state('');
  let cadaMinutos = $state(60);
  let errors = $state<Errors>({});
  let failure = $state('');
  let busy = $state(false);

  $effect(() => {
    if (open) {
      nome = '';
      url = '';
      cadaMinutos = 60;
      errors = {};
      failure = '';
    }
  });

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    failure = '';
    const parsed = validate(sourceInput, { nome, url, cadaMinutos });
    errors = 'errors' in parsed ? parsed.errors : {};
    if ('errors' in parsed)
      return document.getElementById(errors.nome ? 'f-nome' : 'f-url')?.focus();
    busy = true;
    try {
      oncreated(await post('/fontes', parsed.data));
      open = false;
    } catch (error) {
      if (error instanceof ApiError && error.fields.url) errors = { url: error.fields.url };
      else failure = error instanceof ApiError ? error.message : t('sourceForm.failed');
    } finally {
      busy = false;
    }
  }
</script>

<Dialog bind:open titleId="mf-t">
  <form class="modal-in" onsubmit={submit} novalidate>
    <h2 id="mf-t">{t('pauta.add')}</h2>
    {#if failure}<div class="notice notice-bad" role="alert" style="margin-bottom:var(--s4)">
        <div><strong>{failure}</strong></div>
      </div>{/if}
    <div class="field" class:has-err={!!errors.nome}>
      <label for="f-nome">{t('sourceForm.name')}</label>
      <input
        class="input"
        id="f-nome"
        bind:value={nome}
        autocomplete="off"
        placeholder={t('sourceForm.placeholder')}
        aria-invalid={errors.nome ? 'true' : undefined}
      />
      <span class="err" role={errors.nome ? 'alert' : undefined}>{errors.nome}</span>
    </div>
    <div class="field" class:has-err={!!errors.url}>
      <label for="f-url">{t('sourceForm.url')}</label>
      <input
        class="input"
        id="f-url"
        bind:value={url}
        inputmode="url"
        autocomplete="off"
        placeholder="https://site.com/feed.xml"
        aria-invalid={errors.url ? 'true' : undefined}
      />
      <span class="err" role={errors.url ? 'alert' : undefined}>{errors.url}</span>
    </div>
    <div class="field">
      <label for="f-cada">{t('sourceForm.every')}</label>
      <SelectBox
        id="f-cada"
        label={t('sourceForm.every')}
        bind:value={cadaMinutos}
        options={FEED_INTERVALS.map((minutes) => ({ value: minutes, label: everyLabel(minutes) }))}
      />
    </div>
    <div class="modal-actions">
      <button type="button" class="btn" onclick={() => (open = false)}>{t('action.cancel')}</button>
      <button type="submit" class="btn btn-primary" class:is-loading={busy}
        ><span class="btn-label">{t('sourceForm.submit')}</span></button
      >
    </div>
  </form>
</Dialog>
