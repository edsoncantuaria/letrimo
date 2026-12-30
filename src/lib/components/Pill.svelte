<script lang="ts">
  import { t } from '$lib/i18n';
  import type { StoryStatus } from '$server/services/stories';

  const CLASSES: Record<StoryStatus, string> = {
    novo: 'novo',
    rascunho: 'rascunho',
    revisao: 'wait',
    aprovado: 'aprovado',
    publicado: 'publicado',
    falha: 'bad',
  };

  let { status }: { status: StoryStatus } = $props();
</script>

<span class="pill pill-{CLASSES[status]}">{t(`status.${status}`)}</span>
