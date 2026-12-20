<template>
  <div class="fixed bottom-4 right-4 z-50">
    <button
      v-if="!isOpen"
      ref="triggerButton"
      @click="openChatbot"
      class="chatbot-trigger group flex h-14 items-center gap-3 rounded-none border border-coffee-bean-950/25 bg-soft-blush-50 px-3 shadow-[3px_3px_0_0_rgba(42,19,13,0.18)] transition-[transform,border-color,box-shadow] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-x-px hover:-translate-y-px hover:border-spicy-paprika-600 hover:shadow-[4px_4px_0_0_rgba(230,90,40,0.28)] active:translate-x-0 active:translate-y-0 active:shadow-none dark:border-soft-blush-50/20 dark:bg-coffee-bean-950 dark:shadow-[3px_3px_0_0_rgba(0,0,0,0.5)]"
      aria-label="Ouvrir le chatbot"
    >
      <span
        class="lobster-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-none border border-spicy-paprika-500/70 bg-spicy-paprika-100/70 text-xl transition-transform duration-150 dark:border-spicy-paprika-500 dark:bg-spicy-paprika-950"
        aria-hidden="true"
      >
        🦞
      </span>
      <span class="hidden text-left sm:block">
        <span class="block font-heading text-sm font-bold text-coffee-bean-950 dark:text-soft-blush-50">
          Valentin Chatbot
        </span>
        <span class="block font-code text-[11px] text-coffee-bean-600 dark:text-soft-blush-300">
          Posez-moi une question
        </span>
      </span>
      <span class="h-2 w-2 shrink-0 rounded-none bg-emerald-600 dark:bg-emerald-400" aria-hidden="true"></span>
    </button>

    <div
      v-if="isOpen"
      role="dialog"
      aria-modal="true"
      aria-labelledby="chatbot-title"
      class="flex h-[70vh] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-none border border-coffee-bean-950/25 bg-soft-blush-50 shadow-[5px_5px_0_0_rgba(42,19,13,0.22)] md:h-150 md:w-96 dark:border-soft-blush-50/20 dark:bg-coffee-bean-950 dark:shadow-[5px_5px_0_0_rgba(0,0,0,0.55)]"
    >
      <div
        class="flex items-center gap-3 border-b border-coffee-bean-100 px-4 py-3 dark:border-soft-blush-50/10"
      >
        <span
          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-none border border-spicy-paprika-500/70 bg-spicy-paprika-100/70 text-lg dark:border-spicy-paprika-500 dark:bg-spicy-paprika-950/60"
          aria-hidden="true"
        >
          🦞
        </span>

        <div class="min-w-0 flex-1 select-none">
          <h3
            id="chatbot-title"
            class="font-heading text-sm font-bold text-regal-navy-700 dark:text-regal-navy-300"
          >
            Valentin Chatbot
          </h3>
          <p
            class="truncate font-code text-[11px] uppercase tracking-[0.16em] text-coffee-bean-600 dark:text-soft-blush-300"
          >
            $ assistant du portfolio
          </p>
        </div>

        <button
          ref="closeButton"
          @click="closeChatbot"
          class="chatbot-close flex min-h-11 min-w-11 items-center justify-center rounded-none text-coffee-bean-600 hover:text-spicy-paprika-700 dark:text-soft-blush-400 dark:hover:text-spicy-paprika-300"
          aria-label="Fermer le chatbot"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M6 18L18 6M6 6l12 12"
            ></path>
          </svg>
        </button>
      </div>

      <div class="flex-1 overflow-hidden relative">
        <ChatInterface variant="widget" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { defineAsyncComponent, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { trackMatomoEvent } from '@/matomo';

const ChatInterface = defineAsyncComponent(() => import('./ChatInterface.vue'));

const isOpen = ref(false);
const triggerButton = ref(null);
const closeButton = ref(null);

// Le focus suit l'ouverture puis revient sur le declencheur a la fermeture.
const openChatbot = async () => {
  isOpen.value = true;
  trackMatomoEvent('chatbot', 'open', 'widget');
  await nextTick();
  closeButton.value?.focus();
};

const closeChatbot = async () => {
  isOpen.value = false;
  await nextTick();
  triggerButton.value?.focus();
};

const handleKeydown = (event) => {
  if (event.key === 'Escape' && isOpen.value) void closeChatbot();
};

onMounted(() => document.addEventListener('keydown', handleKeydown));
onBeforeUnmount(() => document.removeEventListener('keydown', handleKeydown));
</script>

<style scoped>
.fixed > div:last-child {
  animation: slideIn 0.32s cubic-bezier(0.22, 1, 0.36, 1);
}

.lobster-icon {
  display: inline-block;
}

.chatbot-close {
  transition-property: transform, color;
  transition-duration: 200ms;
  transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
}

.chatbot-close:hover {
  transform: rotate(90deg);
}

.chatbot-trigger:hover .lobster-icon {
  transform: rotate(-8deg);
}

@media (prefers-reduced-motion: reduce) {
  .chatbot-trigger,
  .lobster-icon,
  .chatbot-close,
  .fixed > div:last-child {
    transition: none;
    animation: none;
  }

  .chatbot-close:hover {
    transform: none;
  }
}

@keyframes slideIn {
  from {
    transform: translateY(12px) scale(0.98);
    opacity: 0;
  }
  to {
    transform: translateY(0) scale(1);
    opacity: 1;
  }
}
</style>
