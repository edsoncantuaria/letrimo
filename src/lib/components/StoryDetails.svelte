<script lang="ts">
  import type { StoryDto } from '$server/services/stories';
  import Info from './Info.svelte';

  let { story }: { story: StoryDto } = $props();
  const script = $derived(story.roteiro);
  const reviewing = $derived(story.status === 'revisao' || story.status === 'rascunho');
</script>

{#if script}
  <div class="detail">
    <dl>
      <div>
        <dt>
          Resumo <Info id="i-resumo"
            >Gerado a partir do texto da fonte e pode errar. Compare com a matéria antes de aprovar.</Info
          >
        </dt>
        <dd>{script.resumo}</dd>
      </div>
      {#if !reviewing}
        <div>
          <dt>
            Lacunas <Info id="i-lacunas"
              >Quando o texto da fonte não sustenta uma informação, o roteiro escreve “não
              informado” em vez de inventar.</Info
            >
          </dt>
          <dd>
            <ul class="list">
              {#each script.lacunas as gap (gap)}<li>
                  <span class="gap">não informado</span> · {gap}
                </li>{:else}<li class="muted">
                  Nenhuma. Todas as afirmações têm base no texto da fonte.
                </li>{/each}
            </ul>
          </dd>
        </div>
      {/if}
      <div>
        <dt>Fonte citada no roteiro</dt>
        <dd>{story.fonteNome}</dd>
      </div>
      <div>
        <dt>Hashtags</dt>
        <dd class="tags">
          {#each script.hashtags as tag (tag)}<span class="chip">{tag}</span>{:else}<span
              class="muted">Nenhuma</span
            >{/each}
        </dd>
      </div>
    </dl>
  </div>
{/if}
