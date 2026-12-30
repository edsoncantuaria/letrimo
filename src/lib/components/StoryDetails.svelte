<script lang="ts">
  import { t } from '$lib/i18n';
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
          {t('details.summary')}
          <Info id="i-resumo">{t('details.summaryInfo')}</Info>
        </dt>
        <dd>{script.resumo}</dd>
      </div>
      {#if !reviewing}
        <div>
          <dt>
            {t('details.gaps')}
            <Info id="i-lacunas">{t('details.gapsInfo')}</Info>
          </dt>
          <dd>
            <ul class="list">
              {#each script.lacunas as gap (gap)}<li>
                  <span class="gap">{t('details.notStated')}</span> · {gap}
                </li>{:else}<li class="muted">{t('details.noGaps')}</li>{/each}
            </ul>
          </dd>
        </div>
      {/if}
      <div>
        <dt>{t('details.source')}</dt>
        <dd>{story.fonteNome}</dd>
      </div>
      <div>
        <dt>Hashtags</dt>
        <dd class="tags">
          {#each script.hashtags as tag (tag)}<span class="chip">{tag}</span>{:else}<span
              class="muted">{t('details.none')}</span
            >{/each}
        </dd>
      </div>
    </dl>
  </div>
{/if}
