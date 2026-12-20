<script setup>
import SectionHeading from './SectionHeading.vue';

const formations = [
  {
    year: '2018–2020',
    title: 'Baccalauréat STI2D',
    school: 'Lycée Émile Peytavin, Mende',
    detail: "Science et Technologie de l'Industrie et du Développement Durable",
  },
  {
    year: '2020',
    title: 'Certification TOSA',
    school: "Gréta, Clermont-l'Hérault",
    detail: 'Word 688 · Excel 815 · PowerPoint 715',
  },
  {
    year: '2022–2024',
    title: 'BTS Développeur Fullstack',
    school: 'EPSI Montpellier',
    detail: 'BTS SIO option SLAM',
  },
  {
    year: '2024–2025',
    title: 'Licence Développeur Data/IA',
    school: 'EPSI Montpellier',
    detail: 'Bac+3, titre RNCP niveau 6',
    featured: true,
  },
];
</script>

<template>
  <!-- ═══ Formation Section ═══ -->
  <section>
    <SectionHeading index="03" label="Formation" title="Diplômes et certifications" />
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <div
        v-for="formation in formations"
        :key="formation.year"
        class="bento-cell p-5 flex flex-col"
      >
        <span
          v-if="formation.featured"
          class="mb-2 w-fit border-l-2 border-spicy-paprika-500 bg-spicy-paprika-100/70 px-2 py-0.5 font-code text-[11px] uppercase tracking-[0.1em] text-spicy-paprika-800 dark:bg-spicy-paprika-950/60 dark:text-spicy-paprika-300"
        >
          &gt; diplôme principal
        </span>
        <span class="font-code text-sm text-regal-navy-600 dark:text-regal-navy-400 mb-1 font-semibold">{{ formation.year }}</span>
        <h3 class="font-heading font-bold text-coffee-bean-950 dark:text-soft-blush-50 mb-1">
          {{ formation.title }}
        </h3>
        <p class="text-sm text-regal-navy-600 dark:text-regal-navy-400 mb-2">
          {{ formation.school }}
        </p>
        <p class="text-sm text-coffee-bean-600 dark:text-soft-blush-300 mt-auto">
          {{ formation.detail }}
        </p>
      </div>
    </div>
  </section>
</template>
