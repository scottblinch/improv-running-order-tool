import { toast } from 'sonner';
import { registerSW } from 'virtual:pwa-register';

import i18n from '@/i18n';

function listenForServiceWorkerUpdates(
  registration: ServiceWorkerRegistration,
) {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      void registration.update();
    }
  });
}

export function registerServiceWorker() {
  if (!import.meta.env.PROD) return;

  registerSW({
    immediate: true,
    // The new worker is already active. Without this hook the plugin reloads the
    // page itself, losing anything typed into an open dialog.
    onNeedReload() {
      toast(i18n.t('pwa.updateTitle'), {
        id: 'pwa-update',
        description: i18n.t('pwa.updateDescription'),
        duration: Infinity,
        action: {
          label: i18n.t('pwa.updateAction'),
          onClick: () => window.location.reload(),
        },
      });
    },
    onRegisteredSW(_swUrl, registration) {
      if (registration) {
        listenForServiceWorkerUpdates(registration);
      }
    },
  });
}
