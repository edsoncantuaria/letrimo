<script lang="ts">
  import type { StoryStatus } from '$server/services/stories';

  const LABELS: Record<StoryStatus, [string, string]> = {
    novo: ['Novo', 'novo'],
    rascunho: ['Rascunho', 'rascunho'],
    revisao: ['Aguardando revisão', 'wait'],
    aprovado: ['Aprovado', 'aprovado'],
    publicado: ['Publicado', 'publicado'],
    falha: ['Falha ao publicar', 'bad'],
  };

  let { status }: { status: StoryStatus } = $props();
  const [text, cls] = $derived(LABELS[status]);
</script>

<span class="pill pill-{cls}">{text}</span>
