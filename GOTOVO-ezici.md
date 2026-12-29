# Готово: езици (клон `ezici`)

**Към 05:20 клонът вече е слят в `main`** (`cb77bee`) и всичко отдолу за сливането е направено; остават само писмата с кода. Проверено наново върху `5b17941`: `npm test`, отпечатъците в `sw.js`, нов играч в 11 държави.

Клонът вече съдържа `main` до `1cb5e67` (29.12.2026, 04:52), конфликтите са оправени и `npm test` минава. Ако в `main` има по-ново, сливането е само за него.

## Какво е направено

1. **Френски и испански**: `js/fr.js` и `js/es.js`, 727 надписа, със същите ключове като `js/de.js`. В менюто на началото и в настройките има Français и Español. Имената на колите, съперниците и Ghost са английски, трасетата са преведени като на немски.
2. **Език според държавата**: `auto()` в `js/lang.js`, по часовата зона, без местоположение и без интернет.
3. **Всички екрани на 7-те езика** на 873x393 и 640x360 (заедно с баджовете, Топ 100, клавишите, правилата и изгледите в Traffic): поправени са с по-къси преводи и с блока `/* езици */` най-отдолу в `style.css`.
4. **Проверка за бъгове**: `BUGS.md`: 21 бъга, 17 вече са поправени в `main`, останалите 4 са дреболии.
5. **Текстове за Google Play**: `android/listing/`, по един файл за език и `README.md`.

## Какво да се направи при сливането

1. **`index.html`, малкият скрипт в началото**, който пише „Зареждам колите“. Аз не пипам този файл, а скриптът още познава езика по стария начин: французин ще види „Loading the cars“ и чак после френски. Замени целия `<script>{ // още преди да се зареди играта … }</script>` с този:

```html
<script>{ // още преди да се зареди играта: на избрания език, а за нов играч по часовата зона, както auto() в js/lang.js
  let l = '', up = false, z = '';
  const ph = /^(bg|de|ru|tr|fr|es)\b/i.exec(navigator.languages?.[0] || navigator.language || 'bg')?.[1].toLowerCase() || 'en';
  try { const S = localStorage, d = S.getItem('megdan2'); l = JSON.parse(d || '{}').opt?.lang || S.getItem('sgLang') || (d ? ph : ''); up = sessionStorage.getItem('up'); } catch { /* няма памет */ }
  try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { /* стар телефон */ }
  l ||= !/^[A-Z][\w-]*\/|^(Turkey|W-SU|Cuba)$/.test(z) || /^(Etc|Canada)\/|^Europe\/(Brussels|Zurich|Luxembourg|Simferopol)$|^America\/(Toronto|Montreal|Nipigon|Thunder_Bay|Atikokan|Coral_Harbour|Blanc-Sablon|Iqaluit|Pangnirtung|Halifax|Glace_Bay|Moncton|Goose_Bay|St_Johns|Winnipeg|Rainy_River|Resolute|Rankin_Inlet|Regina|Swift_Current|Edmonton|Cambridge_Bay|Yellowknife|Inuvik|Creston|Dawson_Creek|Fort_Nelson|Vancouver|Whitehorse|Dawson)$/.test(z) ? ph
    : z === 'Europe/Sofia' ? 'bg'
    : /^Europe\/(Berlin|Busingen|Vienna)$/.test(z) ? 'de'
    : /^(Europe\/(Paris|Monaco)|Indian\/(Reunion|Mayotte)|America\/(Martinique|Guadeloupe|St_Barthelemy|Marigot|Cayenne|Miquelon)|Pacific\/(Noumea|Tahiti|Marquesas|Gambier|Wallis))$/.test(z) ? 'fr'
    : /^((Europe|Asia)\/Istanbul|Turkey)$/.test(z) ? 'tr'
    : /^(Europe\/(Moscow|Kaliningrad|Samara|Volgograd|Saratov|Astrakhan|Ulyanovsk|Kirov|Minsk)|W-SU|Asia\/(Yekaterinburg|Omsk|Novosibirsk|Barnaul|Tomsk|Novokuznetsk|Krasnoyarsk|Irkutsk|Chita|Yakutsk|Khandyga|Vladivostok|Ust-Nera|Magadan|Sakhalin|Srednekolymsk|Kamchatka|Anadyr))$/.test(z) ? 'ru'
    : /^(Europe\/Madrid|Atlantic\/Canary|Africa\/Ceuta|Cuba|Mexico\/.*|Chile\/.*|Pacific\/(Galapagos|Easter)|America\/(Argentina\/.*|Mexico_City|Cancun|Merida|Monterrey|Matamoros|Chihuahua|Ciudad_Juarez|Ojinaga|Mazatlan|Bahia_Banderas|Hermosillo|Tijuana|Ensenada|Santa_Isabel|Guatemala|El_Salvador|Tegucigalpa|Managua|Costa_Rica|Panama|Havana|Santo_Domingo|Puerto_Rico|Bogota|Caracas|Guayaquil|Lima|La_Paz|Asuncion|Montevideo|Santiago|Punta_Arenas|Coyhaique|Buenos_Aires|Catamarca|Cordoba|Jujuy|Mendoza|Rosario))$/.test(z) ? 'es'
    : 'en';
  const p = document.getElementById('ld-t'), say = { en: ['Loading the cars', 'Updating the game'], de: ['Autos werden geladen', 'Spiel wird aktualisiert'], ru: ['Загружаю машины', 'Обновляю игру'], tr: ['Arabalar yükleniyor', 'Oyun güncelleniyor'], fr: ['Chargement des voitures', 'Mise à jour du jeu'], es: ['Cargando los coches', 'Actualizando el juego'] }[l];
  if (say) { document.documentElement.lang = l; document.title = 'Sixth Gear'; }
  if (say || up) p.textContent = (say || ['', 'Обновявам играта'])[+!!up];
}</script>
```

   `node test/where.mjs` сама сравнява скрипта с `js/lang.js`, щом е вътре.
2. **`index.html`, `onerror` на `js/main.js`**: добави в списъка
   `fr:'Le jeu n’a pas pu se charger. Vérifie ta connexion et recharge la page.',es:'El juego no se cargó. Revisa tu conexión y recarga la página.'`
3. **`sw.js`**: `js/fr.js` и `js/es.js` са вътре с 40 нули. Нови отпечатъци трябват и за `js/lang.js`, `js/de.js`, `js/ru.js`, `js/tr.js`, `style.css` и `index.html`.
4. **Блокът `/* езици */` да остане последен** в `style.css`, иначе правилата му губят.
5. **Нов надпис** вече се добавя на шест места: `js/lang.js`, `de`, `ru`, `tr`, `fr`, `es`. Иначе `npm test` пада.
6. **README.md** (не е в моите файлове): езиците вече са седем и новият играч започва с езика на държавата си.

## Остава за Михаил

- Писмата с кода за акаунт (`mail/codes.gs`) излизат на английски за френски и испански. За `words(l)` преди последния ред:

```js
    : l === 'fr'
    ? { lang: 'fr', subject: '# est ton code pour Sixth Gear', title: 'Ton code', how: 'Tape-le dans le jeu pour continuer.', valid: 'Il est valable 10 minutes et une seule fois. Ne le donne à personne.', ignore: 'Si tu n’as pas demandé de code, ignore simplement cet e-mail.', game: 'Ouvrir le jeu', law: 'Confidentialité' }
    : l === 'es'
    ? { lang: 'es', subject: '# es tu código de Sixth Gear', title: 'Tu código', how: 'Escríbelo en el juego para continuar.', valid: 'Vale 10 minutos y una sola vez. No se lo des a nadie.', ignore: 'Si no pediste ningún código, ignora este correo.', game: 'Abrir el juego', law: 'Privacidad' }
```

  Качва се на ръка в Google Apps Script, само от него.
- `privacy.html` и `delete.html` са на английски и български. За останалите езици се отваря английският.

## Какво реших сам

- Франция включва и отвъдморските ѝ територии. Пуерто Рико е на испански. Крим и зона „UTC“ (браузъри, които крият къде са) следват езика на телефона.
- Езикът на новия играч се запомня (`sgLang`), за да не се смени, като пътува. Който вече е играл, но не е избирал език, остава по езика на телефона, както досега.
- „Drift“, „Turbo“ и „Ranked“ остават така и на френски, и на испански. Испанският е един за Испания и Латинска Америка.
- Не съм пипал българските текстове, защото те са ключовете.

## Как е проверено

- `npm test`: минава целият. `test/lang.mjs` гледа за липсващи преводи, други числа в `{0}` и букви, които ги няма в шрифтовете.
- `test/where.mjs`: 54 часови зони, 60 проверки, нов и стар играч, пътуване, телефон без памет.
- `test/listing.mjs`: дължините на текстовете за Google Play.
- `test/ekrani/nadpisi.js`: пуска се в страницата, `probe('име')` връща надписите, които са по-широки от мястото си, режат се, опират в ръба, лягат един върху друг или са на друг език. С нея са обиколени около 200 екрана и състояния на език и размер, а снимките са прегледани на око.
- Всички 15 трасета до финала, 27 карания с показани и дадени монети (съвпадат), над 15 000 случайни натискания, 200 повредени записа, стая с четирима, акаунт с измислен Firebase: без грешки в конзолата извън описаното в `BUGS.md`.
