<script setup>
import { computed, ref } from 'vue';
import { Icon } from '@iconify/vue';
import ResponsiveImage from './ResponsiveImage.vue';
import LobsterParade from './LobsterParade.vue';
import { AVAILABILITY, availabilityLine } from '@/data/seo.js';
import { trackMatomoEvent } from '@/matomo';

// Cinq clics sur la pastille lachent la file de homards. Le compteur se remet a
// zero a la fin du passage, l'oeuf de Paques est donc rejouable.
const LOBSTER_THRESHOLD = 5;
const lobsterClicks = ref(0);
const paradeActive = ref(false);

const lobsterHint = computed(() =>
  lobsterClicks.value === 0
    ? 'Homard, la mascotte du site'
    : `Encore ${LOBSTER_THRESHOLD - lobsterClicks.value}`,
);

const onLobsterClick = () => {
  if (paradeActive.value) return;
  lobsterClicks.value += 1;
  if (lobsterClicks.value < LOBSTER_THRESHOLD) return;
  paradeActive.value = true;
  trackMatomoEvent('easter_egg', 'lobster_parade', 'home');
};

const onParadeFinished = () => {
  paradeActive.value = false;
  lobsterClicks.value = 0;
};

const socialLinks = [
  {
    name: 'LinkedIn',
    href: 'https://www.linkedin.com/in/valentin-fiess/',
    icon: '/assets/assets_index/Linkedin.svg',
  },
  {
    name: 'GitHub',
    href: 'https://www.github.com/ValMtp3',
    icon: '/assets/assets_index/Github.svg',
  },
  { name: 'Mail', href: 'mailto:fetes01pseudo@icloud.com', icon: '/assets/assets_index/mail.svg' },
];

// Les SVG sont appliques en masque pour rester monochromes et suivre la couleur
// du texte, comme le veut la direction artistique.
const maskStyle = (icon) => ({
  maskImage: `url(${icon})`,
  maskPosition: 'center',
  maskRepeat: 'no-repeat',
  maskSize: 'contain',
  WebkitMaskImage: `url(${icon})`,
  WebkitMaskPosition: 'center',
  WebkitMaskRepeat: 'no-repeat',
  WebkitMaskSize: 'contain',
});
</script>

<template>
  <div class="md:col-span-2 lg:row-span-2 bento-cell p-4 sm:p-6 flex flex-col gap-3 sm:gap-6">
    <div class="grid grid-cols-[auto_1fr] items-center gap-x-5 gap-y-6 sm:items-start sm:gap-x-6 sm:gap-y-3">
      <div class="relative select-none sm:row-span-2">
        <ResponsiveImage
          alt="Photo de Valentin Fiess"
          class="size-20 min-[380px]:size-24 border border-coffee-bean-950/20 object-cover sm:size-36 xl:size-44 dark:border-soft-blush-50/20"
          src="/assets/assets_index/Valentin_Fiess.webp"
          fetchpriority="high"
          loading="eager"
          decoding="sync"
          sizes="(min-width: 1280px) 176px, (min-width: 640px) 144px, (min-width: 380px) 96px, 80px"
        />
        <button
          type="button"
          class="absolute -bottom-3 -right-2 flex size-11 cursor-pointer items-center justify-center border border-spicy-paprika-600 bg-soft-blush-50 text-lg shadow-[2px_2px_0_0_rgba(42,19,13,0.3)] transition-transform hover:-translate-y-px active:translate-y-0 dark:border-spicy-paprika-500 dark:bg-coffee-bean-950"
          :title="lobsterHint"
          aria-label="Homard, la mascotte du site"
          @click="onLobsterClick"
        >
          🦞
        </button>
      </div>
      <div>
        <h1 class="font-heading text-lg min-[360px]:text-xl font-bold text-coffee-bean-950 dark:text-soft-blush-50 sm:text-3xl lg:text-[1.75rem] xl:text-4xl">
          Valentin Fiess
        </h1>
        <p class="mt-1 font-heading text-sm font-bold text-regal-navy-700 dark:text-regal-navy-300 sm:text-lg">
          Ingénieur IA &amp; Data
        </p>
      </div>
      <div class="col-span-2 sm:col-span-1">
        <p class="max-w-md text-base leading-relaxed text-coffee-bean-700 dark:text-soft-blush-200">
          Je développe des assistants qui répondent à partir de documents.
          Ici, le document, c’est mon CV.
        </p>
        <router-link
          to="/blog/mistral-5-nano-flash"
          class="mt-1 inline-flex min-h-11 items-center text-sm text-regal-navy-800 underline decoration-spicy-paprika-500 underline-offset-4 hover:decoration-2 dark:text-regal-navy-200"
        >
          Mon chatbot : pourquoi Nano ?
        </router-link>
      </div>
    </div>
    <!-- Bloc d'actions ancre en bas : la carte s'etire sur deux rangees, ce
         groupe absorbe la hauteur restante au lieu de la laisser en trou. -->
    <div class="mt-auto flex flex-col gap-3 sm:gap-4">
      <!-- Disponibilite : pilotee par l'interrupteur AVAILABILITY de seo.js. -->
      <router-link
        v-if="AVAILABILITY.open"
        to="/ingenieur-ia-montpellier"
        @click="trackMatomoEvent('portfolio_cta', 'open_availability', 'hero')"
        class="inline-flex min-h-11 w-fit items-center gap-3 font-code text-xs leading-relaxed text-coffee-bean-800 hover:underline underline-offset-4 dark:text-soft-blush-100"
      >
        <span class="h-2 w-2 shrink-0 rounded-none bg-emerald-600 dark:bg-emerald-400" aria-hidden="true"></span>
        {{ availabilityLine() }}
      </router-link>
      <div class="flex flex-wrap items-center gap-x-3 gap-y-2 min-[380px]:gap-x-5">
        <a
          href="/assets/assets_index/CV_Valentin_Fiess.pdf"
          download="CV_Valentin_Fiess.pdf"
          @click="trackMatomoEvent('portfolio_cta', 'download_cv', 'hero')"
          class="btn-primary min-h-11 px-2 text-xs min-[380px]:px-4 min-[380px]:text-sm sm:px-6"
        >
          Télécharger mon CV
        </a>
        <a
          href="/assets/assets_index/CV_Valentin_Fiess.pdf"
          target="_blank"
          rel="noopener noreferrer"
          @click="trackMatomoEvent('portfolio_cta', 'view_cv', 'hero')"
          class="inline-flex min-h-11 items-center font-code text-xs min-[380px]:text-sm text-regal-navy-800 underline underline-offset-4 hover:decoration-2 dark:text-regal-navy-200"
        >
          Voir mon CV
        </a>
      </div>

      <div
        class="grid grid-cols-2 items-center gap-x-4 gap-y-3 border-t border-coffee-bean-950/15 pt-4 dark:border-soft-blush-50/15 sm:flex sm:flex-wrap sm:gap-x-5"
      >
        <a
          v-for="link in socialLinks"
          :key="link.name"
          :href="link.href"
          :target="link.href.startsWith('mailto:') ? undefined : '_blank'"
          rel="noopener noreferrer"
          @click="trackMatomoEvent('portfolio_contact', `${link.name.toLowerCase()}_click`, 'hero')"
          class="group inline-flex items-center gap-2 font-code text-sm text-coffee-bean-700 transition-colors hover:text-spicy-paprika-600 dark:text-soft-blush-300 dark:hover:text-spicy-paprika-400"
        >
          <span
            aria-hidden="true"
            class="h-5 w-5 shrink-0 bg-current"
            :style="maskStyle(link.icon)"
          ></span>
          {{ link.name }}
        </a>

        <!-- Lien interne, donc router-link : le formulaire est plus bas sur la
             meme page, une navigation complete serait inutile. L'icone vient
             d'Iconify faute de SVG local, mais elle est monochrome et suit
             currentColor comme les trois autres. -->
        <router-link
          to="/#contact"
          @click="trackMatomoEvent('portfolio_contact', 'form_click', 'hero')"
          class="group inline-flex items-center gap-2 font-code text-sm text-coffee-bean-700 transition-colors hover:text-spicy-paprika-600 dark:text-soft-blush-300 dark:hover:text-spicy-paprika-400"
        >
          <Icon
            icon="mdi:message-text-outline"
            class="h-5 w-5 shrink-0"
            aria-hidden="true"
          />
          Formulaire
        </router-link>
      </div>
    </div>

    <LobsterParade :active="paradeActive" @finished="onParadeFinished" />
  </div>
</template>
