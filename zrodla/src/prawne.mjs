// Polityka prywatności i regulamin (kopia zaktualizowana dla wariantu A „Strojenie”).
import { NK, znak } from './strona.mjs';
const DATA = ['23 grudnia 2026 r.', '23 December 2026'];
const ADRES = ['Szczecin, Polska', 'Szczecin, Poland'];
const mail = '<a href="mailto:biuro@gws.pl">biuro@gws.pl</a>';
const firma = [
  `Grzegorz Wojarnik, prowadzący działalność gospodarczą pod firmą GW Systems Grzegorz Wojarnik, ${ADRES[0]}, NIP 8521508478`,
  `Grzegorz Wojarnik, trading as GW Systems Grzegorz Wojarnik, ${ADRES[1]}, Polish tax ID (NIP) 8521508478`,
];
const l = (...a) => `<ul>${a.map((x) => `<li>${x}</li>`).join('')}</ul>`;
const n = (nr, ...a) => `<ol class="pkt">${a.map((x, i) => `<li><span>${nr}.${i + 1}.</span><div>${x}</div></li>`).join('')}</ol>`;
const p = (...a) => a.map((x) => `<p>${x}</p>`).join('');

export const DOKUMENTY = [
  {
    plik: 'polityka-prywatnosci.html',
    tyt: ['Polityka prywatności', 'Privacy policy'],
    opis: 'Polityka prywatności serwisu gws.pl: jakie dane są przetwarzane, w jakim celu i jakie mają Państwo prawa.',
    inny: ['regulamin.html', ['Regulamin', 'Terms']],
    wstep: [
      'Strona główna nie ma kont, statystyk odwiedzin ani plików cookies i niczego nie wysyła. Dane osobowe trafiają do mnie dopiero wtedy, gdy napiszą Państwo wiadomość.',
      'The home page has no accounts, no visitor statistics and no cookies, and it sends nothing. I receive personal data only when you write to me.',
    ],
    czesci: [
      {
        t: ['Administrator danych', 'Data controller'],
        pl: p(`Administratorem danych osobowych jest ${firma[0]} (dalej: Administrator). W sprawach danych proszę pisać na ${mail}.`, 'Dane są przetwarzane zgodnie z rozporządzeniem Parlamentu Europejskiego i Rady (UE) 2016/679 (RODO). Polityka dotyczy serwisu gws.pl wraz z podstronami.'),
        en: p(`The controller of personal data is ${firma[1]} (the ‘Controller’). For data matters please write to ${mail}.`, 'Data is processed in accordance with Regulation (EU) 2016/679 (GDPR). This policy covers the gws.pl website and its subpages.'),
      },
      {
        t: ['Jakie dane, po co i na jakiej podstawie', 'What data, why and on what basis'],
        pl: l(
          '<b>Korespondencja.</b> Gdy piszą Państwo na adres biuro@gws.pl albo przez LinkedIn, przetwarzane są dane z wiadomości: imię i nazwisko, adres email oraz treść, także szkic rozwiązania, jeżeli został wklejony lub wysłany przez program pocztowy. Cel: odpowiedź, rozmowa wstępna oraz przygotowanie próby lub umowy. Podstawa: art. 6 ust. 1 lit. b RODO (działania przed zawarciem umowy) i lit. f RODO (uzasadniony interes, czyli prowadzenie korespondencji).',
          '<b>Materiały do próby.</b> Dokumenty i dane przekazane do bezpłatnej próby służą jej przeprowadzeniu. Zakres, źródła i poufność ustalamy, zanim zostaną przekazane. Jeżeli zawierają dane osobowe innych osób, wcześniej ustalamy także zasady powierzenia tych danych (art. 28 RODO).',
          '<b>Dane techniczne.</b> Firma, która utrzymuje stronę na swoich serwerach (dostawca hostingu), zapisuje adresy IP odwiedzających ze względów bezpieczeństwa. Podstawa: art. 6 ust. 1 lit. f RODO (uzasadniony interes, czyli bezpieczne działanie serwisu).'
        ),
        en: l(
          '<b>Correspondence.</b> When you write to biuro@gws.pl or via LinkedIn, the data in your message is processed: name, email address and content, including the solution outline if you pasted or sent it via your email client. Purpose: replying, the first call, and preparing a trial or an agreement. Basis: Art. 6(1)(b) GDPR (steps prior to entering into a contract) and Art. 6(1)(f) GDPR (legitimate interest in handling correspondence).',
          '<b>Trial materials.</b> Documents and data provided for the free trial are used to carry it out. We agree on scope, sources and confidentiality before they are handed over. If they contain personal data of other people, we first agree on the terms of processing on your behalf (Art. 28 GDPR).',
          '<b>Technical data.</b> The company that keeps the site on its servers (the hosting provider) logs visitors’ IP addresses for security purposes. Basis: Art. 6(1)(f) GDPR (legitimate interest in the secure operation of the site).'
        ),
      },
      {
        t: ['Co dzieje się na stronie głównej', 'What happens on the home page'],
        pl: p('Narzędzia na stronie głównej działają w Państwa przeglądarce i nie wysyłają żadnych danych:') + l(
          '<b>Szkic rozwiązania.</b> Odpowiedzi zapisują się tylko w pamięci otwartej karty przeglądarki, żeby nie zginęły, gdy zajrzą Państwo na przykład do tej polityki. Znikają po zamknięciu karty albo po wybraniu „zacznij od nowa”. Przycisk „Otwórz wiadomość ze szkicem” uruchamia lokalny program pocztowy użytkownika bez automatycznego wysyłania. Przycisk „Skopiuj szkic” zapisuje tekst w schowku urządzenia (z możliwością ręcznego zaznaczenia). Do mnie trafia on tylko wtedy, gdy sami go Państwo prześlą.',
          '<b>Przykład próby.</b> Korzysta z wymyślonych danych i działa w przeglądarce bez wymagania grafiki trójwymiarowej (WebGL).',
          '<b>Harfa i grafika.</b> Powstają w całości lokalnie w przeglądarce. Harfa jest opcjonalna, dostępna przy przykładzie współpracy i gra dopiero po świadomym naciśnięciu przycisku.'
        ),
        en: p('The tools on the home page run in your browser and send no data:') + l(
          '<b>Solution outline.</b> Your answers are kept only in the memory of the open browser tab, so that they are not lost when you look at this policy, for example. They disappear when you close the tab or choose ‘start over’. The ‘Open email with the outline’ button opens your local email client without sending anything automatically. The ‘Copy the outline’ button places the text on your device’s clipboard (with manual selection available). It reaches me only if you send it yourself.',
          '<b>Trial example.</b> It uses made-up data and works in the browser without requiring three-dimensional graphics (WebGL).',
          '<b>Harp and graphics.</b> They are generated entirely locally in the browser. The harp is optional, placed next to the trial example, and plays only after you explicitly press the button.'
        ),
      },
      {
        t: ['Pliki cookies i pamięć przeglądarki', 'Cookies and browser storage'],
        pl: p(
          'Serwis nie używa plików cookies ani narzędzi statystycznych i reklamowych. Nie profiluje odwiedzających i nie podejmuje wobec nich zautomatyzowanych decyzji.',
          'W pamięci lokalnej przeglądarki (localStorage) zapisywane są tylko ustawienia: wybrany język i wersja kolorystyczna, a w konfiguratorze kolumn także ustawienia tego konfiguratora. Można je usunąć, czyszcząc dane przeglądarki.',
          'Odpowiedzi ze szkicu rozwiązania trafiają wyłącznie do pamięci otwartej karty (sessionStorage oraz tymczasowego mechanizmu okna tej samej karty jako rezerwy przy otwieraniu z dysku), którą przeglądarka czyści po zamknięciu karty. Wszystkie te zapisy pozostają na Państwa urządzeniu.'
        ),
        en: p(
          'The site uses no cookies and no analytics or advertising tools. It does not profile visitors or make automated decisions about them.',
          'Only settings are kept in the browser’s local storage (localStorage): the chosen language and colour version and, in the loudspeaker configurator, the settings of that configurator. You can remove them by clearing your browser data.',
          'Answers from the solution outline go only to the memory of the open tab (sessionStorage, with a temporary same-tab window fallback when opened from disk), which the browser clears when the tab is closed. All these records stay on your device.'
        ),
      },
      {
        t: ['Odbiorcy danych i serwery innych firm', 'Recipients and third-party servers'],
        pl: l(
          '<b>Hosting:</b> GitHub, Inc. (usługa GitHub Pages), w zakresie adresów IP i zapisów serwera.',
          '<b>Korespondencja:</b> dostawca poczty elektronicznej Administratora oraz LinkedIn, jeżeli wybiorą Państwo tę drogę kontaktu.',
          '<b>Strona główna, polityka prywatności i regulamin</b> nie pobierają niczego z serwerów innych firm. Krój pisma i kod są wbudowane lokalnie.',
          '<b>Konfigurator kolumn</b> (gws.pl/audio/gemstone-configurator) pobiera bibliotekę grafiki z sieci jsDelivr i krój pisma z Google Fonts. Obie usługi otrzymują przy tym adres IP i informacje o przeglądarce.'
        ) + p('Niektóre z tych firm mają siedzibę poza Europejskim Obszarem Gospodarczym, między innymi w USA. Dane są wtedy przekazywane na podstawie programu Data Privacy Framework lub standardowych klauzul umownych.', 'Administrator nie sprzedaje danych i nie udostępnia ich w celach marketingowych.'),
        en: l(
          '<b>Hosting:</b> GitHub, Inc. (GitHub Pages), as regards IP addresses and server logs.',
          '<b>Correspondence:</b> the Controller’s email provider, and LinkedIn if you choose to make contact that way.',
          '<b>The home page, privacy policy and terms</b> load nothing from third-party servers. The typeface and code are built in locally.',
          '<b>The loudspeaker configurator</b> (gws.pl/audio/gemstone-configurator) loads a graphics library from the jsDelivr network and a typeface from Google Fonts. Both services then receive your IP address and browser information.'
        ) + p('Some of these companies are established outside the European Economic Area, including in the USA. In that case data is transferred under the Data Privacy Framework or standard contractual clauses.', 'The Controller does not sell data or share it for marketing purposes.'),
      },
      {
        t: ['Jak długo dane są przechowywane', 'How long data is kept'],
        pl: l(
          '<b>Korespondencja:</b> przez czas potrzebny do załatwienia sprawy i współpracy, a potem do przedawnienia roszczeń lub przez okres wymagany przepisami, na przykład podatkowymi.',
          '<b>Materiały do próby:</b> przez czas próby, a potem zgodnie z tym, co wspólnie ustalimy.',
          '<b>Zapisy serwera:</b> zgodnie z zasadami dostawcy hostingu.',
          '<b>Ustawienia w przeglądarce:</b> do czasu, gdy sami je Państwo usuną. Odpowiedzi ze szkicu rozwiązania: do zamknięcia karty.'
        ),
        en: l(
          '<b>Correspondence:</b> for as long as needed to handle the matter and any cooperation, then until claims become time-barred or for the period required by law, for example tax law.',
          '<b>Trial materials:</b> for the duration of the trial, and afterwards as we agree.',
          '<b>Server logs:</b> according to the hosting provider’s policy.',
          '<b>Browser settings:</b> until you remove them. Answers from the solution outline: until the tab is closed.'
        ),
      },
      {
        t: ['Państwa prawa', 'Your rights'],
        pl: p('Mają Państwo prawo dostępu do danych, ich sprostowania, usunięcia, ograniczenia przetwarzania i przenoszenia, a także prawo sprzeciwu wobec przetwarzania opartego na uzasadnionym interesie. Jeżeli podstawą jest zgoda, można ją cofnąć w każdej chwili, bez wpływu na wcześniejsze przetwarzanie.', `Aby z nich skorzystać, wystarczy napisać na ${mail}. Skargę można złożyć do Prezesa Urzędu Ochrony Danych Osobowych, ul. Stanisława Moniuszki 1A, 00-014 Warszawa, <a href="https://uodo.gov.pl"${NK}>uodo.gov.pl</a>.`),
        en: p('You have the right to access, rectify and erase your data, to restrict its processing and to data portability, as well as the right to object to processing based on legitimate interest. Where processing is based on consent, you may withdraw it at any time without affecting earlier processing.', `To exercise these rights, simply write to ${mail}. You may lodge a complaint with the President of the Personal Data Protection Office in Poland, ul. Stanisława Moniuszki 1A, 00-014 Warsaw, <a href="https://uodo.gov.pl"${NK}>uodo.gov.pl</a>.`),
      },
      {
        t: ['Czy trzeba podawać dane', 'Whether you have to provide data'],
        pl: p('Podanie danych jest dobrowolne, ale bez nich nie da się odpowiedzieć na wiadomość ani rozpocząć współpracy. Ze strony można korzystać bez podawania jakichkolwiek danych.'),
        en: p('Providing data is voluntary, but without it a reply or cooperation is not possible. You can use the site without providing any data.'),
      },
      {
        t: ['Odnośniki do innych stron', 'Links to other sites'],
        pl: p('Odnośniki do innych stron, między innymi LinkedIn, FSAIM, HiFi-Grail i wojarnik.com, otwierają się w nowej karcie. Ta polityka tych stron nie obejmuje. W adresach prowadzących do działów wojarnik.com przekazywane są wyłącznie wybrany język i nazwa działu.'),
        en: p('Links to other sites, including LinkedIn, FSAIM, HiFi-Grail and wojarnik.com, open in a new tab. This policy does not cover those sites. The links leading to sections of wojarnik.com carry only the chosen language and section name.'),
      },
      {
        t: ['Zmiany polityki', 'Changes to this policy'],
        pl: p('Polityka może się zmieniać razem z serwisem. Aktualna wersja jest zawsze na tej stronie, z datą ostatniej aktualizacji.'),
        en: p('This policy may change along with the site. The current version is always on this page, with the date of the last update.'),
      },
    ],
  },
  {
    plik: 'regulamin.html',
    tyt: ['Regulamin serwisu', 'Terms of use'],
    opis: 'Regulamin serwisu gws.pl: zasady korzystania ze strony, bezpłatna rozmowa wstępna i próba, reklamacje.',
    inny: ['polityka-prywatnosci.html', ['Polityka prywatności', 'Privacy policy']],
    wstep: [
      'Serwis przedstawia ofertę i pomaga przygotować się do rozmowy. Niczego się tu nie kupuje, a współpraca zaczyna się od osobnych ustaleń.',
      'The site presents the offer and helps you prepare for a conversation. Nothing is sold here, and any cooperation starts with separate arrangements.',
    ],
    czesci: [
      {
        t: ['Postanowienia ogólne', 'General provisions'],
        pl: n(1, 'Regulamin określa zasady korzystania z serwisu internetowego gws.pl (dalej: Serwis).', `Usługodawcą i właścicielem Serwisu jest ${firma[0]}, email: ${mail} (dalej: Usługodawca).`, 'Użytkownikiem jest każda osoba korzystająca z Serwisu.', 'Regulamin jest dostępny bezpłatnie na tej stronie. Można go zapisać lub wydrukować.'),
        en: n(1, 'These terms set out the rules for using the gws.pl website (the ‘Site’).', `The service provider and owner of the Site is ${firma[1]}, email: ${mail} (the ‘Provider’).`, 'A User is any person using the Site.', 'The terms are available free of charge on this page. They can be saved or printed.'),
      },
      {
        t: ['Co udostępnia Serwis', 'What the Site provides'],
        pl: n(2, 'Serwis ma charakter informacyjny. Przedstawia rozwiązania AI dla przedsiębiorstw i organizacji, doradztwo strategiczne, szkolenia, warsztaty i wykłady oraz obszary dodatkowe, a także umożliwia kontakt przez email i LinkedIn.', 'Treści i narzędzia Serwisu, w tym szkic rozwiązania i przykład próby, są bezpłatne i działają w przeglądarce Użytkownika.', 'Szkic rozwiązania powstaje automatycznie z wybranych odpowiedzi. Jest punktem wyjścia do rozmowy, a nie wyceną ani poradą. Serwis nigdzie go nie wysyła.', 'Przykład próby jest poglądowy, a jego dane są wymyślone.', 'Serwis nie prowadzi sprzedaży online i nie ma kont użytkowników. Doradztwo, szkolenia i wdrożenia odbywają się na podstawie odrębnych umów.'),
        en: n(2, 'The Site is informational. It presents AI solutions for companies and organizations, strategic advisory, training, workshops and lectures, as well as other areas, and enables contact by email and LinkedIn.', 'The Site’s content and tools, including the solution outline and the trial example, are free of charge and run in the User’s browser.', 'The solution outline is generated automatically from the chosen answers. It is a starting point for a conversation, not a quote or advice. The Site does not send it anywhere.', 'The trial example is illustrative and its data is made up.', 'The Site does not sell online and has no user accounts. Advisory, training and deployments are provided under separate agreements.'),
      },
      {
        t: ['Rozmowa wstępna i próba', 'First call and trial'],
        pl: n(3, 'Rozmowa wstępna i próba na uzgodnionym zadaniu są bezpłatne.', 'Informacja o próbie jest zaproszeniem do rozmowy. Zadanie, zakres, źródła, poufność, kryteria oceny i termin strony ustalają przed rozpoczęciem próby.', 'Próba nie zobowiązuje do dalszej współpracy. Koszty powstają dopiero przy wdrożeniu, za zgodą klienta i na podstawie odrębnej umowy.', 'Wynik próby nie zastępuje opinii prawnej, audytu finansowego ani decyzji organu spółki.'),
        en: n(3, 'The first call and a trial on an agreed task are free of charge.', 'The information about the trial is an invitation to talk. The parties agree on the task, scope, sources, confidentiality, evaluation criteria and timing before the trial starts.', 'The trial creates no obligation to continue. Costs arise only at deployment, with the client’s consent and under a separate agreement.', 'The result of the trial does not replace legal advice, a financial audit or a decision by the company’s governing body.'),
      },
      {
        t: ['Korzystanie z Serwisu i warunki techniczne', 'Using the Site and technical requirements'],
        pl: n(4, 'Umowa o bezpłatne korzystanie z Serwisu zostaje zawarta z chwilą wejścia na stronę i kończy się z chwilą jej opuszczenia. Nie wymaga żadnych dodatkowych czynności.', 'Potrzebne są urządzenie z aktualną przeglądarką internetową obsługującą JavaScript (dla elementów interaktywnych).', 'Serwis nie wymaga grafiki trójwymiarowej (WebGL). Grafika strun i diagram próby korzystają z lekkiego rysunku 2D (Canvas lub SVG), a bez nich treść i wszystkie zadania Serwisu pozostają dostępne.', 'Zapamiętanie języka i wersji kolorystycznej wymaga pamięci lokalnej przeglądarki (localStorage), a zachowanie odpowiedzi ze szkicu rozwiązania w otwartej karcie pamięci karty (sessionStorage).'),
        en: n(4, 'The agreement for free use of the Site is concluded when the page is opened and ends when it is left. No further steps are needed.', 'You need a device with an up-to-date web browser supporting JavaScript (for interactive elements).', 'The Site does not require three-dimensional graphics (WebGL). The string visual and trial diagram use lightweight 2D graphics (Canvas or SVG), and without them all content and tasks remain available.', 'Remembering the language and colour version requires local browser storage (localStorage), and keeping solution outline answers in an open tab uses tab storage (sessionStorage).'),
      },
      {
        t: ['Zasady korzystania', 'Rules of use'],
        pl: p('Użytkownik korzysta z Serwisu zgodnie z prawem i dobrymi obyczajami. Nie wolno dostarczać treści bezprawnych ani zakłócać działania Serwisu, na przykład przez próby nieuprawnionego dostępu lub nadmierne obciążanie serwerów.'),
        en: p('The User uses the Site in accordance with the law and good practice. It is forbidden to supply unlawful content or to disrupt the Site, for example through unauthorised access attempts or excessive load on the servers.'),
      },
      {
        t: ['Prawa autorskie', 'Copyright'],
        pl: n(6, 'Teksty, grafika, animacje, muzyka, układ, kod i znak gws.pl są chronione prawem. Należą do Usługodawcy albo są używane na podstawie licencji.', 'Kopiowanie i wykorzystywanie treści bez zgody Usługodawcy, poza dozwolonym użytkiem, jest zabronione. Szkic rozwiązania Użytkownik może kopiować i przesyłać bez ograniczeń.', 'Serwis korzysta z kroju pisma Instrument Sans (Copyright 2022 The Instrument Sans Project Authors, licencja SIL Open Font License 1.1).'),
        en: n(6, 'The texts, graphics, animations, music, layout, code and the gws.pl mark are protected by law. They belong to the Provider or are used under licence.', 'Copying and using the content without the Provider’s consent, beyond permitted use, is prohibited. The User may copy and send the solution outline freely.', 'The Site uses the Instrument Sans typeface (Copyright 2022 The Instrument Sans Project Authors, SIL Open Font License 1.1).'),
      },
      {
        t: ['Odpowiedzialność', 'Liability'],
        pl: n(7, 'Usługodawca dba o aktualność i rzetelność treści. Mają one jednak charakter informacyjny i nie są poradą prawną, podatkową ani inwestycyjną, ani ofertą w rozumieniu Kodeksu cywilnego.', 'Usługodawca nie odpowiada za przerwy w działaniu z przyczyn od niego niezależnych, na przykład po stronie dostawcy hostingu, ani za skutki korzystania z Serwisu niezgodnie z regulaminem.', 'Odnośniki do innych stron otwierają się w nowej karcie. Ten regulamin tych stron nie obejmuje.'),
        en: n(7, 'The Provider takes care to keep the content current and accurate. It is, however, informational and does not constitute legal, tax or investment advice, nor an offer within the meaning of the Polish Civil Code.', 'The Provider is not liable for interruptions due to causes beyond its control, for example on the hosting provider’s side, or for the consequences of using the Site contrary to these terms.', 'Links to other sites open in a new tab. These terms do not cover those sites.'),
      },
      {
        t: ['Reklamacje', 'Complaints'],
        pl: p(`Reklamacje dotyczące działania Serwisu proszę zgłaszać na adres ${mail}, z opisem sprawy i danymi kontaktowymi. Odpowiedź przychodzi w ciągu 14 dni.`),
        en: p(`Complaints about the operation of the Site can be sent to ${mail}, with a description of the matter and contact details. A reply is given within 14 days.`),
      },
      {
        t: ['Dane osobowe', 'Personal data'],
        pl: p('Zasady przetwarzania danych osobowych opisuje <a href="polityka-prywatnosci.html">polityka prywatności</a>.'),
        en: p('The processing of personal data is described in the <a href="polityka-prywatnosci.html">privacy policy</a>.'),
      },
      {
        t: ['Postanowienia końcowe', 'Final provisions'],
        pl: n(10, 'W sprawach nieuregulowanych stosuje się prawo polskie, w szczególności Kodeks cywilny i ustawę o świadczeniu usług drogą elektroniczną.', 'Usługodawca może zmienić regulamin z ważnych przyczyn. Zmiany obowiązują od chwili publikacji w Serwisie.', `Konsument może skorzystać z pozasądowych sposobów rozpatrywania reklamacji i dochodzenia roszczeń. Informacje o nich podaje Urząd Ochrony Konkurencji i Konsumentów, <a href="https://uokik.gov.pl"${NK}>uokik.gov.pl</a>.`),
        en: n(10, 'Matters not covered here are governed by Polish law, in particular the Civil Code and the Act on Providing Services by Electronic Means.', 'The Provider may amend these terms for valid reasons. Changes take effect upon publication on the Site.', `Consumers may use out-of-court methods of handling complaints and pursuing claims. Information is available from the Polish Office of Competition and Consumer Protection, <a href="https://uokik.gov.pl"${NK}>uokik.gov.pl</a>.`),
      },
    ],
  },
];

const JEZ = ['pl', 'en'];
const dwa = (a) => JEZ.map((j, i) => `<span data-l="${j}">${a[i]}</span>`).join('');
export const strona = (d) => `<header class="nav tlo"><div class="nav-inner"><a class="znak" href="index.html">${znak}<span>gws.pl</span></a>
  <a class="powrot" href="index.html"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M15.5 9h-13M7.5 3.8 2.3 9l5.2 5.2"/></svg><span data-l="pl">Powrót<i> do strony głównej</i></span><span data-l="en">Back<i> to the home page</i></span></a>
  <div class="narz"><div class="jezyk" role="group" aria-label="Język / Language"><button type="button" data-j="pl" lang="pl">PL</button><button type="button" data-j="en" lang="en">EN</button></div><button type="button" class="motyw"><svg viewBox="0 0 20 20" aria-hidden="true"><path class="ks" d="M15.8 12.1A6.6 6.6 0 0 1 7.9 4.2 6.6 6.6 0 1 0 15.8 12.1Z"/><g class="sl"><circle cx="10" cy="10" r="3.4"/><path d="M10 1.8v2M10 16.2v2M1.8 10h2M16.2 10h2M4.2 4.2l1.4 1.4M14.4 14.4l1.4 1.4M4.2 15.8l1.4-1.4M14.4 5.6l1.4-1.4"/></g></svg></button></div></div></header>
<main class="prawne">${JEZ.map((j, i) => `<article data-l="${j}" lang="${j}"><h1>${d.tyt[i]}</h1><p class="wstep">${d.wstep[i]}</p>
  <nav class="spis" aria-label="${['Spis treści', 'Contents'][i]}"><ol>${d.czesci.map((c, k) => `<li><a href="#${j}-${k + 1}">${c.t[i]}</a></li>`).join('')}</ol></nav>
  <div class="tresc">${d.czesci.map((c, k) => `<section id="${j}-${k + 1}"><h2>${k + 1}. ${c.t[i]}</h2>${c[j]}</section>`).join('\n')}
    <p class="data">${['Ostatnia aktualizacja: ', 'Last updated: '][i]}${DATA[i]}</p></div></article>`).join('\n')}</main>
<footer class="stopka"><div class="stopka-inner"><a href="index.html">${dwa(['Strona główna', 'Home page'])}</a><a href="${d.inny[0]}">${dwa(d.inny[1])}</a><span id="nk" hidden>${dwa(['Otwiera się w nowej karcie', 'Opens in a new tab'])}</span></div></footer>`;
