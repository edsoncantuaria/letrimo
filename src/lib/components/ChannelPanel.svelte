<script lang="ts">
  import { errorMessage, patch, post, put } from '$lib/api';
  import { toast, toastError } from '$lib/ui.svelte';
  import type { ChannelDto } from '$server/services/channel';
  import type { OutputItem } from '$server/services/publishing';
  import Info from './Info.svelte';
  import Switch from './Switch.svelte';
  import TelegramPreview from './TelegramPreview.svelte';

  let {
    channel = $bindable<ChannelDto | null>(null),
    item,
    configured,
    onconnect,
    onhashtags,
  }: {
    channel: ChannelDto | null;
    item: OutputItem | undefined;
    configured: boolean;
    onconnect: () => void;
    onhashtags: (value: string) => void;
  } = $props();
  let tags = $derived(item?.hashtags.join(' ') ?? '');
  let testing = $state(false);
  const editable = $derived(!!item && item.status !== 'publicado');

  async function setPref(
    key: 'linkPreview' | 'hashtagsOn' | 'footerOn',
    value: boolean,
  ): Promise<void> {
    try {
      channel = await patch<ChannelDto>('/canal/preferencias', { [key]: value });
    } catch (error) {
      toastError(errorMessage(error));
    }
  }

  async function test(): Promise<void> {
    testing = true;
    try {
      await post('/canal/testar');
      toast(`Conexão com ${channel?.canal} funcionando.`);
    } catch (error) {
      toastError(errorMessage(error));
    } finally {
      testing = false;
    }
  }

  async function saveTags(): Promise<void> {
    if (!item || !editable || tags.trim() === item.hashtags.join(' ')) return;
    try {
      await put(`/noticias/${item.noticiaId}/hashtags`, { hashtags: tags });
      onhashtags(tags.trim());
      toast('Hashtags salvas para este roteiro.');
    } catch (error) {
      toastError(errorMessage(error));
    }
  }
</script>

<aside class="panel panel-pad" aria-labelledby="c-h">
  <div class="aside-h">
    <h2 id="c-h">Canal do Telegram</h2>
    <Info id="i-canal-p"
      >O Letrimo envia como o bot do canal. O bot precisa ser administrador com permissão de
      publicar.</Info
    >
  </div>
  {#if !configured}
    <div class="notice notice-bad" role="alert">
      <div>
        <strong>Bot do Telegram não configurado.</strong><span class="muted"
          >Defina TELEGRAM_BOT_TOKEN no ambiente do servidor.</span
        >
      </div>
    </div>
  {:else if !channel}
    <p class="muted" style="margin-bottom:var(--s4)">
      Nenhum canal conectado. Conecte o canal onde os roteiros aprovados serão publicados.
    </p>
    <button class="btn btn-primary" type="button" onclick={onconnect}>Conectar canal</button>
  {:else}
    <div class="chan">
      <div class="chan-id">
        <strong>{channel.canal}</strong><span class="pill pill-ok">Conectado</span>
      </div>
      <div class="chan-btns">
        <button class="btn btn-sm" type="button" onclick={onconnect}>Trocar canal</button>
        <button class="btn btn-sm btn-quiet" type="button" class:is-loading={testing} onclick={test}
          ><span class="btn-label">Testar conexão</span></button
        >
      </div>
    </div>
    <div class="tg-opts">
      <span class="label">Como a mensagem chega</span>
      <div class="tg-opt">
        <span id="lp-l">Prévia do link</span><Switch
          checked={channel.linkPreview}
          labelId="lp-l"
          onchange={(v) => setPref('linkPreview', v)}
        />
      </div>
      <div class="tg-opt">
        <span id="ht-l">Hashtags</span><Switch
          checked={channel.hashtagsOn}
          labelId="ht-l"
          onchange={(v) => setPref('hashtagsOn', v)}
        />
      </div>
      {#if channel.hashtagsOn}
        <div class="field tg-edit">
          <label for="ht-in">Editar hashtags {editable ? 'deste roteiro' : ''}</label>
          <input
            class="input"
            id="ht-in"
            bind:value={tags}
            autocomplete="off"
            placeholder="#Tema #Cidade"
            disabled={!editable}
            onchange={saveTags}
          />
        </div>
      {/if}
      <div class="tg-opt">
        <span id="rp-l">Rodapé com o link da fonte</span><Switch
          checked={channel.footerOn}
          labelId="rp-l"
          onchange={(v) => setPref('footerOn', v)}
        />
      </div>
    </div>
    <p class="sr">{item ? `Item selecionado: ${item.titulo}` : ''}</p>
    <TelegramPreview {item} {channel} hashtags={tags} />
  {/if}
</aside>
