<template>
  <div class="flex h-full min-h-0 flex-col bg-soft-blush-50 dark:bg-coffee-bean-950">
    <!-- En-tete de la page dediee. Le widget flottant a deja la sienne, dans
         ChatbotWidget.vue : la redoubler ferait deux bandeaux empiles. -->
    <header
      v-if="variant === 'page'"
      class="flex items-center gap-3 border-b border-coffee-bean-100 px-4 py-3 dark:border-soft-blush-50/10"
    >
      <span
        class="chat-avatar flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-spicy-paprika-200 bg-spicy-paprika-50 text-lg dark:border-spicy-paprika-700/60 dark:bg-spicy-paprika-950/40"
        aria-hidden="true"
      >
        🦞
      </span>

      <div class="min-w-0 flex-1">
        <p class="font-heading text-sm font-bold text-regal-navy-700 dark:text-regal-navy-300">
          Valentin Chatbot
        </p>
        <p
          class="truncate font-code text-[10px] uppercase tracking-[0.18em] text-coffee-bean-600 dark:text-soft-blush-300"
        >
          $ assistant du portfolio
        </p>
      </div>

      <!-- L'etat affiche est l'etat reel du composant, pas une pastille
           decorative toujours verte. -->
      <p
        class="flex shrink-0 items-center gap-2 font-code text-[10px] uppercase tracking-[0.18em]"
        :class="
          isStreaming
            ? 'text-spicy-paprika-600 dark:text-spicy-paprika-300'
            : 'text-regal-navy-600 dark:text-regal-navy-400'
        "
      >
        <!-- Meme respiration que dans la bulle d'attente, cote a cote avec le
             fil : l'en-tete et la reponse en cours battent au meme rythme. -->
        <span v-if="isStreaming" class="flex items-center gap-[3px]" aria-hidden="true">
          <span class="breath-dot h-1.5 w-1.5 bg-spicy-paprika-500 dark:bg-spicy-paprika-300"></span>
          <span class="breath-dot h-1.5 w-1.5 bg-spicy-paprika-500 dark:bg-spicy-paprika-300"></span>
          <span class="breath-dot h-1.5 w-1.5 bg-spicy-paprika-500 dark:bg-spicy-paprika-300"></span>
        </span>
        <span v-else class="h-2 w-2 bg-green-500" aria-hidden="true"></span>
        {{ isStreaming ? 'répond' : 'prêt' }}
      </p>
    </header>

    <!-- deep-chat vit dans un shadow DOM : son habillage vient de buildChatStyles,
         pas des classes Tailwind. La cle force sa reconstruction au changement de
         theme, car sa feuille de style interne n'est posee qu'une fois.

         Le conteneur intermediaire n'est pas decoratif : deep-chat naît en
         350x320 px fixes, et sa hauteur interne est heritee de l'element. Lui
         donner 100% d'une boite dont le flex a deja fixe la hauteur est la
         seule facon d'obtenir un chat qui remplit la place sans deborder. -->
    <div class="min-h-0 flex-1">
      <deep-chat ref="chatElement" :key="chatKey">
        <div v-if="hasSuggestions" style="display: none">
          <div class="chat-intro">
            <div class="chat-intro-lobster" aria-hidden="true">🦞</div>
            <div class="chat-intro-label">$ assistant du portfolio</div>
            <div class="chat-intro-text">{{ initialMessage }}</div>
            <!-- Les suggestions entrent l'une apres l'autre, comme les cellules
                 du bento sur la page d'accueil. -->
            <div
              v-for="question in SUGGESTED_QUESTIONS"
              :key="question"
              class="chat-intro-suggestion"
            >
              <span class="chat-intro-arrow">→</span>
              <span class="chat-intro-suggestion-text">{{ question }}</span>
            </div>
          </div>
        </div>
      </deep-chat>
    </div>

    <!-- Verification anti-robot : Cloudflare ne montre son cadre que s'il
         demande une action. Le bandeau reste monte meme replie pour que
         Turnstile garde son conteneur dans le flux ; il explique l'attente et
         propose de relancer en cas d'echec. -->
    <section
      ref="turnstilePanel"
      class="scroll-mb-4"
      :class="
        isVerificationVisible
          ? 'border-t border-coffee-bean-100 bg-spicy-paprika-50/50 px-4 py-3 dark:border-soft-blush-50/10 dark:bg-spicy-paprika-950/20'
          : 'h-0 overflow-hidden'
      "
      :aria-hidden="isVerificationVisible ? undefined : 'true'"
      :inert="!isVerificationVisible"
    >
      <div v-if="isVerificationVisible" class="mb-2 flex flex-wrap items-start gap-x-3 gap-y-2">
        <span
          class="mt-0.5 shrink-0 text-spicy-paprika-600 dark:text-spicy-paprika-300"
          aria-hidden="true"
        >
          <Icon icon="mdi:shield-check-outline" class="h-4 w-4" />
        </span>
        <div class="min-w-0 flex-1">
          <p
            class="font-code text-[10px] font-semibold uppercase tracking-[0.16em] text-regal-navy-700 dark:text-regal-navy-300"
          >
            {{ verificationTitle }}
          </p>
          <p class="mt-0.5 text-xs leading-snug text-coffee-bean-600 dark:text-soft-blush-300">
            {{ verificationHint }}
          </p>
        </div>
        <button
          v-if="turnstileState === 'error'"
          type="button"
          class="chat-action shrink-0"
          @click="retryTurnstile"
        >
          <Icon icon="mdi:refresh" class="chat-action-icon" aria-hidden="true" />
          <span>Réessayer</span>
        </button>
      </div>
      <!-- Le conteneur deborde du padding lateral quand le bandeau est ouvert
           pour rendre au widget les 300 px qu'il occupait avant : sur un ecran
           etroit, le cadre reste ainsi le moins rogne possible. -->
      <div
        ref="turnstileContainer"
        class="flex justify-center"
        :class="isVerificationVisible ? '-mx-4' : ''"
      ></div>
    </section>

    <div
      class="flex items-center gap-3 border-t border-coffee-bean-100 px-3 py-2 dark:border-soft-blush-50/10"
      :class="variant === 'page' ? 'justify-between' : 'justify-center'"
    >
      <div v-if="variant === 'page'" class="flex shrink-0 items-center gap-2">
        <button type="button" class="chat-action" :disabled="!hasAnswer" @click="copyLastAnswer">
          <Icon :icon="copyIcon" class="chat-action-icon" aria-hidden="true" />
          <span>{{ copyLabel }}</span>
        </button>
        <button type="button" class="chat-action" @click="startNewConversation">
          <Icon icon="mdi:refresh" class="chat-action-icon" aria-hidden="true" />
          <span class="hidden sm:inline">Nouvelle conversation</span>
          <span class="sm:hidden">Effacer</span>
        </button>
      </div>

      <p
        class="min-w-0 font-code text-[10px] leading-tight text-coffee-bean-500 dark:text-soft-blush-400"
        :class="variant === 'page' ? 'text-right' : 'text-center'"
      >
        <span class="hidden sm:inline">L'IA peut faire des erreurs. Vérifiez les informations importantes.</span>
        <span class="sm:hidden">L'IA peut se tromper.</span>
      </p>
    </div>

    <!-- Les changements d'etat sont annonces aux lecteurs d'ecran, qui ne voient
         pas le texte du bouton changer. -->
    <p class="sr-only" role="status" aria-live="polite">{{ statusMessage }}</p>
    <p class="sr-only" role="status" aria-live="polite">{{ verificationAnnouncement }}</p>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { Icon } from '@iconify/vue';
import 'deep-chat';

import { streamCloudflareResponse } from '@/chatbot/cloudflare';
import { createConversationSession } from '@/chatbot/conversation';
import { createChatHandler } from '@/chatbot/handler';
import { createModelTagElement, MODEL_TAG_CLASS } from '@/chatbot/modelTag';
import { buildChatStyles, buildIntroPanelStyles } from '@/chatbot/styles';
import { createTokenGate } from '@/chatbot/tokenGate';
import { trackMatomoEvent } from '@/matomo';
import { DARK, resolvedTheme } from '@/theme';
import { removeTurnstile, renderTurnstile, resetTurnstile } from '@/turnstile';

const DEFAULT_INITIAL_MESSAGE =
  "Bonjour ! Je suis Valentin Chatbot 🦞, l'assistant virtuel de Valentin. Je peux répondre à vos questions sur son parcours, ses projets et ses compétences. Que souhaitez-vous savoir ?";

const SUGGESTED_QUESTIONS = [
  'Quel est ton parcours ?',
  'Sur quels projets as-tu travaillé ?',
  'Quelles technos maitrises-tu ?',
];

// Le bouton de copie porte trois etats, chacun avec son libelle et son icone.
// Les deduire d'un seul etat evite que le texte et l'icone se desynchronisent.
const COPY_STATES = {
  idle: { label: 'Copier', icon: 'mdi:content-copy' },
  done: { label: 'Copié', icon: 'mdi:check' },
  failed: { label: 'Échec', icon: 'mdi:alert-circle-outline' },
};
const COPY_FEEDBACK_MS = 2000;
const useCloudflare = import.meta.env.VITE_CHATBOT_BACKEND === 'cloudflare';

const props = defineProps({
  initialMessage: { type: String, default: DEFAULT_INITIAL_MESSAGE },
  variant: {
    type: String,
    default: 'page',
    validator: (value) => ['page', 'widget'].includes(value),
  },
});

const chatElement = ref(null);
const turnstilePanel = ref(null);
const turnstileContainer = ref(null);
const turnstileToken = ref(null);
// Etat du controle Cloudflare : 'loading' (initialisation ou renouvellement),
// 'interactive' (le visiteur doit valider), 'verified' (jeton disponible) ou
// 'error' (script ou controle en echec, bouton Reessayer).
const turnstileState = ref('loading');
const isRetryingTurnstile = ref(false);
const pendingTokenWaits = ref(0);
const chatKey = ref(0);
const copyState = ref('idle');
const statusMessage = ref('');
const hasAnswer = ref(false);

const isStreaming = ref(false);

let themeChangeIsPending = false;
let copyFeedbackTimer = null;
let hasTrackedFirstMessage = false;
// Interrompt la reponse en cours d'ecriture, s'il y en a une. Renseigne par le
// handler au debut de chaque echange, remis a null a la fin.
let stopActiveAnswer = null;
// Promesse du montage Turnstile, gardee pour pouvoir liberer le widget.
let turnstileRender = null;
let turnstileWidgetId = null;
const turnstileGate = createTokenGate();
// Un nom de modele par reponse produite, dans l'ordre du fil, et `null` quand
// le Space n'a rien signe (une erreur, par exemple). Chaque echange ajoute
// exactement une entree : c'est ce qui permet de retrouver la bulle de chaque
// etiquette apres une reconstruction du composant.
let answerModels = [];
let currentAnswerModel = null;
// Change a chaque « Nouvelle conversation » : une reponse commencee avant
// l'effacement ne doit pas venir ajouter son etiquette apres coup.
let conversationId = 0;
let modelTagsFrame = null;

const hasSuggestions = computed(() => props.variant === 'page');
const copyLabel = computed(() => COPY_STATES[copyState.value].label);
const copyIcon = computed(() => COPY_STATES[copyState.value].icon);

// Le panneau d'accueil est habille par styles.js, comme le reste du composant.
// Seul le clic reste ici : lui seul a besoin de l'element deep-chat pour poser
// la question a sa place.
const introPanelStyles = (isDark) => {
  const styles = buildIntroPanelStyles(isDark);

  return {
    ...styles,
    'chat-intro-suggestion': {
      ...styles['chat-intro-suggestion'],
      events: {
        click: (event) => {
          // Le libelle seul : la fleche decorative ne doit pas partir dans la
          // question envoyee au modele.
          const label = event.currentTarget.querySelector('.chat-intro-suggestion-text');
          const text = label?.textContent?.trim();
          if (text) chatElement.value?.submitUserMessage({ text });
        },
      },
    },
  };
};

// Le curseur clignotant s'appuie sur cette classe : elle marque la periode ou
// une reponse est en train de s'ecrire.
const setStreamingClass = (isActive) => {
  isStreaming.value = isActive;
  chatElement.value?.classList.toggle('streaming', isActive);
};

// Le jeton Cloudflare n'est pas encore la : le handler attend au lieu de
// refuser le message. La porte d'attente est liberee des que le jeton arrive,
// ou avec null si le visiteur arrete la generation. Pendant l'attente, le
// bandeau de verification reste visible et indique que rien n'est perdu.
const waitForTurnstileToken = ({ signal } = {}) => {
  if (turnstileToken.value) return Promise.resolve(turnstileToken.value);
  pendingTokenWaits.value += 1;
  return turnstileGate.wait({ signal }).finally(() => {
    pendingTokenWaits.value -= 1;
  });
};

const isWaitingForTurnstile = computed(() => pendingTokenWaits.value > 0);

const isVerificationVisible = computed(
  () =>
    turnstileState.value === 'error' ||
    turnstileState.value === 'interactive' ||
    isWaitingForTurnstile.value ||
    isRetryingTurnstile.value,
);

const verificationTitle = computed(() => {
  if (turnstileState.value === 'error') return 'Vérification de sécurité impossible';
  if (turnstileState.value === 'interactive') return 'Confirmez que vous êtes humain';
  if (isRetryingTurnstile.value) return 'Nouvelle vérification en cours…';
  return 'Vérification de sécurité en cours…';
});

const verificationHint = computed(() => {
  if (turnstileState.value === 'error') {
    return isWaitingForTurnstile.value
      ? "Votre message est en attente : relancez la vérification pour l'envoyer."
      : "Le contrôle anti-robot n'a pas abouti. Réessayez pour discuter.";
  }
  if (turnstileState.value === 'interactive') {
    return isWaitingForTurnstile.value
      ? 'Validez le contrôle : votre message partira automatiquement ensuite.'
      : 'Validez le contrôle pour discuter avec le chatbot.';
  }
  if (isWaitingForTurnstile.value) {
    return 'Votre message partira automatiquement dès que la vérification sera terminée.';
  }
  return 'Le contrôle anti-robot redémarre.';
});

const verificationAnnouncement = computed(() =>
  isVerificationVisible.value ? `${verificationTitle.value}. ${verificationHint.value}` : '',
);

const handleTurnstileError = () => {
  turnstileState.value = 'error';
  isRetryingTurnstile.value = false;
};

const handleTurnstileInteractive = (isInteractive) => {
  if (isInteractive) {
    turnstileState.value = 'interactive';
    return;
  }
  if (turnstileState.value === 'interactive') {
    turnstileState.value = turnstileToken.value ? 'verified' : 'loading';
  }
};

const mountTurnstile = () => {
  turnstileRender = renderTurnstile(turnstileContainer, turnstileToken, {
    appearance: 'interaction-only',
    action: useCloudflare ? 'chat' : undefined,
    onError: handleTurnstileError,
    onInteractive: handleTurnstileInteractive,
  });
  return turnstileRender.then((widgetId) => {
    if (widgetId) turnstileWidgetId = widgetId;
    return widgetId;
  });
};

const retryTurnstile = async () => {
  if (isRetryingTurnstile.value) return;
  isRetryingTurnstile.value = true;
  turnstileState.value = 'loading';

  // Un widget deja monte se relance sur place ; s'il a disparu ou si
  // Cloudflare refuse, on repart d'un montage neuf dans un conteneur vide.
  if (turnstileWidgetId && resetTurnstile(turnstileWidgetId)) return;

  removeTurnstile(turnstileWidgetId);
  turnstileWidgetId = null;
  turnstileContainer.value?.replaceChildren();
  void mountTurnstile();
};

const renewChatToken = () => {
  if (!turnstileContainer.value) return;
  turnstileToken.value = null;
  turnstileState.value = 'loading';
  if (!resetTurnstile(turnstileWidgetId)) void retryTurnstile();
};

const conversation = createConversationSession();
const handleChatRequest = createChatHandler({
  streamResponse: useCloudflare ? streamCloudflareResponse : undefined,
  renewTurnstileToken: useCloudflare ? renewChatToken : undefined,
  getSessionHash: conversation.getSessionHash,
  getTurnstileToken: () => turnstileToken.value,
  waitForTurnstileToken,
  onError: (kind) => trackMatomoEvent('chatbot', 'error', kind),
  onModel: (model) => {
    currentAnswerModel = model;
  },
});

// Pose l'etiquette du modele sous les reponses qui en portent une.
//
// Les etiquettes sont alignees par la FIN du fil : la derniere reponse produite
// correspond a la derniere bulle. Compter depuis le debut supposerait de savoir
// si le message d'accueil occupe une bulle, ce qui change d'une variante a
// l'autre. La pose est sans effet si l'etiquette est deja la, ce qui permet de
// rappeler cette fonction sans precaution.
const applyModelTags = () => {
  const shadow = chatElement.value?.shadowRoot;
  if (!shadow) return;

  // La bulle d'attente partage la classe des reponses : elle est ecartee, sans
  // quoi l'etiquette se poserait sous les trois points.
  const bubbles = shadow.querySelectorAll(
    '.ai-message-text:not(.deep-chat-loading-message-bubble)',
  );
  const offset = bubbles.length - answerModels.length;

  answerModels.forEach((model, index) => {
    const bubble = bubbles[offset + index];
    if (!model || !bubble || bubble.querySelector(`.${MODEL_TAG_CLASS}`)) return;
    bubble.appendChild(createModelTagElement(model));
  });
};

// deep-chat finit d'ecrire la bulle dans la foulee de la derniere reponse : on
// attend l'image suivante pour poser l'etiquette dans un DOM stabilise.
const scheduleModelTags = () => {
  if (modelTagsFrame !== null) return;
  modelTagsFrame = globalThis.requestAnimationFrame(() => {
    modelTagsFrame = null;
    applyModelTags();
  });
};

const configureChat = (previousMessages = []) => {
  const element = chatElement.value;
  if (!element) return;

  const isDark = resolvedTheme.value === DARK;

  // `style` est la propriete CSS standard de l'element, pas une propriete de
  // deep-chat : elle se remplit champ par champ. Le reste se pose directement
  // sur l'element, comme attendu par un composant web.
  const { style, ...chatProperties } = buildChatStyles({ isDark, variant: props.variant });
  Object.assign(element.style, style);
  Object.assign(element, chatProperties);

  element.htmlClassUtilities = hasSuggestions.value ? introPanelStyles(isDark) : {};
  element.errorMessages = { displayServiceErrorMessages: false };
  // Deep Chat n'envoie que la saisie par defaut : 8 messages de contexte
  // (4 echanges) plus la question courante, la limite que le Space transmet
  // au modele. Envoyer plus ne servirait a rien et alourdirait la requete.
  element.requestBodyLimits = { maxMessages: 9 };

  // Le widget n'a pas la place d'un panneau d'accueil : l'accueil y est un
  // simple message. Sur la page, le panneau porte deja le bonjour.
  if (!hasSuggestions.value) element.introMessage = { text: props.initialMessage };

  if (previousMessages.length > 0) element.history = previousMessages;

  element.onComponentRender = (renderedElement) => {
    restoreAccessibility(renderedElement);
    // Un changement de theme reconstruit le composant : les etiquettes des
    // reponses deja affichees sont reposees sur le fil restaure.
    scheduleModelTags();
  };

  element.connect = {
    stream: { partialRender: true },
    handler: async (body, signals) => {
      if (!hasTrackedFirstMessage) {
        hasTrackedFirstMessage = trackMatomoEvent('chatbot', 'first_message', props.variant);
      }
      const startedIn = conversationId;
      currentAnswerModel = null;
      setStreamingClass(true);
      // Le bouton d'arret de deep-chat et le bouton "Nouvelle conversation"
      // passent par le meme chemin : sans cela, effacer la conversation pendant
      // qu'une reponse s'ecrit la laisserait reapparaitre ligne par ligne.
      stopActiveAnswer = () => signals.stopClicked.listener?.();
      try {
        await handleChatRequest(body, signals);
      } finally {
        stopActiveAnswer = null;
        setStreamingClass(false);
        hasAnswer.value = lastAiText() !== '';
        // Une entree par echange, meme sans modele : c'est cet alignement d'une
        // reponse par bulle qui tient le reste.
        if (startedIn === conversationId) {
          answerModels.push(currentAnswerModel);
          scheduleModelTags();
        }
        currentAnswerModel = null;
        if (themeChangeIsPending) void applyThemeChange();
      }
    },
  };
};

// deep-chat ne pose presque aucun attribut d'accessibilite : pas de zone de
// journal pour les messages, et un champ de saisie qui est un simple div
// editable. Sans ce rattrapage, un lecteur d'ecran n'annoncerait ni les
// reponses qui arrivent, ni le role du champ — ce que faisait l'ancienne
// interface. Les identifiants vises sont ceux du CSS interne de deep-chat ;
// s'ils changeaient, l'interface resterait fonctionnelle, simplement sans ce
// rattrapage.
const restoreAccessibility = (element) => {
  const shadow = element?.shadowRoot;
  if (!shadow) return;

  const messages = shadow.querySelector('#messages');
  if (messages) {
    messages.setAttribute('role', 'log');
    messages.setAttribute('aria-live', 'polite');
    messages.setAttribute('aria-relevant', 'additions');
    messages.setAttribute('aria-label', 'Conversation avec le chatbot');
  }

  const input = shadow.querySelector('#text-input');
  if (input) {
    input.setAttribute('role', 'textbox');
    input.setAttribute('aria-label', 'Votre message');
    input.setAttribute('aria-multiline', 'false');
  }
};

const lastAiText = () => {
  const messages = chatElement.value?.getMessages?.() ?? [];
  const lastAiMessage = [...messages].reverse().find((message) => message.role === 'ai');
  return lastAiMessage?.text?.trim() ?? '';
};

// Changer de theme reconstruit le composant : on remet les messages en place
// pour que la conversation survive a la bascule.
const applyThemeChange = async () => {
  themeChangeIsPending = false;
  const previousMessages = chatElement.value?.getMessages?.() ?? [];
  chatKey.value += 1;
  await nextTick();
  configureChat(previousMessages);
};

watch(resolvedTheme, () => {
  // Reconstruire pendant qu'une reponse s'ecrit la ferait disparaitre : on
  // attend la fin du flux.
  if (isStreaming) themeChangeIsPending = true;
  else void applyThemeChange();
});

// Le jeton Turnstile arrive apres le montage : on tient la porte d'attente a
// jour de facon synchrone pour qu'un envoi ne voie jamais un jeton perime.
watch(
  turnstileToken,
  (token) => {
    turnstileGate.update(token);
    if (token) {
      turnstileState.value = 'verified';
      isRetryingTurnstile.value = false;
    } else if (turnstileState.value === 'verified') {
      turnstileState.value = 'loading';
    }
  },
  { flush: 'sync' },
);

// Quand un message attend le jeton, le bandeau peut s'ouvrir sous la zone
// visible : on le ramene a l'ecran, sans voler le focus du champ de saisie.
watch([isVerificationVisible, verificationTitle, verificationHint], async ([visible]) => {
  if (!visible || !isWaitingForTurnstile.value) return;
  await nextTick();
  turnstilePanel.value?.scrollIntoView({
    block: 'nearest',
    behavior: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
      ? 'auto'
      : 'smooth',
  });
});

const showCopyFeedback = (state, announcement) => {
  copyState.value = state;
  statusMessage.value = announcement;
  globalThis.clearTimeout(copyFeedbackTimer);
  copyFeedbackTimer = globalThis.setTimeout(() => {
    copyState.value = 'idle';
    statusMessage.value = '';
  }, COPY_FEEDBACK_MS);
};

const copyLastAnswer = async () => {
  const text = lastAiText();
  if (!text) return;

  // L'API presse-papiers echoue hors HTTPS, ou si le navigateur la refuse :
  // l'echec doit se voir, pas disparaitre dans la console.
  try {
    await navigator.clipboard.writeText(text);
    showCopyFeedback('done', 'Réponse copiée dans le presse-papiers.');
  } catch (error) {
    console.warn('Copie impossible:', error);
    showCopyFeedback('failed', 'La copie a échoué.');
  }
};

const startNewConversation = () => {
  stopActiveAnswer?.();
  conversation.reset();
  conversationId += 1;
  answerModels = [];
  chatElement.value?.clearMessages?.();
  hasAnswer.value = false;
  statusMessage.value = 'Conversation effacée.';
  chatElement.value?.focusInput?.();
};

onMounted(() => {
  configureChat();
  // La promesse est conservee plutot que son resultat : le widget flottant peut
  // etre referme avant que Cloudflare ait fini de monter son cadre, et il faut
  // tout de meme pouvoir le liberer.
  void mountTurnstile();
});

onBeforeUnmount(async () => {
  globalThis.clearTimeout(copyFeedbackTimer);
  if (modelTagsFrame !== null) globalThis.cancelAnimationFrame(modelTagsFrame);
  stopActiveAnswer?.();
  removeTurnstile(await turnstileRender);
});
</script>

<style scoped>
/* Boutons de la barre basse : l'etiquette technique du site (fonte a chasse
   fixe, capitales espacees) transformee en controle cliquable. */
.chat-action {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  /* 40px de haut : une cible confortable au doigt, meme si le texte est petit. */
  min-height: 40px;
  padding: 0 0.7rem;
  border: 1px solid var(--color-coffee-bean-100);
  border-radius: 8px;
  background-color: transparent;
  font-family: var(--font-code);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  white-space: nowrap;
  color: var(--color-coffee-bean-600);
  /* Jamais `all` : la couleur de fond et les ombres n'ont pas a etre animees
     a chaque changement d'etat. */
  transition-property: transform, border-color, color, box-shadow;
  transition-duration: 250ms;
  transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
}

.chat-action:hover:not(:disabled) {
  border-color: var(--color-regal-navy-300);
  color: var(--color-regal-navy-700);
  box-shadow: 0 2px 8px rgb(18 6 2 / 0.08);
  transform: translateY(-1.5px);
}

/* Enfoncement : le bouton repond sous le doigt sans sauter. */
.chat-action:active:not(:disabled) {
  transform: translateY(0) scale(0.97);
  transition-duration: 100ms;
}

.chat-action:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.chat-action-icon {
  width: 13px;
  height: 13px;
  flex-shrink: 0;
}

/* Respiration de l'indicateur d'activite. Le pendant, cote Vue, de la regle
   posee dans le shadow DOM par styles.js : les deux partagent la duree et la
   courbe pour battre ensemble. */
.breath-dot {
  animation: breathe 1.5s cubic-bezier(0.22, 1, 0.36, 1) infinite;
}

.breath-dot:nth-child(2) {
  animation-delay: 0.18s;
}

.breath-dot:nth-child(3) {
  animation-delay: 0.36s;
}

@keyframes breathe {
  0%,
  100% {
    opacity: 0.22;
  }
  50% {
    opacity: 1;
  }
}

/* Le homard salue au chargement, une seule fois : une boucle permanente dans
   un en-tete fixe deviendrait vite fatigante. */
.chat-avatar {
  animation: chat-avatar-in 0.6s cubic-bezier(0.22, 1, 0.36, 1) backwards;
}

@keyframes chat-avatar-in {
  from {
    opacity: 0;
    transform: scale(0.8) rotate(-12deg);
  }
  to {
    opacity: 1;
    transform: scale(1) rotate(0deg);
  }
}

/* Sans :global(). La construction `:global(.dark) .chat-action` se reduit a la
   compilation a `.dark { ... }` : le selecteur cible est perdu, les couleurs
   atterrissent sur <html class="dark"> et les boutons gardent celles du theme
   clair — un brun sombre sur fond noir. En style scoped, `.dark .chat-action`
   recoit l'attribut du composant sur son dernier selecteur et cible bien le
   bouton, la classe .dark etant portee par <html>. */
.dark .chat-action {
  border-color: var(--color-coffee-bean-700);
  color: var(--color-soft-blush-300);
}

.dark .chat-action:hover:not(:disabled) {
  border-color: var(--color-regal-navy-600);
  color: var(--color-regal-navy-300);
  box-shadow: 0 2px 8px rgb(18 6 2 / 0.35);
}

@media (prefers-reduced-motion: reduce) {
  .chat-action,
  .chat-avatar,
  .breath-dot {
    transition: none;
    animation: none;
  }

  .breath-dot {
    opacity: 0.7;
  }

  .chat-action:hover:not(:disabled),
  .chat-action:active:not(:disabled) {
    transform: none;
  }
}
</style>
