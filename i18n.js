/*
 * Traduções do site ikeys Apps Mobile.
 * O português fica no index.html. Cada linha abaixo é: [português, inglês, finlandês].
 * Texto novo sem tradução continua aparecendo em português.
 *
 * Pôsteres traduzidos (opcional): coloque em images/en/ e images/fi/
 * com o MESMO nome do original. Se o arquivo não existir, o original é mostrado.
 */
(function () {
    'use strict';

    var LANGS = { pt: 'pt-BR', en: 'en', fi: 'fi' };
    var LABELS = { pt: '🇧🇷 PT', en: '🇬🇧 EN', fi: '🇫🇮 FI' };
    var COLUMN = { en: 1, fi: 2 };
    var STORAGE_KEY = 'ikeys-lang';

    var TEXTS = [
        // Cabeçalho e página
        ['ikeys Apps Mobile | Calculadoras, Jogos e Utilitários', 'ikeys Apps Mobile | Calculators, Games and Utilities', 'ikeys Apps Mobile | Laskurit, pelit ja hyötysovellukset'],
        ['Aplicativos profissionais para hidráulica, elétrica, pintura, construção, marketplace de serviços, jogos, tradutor de voz, identificação de animais pelo som e teste de QI. Desenvolvidos com inteligência artificial e tecnologia de ponta. Baixe agora no Google Play.', 'Professional apps for plumbing, electrical work, painting, construction, a services marketplace, games, voice translation, animal sound identification and IQ testing. Built with artificial intelligence and cutting-edge technology. Download now on Google Play.', 'Ammattisovellukset putkitöihin, sähkötöihin, maalaukseen ja rakentamiseen sekä palvelutori, pelejä, puhekääntäjä, eläinten äänitunnistus ja älykkyystesti. Kehitetty tekoälyn ja huipputeknologian avulla. Lataa nyt Google Playsta.'],
        ['Aplicativos', 'Apps', 'Sovellukset'],
        ['Sobre', 'About', 'Tietoa'],
        ['Contato', 'Contact', 'Yhteystiedot'],
        ['Avalie-nos', 'Rate us', 'Arvostele meidät'],

        // Destaque
        ['Calcule. Dimensione. Execute. Jogue.', 'Calculate. Size. Build. Play.', 'Laske. Mitoita. Toteuta. Pelaa.'],
        ['Aplicativos profissionais e jogos para o dia a dia. Cálculos técnicos, serviços, tradutor de voz, identificação de animais e puzzles tropicais. Desenvolvidos com inteligência artificial e tecnologia de ponta. Precisão e diversão no seu bolso.', 'Professional apps and games for everyday life. Technical calculations, services, voice translation, animal identification and tropical puzzles. Built with artificial intelligence and cutting-edge technology. Precision and fun in your pocket.', 'Ammattisovelluksia ja pelejä arkeen. Teknisiä laskelmia, palveluita, puhekääntäjä, eläinten tunnistus ja trooppisia pulmapelejä. Kehitetty tekoälyn ja huipputeknologian avulla. Tarkkuutta ja hauskuutta taskussasi.'],
        ['📐 Cálculos Técnicos', '📐 Technical Calculations', '📐 Tekniset laskelmat'],
        ['🏗️ Construção', '🏗️ Construction', '🏗️ Rakentaminen'],
        ['⚡ Elétrica', '⚡ Electrical', '⚡ Sähkötyöt'],
        ['💧 Hidráulica', '💧 Plumbing', '💧 Putkityöt'],
        ['🎨 Pintura', '🎨 Painting', '🎨 Maalaus'],
        ['🛠️ Serviços', '🛠️ Services', '🛠️ Palvelut'],
        ['🎮 Jogos', '🎮 Games', '🎮 Pelit'],
        ['🌐 Tradutor', '🌐 Translator', '🌐 Kääntäjä'],
        ['🐾 Animais', '🐾 Animals', '🐾 Eläimet'],
        ['🤖 Feito com IA', '🤖 Made with AI', '🤖 Tehty tekoälyllä'],

        // Aplicativos
        ['Nossos Aplicativos', 'Our Apps', 'Sovelluksemme'],
        ['Ferramentas profissionais disponíveis no Google Play. Toque na imagem para ampliar o poster.', 'Professional tools available on Google Play. Tap an image to enlarge the poster.', 'Ammattityökalut saatavilla Google Playsta. Suurenna juliste napauttamalla kuvaa.'],
        ['Cálculos', 'Calculations', 'Laskelmat'],
        ['Jogo', 'Game', 'Peli'],
        ['Utilitário', 'Utility', 'Hyötysovellus'],
        ['Natureza', 'Nature', 'Luonto'],
        ['Teste de QI', 'IQ Test', 'Älykkyystesti'],

        // Nomes dos aplicativos
        ['Calc Hidráulica Pro', 'Hydraulic Calculator Pro', 'Hydrauliikkalaskin Pro'],
        ['Calc Elétrico Pro', 'Electrical Calculator Pro', 'Sähkölaskin Pro'],
        ['Calc Pintura Pro', 'Paint Calculator Pro', 'Maalauslaskin Pro'],
        ['Calculadora Construção Pro', 'Construction Calculator Pro', 'Rakennuslaskin Pro'],
        ['Serviço Rápido', 'Quick Service', 'Pikapalvelu'],
        ['Mike & Caramela no Labirinto', 'Mike & Caramela in the Maze', 'Mike & Caramela Sokkelossa'],

        // Hidráulica
        ['Cálculos hidráulicos rápidos e confiáveis para encanadores, hidráulicos, instaladores e projetistas.', 'Fast, reliable hydraulic calculations for plumbers, installers and designers.', 'Nopeat ja luotettavat hydrauliikkalaskelmat putkiasentajille, asentajille ja suunnittelijoille.'],
        ['Dimensionamento de tubos', 'Pipe sizing', 'Putkien mitoitus'],
        ['Queda de pressão', 'Pressure drop', 'Painehäviö'],
        ["Volume de caixa d'água", 'Water tank volume', 'Vesisäiliön tilavuus'],
        ['Cálculo de bombas e vazão', 'Pump and flow rate calculation', 'Pumppujen ja virtaaman laskenta'],

        // Elétrica
        ['Cálculos elétricos rápidos e confiáveis conforme NBR 5410 para eletricistas e técnicos.', 'Fast, reliable electrical calculations following the Brazilian NBR 5410 standard, for electricians and technicians.', 'Nopeat ja luotettavat sähkölaskelmat Brasilian NBR 5410 -standardin mukaan sähköasentajille ja teknikoille.'],
        ['Dimensionamento de cabos', 'Cable sizing', 'Kaapelien mitoitus'],
        ['Queda de tensão', 'Voltage drop', 'Jännitehäviö'],
        ['Potência e corrente', 'Power and current', 'Teho ja virta'],
        ['Recomendação de disjuntores', 'Circuit breaker recommendation', 'Johdonsuojakatkaisijoiden suositus'],

        // Pintura
        ['Cálculos de pintura rápidos e confiáveis para pintores, decoradores, empreiteiros e projetistas.', 'Fast, reliable paint calculations for painters, decorators, contractors and designers.', 'Nopeat ja luotettavat maalauslaskelmat maalareille, sisustajille, urakoitsijoille ja suunnittelijoille.'],
        ['Área de paredes e teto', 'Wall and ceiling area', 'Seinien ja katon pinta-ala'],
        ['Portas e janelas', 'Doors and windows', 'Ovet ja ikkunat'],
        ['Rendimento por tipo de tinta', 'Coverage by paint type', 'Riittoisuus maalityypin mukaan'],
        ['Distribuição em latas e custo', 'Can breakdown and cost', 'Purkkijako ja kustannukset'],

        // Construção
        ['Cálculos de construção rápidos e confiáveis para pedreiros, engenheiros, mestres de obra e projetistas.', 'Fast, reliable construction calculations for masons, engineers, site foremen and designers.', 'Nopeat ja luotettavat rakennuslaskelmat muurareille, insinööreille, työnjohtajille ja suunnittelijoille.'],
        ['Cálculo de concreto', 'Concrete calculation', 'Betonilaskenta'],
        ['Quantidade de tijolos', 'Brick quantity', 'Tiilien määrä'],
        ['Argamassa e traço', 'Mortar and mix ratio', 'Laasti ja seossuhde'],
        ['Área, volume e orçamento', 'Area, volume and budget', 'Pinta-ala, tilavuus ja kustannusarvio'],

        // Serviço Rápido
        ['Marketplace Android que conecta você aos melhores profissionais locais. Solicite, avalie e resolva.', 'An Android marketplace connecting you with the best local professionals. Request, review and get it done.', 'Android-palvelutori, joka yhdistää sinut alueesi parhaisiin ammattilaisiin. Tilaa, arvostele ja hoida asia.'],
        ['Busca por categorias', 'Search by category', 'Haku luokittain'],
        ['Vitrine de profissionais', 'Professional showcase', 'Ammattilaisten esittely'],
        ['Avaliações reais', 'Real reviews', 'Aidot arvostelut'],
        ['Pagamentos pelo Google Pay', 'Payments through Google Pay', 'Maksut Google Payn kautta'],

        // Mike & Caramela
        ['Corra, colete, vença! Colete ossos, supere desafios e viva essa aventura com Mike e os Caramelos.', 'Run, collect, win! Gather bones, beat challenges and join the adventure with Mike and the Caramelos.', 'Juokse, kerää, voita! Kerää luita, voita haasteet ja lähde seikkailuun Miken ja Caramelojen kanssa.'],
        ['5 temas de cores', '5 color themes', '5 väriteemaa'],
        ['Osso dourado + transformação', 'Golden bone + transformation', 'Kultainen luu + muodonmuutos'],
        ['Hall da Fama online', 'Online Hall of Fame', 'Kunniagalleria verkossa'],
        ['Áudio canino 100% original', '100% original dog sounds', '100 % aidot koiraäänet'],

        // Puzzleland
        ['Encaixe as peças, complete linhas e conquiste a ilha mágica! Encaixe. Complete. Domine.', 'Fit the pieces, complete lines and conquer the magic island! Fit. Complete. Master.', 'Sovita palat, täytä rivit ja valloita taikasaari! Sovita. Täytä. Hallitse.'],
        ['10 níveis temáticos tropicais', '10 tropical themed levels', '10 trooppista teematasoa'],
        ['Ranking online “Sala da Ilha”', 'Online “Sala da Ilha” leaderboard', '”Sala da Ilha” -tulostaulu verkossa'],
        ['Integrado ao Google Play Games', 'Google Play Games integration', 'Google Play Pelit -integraatio'],
        ['Controles: Toque, Botões e Acelerômetro', 'Controls: Touch, Buttons and Accelerometer', 'Ohjaus: kosketus, painikkeet ja kiihtyvyysanturi'],
        ['Português, Inglês e Espanhol', 'Portuguese, English and Spanish', 'Portugali, englanti ja espanja'],
        ['Modo claro e escuro', 'Light and dark mode', 'Vaalea ja tumma tila'],

        // Voice Translator
        ['Traduza voz e texto em 36 idiomas com um toque! Fale. Traduza. Entenda.', 'Translate voice and text in 36 languages with one tap! Speak. Translate. Understand.', 'Käännä puhetta ja tekstiä 36 kielellä yhdellä napautuksella! Puhu. Käännä. Ymmärrä.'],
        ['Reconhecimento de voz inteligente', 'Smart voice recognition', 'Älykäs puheentunnistus'],
        ['36 idiomas disponíveis', '36 languages available', '36 kieltä käytettävissä'],
        ['Tradução instantânea', 'Instant translation', 'Välitön käännös'],
        ['Ouça a tradução em voz alta', 'Hear the translation aloud', 'Kuuntele käännös ääneen'],
        ['Histórico de traduções', 'Translation history', 'Käännöshistoria'],
        ['Interface simples e rápida', 'Simple, fast interface', 'Selkeä ja nopea käyttöliittymä'],

        // AnimalID
        ['AnimalID - Identificação de animais pelo som', 'AnimalID - Animal sound identification', 'AnimalID - Eläinten tunnistus äänestä'],
        ['Grave 5 segundos de som e a inteligência artificial diz qual animal está cantando, latindo, mugindo ou coaxando. Ouça. Grave. Descubra.', 'Record 5 seconds of sound and artificial intelligence tells you which animal is singing, barking, mooing or croaking. Listen. Record. Discover.', 'Äänitä 5 sekuntia, niin tekoäly kertoo, mikä eläin laulaa, haukkuu, ammuu tai kurnuttaa. Kuuntele. Äänitä. Löydä.'],
        ['Aves, mamíferos, anfíbios e insetos', 'Birds, mammals, amphibians and insects', 'Linnut, nisäkkäät, sammakkoeläimet ja hyönteiset'],
        ['Foco especial na fauna brasileira', 'Special focus on Brazilian wildlife', 'Erityisesti Brasilian eläimistö'],
        ['Ficha completa: habitat, dieta e conservação', 'Full profile: habitat, diet and conservation', 'Kattavat tiedot: elinympäristö, ravinto ja suojelu'],
        ['Mapa de onde cada espécie ocorre', 'Map of where each species lives', 'Kartta kunkin lajin esiintymisalueesta'],
        ['Histórico e gravações salvos na nuvem', 'History and recordings saved in the cloud', 'Historia ja äänitteet tallessa pilvessä'],

        // MindMatrix
        ['MindMatrix QI - Teste de QI com matrizes progressivas', 'MindMatrix QI - IQ test with progressive matrices', 'MindMatrix QI - Älykkyystesti progressiivisilla matriiseilla'],
        ['Resolva matrizes lógicas não-verbais e veja seu QI, percentil e curva de Gauss. Resultado real, grátis e na hora. Pense. Resolva. Descubra.', 'Solve non-verbal logic matrices and see your IQ, percentile and bell curve. Real results, free and instant. Think. Solve. Discover.', 'Ratkaise ei-kielellisiä logiikkamatriiseja ja näe älykkyysosamääräsi, persentiilisi ja Gaussin käyrä. Aito tulos, ilmaiseksi ja heti. Ajattele. Ratkaise. Löydä.'],
        ['Resultado grátis: QI, percentil e curva de Gauss', 'Free result: IQ, percentile and bell curve', 'Ilmainen tulos: ÄO, persentiili ja Gaussin käyrä'],
        ['Teste não-verbal inspirado nas Matrizes de Raven', "Non-verbal test inspired by Raven's Matrices", 'Ei-kielellinen testi Ravenin matriisien innoittamana'],
        ['Modo Rápido (20 questões) e Padrão (36 questões)', 'Quick mode (20 questions) and Standard (36 questions)', 'Pikatila (20 kysymystä) ja perustila (36 kysymystä)'],
        ['Laudo por habilidade cognitiva: Gf, Gv e Gq', 'Report by cognitive ability: Gf, Gv and Gq', 'Raportti kognitiivisista kyvyistä: Gf, Gv ja Gq'],
        ['Gabarito comentado, questão a questão', 'Explained answer key, question by question', 'Selitetyt vastaukset kysymys kerrallaan'],

        // Sobre
        ['Sobre nós', 'About us', 'Meistä'],
        ['Desenvolvemos aplicativos profissionais e jogos focados em precisão, praticidade e diversão. Nossas ferramentas ajudam profissionais do dia a dia a calcular, dimensionar e executar com mais segurança e produtividade.', 'We develop professional apps and games focused on precision, convenience and fun. Our tools help working professionals calculate, size and build with more confidence and productivity.', 'Kehitämme ammattisovelluksia ja pelejä, joissa painottuvat tarkkuus, käytännöllisyys ja hauskuus. Työkalumme auttavat ammattilaisia laskemaan, mitoittamaan ja toteuttamaan työt varmemmin ja tehokkaammin.'],
        ['🤖 Desenvolvido com Inteligência Artificial', '🤖 Built with Artificial Intelligence', '🤖 Kehitetty tekoälyn avulla'],
        ['Utilizamos inteligência artificial em todo o desenvolvimento dos nossos aplicativos. Trabalhamos com as ferramentas de IA mais avançadas do mercado, combinadas com tecnologia de ponta, para criar apps mais rápidos, modernos e com mais qualidade.', 'We use artificial intelligence throughout the development of our apps. We work with the most advanced AI tools on the market, combined with cutting-edge technology, to create faster, more modern and higher-quality apps.', 'Käytämme tekoälyä koko sovelluskehityksen ajan. Yhdistämme markkinoiden edistyneimmät tekoälytyökalut huipputeknologiaan, jotta sovelluksistamme tulee nopeampia, nykyaikaisempia ja laadukkaampia.'],
        ['Código moderno e otimizado', 'Modern, optimized code', 'Nykyaikainen ja optimoitu koodi'],
        ['Atualizações e melhorias mais rápidas', 'Faster updates and improvements', 'Nopeammat päivitykset ja parannukset'],
        ['Recursos inteligentes nos apps', 'Smart features in the apps', 'Älykkäät ominaisuudet sovelluksissa'],
        ['Revisão humana em cada versão', 'Human review of every release', 'Ihminen tarkistaa jokaisen version'],

        // Contato, avaliação e rodapé
        ['Dúvidas, sugestões ou parcerias?', 'Questions, suggestions or partnerships?', 'Kysyttävää, ehdotuksia tai yhteistyöideoita?'],
        ['📧 E-mail:', '📧 Email:', '📧 Sähköposti:'],
        ['Gostou dos nossos aplicativos? Sua avaliação nos ajuda a crescer e a melhorar cada vez mais.', 'Enjoying our apps? Your review helps us grow and keep getting better.', 'Pidätkö sovelluksistamme? Arvostelusi auttaa meitä kasvamaan ja kehittymään.'],
        ['⭐ Avalie-nos no Google', '⭐ Rate us on Google', '⭐ Arvostele meidät Googlessa'],
        ['ikeys Apps Mobile — Precisão e diversão no seu bolso', 'ikeys Apps Mobile — Precision and fun in your pocket', 'ikeys Apps Mobile — Tarkkuutta ja hauskuutta taskussasi'],
        ['Aplicativos para hidráulica, elétrica, pintura, construção, serviços, jogos, tradução, natureza e teste de QI.', 'Apps for plumbing, electrical work, painting, construction, services, games, translation, nature and IQ testing.', 'Sovelluksia putkitöihin, sähkötöihin, maalaukseen, rakentamiseen, palveluihin, peleihin, kääntämiseen, luontoon ja älykkyystestaukseen.'],
        ['Desenvolvidos com IA da OpenAI, Google, xAI e Cline, e tecnologia de ponta.', 'Built with AI from OpenAI, Google, xAI and Cline, and cutting-edge technology.', 'Kehitetty OpenAI:n, Googlen, xAI:n ja Clinen tekoälyllä sekä huipputeknologialla.'],
        ['© 2026 ikeys Apps Mobile. Todos os direitos reservados.', '© 2026 ikeys Apps Mobile. All rights reserved.', '© 2026 ikeys Apps Mobile. Kaikki oikeudet pidätetään.'],
        ['Poster ampliado', 'Enlarged poster', 'Suurennettu juliste']
    ];

    var dictionary = {};
    TEXTS.forEach(function (row) { dictionary[row[0]] = row; });

    function normalize(value) {
        return value.replace(/\s+/g, ' ').trim();
    }

    // Guarda os originais em português uma única vez
    var texts = [];
    var walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
        var node = walker.currentNode;
        var key = normalize(node.nodeValue);
        if (dictionary[key]) texts.push({ node: node, key: key, original: node.nodeValue });
    }

    var attributes = [];
    document.querySelectorAll('img[alt], meta[name="description"]').forEach(function (el) {
        var name = el.tagName === 'META' ? 'content' : 'alt';
        var value = el.getAttribute(name);
        if (dictionary[value]) attributes.push({ el: el, name: name, key: value });
    });

    var posters = Array.prototype.map.call(document.querySelectorAll('.app-image'), function (img) {
        return { img: img, original: img.getAttribute('src') };
    });

    function translate(key, lang, original) {
        return lang === 'pt' ? original : dictionary[key][COLUMN[lang]];
    }

    // Usa images/<idioma>/arquivo quando existir (.jpg ou .png)
    function updatePoster(poster, lang) {
        poster.lang = lang;
        poster.img.src = poster.original;
        if (lang === 'pt') return;

        var base = poster.original.replace('images/', 'images/' + lang + '/').replace(/\.(jpg|png)$/, '');
        var extension = poster.original.slice(-4);
        var candidates = [base + extension, base + (extension === '.jpg' ? '.png' : '.jpg')];

        (function attempt(index) {
            if (index >= candidates.length) return;
            var probe = new Image();
            probe.onload = function () {
                if (poster.lang === lang) poster.img.src = candidates[index];
            };
            probe.onerror = function () { attempt(index + 1); };
            probe.src = candidates[index];
        })(0);
    }

    function apply(lang) {
        document.documentElement.lang = LANGS[lang];
        texts.forEach(function (item) {
            var lead = item.original.match(/^\s*/)[0];
            var tail = item.original.match(/\s*$/)[0];
            item.node.nodeValue = lang === 'pt' ? item.original : lead + translate(item.key, lang) + tail;
        });
        attributes.forEach(function (item) {
            item.el.setAttribute(item.name, translate(item.key, lang, item.key));
        });
        posters.forEach(function (poster) { updatePoster(poster, lang); });
    }

    function initialLanguage() {
        var fromUrl = new URLSearchParams(window.location.search).get('lang');
        if (LANGS.hasOwnProperty(fromUrl)) return fromUrl;
        try {
            var saved = window.localStorage.getItem(STORAGE_KEY);
            if (LANGS.hasOwnProperty(saved)) return saved;
        } catch (e) { /* armazenamento bloqueado: segue a detecção */ }
        var browser = (navigator.language || 'pt').slice(0, 2).toLowerCase();
        return LANGS.hasOwnProperty(browser) ? browser : 'en';
    }

    function createSelector(current) {
        var style = document.createElement('style');
        style.textContent =
            '.lang-select{background:var(--card);color:var(--text);border:1px solid var(--border);' +
            'border-radius:8px;padding:.25rem .4rem;font:600 .8rem Inter,system-ui,sans-serif;cursor:pointer}' +
            '.lang-select:focus-visible{outline:2px solid var(--accent)}' +
            '@media (max-width:640px){.lang-select{position:absolute;top:.6rem;right:.6rem}}';
        document.head.appendChild(style);

        var select = document.createElement('select');
        select.className = 'lang-select';
        select.setAttribute('aria-label', 'Idioma / Language / Kieli');
        Object.keys(LANGS).forEach(function (code) {
            select.add(new Option(LABELS[code], code, false, code === current));
        });
        select.addEventListener('change', function () {
            apply(select.value);
            try { window.localStorage.setItem(STORAGE_KEY, select.value); } catch (e) { /* opcional */ }
        });
        document.querySelector('.header-inner').appendChild(select);
    }

    var lang = initialLanguage();
    createSelector(lang);
    if (lang !== 'pt') apply(lang);
})();
