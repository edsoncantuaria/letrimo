<script lang="ts">
  import { intlLocale, t } from '$lib/i18n';
  import { stripMarks } from '$lib/shared/script';
  import type { ChannelDto } from '$server/services/channel';
  import type { OutputItem } from '$server/services/publishing';

  let {
    item,
    channel,
    hashtags,
  }: { item: OutputItem | undefined; channel: ChannelDto; hashtags: string } = $props();
  const tags = $derived(hashtags.split(/\s+/).filter((t) => /^#\S+$/.test(t)));
  const when = $derived(
    new Date(item?.enviadoEm ?? item?.agendadoPara ?? Date.now()).toLocaleTimeString(intlLocale(), {
      hour: '2-digit',
      minute: '2-digit',
    }),
  );
</script>

<div class="tg-wrap">
  {#if !item}
    <span class="muted">{t('channel.previewEmpty')}</span>
  {:else}
    {@const name = channel.canal.replace('@', '')}
    <div class="tg-chat">
      <div class="tg-top">
        <span class="tg-av" aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
        <span><b>{name}</b><span class="tg-sub">{t('channel.kind')}</span></span>
      </div>
      <div class="tg-msg">
        <b>{item.titulo}</b>
        <p>{item.frases.map(stripMarks).join(' ')}</p>
        {#if channel.hashtagsOn && tags.length}<p class="tg-links">
            {#each tags as tag (tag)}<span class="tg-tag">{tag}</span>{/each}
          </p>{/if}
        {#if channel.footerOn}<p class="tg-foot">
            Fonte: <span class="tg-tag">{item.fonteNome}</span>
          </p>{/if}
        {#if channel.linkPreview}
          <span class="tg-card"
            ><span class="tg-site">{new URL(item.link).host}</span><span class="tg-ct"
              >{item.titulo}</span
            ><span class="tg-cd">{item.resumo}</span></span
          >
        {/if}
        <span class="tg-time">{when}</span>
      </div>
    </div>
  {/if}
</div>
