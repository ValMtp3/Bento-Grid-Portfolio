<script setup>
// Les balises meta de la page sont appliquees par App.vue depuis router/index.js.
import DocSection from '@/components/include/DocSection.vue';

const stack = [
  {
    title: 'Matériel',
    items: [
      { label: 'Ordinateur', value: 'MacBook Air M4' },
    ],
  },
  {
    title: "Système d'exploitation",
    items: [{ label: 'OS', value: 'macOS Golden Gate 27' }],
  },
  {
    title: 'Navigateur',
    items: [{ label: 'Navigateur', value: 'Brave' }],
  },
  {
    title: 'IDE',
    items: [
      { label: 'Éditeur principal', value: 'ZED' },
      { label: 'Agents de code (pro)', value: 'Claude Code et Codex' },
      { label: 'Agents de code (perso)', value: 'OpenCode et Vibe (l’agent de Mistral)' },
      { label: 'Espaces de travail', value: 'Orca — chaque agent travaille dans son propre git worktree, plusieurs en parallèle' },
    ],
  },
  {
    title: 'Versioning',
    items: [{ label: 'Plateforme', value: 'GitHub' }],
  },
  {
    title: 'Gestion de projet',
    items: [{ label: 'Outil', value: 'Linear' }],
  },
  {
    title: 'Communication',
    items: [
      { label: 'Outils', value: 'Discord, Telegram, Signal, Session, kmeet' },
    ],
  },
  {
    title: 'Déploiement & Infrastructure',
    items: [
      { label: 'Hébergement', value: 'VPS OVH, Cloudflare' },
      { label: 'Conteneurisation', value: 'Docker / Orbstack' },
      { label: 'Proxy', value: 'Caddy' },
      { label: 'Monitoring', value: 'Uptime Kuma' },
      { label: 'Sécurité', value: 'Crowdsec' },
      { label: 'FTP', value: 'Cyberduck' },
    ],
  },
  {
    title: 'Analytics',
    items: [{ label: 'Outil', value: 'Matomo' }],
  },
  {
    title: 'Framework CSS & UI',
    items: [
      { label: 'CSS', value: 'Tailwind CSS' },
      { label: 'Composants', value: 'Shadcn UI' },
    ],
  },
  {
    title: 'Design',
    items: [
      { label: 'Outils', value: 'Claude Design, Google Stitch' },
    ],
  },
  {
    title: 'Intelligence Artificielle',
    items: [
      { label: 'Agents principaux', value: 'Claude Code et Codex au travail ; OpenCode et Vibe sur mes projets perso' },
      { label: 'Modèles (pro)', value: 'Claude Opus avec Fable en advisor (un modèle plus fort qui relit le travail), modèles OpenAI via Codex' },
      { label: 'Modèles (perso)', value: 'Mistral Large 4, Mistral, Euria' },
      { label: 'Locaux', value: 'LM Studio / LocallyAI — modèles exécutés en local' },
    ],
  },
  {
    title: 'Outils agentiques',
    items: [
      { label: 'RTK', value: 'Compression des sorties shell et économie de tokens' },
    ],
  },
  {
    title: 'MCP & Skills',
    items: [
      { label: 'Context7', value: 'Documentation à jour des librairies et frameworks' },
      { label: 'Superpowers', value: 'Bibliothèque de skills réutilisables pour agents' },
      { label: 'Skills de Matt Pocock', value: 'TDD, diagnostic de bugs, revue de code, cadrage d’un plan en le soumettant à des questions serrées' },
    ],
  },
  {
    title: 'OpenCode — Plugins',
    items: [
      { label: 'opencode-dcp', value: 'Compression de contexte avancée (Deep Context Protocol)' },
      { label: 'envsitter-guard', value: 'Protection des fichiers .env contre les fuites' },
      { label: 'opencode-quota', value: 'Affichage et suivi des quotas de tokens' },
    ],
  },
  {
    title: 'OpenCode — Skills',
    items: [
      { label: 'autoskills', value: 'Installation automatique de skills en fonction de la stack du projet' },
    ],
  },
  {
    title: 'Productivité & Terminal',
    items: [
      { label: 'Prise de notes', value: 'Obsidian' },
      { label: 'Terminal', value: 'Ghostty (terminal GPU-accelerated)' },
      { label: 'SSH distant', value: 'Termius' },
    ],
  },
];
</script>

<template>
  <div class="text-coffee-bean-800 dark:text-soft-blush-200">
    <div class="container mx-auto p-6">
      <h1 class="text-3xl font-bold mb-6 text-center dark:text-soft-blush-50">
        Ma Stack Développement
      </h1>

      <DocSection v-for="section in stack" :key="section.title" :title="section.title">
        <p v-for="item in section.items" :key="item.label">
          <strong>{{ item.label }} :</strong> {{ item.value }}
        </p>
      </DocSection>
    </div>
  </div>
</template>
