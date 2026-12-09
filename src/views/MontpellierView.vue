<script setup>
// Les balises meta de la page sont appliquees par App.vue depuis router/index.js.
// Le contenu vit dans src/data/agent-content.js, partage avec le jumeau
// Markdown /ingenieur-ia-montpellier.md servi aux agents : une seule source,
// deux formats.
import DocArticle from '@/components/include/DocArticle.vue';
</script>

<template>
  <main class="mx-auto max-w-3xl px-4 pt-8 sm:px-6 sm:pt-10">
    <DocArticle slug="ingenieur-ia-montpellier" />
  </main>
</template>
