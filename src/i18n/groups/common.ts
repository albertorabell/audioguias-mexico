import { defineGroup } from '../define';
import type { SupportedLanguage } from '../languages';

export const common = defineGroup(
  {
    appName: 'Xolotli',
    editorialBadge: 'Contenido editorial de Xolotli',
    close: 'Cerrar',
    back: 'Atrás',
    loading: 'Cargando…',
    retry: 'Reintentar',
    understood: 'Entendido',
    free: 'Gratis',
    premium: 'Premium',
    museumName: 'Museo Nacional de Antropología',
    roomWord: 'Sala',
    languageNames: { es: 'español', en: 'inglés', fr: 'francés', pl: 'polaco', de: 'alemán', pt: 'portugués', it: 'italiano', ru: 'ruso', ja: 'japonés' } as Record<SupportedLanguage, string>,
  },
  {
    appName: 'Xolotli',
    editorialBadge: 'Editorial content by Xolotli',
    close: 'Close',
    back: 'Back',
    loading: 'Loading…',
    retry: 'Try again',
    understood: 'Got it',
    free: 'Free',
    premium: 'Premium',
    museumName: 'National Museum of Anthropology',
    roomWord: 'Room',
    languageNames: { es: 'Spanish', en: 'English', fr: 'French', pl: 'Polish', de: 'German', pt: 'Portuguese', it: 'Italian', ru: 'Russian', ja: 'Japanese' } as Record<SupportedLanguage, string>,
  },
  {
    appName: 'Xolotli',
    editorialBadge: 'Contenu éditorial de Xolotli',
    close: 'Fermer',
    back: 'Retour',
    loading: 'Chargement…',
    retry: 'Réessayer',
    understood: 'Compris',
    free: 'Gratuit',
    premium: 'Premium',
    museumName: 'Musée national d’anthropologie',
    roomWord: 'Salle',
    languageNames: { es: 'espagnol', en: 'anglais', fr: 'français', pl: 'polonais', de: 'allemand', pt: 'portugais', it: 'italien', ru: 'russe', ja: 'japonais' } as Record<SupportedLanguage, string>,
  }
);
