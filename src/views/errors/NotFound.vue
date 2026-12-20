<template>
  <main class="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center">
    <div class="bento-cell w-full p-8 sm:p-12">
      <p class="mb-3 font-code text-xs font-semibold uppercase tracking-[0.18em] text-spicy-paprika-700 dark:text-spicy-paprika-400">
        $ erreur 404
      </p>
      <h1 class="mb-3 font-heading text-5xl font-bold text-coffee-bean-950 dark:text-soft-blush-50 sm:text-7xl">
        404
      </h1>
      <p class="mx-auto mb-8 max-w-md text-base leading-relaxed text-coffee-bean-700 dark:text-soft-blush-300">
        Cette adresse n'existe pas ou a été déplacée. Retournez à l'accueil ou explorez les projets.
      </p>
      <div class="flex flex-wrap justify-center gap-3">
        <router-link to="/" class="btn-primary px-6">
          Retour à l'accueil
        </router-link>
        <router-link to="/projets" class="btn-secondary px-6">
          Voir les projets
        </router-link>
      </div>
    </div>
  </main>
</template>

<script setup>
import { onMounted } from 'vue';
import { trackMatomoEvent } from '@/matomo';

// Titre, description et robots noindex sont appliques par App.vue depuis
// router/index.js : la route NotFound porte deja meta.robots = 'noindex, nofollow'.
onMounted(() => trackMatomoEvent('portfolio_error', 'not_found', 'route'));
</script>
