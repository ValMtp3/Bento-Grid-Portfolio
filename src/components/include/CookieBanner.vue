<script setup>
import { onMounted, ref } from 'vue';
import {
  forgetMatomoConsent,
  MATOMO_CONSENT_KEY,
  rememberMatomoConsent,
  trackMatomoPageView,
} from '@/matomo';

const showBanner = ref(false);

onMounted(() => {
  const consent = localStorage.getItem(MATOMO_CONSENT_KEY);
  showBanner.value = consent === null;

  if (consent === 'true') {
    rememberMatomoConsent();
    trackMatomoPageView();
  }
});

function acceptCookies() {
  localStorage.setItem(MATOMO_CONSENT_KEY, 'true');
  showBanner.value = false;
  rememberMatomoConsent();
  trackMatomoPageView();
}

function declineCookies() {
  localStorage.setItem(MATOMO_CONSENT_KEY, 'false');
  showBanner.value = false;
  forgetMatomoConsent();
}
</script>

<template>
  <div
    v-if="showBanner"
    id="cookie-banner"
    aria-label="Bannière de consentement aux cookies"
    aria-live="polite"
    class="fixed bottom-0 w-full bg-coffee-bean-900 text-soft-blush-50 p-4 z-60"
    role="dialog"
  >
    <div class="max-w-7xl mx-auto flex flex-col gap-3 md:flex-row items-center justify-between lg:px-4">
      <p class="text-sm leading-relaxed">
        Avec votre accord, j’utilise des cookies pour mesurer l’audience du site.
        <a class="text-regal-navy-200 underline underline-offset-4" href="/policy">Politique de confidentialité</a>
      </p>
      <div class="flex gap-2">
        <button
          id="accept-cookies"
          class="min-h-11 border border-soft-blush-50/50 px-4 py-2 font-code text-sm hover:bg-coffee-bean-800"
          @click="acceptCookies"
        >
          Accepter
        </button>
        <button
          id="decline-cookies"
          class="min-h-11 border border-soft-blush-50/50 px-4 py-2 font-code text-sm hover:bg-coffee-bean-800"
          @click="declineCookies"
        >
          Refuser
        </button>
      </div>
    </div>
  </div>
</template>
