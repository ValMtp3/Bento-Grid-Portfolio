<script setup>
import { Icon } from '@iconify/vue';
import SectionHeading from './SectionHeading.vue';

// Les pratiques ont des libellés plus longs que les noms d'outils.
const skillGroups = [
  {
    title: 'Agents IA & automatisation',
    description:
      'Je pilote mes agents de code avec Claude Code et OpenCode. Chez Shaarp, je rejouais les mêmes cas réels à chaque changement de modèle ou de consigne.',
    accentClass: 'text-emerald-800 dark:text-emerald-300',
    columns: 'grid-cols-6 sm:max-[75rem]:grid-cols-3',
    tile: 'col-span-3 sm:max-[75rem]:col-span-1',
    skills: [
      { name: 'Harnais LLM sur mesure', icon: 'carbon:settings-adjust' },
      { name: 'Orchestration d’agents', icon: 'carbon:orchestrate' },
      { name: 'Configuration de bots', icon: 'carbon:chat-bot' },
      { name: 'MCP et sous-agents', icon: 'carbon:flow-connection' },
      { name: 'Skills sur mesure', icon: 'carbon:tools' },
      { name: 'Évaluation des modèles', icon: 'carbon:chart-evaluation' },
      { name: 'Agents IA', icon: 'carbon:ai-agent' },
      { name: 'RAG', icon: 'carbon:search-locate' },
      { name: 'Mistral', icon: 'simple-icons:mistralai', compact: true },
      { name: 'OpenAI', icon: 'simple-icons:openai', compact: true },
      { name: 'Anthropic', icon: 'simple-icons:anthropic', compact: true },
    ],
  },
  {
    title: 'Data & apprentissage',
    description:
      'Pour Raguia, j’ai utilisé pgvector pour retrouver les passages utiles à une réponse parmi les documents que la personne a le droit de lire.',
    accentClass: 'text-spicy-paprika-700 dark:text-spicy-paprika-300',
    columns: 'grid-cols-2',
    skills: [
      { name: 'Python', icon: 'simple-icons:python' },
      { name: 'PostgreSQL', icon: 'simple-icons:postgresql' },
      { name: 'pgvector', icon: 'carbon:data-structured' },
      { name: 'Redis', icon: 'simple-icons:redis' },
      { name: 'MongoDB', icon: 'simple-icons:mongodb' },
      { name: 'PyTorch', icon: 'simple-icons:pytorch' },
      { name: 'TensorFlow', icon: 'simple-icons:tensorflow' },
      { name: 'Transformers', icon: 'simple-icons:huggingface' },
      { name: 'Vision par ordinateur', icon: 'carbon:image-search' },
      { name: 'Cryptographie', icon: 'carbon:locked' },
    ],
  },
  {
    title: 'Développement & déploiement',
    description:
      'Je développe ce portfolio avec Vue. Quand je publie une modification, GitHub Actions la déploie sur mon serveur, où le site tourne avec Docker.',
    accentClass: 'text-regal-navy-700 dark:text-regal-navy-300',
    columns: 'grid-cols-2 min-[25rem]:grid-cols-3',
    skills: [
      { name: 'TypeScript', icon: 'simple-icons:typescript' },
      { name: 'NestJS', icon: 'simple-icons:nestjs' },
      { name: 'FastAPI', icon: 'simple-icons:fastapi' },
      { name: 'Go', icon: 'simple-icons:go' },
      { name: 'Vue', icon: 'simple-icons:vuedotjs' },
      { name: 'React', icon: 'simple-icons:react' },
      { name: 'HTML', icon: 'simple-icons:html5' },
      { name: 'Tailwind', icon: 'simple-icons:tailwindcss' },
      { name: 'Docker', icon: 'simple-icons:docker' },
      { name: 'GitHub Actions', icon: 'simple-icons:githubactions' },
      { name: 'Cloudflare', icon: 'simple-icons:cloudflare' },
      { name: 'OVH', icon: 'simple-icons:ovh' },
    ],
  },
];
</script>

<template>
  <section>
    <SectionHeading index="04" label="Expertise" title="Compétences" />
    <!-- Chaque fiche garde assez de largeur pour trois cases sans couper les noms. -->
    <div class="grid gap-4 min-[50rem]:grid-cols-2 min-[75rem]:grid-cols-3">
      <div
        v-for="group in skillGroups"
        :key="group.title"
        class="bento-cell bento-static flex min-w-0 flex-col gap-4 p-4 min-[50rem]:max-[75rem]:first:col-span-2 xl:p-6"
      >
        <h3 class="font-heading text-lg font-bold" :class="group.accentClass">
          {{ group.title }}
        </h3>
        <ul class="grid auto-rows-fr gap-2 min-[75rem]:flex-1" :class="group.columns">
          <li
            v-for="skill in group.skills"
            :key="skill.name"
            :class="[group.accentClass, skill.compact ? 'col-span-2 sm:max-[75rem]:col-span-1' : group.tile]"
            class="group flex min-h-24 flex-col items-center justify-center gap-2 border border-coffee-bean-950/15 bg-soft-blush-100/45 px-1 py-2 text-center transition-[border-color,translate] duration-150 ease-out hover:border-current hover:shadow-[2px_3px_0_color-mix(in_srgb,currentColor_30%,transparent)] motion-safe:hover:-translate-y-0.5 dark:border-soft-blush-50/15 dark:bg-soft-blush-50/5 dark:hover:border-current"
          >
            <Icon
              :icon="skill.icon"
              class="size-8 shrink-0 text-coffee-bean-700 transition-colors duration-150 group-hover:text-current dark:text-soft-blush-100 dark:group-hover:text-current"
              aria-hidden="true"
            />
            <span class="max-w-full text-balance font-code text-xs wrap-anywhere text-coffee-bean-900 dark:text-soft-blush-100">
              {{ skill.name }}
            </span>
          </li>
        </ul>
        <p class="mt-auto text-sm leading-relaxed text-coffee-bean-700 dark:text-soft-blush-300">
          {{ group.description }}
        </p>
      </div>
    </div>
  </section>
</template>
