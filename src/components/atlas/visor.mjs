const cssText=":host{display:block;background:#f7f4ec;color:#202821;--jade:#07584f;--pink:#bd1048;--line:#dbd7ca;--paper:#fffdf7;--muted:#595e52;font:15px/1.45 system-ui,sans-serif;text-align:left}\n*{box-sizing:border-box}button,input,select{font:inherit;color:inherit;max-width:100%;border:1px solid var(--line);padding:9px 12px;background:var(--paper);border-radius:12px;min-height:44px;min-width:0}button,select{cursor:pointer;font-size:14px;font-weight:650}button:hover,select:hover{border-color:var(--jade)}button:focus-visible,input:focus-visible,select:focus-visible,summary:focus-visible{outline:3px solid #e09532;outline-offset:2px}.on,.primary{color:white;background:var(--jade);border-color:var(--jade)}button:disabled{opacity:.46;cursor:default}a{color:var(--jade);overflow-wrap:anywhere}h1,h2,p{margin:0}h1,h2,.brand{font:normal 38px/1.07 Georgia,serif;letter-spacing:-.8px;text-wrap:balance}h2{font-size:29px}h1{max-width:22em}.brand{font-size:27px;font-weight:bold;display:flex;align-items:center;gap:9px}.brand img{width:78px;clip-path:inset(0 46% 0 0);margin-right:-33px;mix-blend-mode:multiply}\n.root{max-width:1140px;margin:auto;padding:0 20px 18px}.top,.row,.head,.controls,.foot,.bar,.layers,.between{display:flex;align-items:center;gap:9px}.top,.head,.bar,.between{justify-content:space-between}.top{border-bottom:1px solid var(--line);padding:14px 0;flex-wrap:wrap}.top select{border-radius:25px;max-width:260px}.head{margin:19px 0 16px;align-items:flex-end}.small,small{font-size:11px;text-transform:uppercase;letter-spacing:1.45px;font-weight:760;color:var(--jade)}h1{margin-top:4px}.search{display:flex;align-items:center;justify-content:center;gap:10px;min-height:48px;padding:10px 19px;border-radius:30px;flex-shrink:0;text-align:left}.glass{width:15px;height:15px;display:inline-block;border:2px solid currentColor;border-radius:50%;position:relative;flex:none}.glass:after{content:'';position:absolute;bottom:-4px;right:-5px;width:7px;height:2px;background:currentColor;transform:rotate(45deg)}\n.grid{display:grid;grid-template-columns:minmax(0,1.56fr) minmax(315px,1fr);gap:15px}.panel,.board{border:1px solid var(--line);border-radius:21px;overflow:hidden;background:var(--paper);min-width:0}.board{display:flex;flex-direction:column}.layers{gap:5px;padding:8px 10px;flex-wrap:wrap;border-bottom:1px solid var(--line)}.layers button{border-radius:18px;font-size:13px;min-height:39px;padding:7px 12px}.layers button:not(.on){border-color:transparent}\n.viewport{position:relative;isolation:isolate;overflow:hidden;flex:1;min-height:510px;touch-action:none;cursor:grab;background-color:#eae6d9;background-image:radial-gradient(#bdb59952 .85px, transparent 1px);background-size:10px 10px}.viewport:active{cursor:grabbing}\n.paper{position:absolute;pointer-events:none;user-select:none;max-width:none}.overlay{position:absolute;inset:0;pointer-events:none}.overlay button{position:absolute;transform:translate(-50%,-50%);pointer-events:auto;touch-action:none;display:grid;place-items:center;border:none;background:transparent;min-height:0;padding:0}.marker{width:43px;height:43px;z-index:3}.marker span,.badge{display:grid;place-items:center;min-width:29px;height:29px;border-radius:40px;background:var(--jade);color:white;box-shadow:0 1px 5px #27342144;border:2px solid #fffdf7;font-size:12px;padding:0 5px;font-weight:750}.marker span{border-style:dashed}.marker.many span{min-width:37px;height:35px;border-style:solid;box-shadow:0 0 0 4px #07584f30,0 1px 6px #27342155}.marker.current{z-index:5}.marker.current span,.r.active .badge,.r:hover .badge,.marker:hover span{background:var(--pink);box-shadow:0 0 0 5px #bd104828,0 1px 5px #30231c42}.marker.current span{min-width:35px;height:35px;font-size:14px}.marker.old span{background:#94601b}.r{position:absolute;pointer-events:auto;border:1px solid #38695f6b;background:#12675620;display:grid;place-items:center}.r.active{background:#cb145531;border:2px solid var(--pink)}.r .badge{font-size:11px;min-width:25px;height:25px}.label,.street{position:absolute;transform:translate(-50%,-50%);font-weight:670;text-align:center;color:#214b40;line-height:1.07;font-size:12px;white-space:nowrap;text-shadow:0 0 3px #fff,0 0 4px #fff;pointer-events:none}.overlay .rl{background:transparent;color:#124f46;font-weight:700;font-size:12px;min-height:30px;line-height:1.05;overflow-wrap:anywhere;padding:2px 3px;border-radius:7px}.overlay .rl.active{color:white;background:var(--pink)}.street{font-weight:560;opacity:.83;color:#655d50;font-size:11px;text-shadow:0 0 3px #fff,1px 1px 3px #fff,-1px -1px 2px #fff}.bar{padding:8px 11px;gap:6px;border-top:1px solid var(--line);font-size:12px;color:var(--muted)}.controls{gap:4px}.controls button{min-width:42px;font-size:20px;padding:3px 9px;border-radius:13px}.controls button.fit{font-size:12px}.north{position:absolute;top:10px;left:10px;font-size:12px;font-weight:800;text-align:center;background:#fffdf4e0;color:#24443c;border-radius:20px;padding:6px 10px;line-height:1.1;pointer-events:none;z-index:6}.north:before{content:'↑';font-size:19px;display:block}\n.hero{height:174px;position:relative;overflow:hidden}.hero img{width:100%;height:100%;object-fit:cover}.credit{position:absolute;bottom:9px;left:10px;color:white;background:#13251ed6;padding:4px 9px;font-size:11px;border-radius:12px}.content{padding:19px}.content h2{margin:10px 0 12px}.where{font-weight:660;color:var(--jade);font-size:14px}.notice{font-size:14px;margin:14px 0;color:#514f43;border-left:3px solid #ca8136;padding:2px 0 2px 10px}.notice a{font-weight:650}.action{border:0;background:var(--pink);color:#fff;width:100%;border-radius:28px;margin:5px 0 10px}.row>*{flex:1}.muted,.foot,.fine,.bar a{font-size:12px;color:var(--muted)}.foot{margin:13px 0;justify-content:space-between;flex-wrap:wrap}.fine{padding:8px 0}.status{font-size:13px;line-height:1.3;min-height:18px;color:var(--jade);text-align:center}.swatches{display:flex;gap:15px;flex-wrap:wrap}.swatches span:before{content:'';display:inline-block;width:10px;height:10px;border-radius:12px;margin-right:6px;background:var(--jade)}.swatches span+span:before{background:var(--pink)}\ndialog{background:var(--paper);color:inherit;border:1px solid var(--line);border-radius:22px;padding:18px;width:min(560px,96vw);max-height:94dvh;box-shadow:0 25px 70px #233b3550}dialog::backdrop{background:#17221eb0}dialog input,dialog select{width:100%;margin-top:10px;font-size:16px}.results{max-height:53dvh;overflow:auto;margin-top:10px}.results button{display:block;text-align:left;border:0;border-top:1px solid var(--line);width:100%;border-radius:0;padding:12px 5px;font-size:15px}.results button:hover{background:#eef2e9}.results button span{display:block;font-weight:450;color:var(--muted);font-size:13px;margin-top:4px}.results button b{color:var(--jade);font-size:12px;margin-right:8px}summary{cursor:pointer;color:var(--jade);font-weight:600}details{padding:8px 0;border-top:1px solid var(--line);font-size:13px}details p{margin:9px 0}.sequence{background:linear-gradient(165deg,#e7e5d6 35%,#c2d1ba 35%,#92ac96 59%,#356b5d 59%,#104b40);display:flex;flex-direction:column-reverse;align-items:center;justify-content:space-evenly;gap:6px;position:absolute;inset:0;pointer-events:auto}.sequence button{text-align:left;width:70%;min-height:54px;border-radius:16px;position:relative;transform:none;display:block;padding:10px 14px;background:#fffdf5;color:var(--jade)}.sequence button.active{background:var(--pink);color:white}.sequence .sun{border-radius:50%;width:103px;height:103px;position:absolute;top:20px;right:9%;background:#e2a357}.sequence strong{color:#183934;position:relative;letter-spacing:.8px;font-size:12px}\n@media(max-width:760px){.root{padding:0 10px 14px}.top{gap:5px;padding:9px 0}.top select{font-size:13px;padding:7px 9px;max-width:45vw}.top .between{flex:1;justify-content:end;gap:5px}.brand{font-size:22px;gap:5px}.brand img{width:52px;margin-right:-22px}.top .small{display:none}.head{margin:12px 2px;display:block}.head h1{font-size:26px;max-width:none}.search{width:100%;min-height:44px;margin-top:10px}.grid{display:flex;flex-direction:column;gap:10px}.viewport{min-height:0;flex:none;height:clamp(324px,48dvh,480px)}.bar{font-size:11px;padding:6px 8px}.controls button{min-width:40px;font-size:18px}.layers{gap:2px;padding:5px}.layers button{padding:6px 8px;font-size:12px}.hero{height:97px}.content{padding:13px}.content h2{font-size:25px}.panel,.board{border-radius:16px}.marker span{min-width:25px;height:25px;font-size:11px}.r .badge{min-width:21px;height:21px;font-size:10px;border-width:1px}.overlay .rl,.label{font-size:10px}.street{font-size:10px}.small,small{font-size:10px}.top .between select:last-child{max-width:72px}.top .between select:first-child{max-width:min(43vw,220px)}.north{font-size:9px;padding:3px 6px}.foot{font-size:11px}}\n@media(max-width:365px){.brand img{display:none}.top .between select:first-child{max-width:39vw}.root{padding:0 6px}}\n.selected{display:none}\n.spot{background:#fffdf2e8;border-radius:6px;padding:4px 6px;font-size:11px;text-overflow:ellipsis;overflow:hidden}\n.spot.chosen{background:#fffdf5;color:var(--pink);font-weight:780;box-shadow:0 1px 7px #39290822}\n@media(max-width:760px){.selected{display:block;font-size:14px;color:var(--pink);padding:10px 13px 0;font-weight:750}.sequence button{font-size:12px;padding:6px 9px;min-height:43px}.sequence strong{max-width:80%;font-size:11px}.sequence{gap:3px}.viewport:has(.sequence){touch-action:pan-y}.bar{flex-wrap:wrap}.credit{max-width:90%}}\n.sequence{background:linear-gradient(#ecdab9,#fff9e4 47%,#82a785)}\n.sequence .sun{width:82px;height:82px;right:73%;top:7%}\n.hills{position:absolute;width:100%;height:100%;inset:0}\n.sequence button{width:min(73%,363px);box-shadow:0 4px 18px #082c2f38;line-height:1.21}\n.sequence strong{background:#faf7e7eb;border-radius:15px;padding:5px 12px;text-align:center}\n.sequence button span{display:block;margin-top:3px;font-size:.86em;font-weight:500}\n@media(max-height:760px) and (max-width:760px){.sequence button span{display:none}}\n.chac{position:absolute;inset:0;background:radial-gradient(ellipse,#9fbb8c,#588270);pointer-events:auto}\n.chac svg{position:absolute;inset:0;width:100%;height:100%}\n.chac button{width:39%;max-width:186px;padding:7px;min-height:39px;font-size:clamp(11px,2.5vw,14px);background:#fffdf4;color:#064f43;box-shadow:0 3px 10px #213d3144;line-height:1.15}\n.chac button.active{background:var(--pink);color:white}\n.chac strong{position:absolute;top:5%;right:4%;font-size:11px;color:white;width:47%;text-align:right}\n";
const translations={
site:'Sitio|Site|Site|Miejsce|Ort|Local|Sito',
map:'Mapa|Map|Carte|Mapa|Karte|Mapa|Mappa',
area:'Zona|Zone|Zone|Strefa|Bereich|Zona|Zona',
room:'Sala|Room|Salle|Sala|Saal|Sala|Sala',
search:'Buscar obra o zona|Find an artwork or area|Chercher une œuvre ou une zone|Szukaj dzieła lub strefy|Werk oder Bereich suchen|Buscar obra ou zona|Cerca opera o zona',
find:'Buscar parada o zona|Find a stop or area|Chercher un arrêt ou une zone|Szukaj przystanku lub strefy|Station oder Bereich suchen|Buscar parada ou zona|Cerca tappa o zona',
previous:'Anterior|Previous|Précédent|Wstecz|Zurück|Anterior|Indietro',
next:'Siguiente|Next|Suivant|Dalej|Weiter|Próxima|Avanti',
open:'Abrir parada|Open stop|Ouvrir la fiche|Otwórz opis|Station öffnen|Abrir parada|Apri tappa',
list:'Todas las paradas|All stops|Tous les arrêts|Wszystkie przystanki|Alle Stationen|Todas as paradas|Tutte le tappe',
zone:'Solo se conoce la zona. Elige una referencia visible.|Only the area is known. Use a visible landmark.|Seule la zone est connue. Repérez un point visible.|Znana jest tylko strefa. Znajdź punkt orientacyjny.|Nur der Bereich ist bekannt. Orientiere dich an sichtbaren Merkmalen.|Só a zona é conhecida. Procure uma referência visível.|È nota solo la zona. Cerca un punto di riferimento.',
byRoom:'Sala de referencia. Busca la cédula de la obra.|Room only. Look for the exhibit label.|Salle de référence. Cherchez le cartel de l’œuvre.|Wskazana jest sala. Poszukaj podpisu przy eksponacie.|Der Saal ist markiert. Suche das Objektschild.|Sala de referência. Procure a etiqueta da obra.|Sala di riferimento. Cerca la didascalia dell’opera.',
story:'Puedes escucharla en cualquier punto del sitio.|You can listen to it anywhere at the site.|Vous pouvez l’écouter n’importe où sur le site.|Możesz jej posłuchać w dowolnym miejscu.|Du kannst sie überall vor Ort anhören.|Você pode ouvi-la em qualquer ponto do local.|Puoi ascoltarla in qualsiasi punto del sito.',
catalog:'Posición aproximada. Guíate por la señalización del sitio.|Approximate position. Follow the signs at the site.|Position approximative. Suivez les panneaux du site.|Przybliżona pozycja. Kieruj się znakami na miejscu.|Ungefähre Position. Folge der Beschilderung vor Ort.|Posição aproximada. Siga as placas do local.|Posizione approssimativa. Segui i cartelli del sito.',
diagram:'Plano orientativo. Posición aproximada.|Schematic plan. Approximate position.|Schéma indicatif. Position approximative.|Plan poglądowy. Pozycja przybliżona.|Schematischer Plan. Ungefähre Position.|Planta ilustrativa. Posição aproximada.|Pianta indicativa. Posizione approssimativa.',
interior:'Posición aproximada en el plano. Busca la cédula en la sala.|Approximate position on the plan. Look for the label in the room.|Position approximative sur le plan. Cherchez le cartel dans la salle.|Przybliżona pozycja na planie. Poszukaj podpisu w sali.|Ungefähre Position im Plan. Suche das Schild im Raum.|Posição aproximada na planta. Procure a etiqueta na sala.|Posizione approssimativa sulla pianta. Cerca la didascalia in sala.',
reference:'Posición aproximada. Guíate por la señalización del sitio.|Approximate position. Follow the signs at the site.|Position approximative. Suivez les panneaux du site.|Przybliżona pozycja. Kieruj się znakami na miejscu.|Ungefähre Position. Folge der Beschilderung vor Ort.|Posição aproximada. Siga as placas do local.|Posizione approssimativa. Segui i cartelli del sito.',
compare:'Posición aproximada. Guíate por la señalización del sitio.|Approximate position. Follow the signs at the site.|Position approximative. Suivez les panneaux du site.|Przybliżona pozycja. Kieruj się znakami na miejscu.|Ungefähre Position. Folge der Beschilderung vor Ort.|Posição aproximada. Siga as placas do local.|Posizione approssimativa. Segui i cartelli del sito.',
approx:'Referencias aproximadas · Sin navegación GPS|Approximate landmarks · No GPS guidance|Repères approximatifs · Sans guidage GPS|Punkty orientacyjne · Bez nawigacji GPS|Ungefähre Lage · Keine GPS-Navigation|Referências aproximadas · Sem navegação GPS|Riferimenti indicativi · Senza navigazione GPS',
reset:'Ver todo|Fit map|Vue entière|Cały plan|Alles zeigen|Ver tudo|Mostra tutto',
close:'Cerrar|Close|Fermer|Zamknij|Schließen|Fechar|Chiudi',
zoom:'Acercar|Zoom in|Agrandir|Powiększ|Vergrößern|Ampliar|Ingrandisci',
out:'Alejar|Zoom out|Réduire|Pomniejsz|Verkleinern|Reduzir|Riduci',
empty:'Prueba otro nombre, sala o número.|Try another name, room or number.|Essayez un autre nom, une salle ou un numéro.|Wpisz inną nazwę, salę lub numer.|Versuche einen anderen Namen, Saal oder eine Nummer.|Tente outro nome, sala ou número.|Prova un altro nome, sala o numero.',
all:'Todas las zonas|All areas|Toutes les zones|Wszystkie strefy|Alle Bereiche|Todas as zonas|Tutte le zone',
group:'Paradas cercanas|Nearby stops|Arrêts proches|Pobliskie przystanki|Nahe Stationen|Paradas próximas|Tappe vicine',
theme:'Tema de la planta alta|Upper floor theme|Thème à l’étage|Temat piętra|Thema im Obergeschoss|Tema do andar superior|Tema del piano superiore',
select:'Selecciona una sala o una parada.|Select a room or stop.|Sélectionnez une salle ou un arrêt.|Wybierz salę lub przystanek.|Wähle einen Saal oder eine Station.|Escolha uma sala ou parada.|Scegli una sala o una tappa.',
photo:'Foto del sitio|Site photo|Photo du site|Zdjęcie miejsca|Foto des Ortes|Foto do local|Foto del sito',
preview:'Propuesta de mapas|Map preview|Aperçu des cartes|Podgląd map|Kartenvorschau|Prévia dos mapas|Anteprima mappe',
sources:'Fuentes y créditos|Sources and credits|Sources et crédits|Źródła i autorzy|Quellen und Bildnachweise|Fontes e créditos|Fonti e crediti',
language:'Idioma|Language|Langue|Język|Sprache|Idioma|Lingua',
court:'Patio central|Courtyard|Cour centrale|Dziedziniec|Innenhof|Pátio central|Cortile',
umbrella:'Paraguas|Umbrella|Parapluie|Parasol|Schirm|Guarda-sol|Ombrello',
entrance:'Entrada|Entrance|Entrée|Wejście|Eingang|Entrada|Ingresso',
lobby:'Vestíbulo|Lobby|Hall|Hol|Foyer|Saguão|Atrio',
pa0:'Identidades|Identities|Identités|Tożsamości|Identitäten|Identidades|Identità',
pa1:'Fiestas y rituales|Rituals|Rituels|Święta|Rituale|Rituais|Rituali',
pa2:'Textiles|Textiles|Textiles|Tkaniny|Textilien|Têxteis|Tessuti',
pa3:'Comidas|Food|Cuisine|Jedzenie|Essen|Comidas|Cibo',
pa4:'Pueblos y lenguas|Peoples|Peuples|Ludy i języki|Völker|Povos|Popoli',
short1:'Introducción|Introduction|Introduction|Wstęp|Einführung|Introdução|Introduzione',
short2:'Poblamiento|Settlement|Peuplement|Osadnictwo|Besiedlung|Povoamento|Popolamento',
short3:'Preclásico|Preclassic|Préclassique|Preklasyk|Präklassik|Pré-clássico|Preclassico',
short5:'Toltecas|Toltec|Toltèques|Toltekowie|Tolteken|Toltecas|Toltechi',
short8:'Costa del Golfo|Gulf Coast|Côte du Golfe|Zatoka|Golfküste|Costa do Golfo|Costa del Golfo',
short10:'Occidente|West|Ouest|Zachód|Westen|Oeste|Occidente',
short11:'Norte|North|Nord|Północ|Norden|Norte|Nord',
levels:'Sectores|Sectors|Secteurs|Sektory|Sektoren|Setores|Settori',
sequence:'Orden de visita · Sin escala|Visit order · Not to scale|Ordre de visite · Sans échelle|Kolejność zwiedzania · Bez skali|Reihenfolge · Ohne Maßstab|Ordem da visita · Sem escala|Ordine di visita · Non in scala',
stop:'Parada|Stop|Arrêt|Przystanek|Station|Parada|Tappa',
of:'de|of|sur|z|von|de|di',
draft:'Parada elegida|Selected stop|Arrêt choisi|Wybrany przystanek|Gewählte Station|Parada escolhida|Tappa scelta'
};
const alias={
 mna_s06_piedra_sol:'calendario azteca aztec calendar sun stone pierre du soleil calendrier aztèque kamień słońca kalendarz aztecki sonnenstein aztekenkalender pedra do sol calendário asteca pietra del sole calendario azteco',
 chz_17_monumento_1_el_rey:'dador del agua dador de agua el rey relief water giver king roi władca könig rei re',
 mna_s00_monolito_tlaloc:'tlaloc lluvia rain',
 chz_02_museo_portal_inframundo:'portal al inframundo monumento 9 portal to the underworld'
};
const norm=v=>String(v).toLowerCase().replace(/ł/g,'l').replace(/ß/g,'ss').replace(/œ/g,'oe').replace(/æ/g,'ae').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim().replace(/\bpacal\b/g,'pakal').replace(/(\D)(\d)/g,'$1 $2').replace(/\b0+(\d)/g,'$1').replace(/ +/g,' ');
function searchIndex(s){
 return s.p.map((p,i)=>{const z=s.zones[p.z],prefix=s.id==='mna'?translations.room:translations.area;
 return {i,norm:norm([p.id,p.t.join(' '),z.t.join(' '),...prefix.split('|').map(t=>t+' '+z.n),alias[p.id]||'',p.osm].join(' ')),titles:p.t.map(norm),zone:z.n}})
}
function findStops(idx,q){
 const v=norm(q).replace(/^m (\d+)$/,'monumento $1').replace(/^t (\d+)$/,'terraza $1'),tokens=v.split(' '),m=/^(?:sala|salle|saal|room|zone|zona|bereich|strefa|area)?\s*(\d+)$/.exec(v);
 return idx.filter(x=>m?x.zone===Number(m[1]):/^(?:monumento|terraza|monument|terrace) \d+$/.test(v)?(' '+x.norm+' ').includes(' '+v+' '):tokens.every(t=>/^\d+$/.test(t)?x.norm.split(' ').includes(t):x.norm.includes(t))).sort((a,b)=>Number(b.titles.includes(v))-Number(a.titles.includes(v))).map(x=>x.i)
}

// Xolotli · visor aislado. Todas las coordenadas son editoriales.
const E=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const pad=n=>String(n).padStart(2,'0');
const clip=(n,a,b)=>Math.min(b,Math.max(a,n));
const getText=(key,l)=>(translations[key]||'').split('|')[l]||'';
function mountXolotli(host,db,asset,settings={}){
 const root=host.shadowRoot||host.attachShadow({mode:'open'}), $=q=>root.querySelector(q), all=q=>[...root.querySelectorAll(q)];
 // order: por dónde avanza «Siguiente». Con un recorrido en curso son sus paradas; sin recorrido, todas las del sitio.
 let route=settings.route||[],order=[];
 const setOrder=()=>{const r=[...new Set(route)].map(id=>s.p.findIndex(x=>x.id===id)).filter(i=>i>=0);order=r.length?r:s.p.map((_,i)=>i)},num=i=>{const k=order.indexOf(i);return k<0?'•':pad(k+1)};
 let lang=Math.max(0,db.langs.indexOf(settings.lang||'es')),s,idx,p,F,theme=null,zoom=1,mx=0,my=0,drag=null,moved=false,scale=1;
 const T=k=>getText(k,lang),museum=()=>s.id==='mna',chac=()=>s.id==='chacchoben',cz=()=>s.id==='chalcatzingo'||chac(),name=q=>q.t[lang],zPrefix=()=>T(museum()?'room':'area'),zLabel=z=>zPrefix()+' '+pad(z.n)+' · '+name(z),layerName=f=>f==='map'?T('map'):f==='seq'?T('levels'):s.layers[f][2][lang];
 function start(key,id){
  s=db.sites[key]||Object.values(db.sites)[0];idx=searchIndex(s);setOrder();
  const def={museo_frida_kahlo:'fri_01_',xochicalco:'xoc_13_',tacos:'taco_10_',chacchoben:'chc_03_'};
  p=s.p.find(x=>x.id===id)||s.p.find(x=>def[s.id]&&x.id.startsWith(def[s.id]))||s.p.find(x=>x.id===s.cover)||s.p[0];F=cz()&&p.f==='map'&&(!id||!p.pt)?'seq':p.f;reset();draw()
 }
 function reset(){zoom=1;mx=0;my=0;theme=null}
 function draw(){
  const choices=[...Object.keys(s.layers),...(cz()?['seq']:[])];
  root.innerHTML='<style>'+cssText+'</style><div class="root" lang="'+db.langs[lang]+'"><header class="top"><div class="brand"><img src="'+asset('logo')+'" alt="">Xolotli</div>'+(settings.fixed?'':'<span class="small">'+T('preview')+'</span>')+'<div class="between">'+(settings.fixed?'':'<select id="site" aria-label="'+T('site')+'">'+Object.values(db.sites).map(q=>'<option value="'+q.id+'" '+(q.id===s.id?'selected':'')+'>'+E(lang?q.name[lang]:q.short)+'</option>').join('')+'</select>')+(settings.fixed?'':'<select id="language" aria-label="'+T('language')+'">'+db.langs.map((l,i)=>'<option value="'+i+'" '+(lang===i?'selected':'')+'>'+l.toUpperCase()+'</option>').join('')+'</select>')+'</div></header>'+
  '<div class="head"><div><small>'+(F==='map'?T('map'):T('map')+' &nbsp; / &nbsp; '+E(layerName(F)))+'</small><h1>'+E(s.name[lang])+'</h1></div><button class="search primary"><i class="glass"></i>'+T(museum()?'search':'find')+'</button></div>'+
  '<div class="grid"><section class="board">'+(choices.length>1?'<div class="layers">'+choices.map(f=>'<button data-layer="'+f+'" class="'+(f===F?'on':'')+'" aria-pressed="'+(f===F)+'">'+E(layerName(f))+'</button>').join('')+'</div>':'')+
  '<div class="viewport" tabindex="0" role="region" aria-label="'+E(s.name[lang])+'">'+(F!=='seq'?'<img class="paper" alt="" draggable="false" src="'+asset(s.layers[F][0])+'">':'')+'<div class="overlay"></div>'+(F==='map'?'<span class="north">N</span>':'')+'</div>'+
  '<div class="selected" aria-live="polite"></div><div class="bar"><span>'+((F==='map'||F==='catedral')?'<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a> · ODbL':E(layerName(F)))+'</span><div class="controls" '+(F==='seq'?'style="display:none"':'')+'><button id="minus" aria-label="'+T('out')+'">−</button><button id="plus" aria-label="'+T('zoom')+'">+</button><button class="fit">'+T('reset')+'</button></div></div></section><article class="panel"></article></div>'+
  '<div class="foot"><span>'+T('approx')+'</span><span class="swatches"><span>'+T('group')+'</span><span>'+T('draft')+'</span></span></div>'+
  '<details><summary>'+T('sources')+'</summary><p>Xolotli &nbsp; / &nbsp; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors · ODbL 1.0</a></p><p>'+T('photo')+' · <a target="_blank" rel="noopener" href="'+E(s.photo[2])+'">'+E(s.photo[0])+'</a> · <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/'+(s.photo[1].includes('SA')?'by-sa/':'by/')+s.photo[1].split(' ').pop()+'/">'+E(s.photo[1])+'</a></p></details></div><dialog></dialog>';
  if($('#site'))$('#site').onchange=e=>start(e.target.value);
  if($('#language'))$('#language').onchange=e=>{lang=+e.target.value;draw()};
  $('.search').onclick=()=>search();all('[data-layer]').forEach(b=>b.onclick=()=>switchLayer(b.dataset.layer));
  $('#plus').onclick=()=>magnify(1.5);$('#minus').onclick=()=>magnify(1/1.5);$('.fit').onclick=()=>{reset();paint();card()};
  bind();card();watch.disconnect();watch.observe($('.viewport'));paint();
 }
 function switchLayer(f){
  if(f===F)return;
  F=f;reset();let a=s.p.filter(x=>x.f===F);
  if(F!=='seq'&&p.f!==F&&a.length)p=a.find(x=>x.pt)||a[0];
  if(F==='map'&&cz()&&!p.pt)p=s.p[0];if(F==='seq'&&p.f!=='map')p=s.p[0];draw()
 }
 function card(){
  const j=s.p.indexOf(p),k=order.indexOf(j),prev=order[k-1],next=order[k+1],z=s.zones[p.z],selected=F===p.f||F==='seq',upper=museum()&&F==='PA';
  let text=T(p.quality==='room'?'byRoom':p.quality);
  if(F==='seq'&&p.quality==='catalog')text=T('sequence');
  const photo=asset(s.id);$('.selected').textContent=upper?(theme===null?layerName(F):db.upper[theme][1][lang]):selected?(k<0?'':num(j)+' · ')+name(p):layerName(F);
  $('.panel').innerHTML=(photo?'<div class="hero"><img alt="'+E(T('photo')+' · '+s.name[lang])+'" src="'+photo+'"><span class="credit">'+T('photo')+' · '+E(lang?s.name[lang]:s.short)+'</span></div>':'')+'<div class="content">'+
  (upper?'<small>'+T('theme')+'</small><h2>'+E(theme===null?layerName('PA'):db.upper[theme][1][lang])+'</h2><p class="notice">'+T('diagram')+'</p><button id="return" class="primary">'+layerName('PB')+'</button>':
   !selected?'<small>'+T('map')+'</small><h2>'+E(lang?s.name[lang]:s.short)+'</h2><p class="notice">'+T('select')+'</p><button class="primary" id="return">'+E(layerName(p.f))+'</button>':
   '<small>'+zPrefix()+' '+pad(z.n)+(k<0?'':' &nbsp; / &nbsp; '+T('stop')+' '+(k+1)+' '+T('of')+' '+order.length)+'</small><h2>'+E(name(p))+'</h2><p class="where">'+E(name(z))+'</p><p class="notice">'+text+'</p>'+
   '<button class="action" id="open">'+(settings.onOpen?T('open'):zPrefix()+' '+pad(z.n))+' &nbsp; ↗</button>'+(k<0?'':'<div class="row"><button id="prev" '+(prev===undefined?'disabled':'')+'>← '+T('previous')+'</button><button class="primary" id="next" '+(next===undefined?'disabled':'')+'>'+T('next')+' →</button></div>'))+'</div>';
  if($('#return'))$('#return').onclick=()=>switchLayer(p.f);
  if($('#open')){
   if($('#prev')){$('#prev').onclick=()=>pick(prev);$('#next').onclick=()=>pick(next)}
   $('#open').onclick=()=>{if(settings.onOpen)settings.onOpen(p.id);else search(p.z)}
  }
 }
 function pick(i){
  if(!s.p[i])return;
  const previous=F;p=s.p[i];F=cz()&&p.f==='map'&&!p.pt?'seq':p.f;theme=null;
  if(F!==previous){reset();draw()}else{if(zoom>1&&p.pt)center(p.pt);else if(!p.pt)reset();paint();card()}
 }
 function search(z=null,group=null){
  const d=$('dialog');
  d.innerHTML='<div class="between"><h2>'+T(group?'group':'list')+'</h2><button id="close">'+T('close')+'</button></div><input id="q" type="search" autocomplete="off" aria-label="'+T(museum()?'search':'find')+'" placeholder="'+T(museum()?'search':'find')+'"><select id="zone" aria-label="'+T('area')+'"><option value="">'+T('all')+'</option>'+s.zones.map((x,i)=>'<option value="'+i+'" '+(i===z?'selected':'')+'>'+E(zLabel(x))+'</option>').join('')+'</select><div class="results"></div>';
  function results(){
   let q=$('#q').value,a=$('#zone').value;
   const ids=findStops(idx,q).filter(i=>(a===''||s.p[i].z===Number(a))&&(!group||group.includes(i)));
   const themes=museum()&&a===''&&!group&&norm(q)?db.upper.map(([,names],k)=>norm(q).split(' ').every(t=>norm(names.join(' ')+' '+translations['pa'+k]+' '+s.layers.PA[2].join(' ')).includes(t))?'<button data-pa="'+k+'"><b>↑</b>'+E(names[lang])+'<span>'+E(layerName('PA'))+'</span></button>':'').join(''):'';
   $('.results').innerHTML=themes+ids.map(i=>'<button data-id="'+i+'"><b>'+num(i)+'</b>'+E(name(s.p[i]))+'<span>'+E(zLabel(s.zones[s.p[i].z]))+'</span></button>').join('')||'<p class="fine">'+T('empty')+'</p>';
   all('[data-pa]').forEach(b=>b.onclick=()=>{d.close();switchLayer('PA');theme=+b.dataset.pa;paint();card()});
   all('[data-id]').forEach(b=>b.onclick=()=>{d.close();pick(+b.dataset.id);if(root.host.getBoundingClientRect().top< -150)$('.head').scrollIntoView({block:'start'})});
   $('.results').scrollTop=0
  }
  $('#q').oninput=()=>{group=null;results()};$('#zone').onchange=()=>{group=null;results()};$('#close').onclick=()=>d.close();results();(d.showModal?d.showModal():d.setAttribute('open',''));if(z===null&&!group)$('#q').focus()
 }
 function center(pt){
  const [w,h]=s.layers[F][1];mx=(w/2-pt[0])*scale;my=(h/2-pt[1])*scale
 }
 function magnify(k){
  if(F==='seq')return;const v=clip(zoom*k,1,8);mx*=v/zoom;my*=v/zoom;zoom=v;if(zoom===1)mx=my=0;paint()
 }
 function bind(){
   const vp=$('.viewport');
   vp.onpointerdown=e=>{moved=false;if(F==='seq'||e.target.closest('button'))return;drag=[e.clientX,e.clientY,mx,my];vp.setPointerCapture(e.pointerId)};
   vp.onpointermove=e=>{if(!drag||!vp.hasPointerCapture(e.pointerId))return;let dx=e.clientX-drag[0],dy=e.clientY-drag[1];if(Math.abs(dx)+Math.abs(dy)>4)moved=true;mx=drag[2]+dx;my=drag[3]+dy;paint()};
   vp.onpointerup=vp.onpointercancel=()=>{drag=null};
   vp.onkeydown=e=>{if(F==='seq')return;if(e.key==='+')magnify(1.5);if(e.key==='-')magnify(1/1.5);let dv={ArrowUp:[0,45],ArrowLeft:[45,0],ArrowDown:[0,-45],ArrowRight:[-45,0]}[e.key];if(dv){e.preventDefault();mx+=dv[0];my+=dv[1];paint()}}
 }
 function paint(){
  const v=$('.viewport'),o=$('.overlay');if(!v)return;
  const W=v.clientWidth,H=v.clientHeight;if(!W||!H)return;
  if(F==='seq'&&chac()){
   o.innerHTML='<div class="chac"><svg viewBox="0 0 400 380" preserveAspectRatio="none" aria-hidden="true"><path fill="#eae4be" d="M7 114Q34 36 123 60L367 105Q409 119 379 238T225 315L58 272Q-8 243 7 114Z"/><g stroke="#865a3b" stroke-width="1.3" fill="#c89262"><path d="M55 125l46 10-8 44-46-10Z M64 133l28 6-6 29-28-6Z M72 143l12 3-3 12-12-3Z"/><path d="M81 81l42 12-5 15-42-12ZM104 220l94 27-5 13-94-27ZM131 255l65 21-3 10-65-21Z"/><path d="M262 123l102 21-25 101-105-25Z M280 175l56 12-10 44-56-13Z M287 183l39 9-7 29-39-9Z M291 192l25 5-4 15-25-5ZM311 140l23 4-5 20-23-4Z"/></g><circle cx="126" cy="158" r="9" fill="#fffcf1"/></svg>'+s.zones.map((z,k)=>'<button data-z="'+k+'" class="'+(p.z===k?'active':'')+'" style="left:'+([22,23,47,78][k])+'%;top:'+([11,52,85,29][k])+'%">'+pad(z.n)+' · '+E(k===0?T('entrance'):z.t[lang])+'</button>').join('')+'<strong>'+T('sequence')+'</strong></div>';
   all('[data-z]').forEach(b=>b.onclick=()=>search(+b.dataset.z));return
  }
  if(F==='seq'){
   o.innerHTML='<div class="sequence"><div class="sun"></div><svg class="hills" viewBox="0 0 600 500" aria-hidden="true" preserveAspectRatio="none"><path fill="#bdba91" d="M0 173L49 155 108 168 154 127 237 164 309 105 421 124 579 77 600 86V500H0Z"/><path fill="#88a18a" d="M0 248L69 212 107 230 179 194 246 197 282 156 348 192 391 128 434 91 462 56 499 47 538 54 555 83 600 112V500H0Z"/><path fill="#527f6a" d="M0 211L71 167 103 192 140 200 158 230 229 250 363 215 402 173 451 167 470 128 488 133 518 84 560 98 600 160V500H0Z"/><path fill="#345e51" d="M0 306L132 251 249 253 347 286 524 203 552 155 600 148V500H0Z"/><path fill="#a5b388" d="M0 301L161 310 358 284 600 279V500H0Z"/><path fill="#5c886e" d="M0 313L161 322 358 295 600 293V500H0Z"/><path fill="#a5b388" d="M0 340L133 359 321 330 600 316V500H0Z"/><path fill="#366657" d="M0 353L133 372 321 343 600 332V500H0Z"/><path fill="#204e44" d="M0 435Q136 374 287 404T600 397V500H0Z"/><g stroke="#edeacf" stroke-width="2" fill="none" opacity=".66"><path d="M476 129l17-25 9-31m-78 109 18-4 11-8m87-93 19 13 8 29M8 249l66-47 36 9"/><path d="M14 278l42-22 12-15 17 9 35-2 22 17M534 370l19-9v-12h14v-12h13"/></g></svg>'+s.zones.map((r,k)=>'<button data-z="'+k+'" class="'+(k===p.z?'active':'')+'" style="margin-left:'+((k-1.5)*8)+'%">'+pad(r.n)+' · '+E(name(r))+'<span>'+['M9','T1 · T25 · M22','M2 · M13','M1 · El Rey'][k]+'</span></button>').join('')+'<strong>'+T('sequence')+'</strong></div>';all('[data-z]').forEach(b=>b.onclick=()=>search(+b.dataset.z));return
  }
  const [w,h]=s.layers[F][1],m=museum()&&F!=='map',padX=m?0:10;
  scale=Math.min((W-2*padX)/(m?w+340:w),(H-12)/h)*zoom;
  const sw=w*scale,sh=h*scale;
  const limit=(a,b)=>Math.max(0,(a-b)/2+((zoom>1)?b*.3:0));
  mx=clip(mx,-limit(sw,W),limit(sw,W));my=clip(my,-limit(sh,H),limit(sh,H));
  const x0=(W-sw)/2+mx,y0=(H-sh)/2+my,X=x=>x0+x*scale,Y=y=>y0+y*scale;
  const at=(x,y)=>'left:'+x+'px;top:'+y+'px;',dim=(u,v)=>'width:'+u+'px;height:'+v+'px;';
  $('.paper').style.cssText=at(x0,y0)+dim(sw,sh)+(F==='map'?'border-radius:8px':'mix-blend-mode:multiply');
  $('#plus').disabled=zoom>=8;$('#minus').disabled=zoom<=1;let out='';
  if(m){
   const room=(rect,k,caption,active,tx,ty,tw,num)=>{
    let [x,y,r,b]=rect,q=X(x),t=Y(y),u=(r-x)*scale,l=(b-y)*scale;
    const attrs=' data-room="'+k+'" aria-label="'+E(caption)+'" ';
    out+='<button '+attrs+' style="border-radius:2px;background:'+(active?'#cc145a35':'#01746820')+';border:'+(active?'2px solid #bc1049':'1px solid #155c4d77')+';'+at(q+u/2,t+l/2)+dim(u,l)+'"><span class="r '+(active?'active':'')+'" style="background:none;border:0"><span class="badge">'+num+'</span></span></button>';
    if(tx>=0&&tx<=W&&ty>0&&ty<H)out+='<button tabindex="-1" '+attrs+' class="rl '+(active?'active':'')+'" style="'+at(tx,ty)+'width:'+tw+'px">'+E(caption)+'</button>'
   };
   if(F==='PB'){
    for(const [k,r]of Object.entries(db.rooms)){
     const i=+k,capt=T('short'+k)||s.zones.find(z=>z.n===i).t[lang],tx=i===6?X(458):i>6?X(-14):X(933),ty=i===6?Y(106):Y((r[1]+r[3])/2);
     room(r,i,capt,s.zones[p.z].n===i,tx,ty,Math.min(126,scale*(i===6?420:325)),pad(i))
    }
    for(const [k,y]of [['court',914],['umbrella',1195],['lobby',1460],['entrance',1650]])out+='<button class="rl" data-room="0" style="'+at(X(460),Y(y))+'width:'+Math.max(57,scale*267)+'px">'+T(k)+'</button>'
   }else db.upper.forEach(([r,n],k)=>room(r,k,T('pa'+k),k===theme,X(k<3?-25:909),Y((r[1]+r[3])/2),Math.min(140,330*scale),pad(k+1)));
   o.innerHTML=out;all('[data-room]').forEach(b=>b.onclick=()=>{let k=+b.dataset.room;if(F==='PA'){theme=k;paint();card()}else{const z=s.zones.findIndex(r=>r.n===k);p=s.p.find(a=>a.z===z)||p;paint();card();search(z)}});return
  }
  const loc=([x,y])=>[X(x),Y(y)],chunks=[],j=s.p.indexOf(p);
  let pts=s.p.map((q,i)=>({q,i})).filter(a=>a.q.f===F&&a.q.pt).sort((a,b)=>Number(b.i===j)-Number(a.i===j));
  const intersects=(a,b,dx,dy)=>Math.abs(a[0]-b[0])<dx&&Math.abs(a[1]-b[1])<dy;
  for(const {q,i} of pts){
   let xy=loc(q.pt);if(xy[0]<-14||xy[1]<-14||xy[0]>W+14||xy[1]>H+14)continue;
   let g=chunks.find(c=>intersects(c.xy,xy,39,39));if(g)g.ids.push(i);else chunks.push({xy,ids:[i]})
  }
  const used=chunks.map(g=>g.xy);
  const boxes=[];
  for(const g of chunks){
   const isChosen=g.ids.includes(j),a=s.p[g.ids[0]],title=isChosen?name(p).split(/: | · | — /)[0]:a.osm;
   if(!title||(!isChosen&&(title.length>25||!s.arch))||boxes.length>=6)continue;
   const str=title.length>29?title.slice(0,27)+'…':title,tw=Math.min(222,str.length*6.8+16),[x,y]=g.xy;
   for(const [xx,yy] of [[x,y+36],[x,y-36],[x+tw/2+26,y],[x-tw/2-26,y]]){
    const xy=[clip(xx,tw/2+5,W-tw/2-5),yy];
    if(yy<13||yy>H-13||used.some(u=>intersects(u,xy,tw/2+22,33))||boxes.some(([b,w])=>intersects(b,xy,(tw+w)/2+5,28)))continue;
    boxes.push([xy,tw]);out+='<span class="label spot '+(isChosen?'chosen':'')+'" style="'+at(...xy)+'max-width:'+tw+'px">'+E(str)+'</span>';break
   }
  }
  if(F==='map'){
   for(const [str,len,x,y,angle]of s.roads){
    let xy=loc([x,y]),label=str.replace(/^Avenida /,'Av. ').replace(/^Calle /,''),tw=label.length*5.5;
    if(boxes.some(([b,w])=>intersects(b,xy,(tw+w)/2+12,27+Math.abs(angle)*.55))||tw>150||xy[0]<tw/2||xy[0]>W-tw/2||xy[1]<15||xy[1]>H-15||Math.abs(angle)>70||used.some(u=>intersects(u,xy,tw/2+31,27+Math.abs(angle)*.5)))continue;
    used.push(xy);out+='<span class="street" style="'+at(...xy)+'transform:translate(-50%,-50%) rotate('+angle+'deg)">'+E(label)+'</span>'
   }
  }
  chunks.forEach(({xy,ids},k)=>{
   const active=ids.includes(j),multi=ids.length>1,cap=multi?T('group')+' · '+ids.length:name(s.p[ids[0]]);
   out+='<button class="marker '+(active?'current ':'')+(multi?'many':'')+'" title="'+E(cap)+'" aria-label="'+E(cap)+'" data-marker="'+k+'" style="'+at(...xy)+'"><span>'+(multi?ids.length+'×':num(ids[0]))+'</span></button>'
  });
  if(museum()&&F==='map')out+='<button class="rl active" data-pb="1" style="'+at(X(w*.35),Y(h*.38))+'">MNA · '+layerName('PB')+' ↗</button>';
  o.innerHTML=out;all('[data-marker]').forEach(b=>b.onclick=()=>{let group=chunks[+b.dataset.marker];if(group.ids.length>1)search(null,group.ids);else pick(group.ids[0])});
  if($('[data-pb]'))$('[data-pb]').onclick=()=>switchLayer('PB');
 }
 const watch=new ResizeObserver(()=>paint());
 start(settings.site,settings.piece);
 return {destroy(){watch.disconnect();root.replaceChildren()},setLanguage(code){lang=Math.max(0,db.langs.indexOf(code));draw()},show(site,id){start(site,id)},setRoute(ids){if(String(ids||[])===String(route))return;route=ids||[];setOrder();paint();card()}}
}

export {mountXolotli,findStops,searchIndex,translations};