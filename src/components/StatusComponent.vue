<script setup>
import ResponsiveImage from './ResponsiveImage.vue';
</script>

<template>
  <div
    class="brand-logo-card md:col-span-2 bento-cell p-4 sm:p-6 flex flex-col justify-center gap-4"
  >
    <div class="flex items-start justify-between gap-4">
      <div>
        <p class="mb-1 font-code text-sm text-regal-navy-700 dark:text-regal-navy-300">
          Dernier poste
        </p>
        <h2
          class="font-heading text-lg font-bold leading-tight text-balance text-coffee-bean-950 dark:text-soft-blush-50"
        >
          Shaarp — Montpellier
        </h2>
        <p class="mt-1 text-sm text-coffee-bean-600 dark:text-soft-blush-300">
          Juillet – décembre 2026 · Ingénieur IA/Data
        </p>
      </div>

      <!-- Logo du dernier employeur : il ancre la carte visuellement et rend
           l'experience immediatement credible. Desature au repos comme tous les logos
           exterieurs, il reprend ses couleurs au survol de la carte. -->
      <ResponsiveImage
        src="/assets/assets_index/SHAARP_logo.webp"
        alt="Logo Shaarp"
        class="brand-logo h-10 w-auto shrink-0 object-contain sm:h-12"
        loading="lazy"
      />
    </div>

    <p class="text-sm leading-relaxed text-coffee-bean-700 dark:text-soft-blush-200 sm:text-base">
      À chaque changement de modèle ou de consigne, je rejouais les mêmes cas réels
      pour voir ce qui changeait dans les réponses.
    </p>
  </div>
</template>
