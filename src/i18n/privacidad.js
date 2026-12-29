// Aviso de privacidad en los 7 idiomas. Lo leen la app (panel del pie, vía aviso.ts) y scripts/generar-paginas-seo.mjs
// (páginas públicas /privacidad/<idioma>/). Es JavaScript simple a propósito. DEBE decir lo que el servidor realmente guarda
// (pagos/src/index.js): conteos anónimos 60 días, correo de compra ~4 meses, mensajes y reseñas 90 días.

export const PRIVACY = {
  es: {
    title: 'Aviso de privacidad',
    intro: 'Xolotli no usa cookies, no te pide crear una cuenta y no te sigue. Esto es lo único que medimos y por qué.',
    blocks: [
    ['Qué contamos', 'Conteos anónimos para mejorar la app: qué pantallas se abren, qué audios se escuchan y hasta dónde, en qué idioma, desde qué país, de qué tipo de enlace llegaste (buscador, QR, redes) y qué tipo de dispositivo usas (iPhone, Android o computadora) y la familia de tu navegador, nunca el modelo. El país lo deduce el servidor sin guardar tu dirección IP. Al cerrar la app se envía un resumen de la visita, por ejemplo «inicio, sala, ficha; 2 audios; 6 minutos». Ese resumen no lleva número de usuario ni nada que te identifique, y se borra a los 60 días.'],
    ['Qué no hacemos', 'No guardamos tu IP, tu nombre ni tu ubicación: el mapa usa el GPS solo dentro de tu teléfono y nunca lo envía. No usamos cookies, no te seguimos entre visitas ni entre sitios web, y no vendemos ni compartimos datos con anunciantes.'],
    ['Lo que guarda tu teléfono', 'Solo lo necesario para que la app funcione: tu idioma y tema, los audios que descargas para oírlos sin internet y, si compras un pase, un código de la compra y un código técnico de tu teléfono para reconocer el pase en hasta 2 teléfonos. No sirven para rastrearte.'],
    ['Pagos y tu correo', 'Los pagos los procesa Stripe, que tiene su propia política de privacidad y puede usar cookies en su página de pago. Nosotros no vemos ni guardamos los datos de tu tarjeta. Sí recibimos de Stripe el correo que escribes al pagar y lo guardamos junto a tu pase, solo para que puedas recuperarlo y para atender un reembolso. Se borra unos cuatro meses después de tu compra. Al terminar tu compra te enviamos el pase a ese correo. Para eso y para el correo de recuperación usamos un servicio de envío de correos (Resend).'],
    ['Si nos escribes', 'Si nos escribes o dejas una opinión al terminar una ruta, guardamos lo que escribes, las estrellas, el sitio, la parada y el idioma que veías y, solo si tú lo escribes, tu correo para responderte. Se borra a los 90 días. Una opinión solo se publica si marcas el permiso, y siempre sin tu nombre.'],
    ['Tus derechos', 'Para saber qué guardamos de ti (el correo de tu compra o un mensaje tuyo), corregirlo, pedir que lo borremos u oponerte a su uso, escríbenos a contacto@xolotli.com. Los conteos anónimos no se pueden asociar a ti, así que no hay nada que consultar en ellos.'],
    ],
    updated: 'Última actualización: diciembre de 2026.',
  },
  en: {
    title: 'Privacy notice',
    intro: 'Xolotli uses no cookies, asks you for no account and does not follow you around. This is all we measure, and why.',
    blocks: [
    ['What we count', 'Anonymous counts to improve the app: which screens are opened, which audios are played and how far, in which language, from which country, what kind of link brought you here (search engine, QR code, social media) and what type of device you use (iPhone, Android or computer) and your browser family, never the model. The server works out the country without storing your IP address. When you close the app, a summary of the visit is sent, for example “home, room, stop; 2 audios; 6 minutes”. It carries no user number or anything that identifies you, and it is deleted after 60 days.'],
    ['What we do not do', 'We do not store your IP address, name or location: the map uses GPS only inside your phone and never sends it. We use no cookies, we do not follow you across visits or websites, and we do not sell or share data with advertisers.'],
    ['What your phone keeps', 'Only what the app needs to work: your language and theme, the audios you download to hear offline and, if you buy a pass, a purchase code and a technical code for your phone so the pass is recognised on up to 2 phones. They cannot be used to track you.'],
    ['Payments and your email', 'Payments are processed by Stripe, which has its own privacy policy and may use cookies on its payment page. We never see or store your card details. We do receive from Stripe the email you enter when you pay and keep it with your pass, only so you can recover it and so we can handle a refund. It is deleted about four months after your purchase. When you finish your purchase we send your pass to that email. For that and for the recovery email we use an email delivery service (Resend).'],
    ['If you write to us', 'If you write to us or leave a review after a route, we save what you write, the stars, the site, stop and language you were viewing and, only if you type it, your email so we can reply. It is deleted after 90 days. A review is only published if you tick the permission box, and always without your name.'],
    ['Your rights', 'To find out what we keep about you (your purchase email or a message of yours), correct it, ask us to delete it or object to its use, write to contacto@xolotli.com. The anonymous counts cannot be linked to you, so there is nothing to look up in them.'],
    ],
    updated: 'Last updated: December 2026.',
  },
  fr: {
    title: 'Avis de confidentialité',
    intro: "Xolotli n'utilise pas de cookies, ne demande pas de compte et ne vous suit pas. Voici ce que nous mesurons, et pourquoi.",
    blocks: [
    ['Ce que nous comptons', "Des comptages anonymes pour améliorer l'appli : quels écrans sont ouverts, quels audios sont écoutés et jusqu'où, dans quelle langue, depuis quel pays, par quel type de lien vous êtes arrivé (moteur de recherche, QR code, réseaux sociaux) et quel type d'appareil vous utilisez (iPhone, Android ou ordinateur) et la famille de votre navigateur, jamais le modèle. Le serveur déduit le pays sans enregistrer votre adresse IP. À la fermeture de l'appli, un résumé de la visite est envoyé, par exemple « accueil, salle, fiche ; 2 audios ; 6 minutes ». Il ne contient aucun numéro d'utilisateur ni rien qui vous identifie, et il est supprimé après 60 jours."],
    ['Ce que nous ne faisons pas', "Nous n'enregistrons ni votre adresse IP, ni votre nom, ni votre position : la carte utilise le GPS uniquement dans votre téléphone et ne l'envoie jamais. Pas de cookies, pas de suivi entre les visites ou entre les sites, et nous ne vendons ni ne partageons de données avec des annonceurs."],
    ['Ce que garde votre téléphone', "Seulement ce qui est nécessaire au fonctionnement : votre langue et votre thème, les audios téléchargés pour l'écoute hors ligne et, si vous achetez un pass, un code d'achat et un code technique de votre téléphone pour reconnaître le pass sur 2 téléphones au maximum. Ils ne servent pas à vous suivre."],
    ['Paiements et votre e-mail', 'Les paiements sont traités par Stripe, qui a sa propre politique de confidentialité et peut utiliser des cookies sur sa page de paiement. Nous ne voyons ni ne conservons les données de votre carte. En revanche, nous recevons de Stripe l’e-mail saisi au paiement et le conservons avec votre pass, uniquement pour que vous puissiez le récupérer et pour traiter un remboursement. Il est supprimé environ quatre mois après votre achat. À la fin de votre achat, nous envoyons votre pass à cette adresse. Pour cela et pour l’e-mail de récupération, nous utilisons un service d’envoi d’e-mails (Resend).'],
    ['Si vous nous écrivez', 'Si vous nous écrivez ou laissez un avis à la fin d’un parcours, nous enregistrons ce que vous écrivez, les étoiles, le site, l’étape et la langue affichés et, seulement si vous le saisissez, votre e-mail pour vous répondre. Ces données sont supprimées après 90 jours. Un avis n’est publié que si vous cochez l’autorisation, et toujours sans votre nom.'],
    ['Vos droits', 'Pour savoir ce que nous conservons sur vous (l’e-mail de votre achat ou un message), le corriger, demander sa suppression ou vous opposer à son usage, écrivez à contacto@xolotli.com. Les comptages anonymes ne peuvent pas vous être associés : il n’y a donc rien à consulter.'],
    ],
    updated: 'Dernière mise à jour : décembre 2026.',
  },
  pl: {
    title: 'Informacja o prywatności',
    intro: 'Xolotli nie używa plików cookie, nie wymaga konta i cię nie śledzi. Oto wszystko, co mierzymy, i dlaczego.',
    blocks: [
    ['Co liczymy', 'Anonimowe liczniki, które pomagają ulepszać aplikację: jakie ekrany są otwierane, jakie nagrania są odtwarzane i do którego momentu, w jakim języku, z jakiego kraju, jakim rodzajem linku tu trafiłeś (wyszukiwarka, kod QR, media społecznościowe) oraz jakiego typu urządzenia używasz (iPhone, Android lub komputer) i jakiej rodziny przeglądarki, nigdy modelu. Kraj ustala serwer, bez zapisywania twojego adresu IP. Po zamknięciu aplikacji wysyłane jest podsumowanie wizyty, np. „start, sala, karta; 2 nagrania; 6 minut”. Nie zawiera numeru użytkownika ani niczego, co cię identyfikuje, i jest usuwane po 60 dniach.'],
    ['Czego nie robimy', 'Nie zapisujemy adresu IP, imienia ani lokalizacji: mapa używa GPS tylko w twoim telefonie i nigdy go nie wysyła. Nie używamy plików cookie, nie śledzimy cię między wizytami ani stronami i nie sprzedajemy ani nie udostępniamy danych reklamodawcom.'],
    ['Co zapamiętuje telefon', 'Tylko to, co potrzebne do działania aplikacji: język i motyw, nagrania pobrane do słuchania offline oraz, jeśli kupisz karnet, kod zakupu i techniczny kod telefonu, aby rozpoznać karnet na maksymalnie 2 telefonach. Nie służą do śledzenia.'],
    ['Płatności i twój e-mail', 'Płatności obsługuje Stripe, który ma własną politykę prywatności i może używać plików cookie na swojej stronie płatności. Nie widzimy ani nie przechowujemy danych twojej karty. Otrzymujemy natomiast od Stripe e-mail wpisany przy płatności i przechowujemy go razem z karnetem, wyłącznie po to, byś mógł go odzyskać, i by obsłużyć zwrot. Jest usuwany około czterech miesięcy po zakupie. Po zakupie wysyłamy karnet na ten adres. Do tego i do e-maila z odzyskiwaniem używamy usługi wysyłki poczty (Resend).'],
    ['Jeśli do nas piszesz', 'Jeśli do nas piszesz lub zostawiasz opinię po zakończeniu trasy, zapisujemy to, co napiszesz, gwiazdki, miejsce, przystanek i język, który widziałeś, oraz — tylko jeśli go wpiszesz — twój e-mail, aby odpowiedzieć. Dane są usuwane po 90 dniach. Opinia jest publikowana tylko wtedy, gdy zaznaczysz zgodę, i zawsze bez twojego imienia.'],
    ['Twoje prawa', 'Aby dowiedzieć się, co o tobie przechowujemy (e-mail z zakupu lub twoją wiadomość), poprawić to, poprosić o usunięcie albo sprzeciwić się wykorzystaniu, napisz na contacto@xolotli.com. Anonimowych liczników nie da się z tobą powiązać, więc nie ma w nich nic do sprawdzenia.'],
    ],
    updated: 'Ostatnia aktualizacja: grudzień 2026.',
  },
  de: {
    title: 'Datenschutzhinweis',
    intro: 'Xolotli verwendet keine Cookies, verlangt kein Konto und verfolgt dich nicht. Das ist alles, was wir messen, und warum.',
    blocks: [
    ['Was wir zählen', 'Anonyme Zählungen zur Verbesserung der App: welche Bildschirme geöffnet werden, welche Audios abgespielt werden und wie weit, in welcher Sprache, aus welchem Land, über welche Art von Link du gekommen bist (Suchmaschine, QR-Code, soziale Netzwerke) und welche Art von Gerät du nutzt (iPhone, Android oder Computer) sowie die Browserfamilie, niemals das Modell. Das Land ermittelt der Server, ohne deine IP-Adresse zu speichern. Beim Schließen der App wird eine Zusammenfassung des Besuchs gesendet, z. B. „Start, Raum, Station; 2 Audios; 6 Minuten“. Sie enthält keine Nutzernummer und nichts, was dich identifiziert, und wird nach 60 Tagen gelöscht.'],
    ['Was wir nicht tun', 'Wir speichern weder deine IP-Adresse noch Namen oder Standort: Die Karte nutzt GPS nur auf deinem Telefon und sendet es nie. Wir verwenden keine Cookies, verfolgen dich nicht über Besuche oder Websites hinweg und verkaufen oder teilen keine Daten mit Werbetreibenden.'],
    ['Was dein Telefon speichert', 'Nur, was die App zum Funktionieren braucht: Sprache und Design, heruntergeladene Audios für den Offline-Betrieb und, wenn du einen Pass kaufst, ein Kaufcode und ein technischer Code deines Telefons, damit der Pass auf bis zu 2 Telefonen erkannt wird. Sie dienen nicht der Verfolgung.'],
    ['Zahlungen und deine E-Mail', 'Zahlungen wickelt Stripe ab, das eine eigene Datenschutzerklärung hat und auf seiner Bezahlseite Cookies verwenden kann. Wir sehen und speichern deine Kartendaten nicht. Wir erhalten von Stripe aber die E-Mail-Adresse, die du beim Bezahlen eingibst, und speichern sie zusammen mit deinem Pass, nur damit du ihn wiederherstellen kannst und wir eine Erstattung bearbeiten können. Sie wird etwa vier Monate nach dem Kauf gelöscht. Nach dem Kauf schicken wir deinen Pass an diese Adresse. Dafür und für die Wiederherstellungs-E-Mail nutzen wir einen E-Mail-Versanddienst (Resend).'],
    ['Wenn du uns schreibst', 'Wenn du uns schreibst oder nach einer Route eine Bewertung hinterlässt, speichern wir, was du schreibst, die Sterne, den angezeigten Ort, die Station und die Sprache und – nur wenn du sie eingibst – deine E-Mail-Adresse für die Antwort. Die Daten werden nach 90 Tagen gelöscht. Eine Bewertung wird nur veröffentlicht, wenn du das Häkchen setzt, und immer ohne deinen Namen.'],
    ['Deine Rechte', 'Um zu erfahren, was wir über dich speichern (die E-Mail deines Kaufs oder eine Nachricht von dir), es zu berichtigen, die Löschung zu verlangen oder der Nutzung zu widersprechen, schreib an contacto@xolotli.com. Die anonymen Zählungen lassen sich dir nicht zuordnen, es gibt dort also nichts nachzuschlagen.'],
    ],
    updated: 'Zuletzt aktualisiert: Dezember 2026.',
  },
  pt: {
    title: 'Aviso de privacidade',
    intro: 'O Xolotli não usa cookies, não pede cadastro e não segue você. Isto é tudo o que medimos e por quê.',
    blocks: [
    ['O que contamos', 'Contagens anônimas para melhorar o app: quais telas são abertas, quais áudios são ouvidos e até onde, em que idioma, de que país, por que tipo de link você chegou (buscador, QR code, redes sociais) e que tipo de dispositivo você usa (iPhone, Android ou computador) e a família do seu navegador, nunca o modelo. O servidor deduz o país sem guardar seu endereço IP. Ao fechar o app, é enviado um resumo da visita, por exemplo “início, sala, ficha; 2 áudios; 6 minutos”. Ele não leva número de usuário nem nada que identifique você e é apagado após 60 dias.'],
    ['O que não fazemos', 'Não guardamos seu IP, nome nem localização: o mapa usa o GPS só dentro do seu celular e nunca o envia. Não usamos cookies, não seguimos você entre visitas ou sites e não vendemos nem compartilhamos dados com anunciantes.'],
    ['O que seu celular guarda', 'Apenas o necessário para o app funcionar: idioma e tema, os áudios que você baixa para ouvir sem internet e, se comprar um passe, um código da compra e um código técnico do seu celular para reconhecer o passe em até 2 celulares. Eles não servem para rastrear você.'],
    ['Pagamentos e o seu e-mail', 'Os pagamentos são processados pela Stripe, que tem a sua própria política de privacidade e pode usar cookies na sua página de pagamento. Nós não vemos nem guardamos os dados do seu cartão. Recebemos da Stripe o e-mail que você digita ao pagar e o guardamos junto ao seu passe, só para que você possa recuperá-lo e para tratar um reembolso. Ele é apagado cerca de quatro meses após a compra. Ao concluir a compra, enviamos o passe para esse e-mail. Para isso e para o e-mail de recuperação usamos um serviço de envio de e-mails (Resend).'],
    ['Se você nos escreve', 'Se você nos escreve ou deixa uma opinião ao terminar uma rota, guardamos o que você escreve, as estrelas, o local, a parada e o idioma que estava vendo e, só se você digitar, seu e-mail para responder. Os dados são apagados após 90 dias. Uma opinião só é publicada se você marcar a permissão, e sempre sem o seu nome.'],
    ['Seus direitos', 'Para saber o que guardamos sobre você (o e-mail da compra ou uma mensagem sua), corrigir, pedir que apaguemos ou se opor ao uso, escreva para contacto@xolotli.com. As contagens anônimas não podem ser associadas a você, então não há nada para consultar nelas.'],
    ],
    updated: 'Última atualização: dezembro de 2026.',
  },
  it: {
    title: 'Informativa sulla privacy',
    intro: 'Xolotli non usa cookie, non ti chiede di creare un account e non ti segue. Questo è tutto ciò che misuriamo e perché.',
    blocks: [
    ['Cosa contiamo', 'Conteggi anonimi per migliorare l’app: quali schermate si aprono, quali audio si ascoltano e fino a che punto, in quale lingua, da quale paese, da che tipo di link sei arrivato (motore di ricerca, QR, social) e che tipo di dispositivo usi (iPhone, Android o computer) e la famiglia del tuo browser, mai il modello. Il paese lo deduce il server senza salvare il tuo indirizzo IP. Alla chiusura dell’app viene inviato un riepilogo della visita, per esempio «inizio, sala, scheda; 2 audio; 6 minuti». Quel riepilogo non contiene alcun numero utente né nulla che ti identifichi, e viene cancellato dopo 60 giorni.'],
    ['Cosa non facciamo', 'Non salviamo il tuo IP, il tuo nome né la tua posizione: la mappa usa il GPS solo dentro il tuo telefono e non lo invia mai. Non usiamo cookie, non ti seguiamo tra una visita e l’altra né tra siti web, e non vendiamo né condividiamo dati con gli inserzionisti.'],
    ['Cosa conserva il tuo telefono', 'Solo ciò che serve al funzionamento dell’app: la lingua e il tema, gli audio che scarichi per ascoltarli senza internet e, se acquisti un pass, un codice dell’acquisto e un codice tecnico del telefono per riconoscere il pass su un massimo di 2 telefoni. Non servono a rintracciarti.'],
    ['Pagamenti e la tua e-mail', 'I pagamenti sono gestiti da Stripe, che ha una propria informativa sulla privacy e può usare cookie sulla sua pagina di pagamento. Non vediamo né conserviamo i dati della tua carta. Riceviamo però da Stripe l’e-mail che inserisci al pagamento e la conserviamo insieme al tuo pass, solo perché tu possa recuperarlo e per gestire un rimborso. Viene cancellata circa quattro mesi dopo l’acquisto. Al termine dell’acquisto inviamo il pass a quell’indirizzo. Per questo e per l’e-mail di recupero usiamo un servizio di invio e-mail (Resend).'],
    ['Se ci scrivi', 'Se ci scrivi o lasci un’opinione al termine di un percorso, salviamo ciò che scrivi, le stelle, il sito, la tappa e la lingua che stavi vedendo e, solo se lo digiti, la tua e-mail per risponderti. I dati vengono cancellati dopo 90 giorni. Un’opinione viene pubblicata solo se spunti il permesso, e sempre senza il tuo nome.'],
    ['I tuoi diritti', 'Per sapere cosa conserviamo su di te (l’e-mail dell’acquisto o un tuo messaggio), correggerlo, chiederne la cancellazione o opporti al suo uso, scrivi a contacto@xolotli.com. I conteggi anonimi non possono essere associati a te, quindi non c’è nulla da consultare.'],
    ],
    updated: 'Ultimo aggiornamento: dicembre 2026.',
  },
  ja: {
    title: 'プライバシーについて',
    intro: 'Xolotliはクッキーを使わず、アカウントの作成も求めず、あなたを追跡しません。計測しているもののすべてと、その理由をご説明します。',
    blocks: [
    ['数えているもの', 'アプリを改善するための匿名の集計です。どの画面が開かれたか、どの音声がどこまで再生されたか、使用言語、国、どんなリンクから来たか（検索エンジン、QRコード、SNS）、端末の種類（iPhone、Android、パソコン）とブラウザの系統を数えます。機種名は扱いません。国はサーバーが判断し、IPアドレスは保存しません。アプリを閉じると、たとえば「ホーム、展示室、詳細、音声2件、6分」のような訪問のまとめが送られます。このまとめにはユーザー番号など個人を特定するものは含まれず、60日後に削除されます。'],
    ['していないこと', 'IPアドレス、お名前、位置情報は保存しません。地図はGPSをお使いのスマートフォンの中だけで使い、送信することはありません。クッキーは使わず、訪問やサイトをまたいであなたを追跡せず、広告主にデータを販売・共有することもありません。'],
    ['スマートフォンに保存されるもの', 'アプリの動作に必要なものだけです。言語とテーマ、インターネットなしで聞くためにダウンロードした音声、そしてパスを購入した場合は購入コードと、最大2台のスマートフォンでパスを認識するための技術コードです。これらはあなたを追跡するためのものではありません。'],
    ['お支払いとメールアドレス', 'お支払いはStripeが処理します。Stripeには独自のプライバシーポリシーがあり、決済ページでクッキーを使うことがあります。カード情報は当方では見ることも保存することもありません。支払い時に入力されたメールアドレスはStripeから受け取り、パスを取り戻せるようにするため、また返金に対応するためだけに、パスとあわせて保存します。購入から約4か月後に削除されます。購入が完了すると、そのアドレスにパスをお送りします。この送信と復旧用のメールには、メール送信サービス（Resend）を使っています。'],
    ['ご連絡をいただいたとき', 'ご連絡をいただいた場合や、ルートの最後に感想を残していただいた場合は、書かれた内容、星の数、閲覧中のサイトと停留所と言語、そして入力された場合に限り、返信のためのメールアドレスを保存します。データは90日後に削除されます。感想は、許可にチェックを入れた場合にのみ公開され、お名前は載せません。'],
    ['あなたの権利', '当方が保存しているあなたの情報（購入時のメールアドレスやメッセージ）の確認、訂正、削除、利用への異議は、contacto@xolotli.com までご連絡ください。匿名の集計はあなたと結びつけることができないため、確認できるものはありません。'],
    ],
    updated: '最終更新：2026年12月。',
  },
};

export const privacyText = (lang) => PRIVACY[lang] || PRIVACY.es;
