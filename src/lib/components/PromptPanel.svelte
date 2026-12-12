<script lang="ts">
  import { put } from '$lib/api';
  import { PROMPT_VERSION } from '$lib/shared/prompt-version';
  import { toast } from '$lib/ui.svelte';
  import Info from './Info.svelte';
  import SelectBox from './SelectBox.svelte';

  let {
    tone,
    usedSources,
    maxSources,
    onerror,
  }: { tone: string; usedSources: number; maxSources: number; onerror: (message: string) => void } =
    $props();
  let current = $derived(tone);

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
    <h2 id="a-h">Como o roteiro é escrito</h2>
    <Info id="i-prompt-p"
      >O prompt é versionado: cada roteiro guarda a versão que o escreveu. Citar a fonte e marcar
      lacunas não podem ser desligados.</Info
    >
  </div>
  <section class="grp grp-fixed" aria-labelledby="g-fix">
    <h3 id="g-fix">
      <svg viewBox="0 0 24 24" aria-hidden="true"
        ><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg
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
  <section class="grp grp-edit" aria-labelledby="g-ed">
    <h3 id="g-ed">
      <svg viewBox="0 0 24 24" aria-hidden="true"
        ><path d="M4 20h4L19 9a2.1 2.1 0 0 0-4-4L4 16z" /></svg
      >Você ajusta
    </h3>
    <div class="field">
      <label for="tom">Tom da locução</label>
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
  </section>
  <div class="quota">
    <span class="label">Fontes no seu plano</span>
    <div class="bar" role="img" aria-label="{usedSources} de {maxSources} fontes usadas">
      <i style="transform:scaleX({Math.min(1, usedSources / maxSources)})"></i>
    </div>
    <p class="muted" style="font-size:var(--fs-sm);margin-top:var(--s2)">
      {usedSources} de {maxSources} usadas. <a href="/planos">Ver planos</a>
    </p>
  </div>
</aside>
