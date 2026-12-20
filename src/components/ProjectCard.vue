<script setup>
import ResponsiveImage from './ResponsiveImage.vue';
import { getProjectAnalyticsAction, getProjectLinkLabel } from '@/data/projets.js';
import { trackMatomoEvent } from '@/matomo';

defineProps({
  project: { type: Object, required: true },
  badge: { type: String, default: '' },
});
</script>

<template>
  <article class="bento-cell flex h-full flex-col p-5 sm:p-6">
    <p
      v-if="badge"
      class="mb-2 w-fit border-l-2 border-spicy-paprika-500 bg-spicy-paprika-100/70 px-2 py-0.5 font-code text-[11px] uppercase tracking-[0.1em] text-spicy-paprika-800 dark:bg-spicy-paprika-950/60 dark:text-spicy-paprika-300"
    >
      {{ badge }}
    </p>
    <ResponsiveImage
      :alt="project.alt"
      :src="project.image"
      class="mb-5 h-48 w-full rounded-none border border-coffee-bean-950/15 bg-soft-blush-100/50 object-contain sm:h-56 dark:border-soft-blush-50/15 dark:bg-coffee-bean-950/70"
      loading="lazy"
      sizes="(max-width: 639px) calc(100vw - 72px), (max-width: 767px) calc(100vw - 96px), (max-width: 1279px) calc(50vw - 82px), 550px"
    />
    <div class="mb-3 flex flex-wrap gap-2">
      <span class="tag tag-paprika">{{ project.team }}</span>
      <time class="tag tag-navy">{{ project.date }}</time>
    </div>
    <h2
      class="mb-2 font-heading text-xl font-bold text-coffee-bean-950 sm:text-2xl dark:text-soft-blush-50"
    >
      {{ project.name }}
    </h2>
    <p class="text-base leading-relaxed text-coffee-bean-700 dark:text-soft-blush-200">
      {{ project.descriptionlongue }}
    </p>
    <div v-if="project.technos?.length" class="mt-5 flex flex-wrap gap-2">
      <span
        v-for="techno in project.technos"
        :key="`${project.name}-${techno}`"
        class="tag tag-navy"
      >
        {{ techno }}
      </span>
    </div>
    <div class="mt-6 flex flex-wrap gap-3">
      <a
        v-if="project.src"
        :href="project.src"
        target="_blank"
        rel="noopener noreferrer"
        @click="
          trackMatomoEvent('portfolio_project', getProjectAnalyticsAction(project), project.name)
        "
        class="btn-primary"
      >
        {{ getProjectLinkLabel(project) }}
      </a>
      <router-link
        v-if="project.caseStudy"
        :to="project.caseStudy"
        @click="trackMatomoEvent('portfolio_project', 'open_case_study', project.name)"
        class="btn-secondary"
      >
        Lire l'étude de cas
      </router-link>
    </div>
  </article>
</template>
