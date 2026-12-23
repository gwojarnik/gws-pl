// Jedno źródło treści. Każdy tekst to para [polski, angielski]. Angielski z gws.pl, reszta przetłumaczona do tej próby.
export const TYTUL = ['gws.pl: Grzegorz Wojarnik, doradztwo i praktyka AI', 'gws.pl: Grzegorz Wojarnik, AI advisory and practice'];
export const MENU = [['#rozwiazanie', ['Rozwiązanie', 'Solution']], ['#wspolpraca', ['Współpraca', 'Working together']], ['#doradztwo', ['Doradztwo', 'Advisory']], ['#kontakt', ['Kontakt', 'Contact']]];
export const UI = {
  menu: ['Menu', 'Menu'], muzyka: ['Muzyka', 'Music'], muzykaOp: ['Muzyka: harfa', 'Music: harp'], jezyk: ['Język', 'Language'], jasna: ['Włącz jasną wersję', 'Switch to light version'], ciemna: ['Włącz ciemną wersję', 'Switch to dark version'],
  h1: ['AI pod kontrolą', 'AI under control'], pod: ['Użyteczna AI dla przedsiębiorstw i organizacji. Przyspiesza analizy i wychwytuje braki, a decyzję podejmuje człowiek.', 'Useful AI for companies and organizations. It speeds up analysis and catches gaps, while people make the decision.'],
  dobor: ['Każda odpowiedź przestraja część strun', 'Each answer retunes some of the strings'], doborEt: ['Dobór rozwiązania', 'Find your solution'], dalej: ['Dalej', 'Next'], doSzkicu: ['Dalej, do szkicu', 'Next, to the outline'],
  gotowe: ['Tak brzmi Państwa rozwiązanie', 'This is how your solution sounds'], kopiuj: ['Skopiuj szkic', 'Copy the outline'], skopiowano: ['Skopiowano', 'Copied'], wklej: ['i wklej do wiadomości na email', 'and paste it into a message to'],
  zmien: ['Zmień odpowiedzi', 'Change answers'], albo: ['albo', 'or'], reset: ['zacznij od nowa', 'start over'], uw: ['Szkic istnieje tylko na tym ekranie, nic nie zostało wysłane.', 'The outline exists only on this screen. Nothing has been sent.'],
  proba: ['Od rozmowy do wdrożenia', 'From first call to deployment'], probaPod: [['Próba', 'A trial'], ['na prawdziwym zadaniu, zanim zapadnie decyzja o wdrożeniu.', 'on a real task, before any decision to deploy.']], probaUw: ['Nie zastępuje opinii prawnej, audytu finansowego ani decyzji organu spółki.', 'It does not replace legal advice, a financial audit or a decision by the company\u2019s governing body.'],
  stol: ['Widać, na czym stoi każda rekomendacja.', 'You can see what every recommendation rests on.'], doradztwo: ['Doradztwo', 'Advisory'], doradztwoPod: ['Pięć obszarów doradczych i sześć form pracy z AI.', 'Five advisory areas and six AI practices.'], strat: ['Doradztwo strategiczne', 'Strategic advisory'], prakt: ['Praktyka AI', 'AI practice'],
  nowaKarta: ['Otwiera się w nowej karcie', 'Opens in a new tab'], dlaKogo: ['Dla kogo', 'For'], forma: ['Forma', 'Format'], dodatkowe: ['Obszary dodatkowe', 'Other areas'], pytania: ['Pytania, które warto zadać przed rozmową', 'Questions worth asking before we talk'],
};
export const PYTANIA = [
  { id: 'obszary', typ: 'checkbox', q: ['Jaki problem rozwiązujemy?', 'What problem are we solving?'], opcje: [
    [['Rozpoznanie rynku', 'Market intelligence'], ['Rynek, konkurencja, partnerzy, regulacje.', 'Market, competitors, partners, regulation.']],
    [['Dane i finanse', 'Data and finance'], ['Wskaźniki, scenariusze i ryzyka na danych firmy.', 'Metrics, scenarios and risks on company data.']],
    [['Wsparcie analizy prawnej', 'Legal analysis support'], ['Stan faktyczny, dokumenty, pytania dla prawnika.', 'Facts, documents, questions for counsel.']],
    [['Strategia i inwestycje', 'Strategy and investment'], ['Warianty, kryteria i konsekwencje.', 'Options, criteria and consequences.']],
    [['Nowe okazje biznesowe', 'New business opportunities'], ['Nowe zastosowania aktywów, z oceną wykonalności.', 'New uses for existing assets, checked for feasibility.']],
    [['Audyt używanej już AI', 'Audit of AI already in use'], ['Wartość, jakość źródeł, gotowość do użycia.', 'Value, source quality, readiness for use.']] ] },
  { id: 'dane', typ: 'radio', q: ['Na jakich danych?', 'On what data?'], opcje: [
    [['Na wybranych dokumentach', 'Selected documents'], ['Bez integracji. Najprostszy początek.', 'No integration. The simplest start.']],
    [['Na danych firmy, przez konektory', 'Company data, via connectors'], ['Dostęp tylko do wskazanych źródeł i operacji.', 'Access only to the sources and operations you name.']],
    [['Nic nie może wyjść poza firmę', 'Nothing may leave the company'], ['Architektura dobrana do wymogów poufności.', 'Architecture built around confidentiality.']] ] },
  { id: 'waga', typ: 'radio', q: ['Jak ważna jest ta decyzja?', 'How much weighs on it?'], opcje: [
    [['Potrzebne jest rozeznanie', 'We need orientation'], ['Przegląd źródeł i możliwych wariantów.', 'A review of sources and possible options.']],
    [['To materiał na zarząd', 'It goes to the board'], ['Fakty oddzielone od założeń, ryzyka nazwane wprost.', 'Facts kept apart from assumptions, risks named plainly.']],
    [['Tej decyzji trzeba będzie bronić', 'It will have to be defended'], ['Każda ważna liczba prowadzi do źródła.', 'Every key figure leads back to its source.']] ] },
  { id: 'skala', typ: 'radio', q: ['Jak duża jest organizacja?', 'How large is the organization?'], opcje: [
    [['Kameralna', 'Small'], ['Właściciel lub mały zespół decyduje sam.', 'The owner or a small team decides.']],
    [['Średnia', 'Mid-sized'], ['Zarząd i kilka działów, wspólne definicje.', 'A board and several departments, shared definitions.']],
    [['Duża', 'Large'], ['Grupa spółek lub urząd, rozdzielone uprawnienia.', 'A group of companies or a public body, separate permissions.']] ] },
];
export const SZKIC = {
  etyk: [['Zakres', 'Scope'], ['Dane', 'Data'], ['Na stół trafia', 'On the table'], ['Dopasowanie', 'Fit']],
  dane: [['Próba na przekazanych materiałach, bez integracji z systemami.', 'A trial on the materials you provide, without system integration.'], ['Konektory z dostępem ograniczonym do wskazanych źródeł i operacji.', 'Connectors limited to the sources and operations you name.'], ['Rozwiązanie działające w Państwa infrastrukturze, z danymi pozostającymi na miejscu.', 'A solution running in your own infrastructure, with data staying in place.']],
  waga: [['Uporządkowane źródła i warianty, z zaznaczeniem, czego nie wiadomo.', 'Organized sources and options, with the unknowns marked.'], ['Analiza wariantów i ryzyk, w której fakty są oddzielone od założeń.', 'An analysis of options and risks that keeps facts apart from assumptions.'], ['Dossier dowodowe: każde ważne twierdzenie ma podstawę, którą można sprawdzić, a materiał zatwierdza ekspert.', 'An evidence file: every key statement has a basis you can check, and an expert approves the material.']],
  skala: [['Jedno stanowisko pracy i prosta zasada: zatwierdza właściciel.', 'One workstation and a simple rule: the owner approves.'], ['Wspólny standard dla kilku działów, z uzgodnionymi definicjami i rolami.', 'A shared standard for several departments, with agreed definitions and roles.'], ['Uprawnienia i źródła rozdzielone między spółki lub departamenty, z pełnym śladem pracy.', 'Permissions and sources separated between companies or departments, with a full work trail.']],
  jeden: ['Na próbę wystarczy jedno zadanie z tego obszaru.', 'One task from this area is enough for the trial.'], kilka: ['Na próbę proponuję jeden obszar: {x}, bo wybrali go Państwo jako pierwszy.', 'For the trial I suggest one area: {x}, since you picked it first.'],
  rozmowa: ['Do rozmowy przydadzą się krótki opis zadania, przykładowe dokumenty i kryteria oceny. Rozmowa i próba są bez opłat.', 'For our call, a short task description, sample documents and evaluation criteria will help. The call and the trial are free of charge.'],
  naglowek: ['Szkic rozwiązania z gws.pl', 'Solution outline from gws.pl'], opis: ['Krótki opis zadania: ', 'Short task description: '],
};
export const PROBA = [
  [['Przekazują Państwo problem', 'You bring the problem'], ['Po krótkiej rozmowie wstępnej: jedno realne zadanie, decyzję albo zestaw dokumentów.', 'After a short first call: one real task, decision or set of documents.']],
  [['Ustalamy ramy', 'We set the frame'], ['Zakres, źródła, poufność i kryteria oceny.', 'Scope, sources, confidentiality and evaluation criteria.']],
  [['Buduję demonstrator', 'I build a demonstrator'], ['Ograniczone rozwiązanie na uzgodnionym materiale.', 'A limited solution working on the agreed material.']],
  [['Pokazuję wynik', 'I show the result'], ['Razem z podstawami i ograniczeniami.', 'Together with its basis and limitations.']],
  [['Decydują Państwo', 'You decide'], ['Czy iść dalej, i czy ze mną. Koszty zaczynają się dopiero przy wdrożeniu, za Państwa zgodą.', 'Whether to go on, and whether with me. Costs start only at deployment, with your consent.']],
];
// Przykłady próby: wymyślone dane, które pokazują sposób pracy. Każda struna to jeden fakt.
// ile[źródło][wariant]: ile faktów z danego źródła prowadzi do danego wariantu (razem 36), rek: numer rekomendowanego wariantu.
export const PRZYKLADY = [
  { nazwa: ['Umowa z dostawcą', 'Supplier contract'], pyt: ['Czy przedłużyć umowę z dostawcą?', 'Should we extend the supplier contract?'], zrodla: [['Umowa', 'Contract'], ['Faktury', 'Invoices'], ['Reklamacje', 'Complaints'], ['Oferty', 'Offers']],
    war: [['Przedłużyć', 'Extend'], ['Renegocjować', 'Renegotiate'], ['Zmienić', 'Switch'], ['Nie wiadomo', 'Unknown']], ile: [[3, 4, 1, 0], [3, 5, 1, 1], [0, 5, 2, 2], [3, 2, 4, 0]], rek: 1, wniosek: ['Renegocjować, zanim umowa przedłuży się sama.', 'Renegotiate before the contract renews itself.'],
    fakty: [[[3, 'Cena jest o 4% niższa od średniej ofert', 'The price is 4% below the average offer'], [0, 'Umowa przedłuży się sama za 60 dni', 'The contract renews itself in 60 days']], [[2, '7 z 24 dostaw przyszło po terminie', '7 of 24 deliveries came late'], [1, 'Kar umownych nigdy nie naliczono', 'Contract penalties were never charged'], [0, 'Umowa pozwala zmienić warunki raz w roku', 'The contract allows new terms once a year']], [[3, 'Dwie tańsze oferty nie gwarantują terminów', 'Two cheaper offers do not guarantee dates']], [[2, 'Z marca brakuje protokołów reklamacji', 'Complaint records for March are missing']]] },
  { nazwa: ['Spadek marży', 'Falling margin'], pyt: ['Skąd spadek marży o 3 punkty?', 'Why did the margin fall by 3 points?'], zrodla: [['Faktury', 'Invoices'], ['Koszty', 'Costs'], ['Cennik', 'Price list'], ['Klienci', 'Clients']],
    war: [['Surowiec', 'Materials'], ['Rabaty', 'Discounts'], ['Asortyment', 'Product mix'], ['Nie wiadomo', 'Unknown']], ile: [[1, 4, 4, 1], [5, 1, 0, 2], [1, 6, 1, 0], [0, 6, 3, 1]], rek: 1, wniosek: ['Wprowadzić próg, od którego rabat ktoś zatwierdza.', 'Set a threshold above which someone approves the discount.'],
    fakty: [[[1, 'Surowiec zdrożał tylko o 2%', 'Materials went up by only 2%']], [[3, 'Rabat powyżej 15% dostało 9 z 40 klientów', '9 of 40 clients got a discount above 15%'], [0, 'Na tej grupie marża spadła o 8 punktów', 'In that group the margin fell by 8 points'], [2, 'Cennik nie wymaga zgody na rabat', 'The price list requires no discount approval']], [[0, 'Udział tańszych produktów prawie bez zmian', 'The share of cheaper products barely changed']], [[1, 'Koszty transportu z IV kwartału są niepełne', 'Transport costs for Q4 are incomplete']]] },
  { nazwa: ['Nowy rynek', 'New market'], pyt: ['Czy wejść na rynek czeski?', 'Should we enter the Czech market?'], zrodla: [['Raporty', 'Reports'], ['Przepisy', 'Regulation'], ['Konkurenci', 'Competitors'], ['Finanse', 'Finance']],
    war: [['Wejść teraz', 'Enter now'], ['Pilotaż', 'Pilot'], ['Poczekać', 'Wait'], ['Nie wiadomo', 'Unknown']], ile: [[4, 2, 1, 2], [1, 4, 3, 0], [2, 5, 2, 0], [2, 5, 2, 1]], rek: 1, wniosek: ['Zacząć od pilotażu w jednym regionie.', 'Start with a pilot in one region.'],
    fakty: [[[0, 'Popyt rośnie trzeci rok z rzędu', 'Demand has grown three years in a row']], [[2, 'Dwie firmy mają większość rynku', 'Two companies hold most of the market'], [3, 'Pełne wejście zwraca się po 4 latach, pilotaż po roku', 'Full entry pays back in 4 years, a pilot in one'], [1, 'Normy są te same, inna jest dokumentacja', 'The standards match, the paperwork differs']], [[1, 'Za pół roku zmienią się przepisy', 'The rules change in six months']], [[0, 'Brak wiarygodnych danych o cenach hurtowych', 'No reliable data on wholesale prices']]] },
];
export const POKAZ = {
  etyk: ['bezpłatnie', 'free of charge'], wybor: ['Przykładowy problem', 'Sample problem'], start: ['Uruchom próbę', 'Run the trial'], znowu: ['Jeszcze raz', 'Run again'], uw: ['Przykład poglądowy, dane są wymyślone. Jedna struna to jeden fakt z dokumentów.', 'An illustrative example with made-up data. One string is one fact from the documents.'],
  op: [['36 faktów w dokumentach, a każdy ciągnie w swoją stronę.', '36 facts in the documents, each pulling its own way.'], ['Wiadomo, z których źródeł korzystamy i po czym poznamy dobry wynik.', 'We know which sources to use and how to tell a good result.'], ['Sprawdzone fakty: {x} z 36', 'Facts checked: {x} of 36'], ['Rekomendacja: ', 'Recommendation: '], ['Którą drogę Państwo wybierają?', 'Which way do you choose?']],
  brak: ['Tego dokumenty nie rozstrzygają. Liczba faktów oznaczonych jako niepewne: {n}.', 'The documents do not settle this. Facts marked as uncertain: {n}.'],
  gotowe: ['Sprawdzone fakty: 36 z 36, w tym niepewne: {n}.', 'Facts checked: 36 of 36, uncertain: {n}.'], wybrane: ['Wybrane: {x}. Decyzja należy do Państwa, także inna niż rekomendacja.', 'Chosen: {x}. The decision is yours, even if it differs from the recommendation.'], wskaz: ['Proszę wskazać wariant, a struny pokażą, z czego wynika.', 'Point at an option and the strings show what it rests on.'],
};
export const STOL = [
  [['Fakty', 'Facts'], ['Najważniejsze liczby i twierdzenia prowadzą do źródła.', 'Key figures and statements lead back to their source.']],
  [['Warianty', 'Options'], ['Alternatywy, ograniczenia i skutki zmiany założeń.', 'Alternatives, limits and what happens when assumptions change.']],
  [['Niepewność', 'Uncertainty'], ['Brak danych jest nazwany, a nie przykryty gładkim zdaniem.', 'Missing data is named, not smoothed over with a neat sentence.']],
  [['Rekomendacja', 'Recommendation'], ['W języku Państwa firmy. Zatwierdza ją człowiek.', 'In the language of your company. A person approves it.']],
];
export const STRATEGIA = [
  [['Strategia i model biznesowy', 'Strategy and business model'], ['Budowa i sprawdzenie strategii, która tworzy przewagę.', 'Building and validating strategies that create competitive advantage.']],
  [['Optymalizacja procesów', 'Process optimization'], ['Projektowanie i usprawnianie dla lepszej efektywności i jakości.', 'Designing and improving processes for greater efficiency and quality.']],
  [['Zarządzanie zmianą', 'Change management'], ['Wdrażanie zmian z uwzględnieniem ludzi, komunikacji i celów.', 'Change adoption with attention to people, communication and goals.']],
  [['Zarządzanie ludźmi', 'People management'], ['Rozwój liderów, zespołów i kluczowych kompetencji.', 'Developing leaders, teams and the competencies that matter most.']],
  [['Analityka i decyzje', 'Analytics and decisions'], ['Dane, wnioski i rekomendacje, które prowadzą do lepszych decyzji.', 'Data, insights and recommendations that lead to better decisions.']],
];
export const PRAKTYKA = [
  [['AI dla managementu', 'AI for leadership'], ['Partnerzy decyzyjni AI do rozpoznania, analiz i przygotowania decyzji.', 'AI decision partners for research, analysis and decision preparation.'], ['Zarządy, dyrektorzy, kadra zarządzająca', 'Boards, directors and leadership teams'], ['Diagnoza, prototyp, wdrożenie i rozwój', 'Diagnosis, prototype, deployment and development']],
  [['Strategiczne doradztwo AI', 'Strategic AI advisory'], ['Strategia na 12 do 36 miesięcy: okazje, ryzyko regulacyjne, kryteria sukcesu.', 'A 12 to 36 month strategy: opportunities, regulatory risk, success criteria.'], ['Zarządy, rady nadzorcze, komitety strategiczne', 'Boards, supervisory boards, strategy committees'], ['Warsztaty decyzyjne, sesje cykliczne, dokument strategiczny', 'Decision workshops, recurring sessions, strategy document']],
  [['Szkolenia dla kadry zarządzającej', 'Executive training'], ['Kończą się nie certyfikatem, lecz listą decyzji na następny dzień.', 'It ends not with a certificate but with a list of decisions for the next day.'], ['Dyrektorzy, członkowie zarządów', 'Directors, board members'], ['1 do 2 dni, u Państwa lub wyjazdowo, po polsku i angielsku', '1 to 2 days, in-house or residential, in Polish and English']],
  [['Warsztaty pracy z modelami językowymi', 'Language model workshops'], ['Na prawdziwych zadaniach zespołu, od instrukcji po ocenę jakości.', 'On the team\u2019s real tasks, from writing instructions to evaluating quality.'], ['Zespoły produktowe, analityczne, prawne, operacyjne', 'Product, analytics, legal and operations teams'], ['1 do 3 dni, grupy 6 do 16 osób', '1 to 3 days, groups of 6 to 16']],
  [['Mentoring', 'Mentoring'], ['Krótkie, cykliczne rozmowy. Bez slajdów i bez formalności.', 'Short, recurring sessions. No slides, no formality.'], ['CTO, szefowie AI, liderzy produktu', 'CTOs, Heads of AI, product leaders'], ['60 do 90 minut, co dwa tygodnie lub co miesiąc', '60 to 90 minutes, every two weeks or monthly']],
  [['Wykłady i prelekcje', 'Lectures and talks'], ['O AI jako zjawisku kulturowym i inżynierskim, pod profil słuchaczy.', 'On AI as a cultural and engineering phenomenon, tailored to the audience.'], ['Konferencje, uczelnie, kongresy branżowe', 'Conferences, universities, industry congresses'], ['30 do 90 minut, po polsku lub angielsku', '30 to 90 minutes, in Polish or English']],
];
export const DODATKOWE = [
  [['Hi-fi i high-end', 'Hi-fi and high-end'], ['Dobór komponentów, strojenie toru, akustyka pokoju odsłuchowego. Bez powiązań z dystrybutorem.', 'Component selection, signal-chain tuning, listening-room acoustics. No distributor affiliation.'], 'hifigrail.com', 'https://hifigrail.com'],
  [['Aplikacje na zamówienie', 'Custom applications'], ['Narzędzia szyte na miarę: od analityki i raportowania po systemy wspierające codzienną pracę.', 'Tailored tools: from analytics and reporting to systems that support daily work.'], '', ''],
];
export const FAQ = [
  [['Ile to kosztuje?', 'What does it cost?'], ['Rozmowy wstępne i próba są bezpłatne. Doradztwo strategiczne wyceniam indywidualnie po rozmowie. Wystąpienia i krótkie warsztaty mają stawki standardowe.', 'First calls and the trial are free. For strategic advisory I prepare an individual offer after we talk. Talks and short workshops have standard rates.']],
  [['Czy nasze dane muszą opuścić firmę?', 'Does our data have to leave the company?'], ['Nie muszą. Sposób integracji dobieramy do wymogów bezpieczeństwa i poufności, a dostęp można ograniczyć do konkretnych źródeł.', 'No. We match the integration to your security and confidentiality requirements, and access can be limited to specific sources.']],
  [['Czy AI zastąpi naszych prawników i analityków?', 'Will AI replace our lawyers and analysts?'], ['Nie. Przyspiesza przygotowanie materiału i wychwytuje braki. Opinia i decyzja zostają po stronie ludzi.', 'No. It speeds up preparing the material and catches gaps. The opinion and the decision stay with people.']],
  [['Czy to jest chatbot dla zarządu?', 'Is this a chatbot for the board?'], ['Nie. To uporządkowany proces pracy: cel, źródła, analiza, krytyka i zatwierdzenie przez człowieka. Rozmowa z modelem może być jego częścią.', 'No. It is an ordered way of working: purpose, sources, analysis, critique and human approval. Talking to a model can be part of it.']],
  [['Czy podpisze Pan umowę o poufności?', 'Will you sign an NDA?'], ['Tak, jeżeli sprawa tego wymaga. Proszę o taką informację przy umawianiu rozmowy.', 'Yes, if the matter requires it. Please mention it when scheduling the call.']],
];
export const KONTAKT = {
  imie: ['Grzegorz Wojarnik', 'Grzegorz Wojarnik'], kim: ['Doktor nauk ekonomicznych. Ponad 20 lat w nauce i dydaktyce na Uniwersytecie Szczecińskim, a równolegle projektuję i programuję systemy dla firm i instytucji.', 'PhD in economics. More than 20 years in research and teaching at the University of Szczecin, while designing and building systems for businesses and public institutions.'],
  tyt: ['Kontakt', 'Contact'], rozmowa: ['Rozmowa wstępna trwa zwykle 45 minut i jest zdalna. Odpowiadam w ciągu dwóch dni roboczych.', 'The first call usually takes 45 minutes and is held remotely. I reply within two business days.'],
  nauka: ['Serwis naukowy', 'Research site'], naukaOp: ['Artykuły o sztucznej inteligencji w nauce, dydaktyce, biznesie i społeczeństwie.', 'Articles on artificial intelligence in research, teaching, business and society.'], naukaUrl: ['https://wojarnik.com/?lang=pl', 'https://wojarnik.com/?lang=en'], prywatnosc: ['Polityka prywatności', 'Privacy policy'], regulamin: ['Regulamin', 'Terms'],
};
// Sieć przy serwisie naukowym. Działy i tytuły spisane z wojarnik.com 2026-12-22; nowy artykuł dopisuje się tutaj.
export const SIEC = {
  dzialy: [['nauka', 'Nauka', 'Science'], ['dydaktyka', 'Dydaktyka', 'Teaching'], ['biznes', 'Biznes', 'Business'], ['spoleczenstwo', 'Społeczeństwo', 'Society']],
  start: ['Pobudź sieć', 'Wake the network'],
  // [dział, adres, tytuł PL, tytuł EN], w kolejności podpowiadania
  artykuly: [
    [0, '2026-09-20-dlaczego-llm-dzialaja', 'Dlaczego modele językowe działają tak dobrze', 'Why language models work so well'],
    [1, '2026-12-09-modele-ktore-juz-nie-tylko-rozmawiaja', 'Modele, które już nie tylko rozmawiają', 'Models that do more than chat'],
    [3, '2026-09-20-o-agi', 'Atlas inteligencji ogólnej (AGI) - mapa pojęć, miar i skutków', 'Artificial General Intelligence Atlas (AGI) - concepts, metrics, and impacts'],
    [0, '2026-10-03-ai-matematyka-przyszlosc-nauki', 'Gdy AI szuka dowodu. Co to zmienia w nauce?', 'When AI Seeks Proof. What Does It Change in Science?'],
    [2, '2026-09-22-harness-ai-engineering', 'Harness AI Engineering - deterministyczna inżynieria systemów agentowych', 'Harness AI Engineering - deterministic engineering for agentic systems'],
    [0, '2026-10-30-badanie-z-ai', 'Badanie naukowe bez utraty kontroli: sztuczna inteligencja w cyklu naukowym', 'Scientific Research Without Loss of Control: Artificial Intelligence in the Research Cycle'],
    [1, '2026-09-21-harness-ai-praca-dyplomowa', 'Harness AI w pracy dyplomowej - warsztat studenta i promotora', 'Harness AI in academic theses - guide for students and advisors'],
    [0, '2026-09-20-jev-model-decyzji', 'Jev: model, który nie zmyśla, bo nie układa zdań', 'Jev: a model that cannot make things up, because it writes no sentences'],
    [0, '2026-09-19-rsi-samodoskonalenie-ai', 'Rekurencyjne samodoskonalenie AI: jak działa pętla poprawy i gdzie zawodzi', 'Recursive self-improvement in AI: how the improvement loop works and where it breaks'],
  ],
};
