<script lang="ts">
  import { put } from '$lib/api';
  import { PROMPT_VERSION } from '$lib/shared/prompt-version';
  import { toast } from '$lib/ui.svelte';
  import Dialog from './Dialog.svelte';
  import SelectBox from './SelectBox.svelte';

  let {
    tone,
    usedSources,
    maxSources,
    onerror,
  }: { tone: string; usedSources: number; maxSources: number; onerror: (message: string) => void } =
    $props();
  let current = $derived(tone);
  let rulesOpen = $state(false);
  const nearLimit = $derived(
    maxSources > 0 && (usedSources / maxSources >= 0.75 || maxSources - usedSources <= 1),
  );
  const atLimit = $derived(maxSources > 0 && usedSources >= maxSources);

  async function save(): Promise<void> {
    try {
      await put('/config', { tom: current });
      toast('Tom salvo para os próximos roteiros.');
    } catch (error) {
      onerror(error instanceof Error ? error.message : 'Não foi possível salvar o tom.');
    }
  }
</script>

<aside class="panel panel-pad" aria-labelledby="a-h">
  <div class="aside-h">
    <h2 id="a-h">Tom da locução</h2>
    <button
      type="button"
      class="info"
      aria-label="Como o roteiro é escrito"
      aria-haspopup="dialog"
      aria-expanded={rulesOpen}
      onclick={() => (rulesOpen = true)}
    >
      <span aria-hidden="true">i</span>
    </button>
  </div>
  <div class="field tone-field">
    <label for="tom" class="sr">Tom da locução</label>
    <SelectBox
      id="tom"
      label="Tom da locução"
      bind:value={current}
      onchange={save}
      options={[
        { value: 'neutro', label: 'Neutro, de telejornal' },
        { value: 'direto', label: 'Direto, para Shorts' },
        { value: 'leve', label: 'Leve, para redes sociais' },
      ]}
    />
    <span class="hint">Vale para os próximos roteiros. Os já escritos não mudam.</span>
  </div>
  {#if nearLimit}
    <a class="quota-badge" class:at-limit={atLimit} href="/planos">
      <span class="pill {atLimit ? 'pill-bad' : 'pill-wait'} num">
        {usedSources} de {maxSources} fontes no plano
      </span>
      <span class="qb-go">Ver planos</span>
    </a>
  {/if}
</aside>

<Dialog bind:open={rulesOpen} titleId="rules-drawer-title" drawer>
  <div class="modal-in">
    <div class="drawer-head">
      <h2 id="rules-drawer-title">Como o roteiro é escrito</h2>
      <button
        type="button"
        class="icon-btn"
        aria-label="Fechar regras do roteiro"
        onclick={() => (rulesOpen = false)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6l-12 12" /></svg>
      </button>
    </div>
    <p class="drawer-note">
      O prompt é versionado: cada roteiro guarda a versão que o escreveu. Citar a fonte e marcar
      lacunas permanecem ativos em todos os roteiros.
    </p>
    <section class="grp grp-fixed" aria-labelledby="g-fix">
      <h3 id="g-fix">
        <svg viewBox="0 0 24 24" aria-hidden="true"
          ><rect x="5" y="11" width="14" height="9" rx="2" /><path
            d="M8 11V8a4 4 0 0 1 8 0v3"
          /></svg
        >Fixo no sistema
      </h3>
      <dl class="spec">
        <div>
          <dt>Duração</dt>
          <dd>até 30 s</dd>
        </div>
        <div>
          <dt>Idioma</dt>
          <dd>Português (Brasil)</dd>
        </div>
        <div>
          <dt>Fonte no roteiro</dt>
          <dd>sempre citada</dd>
        </div>
        <div>
          <dt>Quando falta dado</dt>
          <dd>“não informado”</dd>
        </div>
        <div>
          <dt>Revisão humana</dt>
          <dd>obrigatória</dd>
        </div>
        <div>
          <dt>Versão do prompt</dt>
          <dd>{PROMPT_VERSION}</dd>
        </div>
      </dl>
    </section>
    <div class="modal-actions" style="margin-top:var(--s5)">
      <button class="btn" type="button" onclick={() => (rulesOpen = false)}>Fechar</button>
    </div>
  </div>
</Dialog>
