import type { SupportedLanguage } from './languages';

/** Textos de «Paga lo que valió»: un pago voluntario que no abre ni cierra nada. */
export interface AporteTexts {
  titulo: string;
  texto: string;
  ahoraNo: string;
  abriendo: string;
  fallo: string;
  gracias: string;
  cancelado: string;
}

const TEXTS: Record<string, AporteTexts> = {
  es: { titulo: '¿Cuánto valió para ti?', texto: 'Este recorrido es gratis, pagues o no. Si te gustó, elige lo que valió. El pago es voluntario y va a Xolotli, no al sitio.', ahoraNo: 'Ahora no', abriendo: 'Abriendo el pago seguro…', fallo: 'No se pudo abrir el pago. Inténtalo más tarde.', gracias: '¡Gracias! Tu pago llegó y ayuda a hacer más recorridos.', cancelado: 'No se hizo ningún cobro. Puedes seguir escuchando.' },
  en: { titulo: 'What was it worth to you?', texto: 'This tour is free whether you pay or not. If you enjoyed it, choose what it was worth. Paying is optional and goes to Xolotli, not to the site.', ahoraNo: 'Not now', abriendo: 'Opening secure payment…', fallo: 'The payment page could not be opened. Please try later.', gracias: 'Thank you! Your payment arrived and helps us make more tours.', cancelado: 'You were not charged. You can keep listening.' },
  fr: { titulo: 'Combien cela valait-il pour vous ?', texto: 'Ce parcours est gratuit, que vous payiez ou non. S’il vous a plu, choisissez ce qu’il valait. Le paiement est volontaire et va à Xolotli, pas au site.', ahoraNo: 'Pas maintenant', abriendo: 'Ouverture du paiement sécurisé…', fallo: 'Impossible d’ouvrir le paiement. Réessayez plus tard.', gracias: 'Merci ! Votre paiement est arrivé et nous aide à créer d’autres parcours.', cancelado: 'Aucun montant n’a été débité. Vous pouvez continuer à écouter.' },
  pl: { titulo: 'Ile to było dla ciebie warte?', texto: 'Ta trasa jest bezpłatna, niezależnie od tego, czy zapłacisz. Jeśli ci się podobała, wybierz, ile była warta. Płatność jest dobrowolna i trafia do Xolotli, a nie do zabytku.', ahoraNo: 'Nie teraz', abriendo: 'Otwieranie bezpiecznej płatności…', fallo: 'Nie udało się otworzyć płatności. Spróbuj później.', gracias: 'Dziękujemy! Płatność dotarła i pomaga nam tworzyć kolejne trasy.', cancelado: 'Nic nie pobrano. Możesz słuchać dalej.' },
  de: { titulo: 'Was war es dir wert?', texto: 'Diese Tour ist kostenlos, ob du zahlst oder nicht. Wenn sie dir gefallen hat, wähle, was sie dir wert war. Die Zahlung ist freiwillig und geht an Xolotli, nicht an die Stätte.', ahoraNo: 'Jetzt nicht', abriendo: 'Sichere Zahlung wird geöffnet…', fallo: 'Die Zahlung konnte nicht geöffnet werden. Versuch es später noch einmal.', gracias: 'Danke! Deine Zahlung ist angekommen und hilft uns, weitere Touren zu machen.', cancelado: 'Es wurde nichts abgebucht. Du kannst weiterhören.' },
  pt: { titulo: 'Quanto valeu para você?', texto: 'Este roteiro é gratuito, você pagando ou não. Se gostou, escolha quanto valeu. O pagamento é voluntário e vai para o Xolotli, não para o local.', ahoraNo: 'Agora não', abriendo: 'Abrindo o pagamento seguro…', fallo: 'Não foi possível abrir o pagamento. Tente mais tarde.', gracias: 'Obrigado! Seu pagamento chegou e ajuda a criar mais roteiros.', cancelado: 'Nada foi cobrado. Você pode continuar ouvindo.' },
  it: { titulo: 'Quanto è valso per te?', texto: 'Questo percorso è gratuito, che tu paghi o no. Se ti è piaciuto, scegli quanto è valso. Il pagamento è volontario e va a Xolotli, non al sito.', ahoraNo: 'Non ora', abriendo: 'Apertura del pagamento sicuro…', fallo: 'Impossibile aprire il pagamento. Riprova più tardi.', gracias: 'Grazie! Il tuo pagamento è arrivato e ci aiuta a creare altri percorsi.', cancelado: 'Non è stato addebitato nulla. Puoi continuare ad ascoltare.' },
  ja: { titulo: 'あなたにとって、どれだけの価値がありましたか？', texto: 'このツアーは、お支払いの有無にかかわらず無料です。気に入っていただけたら、価値に見合う金額を選んでください。お支払いは任意で、遺跡ではなくXolotliに届きます。', ahoraNo: '今はしない', abriendo: '安全な決済ページを開いています…', fallo: '決済ページを開けませんでした。しばらくしてからお試しください。', gracias: 'ありがとうございます！お支払いを受け取りました。新しいツアーづくりに役立てます。', cancelado: '請求は発生していません。このまま聞き続けられます。' },
};

export const aporteTexts = (lang: SupportedLanguage): AporteTexts => TEXTS[lang] ?? TEXTS.en;
