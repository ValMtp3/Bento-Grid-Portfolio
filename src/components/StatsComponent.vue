<script setup>
import { ref } from 'vue';

const githubChartContainer = ref(null);

const scrollGithubChartToRecent = () => {
  requestAnimationFrame(() => {
    const container = githubChartContainer.value;

    if (!container) return;

    const maxScroll = container.scrollWidth - container.clientWidth;

    if (maxScroll > 0) {
      container.scrollLeft = maxScroll;
    }
  });
};
</script>

<template>
  <div class="md:col-span-2 bento-cell p-4 sm:p-6 flex flex-col justify-center overflow-hidden">
    <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
      <h2 class="font-heading text-base font-bold text-coffee-bean-950 dark:text-soft-blush-50 sm:text-lg">
        Contributions GitHub
      </h2>
      <a
        href="https://github.com/ValMtp3"
        target="_blank"
        rel="noopener noreferrer"
        class="font-code text-sm text-regal-navy-700 dark:text-regal-navy-300 hover:underline underline-offset-4"
      >
        @ValMtp3
      </a>
    </div>
    <a
      ref="githubChartContainer"
      href="https://github.com/ValMtp3"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Voir l'historique de contributions GitHub de Valentin Fiess"
      class="block overflow-x-auto hover:outline hover:outline-spicy-paprika-500"
    >
      <img
        src="https://raw.githubusercontent.com/ValMtp3/Bento-Grid-Portfolio/main/public/assets/assets_index/github-contributions.svg"
        alt="Historique global des contributions GitHub de Valentin Fiess"
        width="720"
        height="86"
        loading="eager"
        decoding="async"
        fetchpriority="high"
        @load="scrollGithubChartToRecent"
        class="h-auto w-[720px] max-w-none opacity-90 sm:w-full"
      />
    </a>
  </div>
</template>
