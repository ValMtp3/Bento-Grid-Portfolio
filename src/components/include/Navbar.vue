<script setup>
import { ref } from 'vue';
import { useRoute } from 'vue-router';
import ThemeToggle from './ThemeToggle.vue';

const route = useRoute();
const isMenuOpen = ref(false);

const toggleMenu = () => {
  isMenuOpen.value = !isMenuOpen.value;
};

const closeMenu = () => {
  isMenuOpen.value = false;
};

// Quatre sections de l'accueil (entreprises, experience, formation, maitrise)
// tenaient chacune un lien : la barre debordait des 768 px. Elles restent sur la
// page, atteintes en defilant ; un seul lien "Parcours" mene au debut.
const navLinks = [
  { name: 'Parcours', to: '/#experience' },
  { name: 'Projets', to: '/projets' },
  { name: 'Blog', to: '/blog' },
  { name: 'Chatbot', to: '/chatbot' },
  { name: 'À propos', to: '/about' },
];

// Lien actif : une page enfant (/blog/mon-article) garde son parent allume. Un
// lien a ancre n'est actif que sur l'accueil, section "Parcours" comprise.
const ACCUEIL_PARCOURS = ['#entreprises', '#experience', '#formation', '#competences'];

const isActive = (link) => {
  const [path, hash] = link.to.split('#');
  if (hash) {
    return route.path === path && ACCUEIL_PARCOURS.includes(route.hash);
  }
  return route.path === path || route.path.startsWith(`${path}/`);
};
</script>

<template>
  <header
    class="sticky top-0 z-50 w-full bg-soft-blush-50/85 backdrop-blur-md border-b border-coffee-bean-100/40 dark:bg-coffee-bean-950/85 dark:border-coffee-bean-900/60 transition-colors duration-300"
  >
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex items-center justify-between h-16 sm:h-20">
        <!-- Logo -->
        <router-link
          to="/"
          class="inline-flex min-h-11 shrink-0 items-center whitespace-nowrap font-heading text-base font-bold text-coffee-bean-950 transition-colors hover:text-spicy-paprika-700 dark:text-soft-blush-50 dark:hover:text-spicy-paprika-400 sm:text-lg"
          @click="closeMenu"
        >
          Valentin Fiess
        </router-link>

        <!-- Desktop Navigation -->
        <nav class="hidden lg:flex items-center space-x-6">
          <router-link
            v-for="link in navLinks"
            :key="link.name"
            :to="link.to"
            class="relative whitespace-nowrap py-1.5 font-code text-xs uppercase tracking-wider text-coffee-bean-800 transition-colors hover:text-spicy-paprika-700 dark:text-soft-blush-200 dark:hover:text-spicy-paprika-400 after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-0 after:bg-spicy-paprika-600 after:transition-[width] after:duration-200 after:content-[''] hover:after:w-full dark:after:bg-spicy-paprika-400"
            :class="{
              'font-semibold text-spicy-paprika-700 after:w-full dark:text-spicy-paprika-400': isActive(link),
            }"
          >
            {{ link.name }}
          </router-link>
        </nav>

        <!-- Right Side Button -->
        <div class="hidden lg:flex lg:items-center lg:gap-2">
          <ThemeToggle />
          <router-link
            to="/#contact"
            class="btn-primary px-4 py-2 text-xs uppercase tracking-wider"
          >
            Contact
          </router-link>
        </div>

        <!-- Mobile Menu Button -->
        <div class="lg:hidden flex items-center">
          <button
            @click="toggleMenu"
            class="flex min-h-11 min-w-11 items-center justify-center text-coffee-bean-950 dark:text-soft-blush-50 p-2 hover:text-spicy-paprika-500"
            :aria-expanded="isMenuOpen"
            aria-controls="mobile-navigation"
            :aria-label="isMenuOpen ? 'Fermer le menu de navigation' : 'Ouvrir le menu de navigation'"
          >
            <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                v-if="!isMenuOpen"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M4 6h16M4 12h16M4 18h16"
              />
              <path
                v-else
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <!-- Mobile Navigation Drawer -->
    <transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 -translate-y-4"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 -translate-y-4"
    >
      <div
        v-if="isMenuOpen"
        id="mobile-navigation"
        class="lg:hidden border-t border-coffee-bean-100/40 dark:border-coffee-bean-900/60 bg-soft-blush-50 dark:bg-coffee-bean-950 shadow-inner px-4 pt-2 pb-6 space-y-3"
      >
        <router-link
          v-for="link in navLinks"
          :key="link.name"
          :to="link.to"
          @click="closeMenu"
          class="block rounded-none px-3 py-2.5 font-code text-sm uppercase tracking-wider text-coffee-bean-800 transition-colors hover:bg-soft-blush-100 hover:text-spicy-paprika-700 dark:text-soft-blush-200 dark:hover:bg-coffee-bean-900 dark:hover:text-spicy-paprika-400"
        >
          {{ link.name }}
        </router-link>
        <div class="flex items-center justify-between px-3 pt-1">
          <span class="font-code text-sm uppercase tracking-wider text-coffee-bean-800 dark:text-soft-blush-200">
            Thème
          </span>
          <ThemeToggle />
        </div>
        <router-link
          to="/#contact"
          @click="closeMenu"
          class="btn-primary mx-3 flex py-3 text-sm uppercase tracking-wider"
        >
          Contact
        </router-link>
      </div>
    </transition>
  </header>
</template>
