const TURNSTILE_SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
// Cle de test publique Cloudflare : evite un widget casse en developpement local.
const TURNSTILE_TEST_SITE_KEY = '1x00000000000000000000AA';

const isLocalHost = () =>
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1' ||
    window.location.hostname.startsWith('192.168.'));

const TURNSTILE_SITE_KEY = isLocalHost()
  ? TURNSTILE_TEST_SITE_KEY
  : import.meta.env.VITE_TURNSTILE_SITE_KEY || 'YOUR_SITE_KEY';

let turnstilePromise;

const loadTurnstile = () => {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (turnstilePromise) return turnstilePromise;

  turnstilePromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector('script[data-turnstile-script]');
    const script = existingScript || document.createElement('script');

    const cleanup = () => {
      script.removeEventListener('load', handleLoad);
      script.removeEventListener('error', handleError);
    };

    function handleLoad() {
      cleanup();
      if (window.turnstile) {
        resolve(window.turnstile);
      } else {
        script.remove();
        turnstilePromise = undefined;
        reject(new Error('Turnstile charge sans API disponible'));
      }
    }

    function handleError() {
      cleanup();
      // Un script en echec est retire pour qu'un nouvel essai cree une balise
      // neuve : reecouter l'evenement d'une balise deja terminee n'aboutirait pas.
      script.remove();
      turnstilePromise = undefined;
      reject(new Error('Impossible de charger Turnstile'));
    }

    script.addEventListener('load', handleLoad);
    script.addEventListener('error', handleError);

    if (!existingScript) {
      script.src = TURNSTILE_SCRIPT_URL;
      script.async = true;
      script.defer = true;
      script.dataset.turnstileScript = 'true';
      document.head.appendChild(script);
    }
  });

  return turnstilePromise;
};

/**
 * Monte le widget Turnstile dans un conteneur et pousse le token dans une ref.
 * Le token repasse a null a l'expiration ou en cas d'erreur.
 *
 * `onError` signale un echec de chargement ou de verification a l'appelant, qui
 * peut proposer un nouvel essai. `onInteractive` suit l'entree et la sortie du
 * defi visible : l'interface s'en sert pour afficher son bandeau au bon moment.
 *
 * `appearance` vaut 'always' par defaut : le cadre reste visible, comme sur le
 * formulaire de contact. Le chatbot demande 'interaction-only', qui ne montre
 * le cadre que si Cloudflare reclame vraiment une action au visiteur.
 *
 * @param {import('vue').Ref<HTMLElement | null>} container
 * @param {import('vue').Ref<string | null>} tokenRef
 * @param {object} [options]
 * @param {'always' | 'execute' | 'interaction-only'} [options.appearance]
 * @param {string} [options.action] - identifie le formulaire dans la vérification serveur.
 * @param {() => void} [options.onError]
 * @param {(isInteractive: boolean) => void} [options.onInteractive]
 */
export const renderTurnstile = async (
  container,
  tokenRef,
  { appearance = 'always', action, onError = () => {}, onInteractive = () => {} } = {},
) => {
  try {
    const turnstile = await loadTurnstile();
    if (!container.value) return null;

    return turnstile.render(container.value, {
      sitekey: TURNSTILE_SITE_KEY,
      theme: 'auto',
      appearance,
      ...(action ? { action } : {}),
      callback: (token) => {
        tokenRef.value = token;
      },
      'expired-callback': () => {
        tokenRef.value = null;
      },
      'error-callback': () => {
        tokenRef.value = null;
        onError();
      },
      'unsupported-callback': () => {
        tokenRef.value = null;
        onError();
      },
      'before-interactive-callback': () => {
        onInteractive(true);
      },
      'after-interactive-callback': () => {
        onInteractive(false);
      },
    });
  } catch (error) {
    console.warn('Turnstile:', error.message);
    onError();
    return null;
  }
};

/**
 * Relance un widget Turnstile deja monte (defi expire, erreur passagere).
 * Renvoie false quand aucun widget n'existe ou que Cloudflare refuse : l'appelant
 * peut alors retenter un montage complet.
 *
 * @param {string | null | undefined} widgetId - l'identifiant rendu par renderTurnstile.
 * @returns {boolean}
 */
export const resetTurnstile = (widgetId) => {
  if (!widgetId || !window.turnstile) return false;

  try {
    window.turnstile.reset(widgetId);
    return true;
  } catch (error) {
    console.warn('Turnstile:', error.message);
    return false;
  }
};

/**
 * Libere un widget Turnstile. A appeler au demontage du composant qui l'a monte :
 * sans cela, chaque ouverture du chatbot laisse derriere elle une instance
 * enregistree cote Cloudflare, qui n'est jamais reclamee.
 *
 * @param {string | null | undefined} widgetId - l'identifiant rendu par renderTurnstile.
 */
export const removeTurnstile = (widgetId) => {
  if (!widgetId || !window.turnstile) return;

  try {
    window.turnstile.remove(widgetId);
  } catch (error) {
    // Widget deja retire, ou script decharge : rien a reparer, mais la trace
    // reste utile si le comportement devenait suspect.
    console.warn('Turnstile:', error.message);
  }
};
