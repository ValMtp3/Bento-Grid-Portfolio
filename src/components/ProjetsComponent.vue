<script setup>
import {
  getProjectAnalyticsAction,
  getProjectLinkLabel,
  projetsFeatured,
} from '@/data/projets.js';
import { Swiper, SwiperSlide } from 'swiper/vue';
import 'swiper/css';
import 'swiper/css/pagination';
import { Keyboard, Pagination } from 'swiper/modules';
import ResponsiveImage from './ResponsiveImage.vue';
import SectionHeading from './SectionHeading.vue';
import { trackMatomoEvent } from '@/matomo';

// Six premieres cartes du carrousel : projetsFeatured est trie du plus recent
// au plus ancien (voir src/data/projets.js).
const featuredProjets = projetsFeatured.slice(0, 6);
</script>

<template>
  <!-- ══════ Projects Section ══════ -->
  <section>
    <SectionHeading index="05" label="Portfolio" title="Projets" />
    <!-- slidesPerView entier a chaque breakpoint : aucune carte n'est partiellement
         visible au bord droit, donc rien n'est coupe (ni au survol). -->
    <Swiper
      :modules="[Keyboard, Pagination]"
      :keyboard="{ enabled: true, onlyInViewport: true }"
      :pagination="{ clickable: true }"
      :space-between="16"
      :slides-per-view="1"
      :breakpoints="{
        640: { slidesPerView: 2, spaceBetween: 20 },
        1024: { slidesPerView: 3, spaceBetween: 24 },
      }"
      class="pb-12"
    >
      <SwiperSlide
        v-for="(project, index) in featuredProjets"
        :key="project.name"
        class="h-auto py-2"
      >
        <article
          class="group bento-cell flex h-full flex-col justify-between p-5"
        >
          <div>
            <p
              v-if="index === 0"
              class="mb-2 w-fit border-l-2 border-spicy-paprika-500 bg-spicy-paprika-100/70 px-2 py-0.5 font-code text-[11px] uppercase tracking-[0.1em] text-spicy-paprika-800 dark:bg-spicy-paprika-950/60 dark:text-spicy-paprika-300"
            >
              ~ à la une
            </p>
            <a
              v-if="project.src"
              :href="project.src"
              target="_blank"
              rel="noopener noreferrer"
              @click="
                trackMatomoEvent('portfolio_project', getProjectAnalyticsAction(project), project.name)
              "
              class="block"
            >
              <ResponsiveImage
                :alt="project.alt"
                :src="project.image"
                class="mb-4 h-40 w-full rounded-none border border-coffee-bean-950/15 bg-soft-blush-100/50 object-contain transition-opacity duration-200 group-hover:opacity-90 dark:border-soft-blush-50/15 dark:bg-coffee-bean-950/70"
                loading="lazy"
                sizes="(max-width: 639px) calc(100vw - 64px), (max-width: 1023px) calc(50vw - 44px), (max-width: 1279px) calc(33vw - 40px), 400px"
              />
              <h3
                class="mb-1.5 font-heading font-bold text-coffee-bean-950 transition-colors group-hover:text-spicy-paprika-700 dark:text-soft-blush-50 dark:group-hover:text-spicy-paprika-400"
              >
                {{ project.name }}
              </h3>
            </a>
            <h3
              v-else
              class="mb-1 font-heading font-bold text-coffee-bean-950 dark:text-soft-blush-50"
            >
              {{ project.name }}
            </h3>
            <p class="mb-3 text-sm text-coffee-bean-600 line-clamp-3 dark:text-soft-blush-300">
              {{ project.description }}
            </p>
          </div>
          <div>
            <div class="mt-auto flex flex-wrap gap-1.5">
              <span
                v-for="techno in project.technos.slice(0, 3)"
                :key="techno"
                class="tag tag-navy py-0.5"
              >
                {{ techno }}
              </span>
            </div>
            <p class="mt-2 text-xs font-code text-coffee-bean-500 dark:text-soft-blush-400">
              {{ project.date }}
            </p>
            <div class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
              <a
                v-if="project.src"
                :href="project.src"
                target="_blank"
                rel="noopener noreferrer"
                @click="
                  trackMatomoEvent(
                    'portfolio_project',
                    getProjectAnalyticsAction(project),
                    project.name,
                  )
                "
                class="font-code text-xs font-medium text-spicy-paprika-700 hover:underline dark:text-spicy-paprika-300"
              >
                {{ getProjectLinkLabel(project) }}
              </a>
              <router-link
                v-if="project.caseStudy"
                :to="project.caseStudy"
                @click="trackMatomoEvent('portfolio_project', 'open_case_study', project.name)"
                class="btn-secondary px-3 py-1.5 text-xs"
              >
                Lire l’étude de cas
              </router-link>
            </div>
          </div>
        </article>
      </SwiperSlide>
    </Swiper>
    <div class="mt-2 flex justify-center">
      <router-link
        to="/projets"
        class="btn-primary px-6"
      >
        Voir tous les projets
      </router-link>
    </div>
  </section>
</template>

<style scoped>
:deep(.swiper-slide) {
  height: auto;
}
:deep(.swiper-pagination-bullet) {
  background-color: var(--color-coffee-bean-300, #db6b3e);
  opacity: 0.4;
  transition: all 0.3s ease;
}
:deep(.swiper-pagination-bullet-active) {
  background-color: var(--color-spicy-paprika-500, #e4501b) !important;
  opacity: 1;
  width: 20px;
  border-radius: 4px;
}
</style>
