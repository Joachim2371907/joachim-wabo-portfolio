    (() => {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const $ = (s, c = document) => c.querySelector(s);
        const $$ = (s, c = document) => [...c.querySelectorAll(s)];
        const wait = ms => new Promise(r => setTimeout(r, ms));

        /* ---------- Langue (fr / en) ---------- */
        // Le français est écrit dans la page, l'anglais vient de assets/en.js
        const EN = window.EN || {};
        const clean = s => s.replace(/\s+/g, ' ').trim();
        let lang = 'fr';
        try { lang = localStorage.getItem('lang') || ''; } catch { lang = ''; }
        if (lang !== 'fr' && lang !== 'en') lang = /^en/i.test(navigator.language || '') ? 'en' : 'fr';
        const t = s => {
            if (lang === 'fr') return s;
            const k = clean(s);
            return Object.hasOwn(EN, k) ? EN[k] : s.replace(/~\/projets\//g, '~/projects/');
        };
        // garde les espaces autour du texte ; les extraits de code sont traduits ligne par ligne
        const tKeep = s => {
            const one = x => { const [, a, m, b] = x.match(/^(\s*)([\s\S]*?)(\s*)$/); return m ? a + t(m) + b : x; };
            const whole = one(s);
            return whole !== s || !s.includes('\n') ? whole : s.split('\n').map(one).join('\n');
        };
        const texts = [], attrs = [];
        const LABELS = ['aria-label', 'placeholder', 'alt', 'title'];
        (() => {
            const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
            while (w.nextNode()) {
                const n = w.currentNode;
                if (clean(n.data) && !n.parentElement.closest('script, style')) texts.push({ n, fr: n.data });
            }
            LABELS.forEach(a => $$(`[${a}]`).forEach(el => { if (!el.closest('.lang [data-lang]')) attrs.push({ el, a, fr: el.getAttribute(a) }); }));
        })();
        const TITLE_FR = document.title;
        const setLangState = () => {
            document.documentElement.lang = lang;
            document.title = t(TITLE_FR);
            attrs.forEach(x => x.el.setAttribute(x.a, t(x.fr)));
            $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
            const cv = $('.cv-line');
            cv.setAttribute('href', `./assets/cv-joachim-jovin-wabo${lang === 'en' ? '-en' : ''}.pdf`);
            cv.setAttribute('download', `CV-Joachim-Jovin-Wabo${lang === 'en' ? '-EN' : ''}.pdf`);
        };
        texts.forEach(x => { const v = tKeep(x.fr); if (v !== x.n.data) x.n.data = v; });
        setLangState();

        function switchLang(next) {
            if (next === lang) return;
            lang = next;
            try { localStorage.setItem('lang', lang); } catch { /* stockage bloqué : le choix vaut pour cette visite */ }
            setLangState();
            const titles = new Set(), faded = new Set();
            texts.forEach(x => {
                const v = tKeep(x.fr), el = x.n.parentElement;
                if (!el) return;
                const title = el.closest('h2, h3, .nav-links a');
                if (title) title._run = (title._run || 0) + 1; // arrête un déchiffrement en cours
                if (v === x.n.data) return;
                x.n.data = v;
                const r = el.getBoundingClientRect();
                if (reduce || !r.width || r.bottom < 0 || r.top > innerHeight) return;
                title ? titles.add(title) : faded.add(el);
            });
            titles.forEach(scramble);
            faded.forEach(el => el.animate([{ opacity: 0 }, {}], { duration: 450, easing: 'ease-out' }));
            $('#formOut').textContent = '';
            if (heroStarted) { rotateRoles(); renderHero(); }
        }
        $$('[data-lang]').forEach(b => b.addEventListener('click', () => switchLang(b.dataset.lang)));

        /* ---------- Intro loader ---------- */
        const loader = $('#loader');
        let loaderDone = false;
        function endLoader() {
            if (loaderDone) return;
            loaderDone = true;
            loader.classList.add('done');
            document.body.classList.remove('loading');
            startHero();
        }
        $('#ldSkip').addEventListener('click', endLoader);
        document.addEventListener('keydown', e => { if (e.key === 'Escape') endLoader(); });

        const TITLE_HTML = `${t('Bienvenue dans mon')} <span class="accent">${t('univers')}</span>`;
        const TITLE_TXT = `${t('Bienvenue dans mon')} ${t('univers')}`;
        async function glitchTitle(title) {
            title.innerHTML = `<div>${TITLE_HTML}</div><div class="gl a" aria-hidden="true">${TITLE_TXT}</div><div class="gl b" aria-hidden="true">${TITLE_TXT}</div>`;
            title.classList.add('on');
            const [a, b] = [title.querySelector('.gl.a'), title.querySelector('.gl.b')];
            const rnd = (n) => (Math.random() * n * 2 - n) | 0;
            for (let k = 0; k < 24; k++) {
                if (loaderDone) return;
                const t = (Math.random() * 80) | 0, bo = (Math.random() * (100 - t)) | 0;
                a.style.transform = `translateX(${rnd(6)}px)`; a.style.clipPath = `inset(${t}% 0 ${bo}% 0)`;
                b.style.transform = `translateX(${rnd(6)}px)`; b.style.clipPath = `inset(${bo}% 0 ${t}% 0)`;
                await wait(55);
            }
            a.remove(); b.remove();
        }

        async function runLoader() {
            const title = $('#ldTitle');
            if (reduce) {
                $('.fp-reveal').style.transform = 'scaleY(1)'; $('.fp-laser').classList.add('done');
                title.innerHTML = TITLE_HTML; title.classList.add('on'); await wait(600); return endLoader();
            }
            const log = $('#ldLog'), hashEl = $('#ldHash'), pct = $('#ldPct'), status = $('#ldStatus');
            const fpReveal = $('.fp-reveal'), fpLaser = $('.fp-laser');
            const HASH = Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2, '0')).join('');
            const lines = [
                ['ok', '[  OK  ]', ' Initialisation du noyau…'],
                ['ok', '[  OK  ]', ' Chargement des modules : dev, sec, ops'],
                ['ok', '[  OK  ]', ' Session chiffrée (TLS 1.3 · AES-256)'],
                ['warn', '[ SCAN ]', ' 0 menace détectée · pare-feu actif'],
            ];
            let p = 0;
            const setP = v => {
                p = v;
                const n = Math.round(v / 100 * HASH.length);
                hashEl.innerHTML = HASH.slice(0, n) + '<span class="rest">' + '·'.repeat(HASH.length - n) + '</span>';
                pct.textContent = v + '%';
                // fingerprint scan follows the progress exactly: one pass, 0% → 100%
                fpReveal.style.transform = `scaleY(${v / 100})`;
                fpLaser.style.transform = `translateY(${v * 1.2}px)`;
                if (v >= 100) fpLaser.classList.add('done');
            };
            setP(0);
            for (let i = 0; i < lines.length; i++) {
                if (loaderDone) return;
                const d = document.createElement('div');
                d.innerHTML = `<span class="${lines[i][0]}">${lines[i][1]}</span> ${t(lines[i][2])}`;
                log.appendChild(d);
                const target = Math.round((i + 1) / lines.length * 100);
                while (p < target) { setP(Math.min(target, p + 1 + ((Math.random() * 2) | 0))); await wait(22 + Math.random() * 25); }
                await wait(150);
            }
            status.innerHTML = `<span class="ok">${t('✔ intègre')}</span> ${t('· accès autorisé')}`;
            await wait(250);
            await glitchTitle(title);
            await wait(1100);
            endLoader();
        }

        /* ---------- Hero code typing ---------- */
        const C = (c, t) => [c, t];
        const heroCode = [
            [C('t-c', '// profile.ts - chargement du profil')],
            [C('t-k', 'const'), C('t-x', ' '), C('t-v', 'engineer'), C('t-x', ' = {')],
            [C('t-x', '  '), C('t-p', 'name'), C('t-x', ': '), C('t-s', '"Joachim Jovin Wabo"'), C('t-x', ',')],
            [C('t-x', '  '), C('t-p', 'location'), C('t-x', ': '), C('t-s', '"Douala, CM"'), C('t-x', ',')],
            [C('t-x', '  '), C('t-p', 'roles'), C('t-x', ': ['), C('t-s', '"Dev"'), C('t-x', ', '), C('t-s', '"Cybersécurité"'), C('t-x', '],')],
            [C('t-x', '  '), C('t-p', 'stack'), C('t-x', ': ['), C('t-s', '"Python"'), C('t-x', ', '), C('t-s', '"FastAPI"'), C('t-x', ', '), C('t-s', '"React"'), C('t-x', ', '), C('t-s', '"C#"'), C('t-x', '],')],
            [C('t-x', '  '), C('t-p', 'security'), C('t-x', ': ['), C('t-s', '"OWASP"'), C('t-x', ', '), C('t-s', '"Pentest"'), C('t-x', ', '), C('t-s', '"Audit"'), C('t-x', '],')],
            [C('t-x', '  '), C('t-p', 'projects'), C('t-x', ': '), C('t-n', '9'), C('t-x', ',')],
            [C('t-x', '  '), C('t-p', 'mindset'), C('t-x', ': '), C('t-s', '"secure by design"'), C('t-x', ',')],
            [C('t-x', '};')],
            [],
            [C('t-v', 'engineer'), C('t-x', '.'), C('t-f', 'build'), C('t-x', '().'), C('t-f', 'secure'), C('t-x', '().'), C('t-f', 'ship'), C('t-x', '();')],
        ];

        let heroRun = 0;
        const trLines = lines => lines.map(l => l.map(([c, s]) => [c, t(s)]));
        function typeCode(el, lines, speed) {
            const run = heroRun;
            return new Promise(resolve => {
                const caret = document.createElement('span'); caret.className = 'caret';
                let li = 0, ti = 0, ci = 0, lineEl, span;
                const newLine = () => { lineEl = document.createElement('div'); lineEl.className = 'cl'; el.appendChild(lineEl); lineEl.appendChild(caret); };
                newLine();
                const step = () => {
                    if (run !== heroRun || li >= lines.length) return resolve(caret);
                    const line = lines[li];
                    if (ti >= line.length) {
                        li++; ti = 0; ci = 0;
                        if (li < lines.length) newLine();
                        return setTimeout(step, speed * 5);
                    }
                    const [cls, txt] = line[ti];
                    if (ci === 0) { span = document.createElement('span'); span.className = cls; lineEl.insertBefore(span, caret); }
                    // type spaces/punctuation in chunks for a natural rhythm
                    span.textContent += txt[ci++];
                    if (ci >= txt.length) { ti++; ci = 0; }
                    setTimeout(step, speed * (0.5 + Math.random()));
                };
                step();
            });
        }
        function renderCodeInstant(el, lines) {
            lines.forEach(line => {
                const d = document.createElement('div'); d.className = 'cl';
                line.forEach(([c, txt]) => { const s = document.createElement('span'); s.className = c; s.textContent = txt; d.appendChild(s); });
                el.appendChild(d);
            });
        }

        async function typeTerm(instant = reduce) {
            const term = $('#heroTerm'), run = heroRun;
            const rows = [
                '<span class="u">$</span> npm run audit',
                '<span class="ok">✔</span> ' + t('0 vulnérabilité trouvée · build sécurisé'),
                '<span class="ok">✔</span> ' + t('déployé avec succès') + ' <span style="color:var(--dim)">' + t('- prêt pour votre projet') + '</span>',
            ];
            for (const r of rows) { if (run !== heroRun) return; const d = document.createElement('div'); d.innerHTML = r; d.style.animation = 'fadeIn .3s forwards'; d.style.opacity = 0; term.appendChild(d); if (!instant) await wait(550); }
        }
        // réaffiche l'éditeur d'un coup, dans la langue choisie
        function renderHero() {
            heroRun++;
            const code = $('#heroCode');
            code.textContent = ''; $('#heroTerm').textContent = '';
            renderCodeInstant(code, trLines(heroCode));
            if (!reduce) { const c = document.createElement('span'); c.className = 'caret'; code.lastElementChild.appendChild(c); }
            typeTerm(true);
        }

        /* ---------- Role rotator ---------- */
        const roles = ['Développeur Full-Stack', 'Analyste Cybersécurité', 'Pentester White Hat', 'Ingénieur Logiciel'];
        let roleRun = 0;
        async function rotateRoles() {
            const el = $('#role'), run = ++roleRun;
            if (reduce) { el.textContent = t(roles[0]); return; }
            let i = 0;
            while (true) {
                const w = t(roles[i % roles.length]);
                for (let k = 1; k <= w.length; k++) { if (run !== roleRun) return; el.textContent = w.slice(0, k); await wait(55 + Math.random() * 45); }
                await wait(1800);
                for (let k = w.length; k >= 0; k--) { if (run !== roleRun) return; el.textContent = w.slice(0, k); await wait(28); }
                await wait(300);
                if (run !== roleRun) return;
                i++;
            }
        }

        let heroStarted = false;
        async function startHero() {
            if (heroStarted) return; heroStarted = true;
            rotateRoles();
            const code = $('#heroCode');
            if (reduce) { renderCodeInstant(code, trLines(heroCode)); typeTerm(); return; }
            const run = heroRun;
            await wait(300);
            if (run !== heroRun) return; // langue changée entre-temps : déjà affiché
            await typeCode(code, trLines(heroCode), 16);
            await wait(400);
            if (run === heroRun) typeTerm();
        }

        /* ---------- Floating stack logos (hero background) ---------- */
        (() => {
            const LOGO = n => `./assets/logos/${n}.svg`;
            const items = [
                ['d', 'python'], ['d', 'fastapi'], ['d', 'react'], ['d', 'csharp'], ['d', 'dot-net'], ['d', 'html5'],
                ['d', 'css3'], ['d', 'javascript'], ['d', 'php'], ['d', 'mysql'], ['d', 'git'], ['d', 'docker'],
                ['s', 'kalilinux'], ['s', 'owasp'], ['d', 'linux'], ['t', 'nmap'], ['t', 'nuclei'],
            ];
            // spread positions on a loose grid with jitter so logos never pile up
            const host = $('#heroLogos'), cols = 6, rows = 3;
            items.forEach(([kind, name], i) => {
                const el = document.createElement('span');
                if (kind === 't') { el.className = 'txt'; el.textContent = name; }
                else el.innerHTML = `<img src="${LOGO(name)}" alt="" loading="lazy">`;
                const c = i % cols, r = Math.floor(i / cols) % rows;
                const x = 4 + c * (92 / cols) + Math.random() * 8;
                const y = 12 + r * (76 / rows) + Math.random() * 12;
                el.style.cssText += `left:${x}%;top:${y}%;--t:${6 + (i % 5)}s;--dl:-${i * 0.8}s;--dx:${(i % 2 ? 1 : -1) * (12 + (i % 4) * 7)}px;--dy:${((i % 3) - 1) * 18}px`;
                host.appendChild(el);
            });
        })();

        /* ---------- Scramble (decrypt) effect ---------- */
        const glyphs = '!<>-_\\/[]{}=+*^?#01ABCDEF';
        function scramble(el) {
            if (reduce) return;
            const run = el._run = (el._run || 0) + 1;
            const nodes = [];
            const walk = n => n.childNodes.forEach(c => c.nodeType === 3 ? nodes.push({ n: c, t: c.textContent }) : walk(c));
            walk(el);
            const total = nodes.reduce((a, x) => a + x.t.length, 0);
            let frame = 0; const frames = 26;
            const tick = () => {
                if (run !== el._run) return;
                const revealed = Math.floor(frame / frames * total);
                let idx = 0;
                nodes.forEach(({ n, t }) => {
                    let out = '';
                    for (const ch of t) { out += (idx < revealed || ch === ' ' || ch === '\n') ? ch : glyphs[Math.floor(Math.random() * glyphs.length)]; idx++; }
                    n.textContent = out;
                });
                if (frame++ < frames) setTimeout(tick, 35);
                else nodes.forEach(({ n, t }) => n.textContent = t);
            };
            tick();
        }

        /* ---------- Counters ---------- */
        function countUp(el) {
            const target = +el.dataset.count; let n = 0;
            if (reduce) { el.textContent = target; return; }
            const iv = setInterval(() => { el.textContent = ++n; if (n >= target) clearInterval(iv); }, 140);
        }

        /* ---------- Reveal on scroll ---------- */
        const io = new IntersectionObserver(entries => {
            entries.forEach(e => {
                if (!e.isIntersecting) return;
                e.target.classList.add('in');
                $$('[data-scramble]', e.target).forEach(scramble);
                $$('[data-count]', e.target).forEach(countUp);
                io.unobserve(e.target);
            });
        }, { threshold: .15, rootMargin: '0px 0px -40px 0px' });
        $$('.reveal').forEach((el, i) => { el.style.transitionDelay = (i % 3) * 80 + 'ms'; io.observe(el); });

        /* ---------- Nav: scroll state, active link, progress ---------- */
        const nav = $('#nav'), links = $$('.nav-links a');
        const sections = links.map(a => $(a.getAttribute('href')));
        function onScroll() {
            const y = window.scrollY;
            nav.classList.toggle('scrolled', y > 20);
            let cur = -1;
            sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * .4) cur = i; });
            links.forEach((a, i) => a.classList.toggle('active', i === cur));
        }
        addEventListener('scroll', onScroll, { passive: true }); onScroll();

        $('#burger').addEventListener('click', () => nav.classList.toggle('open'));
        links.forEach(a => a.addEventListener('click', () => nav.classList.remove('open')));

        /* ---------- Cursor glow & card spotlight ---------- */
        const glow = $('#glow');
        addEventListener('pointermove', e => {
            glow.style.setProperty('--mx', e.clientX + 'px');
            glow.style.setProperty('--my', e.clientY + 'px');
        }, { passive: true });

        $$('.proj').forEach(card => card.addEventListener('pointermove', e => {
            const r = card.getBoundingClientRect();
            card.style.setProperty('--x', e.clientX - r.left + 'px');
            card.style.setProperty('--y', e.clientY - r.top + 'px');
        }));

        /* ---------- Project filter ---------- */
        $$('.fbtn').forEach(btn => btn.addEventListener('click', () => {
            $$('.fbtn').forEach(b => b.classList.toggle('on', b === btn));
            const f = btn.dataset.filter;
            $('.projects').dataset.filter = f;
            $$('.proj').forEach(p => p.classList.toggle('hide', f !== 'all' && p.dataset.cat !== f));
        }));

        /* ---------- Toast & copy ---------- */
        const toast = $('#toast');
        const showToast = msg => { toast.textContent = msg; toast.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => toast.classList.remove('show'), 2200); };
        $$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
            try { await navigator.clipboard.writeText(b.dataset.copy); showToast(t('✔ email copié dans le presse-papiers')); }
            catch { showToast(b.dataset.copy); }
        }));
        $('#runBtn').addEventListener('click', () => { $('#fName').focus(); showToast(t('> contact.send() - écrivez votre message')); });


        /* ---------- Case studies ---------- */
        const CASES = {
            'ai-lab': {
                cat: 'sec', title: 'AI Security Lab - Pentest Agent',
                lead: "Un agent IA white hat qui mène des audits de sécurité web de bout en bout, dans un laboratoire isolé.",
                meta: [['Contexte', 'Stage · NMD - Nanosatellite Design'], ['Période', 'Juil. - sept. 2026'], ['Statut', 'Confidentiel']],
                problem: "Un audit web manuel est long et répétitif : lancer les outils, trier les résultats, puis rédiger le rapport. L'objectif était d'automatiser ce cycle, sans jamais sortir d'un cadre strictement contrôlé.",
                flow: ['Webhook n8n', 'Agent IA (Ollama)', 'API FastAPI · /scan/recon', 'WhatWeb · Nmap · Nikto en parallèle', 'Analyse IA des résultats', 'Rapport + tableau de bord'],
                did: [
                    "Version 1 « AI-WhiteHat » : orchestration n8n, où un agent IA (modèle local Ollama) pilote une API FastAPI de reconnaissance.",
                    "Reconnaissance parallélisée : WhatWeb, Nmap et Nikto lancés en même temps sur la cible, résultats regroupés en une seule réponse.",
                    "Infrastructure conteneurisée avec Docker Compose : n8n, Ollama, PostgreSQL et Redis sur un réseau dédié.",
                    "Version 2 : agent Python piloté par des missions YAML, avec Nuclei pour les vulnérabilités et des logs JSONL pour la traçabilité.",
                    "Tableau de bord Flask « CyberPentest AI » : vue d'ensemble (Chart.js), lancement de scans, rapports Markdown / PDF, logs en direct et gestion de la politique.",
                ],
                security: [
                    "Périmètre fixé par une politique écrite et des missions déclarées : l'agent n'agit que sur la cible autorisée.",
                    "Réseau de laboratoire isolé, aucune cible réelle.",
                    "LLM exécuté en local : aucune donnée d'audit ne quitte le lab.",
                    "Chaque action est journalisée et chaque constat est appuyé par une preuve.",
                    "Tableau de bord protégé : connexion obligatoire, mot de passe haché, jetons CSRF, secrets lus depuis l'environnement et rapports nettoyés (DOMPurify) avant affichage.",
                ],
                stack: ['Python', 'FastAPI', 'n8n', 'Ollama', 'Docker', 'PostgreSQL', 'Redis', 'Flask', 'Chart.js', 'Nmap', 'Nikto', 'WhatWeb', 'Nuclei', 'Kali Linux'],
                shotsNote: 'Tableau de bord du lab (v2), données des missions de test sur la cible du laboratoire.',
                shots: [['./assets/projets/ailab-dashboard.jpg', "Vue d'ensemble : tendances, répartition des vulnérabilités, risque", 'wide'], ['./assets/projets/ailab-rapports.jpg', 'Rapports générés, consultables et exportables en PDF', 'wide'], ['./assets/projets/ailab-politique.jpg', 'Cibles autorisées et politique de sécurité de l\'agent', 'wide'], ['./assets/projets/ailab-scans.jpg', 'Lancement de scan et historique des missions', 'wide']],
                outcome: "Une chaîne d'audit reproductible, de la mission jusqu'au rapport, et une vraie réflexion sur l'usage responsable de l'IA en sécurité offensive.",
                cta: { type: 'request', label: 'demander une présentation', note: 'Code propriété de NMD : présentation détaillée sur demande.' },
            },
            'waf-ml': {
                cat: 'sec', title: 'Détection explicable des attaques Web',
                lead: "Un pare-feu applicatif hybride qui combine règles OWASP et machine learning, et qui explique chacune de ses décisions.",
                meta: [['Contexte', 'Module « Sécurité des applications Web avec OWASP » · JFN-HUI'], ['Période', '2026'], ['Statut', 'En cours']],
                problem: "Les règles d'un WAF classique génèrent des faux positifs et ratent les variantes d'attaques. Un modèle de machine learning seul, lui, est une boîte noire difficile à faire accepter par une équipe sécurité.",
                flow: ['Requête HTTP', 'ModSecurity + OWASP CRS', 'Modèle ML de classification', 'Explication SHAP', 'API de détection', 'Alerte expliquée'],
                did: [
                    "Conception d'un système hybride combinant ModSecurity / OWASP CRS et un modèle de machine learning pour classer les requêtes HTTP.",
                    "Définition des exigences de sécurité à partir de l'OWASP ASVS.",
                    "Audit avec OWASP ZAP et tests de non-régression.",
                    "Explicabilité des alertes avec SHAP et exposition du moteur via une API de détection.",
                ],
                security: [
                    "Défense en profondeur : règles CRS et modèle ML se complètent.",
                    "Chaque alerte indique quelles parties de la requête l'ont déclenchée.",
                    "Tests de non-régression pour ne jamais perdre une détection existante.",
                ],
                stack: ['Python', 'ModSecurity', 'OWASP CRS', 'Machine Learning', 'SHAP', 'OWASP ASVS', 'OWASP ZAP'],
                outcome: "Objectif : réduire les faux positifs tout en gardant des décisions compréhensibles et vérifiables.",
                cta: { type: 'request', label: 'suivre le projet', note: 'Projet en cours de réalisation.' },
            },
            'guestflow': {
                cat: 'dev', title: 'GuestFlow',
                lead: "Une plateforme SaaS de billetterie pour les organisateurs d'événements : vente, envoi des billets et contrôle d'accès, même hors-ligne.",
                meta: [['Contexte', 'Projet personnel · SaaS'], ['Période', '2026'], ['Statut', 'En restructuration (multi-organisateurs)']],
                problem: "Les organisateurs jonglent entre paiements mobile money, listes papier et contrôles à l'entrée souvent sans réseau. Résultat : faux billets, doublons et longues files d'attente.",
                flow: ['Next.js · back-office & pages publiques', 'API FastAPI', 'PostgreSQL + Redis', 'Mobile money / carte', 'Billet signé (email · WhatsApp)', 'Scanner PWA hors-ligne'],
                did: [
                    "Conception de l'API (FastAPI, SQLAlchemy, migrations Alembic) et du modèle de données.",
                    "Interface Next.js : back-office organisateur, pages publiques et scanner en PWA.",
                    "Environnement local conteneurisé avec Docker Compose.",
                    "Qualité automatisée : ruff, mypy, pytest et intégration continue à chaque modification.",
                ],
                security: [
                    "Billets signés en Ed25519 : les scanners vérifient avec la clé publique et ne peuvent pas fabriquer de billets.",
                    "Mots de passe hachés en Argon2id, sessions courtes.",
                    "Aucun secret dans le code : en production, l'API refuse de démarrer si un secret manque ou est trop faible.",
                    "Documentation de l'API masquée en production.",
                ],
                stack: ['Python', 'FastAPI', 'SQLAlchemy', 'PostgreSQL', 'Redis', 'Next.js', 'TypeScript', 'Docker'],
                outcome: "Un contrôle d'accès fiable même sans connexion, et une base solide pour accueillir plusieurs organisateurs.",
                cta: { type: 'request', label: 'demander le code', note: 'Dépôt privé : accès sur demande.' },
            },
            'njangi': {
                cat: 'dev', title: 'Njangi',
                lead: "Une application mobile qui rend la tontine transparente : qui a cotisé, quand, et qui reçoit le prochain tour.",
                meta: [['Contexte', 'Projet personnel · mobile'], ['Période', '2026'], ['Statut', 'En développement actif']],
                problem: "Les tontines se gèrent encore souvent sur papier ou dans des groupes WhatsApp : cotisations oubliées, litiges sur les paiements et tirages contestés.",
                flow: ['App Expo (React Native)', 'React Query · cache persistant', 'Supabase Auth', 'PostgreSQL + RLS', 'Tontines · tours · paiements'],
                did: [
                    "Application Expo Router organisée par fonctionnalité : authentification, tontines, membres, paiements, tirage, profil.",
                    "Modèle de données Supabase : profils, tontines, tours, membres, paiements, opérations.",
                    "Suivi des cotisations avec reçus de paiement.",
                    "Tirage au sort des bénéficiaires de chaque tour.",
                    "Cache persistant avec React Query pour rester utilisable avec un réseau instable.",
                ],
                security: [
                    "Règles Row Level Security dans PostgreSQL : chaque membre n'accède qu'aux tontines dont il fait partie.",
                    "Session conservée dans le stockage sécurisé de l'appareil.",
                    "Historique des opérations pour garder une trace de chaque action.",
                ],
                stack: ['React Native', 'Expo', 'TypeScript', 'Supabase', 'PostgreSQL', 'React Query'],
                shotsNote: 'Maquettes de conception (données fictives).',
                shots: [['./assets/projets/njangi-accueil.jpg', 'Accueil : cagnotte, tour en cours et calendrier', 'phone'], ['./assets/projets/njangi-paiement.jpg', 'Paiement mobile money', 'phone'], ['./assets/projets/njangi-membres.jpg', 'Gestion des membres (trésorier)', 'phone']],
                outcome: "Une tontine où la confiance repose sur des données partagées plutôt que sur la mémoire de chacun.",
                cta: { type: 'request', label: 'demander le code', note: 'Dépôt privé : accès sur demande.' },
            },
            'stock': {
                cat: 'dev', title: 'API de gestion de stock',
                lead: "Une API REST sécurisée, pensée pour s'intégrer dans une architecture de microservices.",
                meta: [['Contexte', 'Projet académique · microservices'], ['Période', 'Année académique 2025-2026'], ['Statut', 'Terminé']],
                problem: "Gérer un stock de produits en exposant une API sécurisée, documentée et prête à rejoindre un écosystème de microservices.",
                flow: ['Client (Angular · Postman)', 'Spring Security + JWT', 'Contrôleurs REST', 'Services métier', 'Repositories JPA', 'PostgreSQL'],
                did: [
                    "API REST en couches : contrôleurs, services, repositories.",
                    "Authentification JWT avec Spring Security.",
                    "Enregistrement auprès d'Eureka pour la découverte de services.",
                    "Documentation OpenAPI et collections Postman pour tester chaque route.",
                    "Conteneurisation Docker et pipeline Jenkins.",
                ],
                security: [
                    "Authentification sans état par jeton JWT.",
                    "Routes protégées par Spring Security.",
                    "Validation des données entrantes.",
                ],
                stack: ['Java', 'Spring Boot', 'Spring Security', 'JWT', 'PostgreSQL', 'Eureka', 'Docker', 'Jenkins'],
                outcome: "Une API documentée, testable et livrée automatiquement.",
                cta: { type: 'request', label: 'demander le code', note: 'Dépôt privé : accès sur demande.' },
            },
            'erp': {
                cat: 'dev', title: 'ERP - module RH',
                lead: "La partie congés et sanctions d'un ERP réalisé en groupe, adaptée au droit du travail camerounais.",
                meta: [['Contexte', 'Projet académique en groupe · ERP ING4'], ['Période', 'Année académique 2025-2026'], ['Mon rôle', 'Responsable congés et sanctions']],
                problem: "Le suivi des congés et des sanctions passe souvent par des papiers et des tableurs : soldes erronés et décisions difficiles à retracer. Il fallait aussi respecter les règles du Code du Travail camerounais.",
                flow: ['Interface WPF (pages · dialogues)', "Couche d'accès aux données (DAL)", 'Modèles métier', 'SQL Server'],
                did: [
                    "Au sein du groupe, j'étais en charge de toute la partie congés et sanctions.",
                    "Demandes de congés avec circuit d'avis du chef et prise en charge CNPS selon le type de congé.",
                    "Calculateur de solde de congés basé sur le Code du Travail camerounais.",
                    "Gestion des sanctions et des dossiers disciplinaires, avec contrôle des limites légales (mise à pied de 8 jours maximum).",
                    "Génération de documents administratifs citant les articles applicables.",
                ],
                security: [
                    "Droits d'accès gérés par rôle.",
                    "Suppression logique : les données RH ne sont jamais effacées, tout reste traçable.",
                ],
                stack: ['C#', 'WPF', '.NET', 'SQL Server'],
                shotsNote: 'Maquette de conception (données fictives).',
                shots: [['./assets/projets/erp-sanctions.jpg', 'Écran Sanctions et congés : circuit de validation et soldes', 'wide']],
                outcome: "Un circuit RH traçable, de la demande jusqu'à la décision.",
                cta: { type: 'request', label: 'demander le code', note: 'Dépôt privé : accès sur demande.' },
            },
            'nkp': {
                cat: 'dev', title: 'NKP Motors',
                lead: "Un site de location de véhicules avec ou sans chauffeur à Douala, pensé pour réserver depuis un téléphone en quelques secondes.",
                meta: [['Contexte', 'Site client'], ['Période', '2026'], ['Statut', 'En ligne']],
                problem: "La plupart des clients réservent depuis leur téléphone et attendent une réponse immédiate. Un formulaire classique fait perdre des réservations.",
                flow: ['Recherche (catégorie · usage · budget)', 'Filtres instantanés', 'Fiche véhicule (photos · tarifs)', 'Message WhatsApp pré-rempli'],
                did: [
                    "Interface mobile-first : cartes pleine largeur, filtres défilables, fiche de détail en bas d'écran.",
                    "Recherche par catégorie, usage (Douala ou hors-ville) et budget journalier.",
                    "Choix avec ou sans chauffeur selon le véhicule, tarifs ville et hors-ville affichés sur chaque fiche.",
                    "Carrousels photos compatibles avec le swipe.",
                    "Réservation en un geste via WhatsApp, avec un message pré-rempli selon le véhicule choisi.",
                ],
                security: [
                    "Protection contre le XSS (échappement HTML, URL filtrées) et le reverse tabnabbing.",
                    "CSP stricte envoyée par le serveur : le site ne charge que ses propres fichiers, sans script ni style inline.",
                    "En-têtes HSTS, anti-clickjacking, anti-sniffing et Permissions-Policy.",
                    "Aucun CDN : polices et icônes hébergées sur le site.",
                    "Vie privée : plaques d'immatriculation floutées sur les photos.",
                ],
                stack: ['HTML5', 'CSS3', 'JavaScript', 'WhatsApp'],
                shotsNote: 'Captures du site en ligne.',
                shots: [['./assets/projets/nkp-accueil.jpg', 'Accueil', 'wide'], ['./assets/projets/nkp-flotte.jpg', 'La flotte et ses filtres', 'wide'], ['./assets/projets/nkp-mobile.jpg', 'Version mobile', 'phone']],
                outcome: "Un site léger, rapide et en ligne, qui transforme une visite en conversation WhatsApp.",
                cta: { type: 'demo', label: 'voir le site', href: 'https://nkp-website.sitedevs.workers.dev/', note: 'Site en production.' },
            },
            'ami': {
                cat: 'dev', title: 'Ami Invisible',
                lead: "Une application de tirage au sort de cadeaux pour les familles et les associations, sans compte ni mot de passe.",
                meta: [['Contexte', 'Projet personnel · open source'], ['Période', 'Décembre 2026'], ['Statut', 'En ligne']],
                problem: "Tirer des petits papiers oblige tout le monde à être présent, et celui qui organise finit souvent par savoir qui offre à qui. Il fallait un tirage à distance, simple à partager sur WhatsApp et qui reste secret.",
                flow: ['Création du groupe (budget · dates · exclusions)', 'Invitation (lien · code · WhatsApp · QR)', 'Inscription et liste d\'envies', 'Tirage manuel ou automatique', 'Révélation par lien personnel'],
                did: [
                    "Algorithme de tirage avec exclusions dans les deux sens : personne ne se tire soi-même, chacun offre et reçoit un seul cadeau.",
                    "Création d'un groupe en 3 étapes, avec budget en FCFA et date limite d'inscription.",
                    "Tableau de bord de l'organisateur : suivi des listes et des résultats vus, sans jamais montrer qui a tiré qui.",
                    "Import d'un tirage déjà fait depuis un fichier CSV, puis envoi des codes un par un sur WhatsApp.",
                    "Tests automatisés du tirage et de l'import.",
                ],
                security: [
                    "Tirage fondé sur un générateur aléatoire cryptographique.",
                    "Accès par liens secrets, protégés des fuites par une Referrer-Policy « no-referrer ».",
                    "Code personnel bloqué après 5 erreurs, avec une vérification atomique qui résiste aux essais simultanés.",
                    "Limitation du nombre de tentatives par adresse IP, enregistrée en base.",
                    "Liens des listes d'envies validés, en-têtes anti-clickjacking et anti-sniffing.",
                ],
                stack: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'PostgreSQL', 'Vercel'],
                shotsNote: 'Captures du site en ligne.',
                shots: [['./assets/projets/ami-accueil.jpg', 'Accueil', 'wide'], ['./assets/projets/ami-creer.jpg', 'Création d\'un groupe', 'wide'], ['./assets/projets/ami-mobile.jpg', 'Version mobile', 'phone']],
                outcome: "Une application en ligne que chacun peut utiliser depuis son téléphone, du premier lien d'invitation jusqu'à la révélation.",
                cta: { type: 'demo', label: 'voir le site', href: 'https://ami-invisible.vercel.app/', note: 'Site en production.' },
            },
            'phyto': {
                cat: 'dev', title: 'PhytoDiag',
                lead: "Un système expert qui aide à identifier ce qui affecte une culture de maïs, de manioc ou de tomate, et qui explique son raisonnement.",
                meta: [['Contexte', "Projet d'équipe · systèmes experts"], ['Période', 'Décembre 2026'], ['Mon rôle', 'API et interface web']],
                problem: "Au champ, des symptômes proches peuvent avoir des causes très différentes : maladie, ravageur, carence ou manque d'eau. Le système pose les bonnes questions, puis justifie sa conclusion pour qu'on puisse la vérifier.",
                flow: ['Culture et zone agro-écologique', 'Interface React', 'API Flask sans état', "Moteur d'inférence (chaînage avant)", 'Diagnostic, conseils et explication'],
                did: [
                    "API REST en Flask qui expose le moteur de l'équipe sans recopier sa logique : questionnaire, diagnostic, explication et sources.",
                    "Interface web en React : choix de la culture et de la zone, questionnaire guidé, résultats et explication du raisonnement.",
                    "Gestion des réponses contradictoires ou inhabituelles : l'utilisateur corrige ou confirme avant de continuer.",
                    "Réponses au clavier, et dossier conservé après une actualisation de la page.",
                    "Avis sur les règles de la base de connaissances, construite par l'équipe.",
                    "12 tests automatisés de l'API, en plus des 28 tests du moteur.",
                ],
                security: [
                    "Chaque entrée est vérifiée par le serveur : culture, zone, question et réponse doivent être connues.",
                    "Erreurs explicites en JSON, avec un code HTTP adapté.",
                    "API sans état : les réponses de l'utilisateur ne sont pas enregistrées sur le serveur.",
                ],
                stack: ['Python', 'Flask', 'React', 'Vite', 'JavaScript', 'Vercel'],
                shotsNote: 'Captures du site en ligne.',
                shots: [['./assets/projets/phyto-accueil.jpg', 'Accueil', 'wide'], ['./assets/projets/phyto-question.jpg', 'Questionnaire guidé', 'wide'], ['./assets/projets/phyto-resultat.jpg', 'Résultat du diagnostic', 'wide'], ['./assets/projets/phyto-mobile.jpg', 'Version mobile', 'phone']],
                outcome: "Un outil en ligne qui s'appuie sur 278 règles, 92 questions et 37 diagnostics, et qui montre comment il arrive à chaque conclusion.",
                cta: { type: 'demo', label: 'voir le site', href: 'https://phytodiag.vercel.app/', note: 'Site en ligne.' },
            },
        };

        const caseModal = $('#caseModal'), caseBody = $('#caseBody');
        const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
        function openCase(id) {
            const c = CASES[id]; if (!c) return;
            caseModal.className = 'case ' + c.cat;
            $('#casePath').textContent = `${t('~/etudes')}/${id}/README.md`;
            const cta = c.cta.type === 'demo'
                ? `<a class="btn btn-primary" href="${c.cta.href}" target="_blank" rel="noopener"><i class="ph ph-arrow-up-right"></i> ${esc(t(c.cta.label))}</a>`
                : `<button type="button" class="btn btn-primary" data-request="${esc(t(c.title))}"><i class="ph ph-paper-plane-tilt"></i> ${esc(t(c.cta.label))}</button>`;
            caseBody.innerHTML = `
                <header class="case-head">
                    <span class="badge ${c.cat}">${t(c.cat === 'sec' ? 'cybersécurité' : 'génie logiciel')}</span>
                    <h2 id="caseTitle">${esc(t(c.title))}</h2>
                    <p class="lead">${esc(t(c.lead))}</p>
                    <div class="case-meta">${c.meta.map(([k, v]) => `<div><span>${esc(t(k))}</span><b>${esc(t(v))}</b></div>`).join('')}</div>
                </header>
                ${c.shots ? `<section class="case-sec"><h3>${t('captures')}</h3><div class="shots">${c.shots.map(([src, cap, k]) => `<figure class="shot ${k}"><a href="${src}" target="_blank" rel="noopener"><img src="${src}" alt="${esc(t(cap))}" loading="lazy"></a><figcaption>${esc(t(cap))}</figcaption></figure>`).join('')}</div><p class="shots-note">${esc(t(c.shotsNote))}</p></section>` : ''}
                <section class="case-sec"><h3>${t('problème')}</h3><p>${esc(t(c.problem))}</p></section>
                <section class="case-sec"><h3>architecture</h3><div class="flow">${c.flow.map(f => `<span>${esc(t(f))}</span>`).join('<i>→</i>')}</div></section>
                <section class="case-sec"><h3>${t("ce que j'ai fait")}</h3><ul>${c.did.map(d => `<li>${esc(t(d))}</li>`).join('')}</ul></section>
                <section class="case-sec"><h3>${t('sécurité')}</h3><ul>${c.security.map(d => `<li class="shield">${esc(t(d))}</li>`).join('')}</ul></section>
                <section class="case-sec"><h3>stack</h3><div class="tags">${c.stack.map(s => `<span>${esc(s)}</span>`).join('')}</div></section>
                <section class="case-sec"><h3>${t('résultat')}</h3><p>${esc(t(c.outcome))}</p></section>
                <div class="case-cta"><p>${esc(t(c.cta.note))}</p>${cta}</div>`;
            caseBody.scrollTop = 0;
            caseModal.showModal();
        }
        $$('[data-case]').forEach(b => b.addEventListener('click', () => openCase(b.dataset.case)));
        $$('.proj').forEach(card => $$('.proj-visual, h3', card).forEach(el => el.addEventListener('click', () => openCase(card.dataset.id))));
        $('#caseClose').addEventListener('click', () => caseModal.close());
        caseModal.addEventListener('click', e => { if (e.target === caseModal) caseModal.close(); });

        /* ---------- Request buttons prefill the contact form ---------- */
        document.addEventListener('click', e => {
            const btn = e.target.closest('[data-request]');
            if (!btn) return;
            if (caseModal.open) caseModal.close();
            $('#fMsg').value = lang === 'en'
            ? `Hello Joachim,\n\nI would like to know more about the "${btn.dataset.request}" project (code access or detailed walkthrough).\n\n`
            : `Bonjour Joachim,\n\nJe souhaiterais en savoir plus sur le projet « ${btn.dataset.request} » (accès au code ou présentation détaillée).\n\n`;
            $('#contact').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
            setTimeout(() => $('#fName').focus({ preventScroll: true }), reduce ? 0 : 700);
        });

        $('#ctaProject').addEventListener('click', () => {
            $('#fMsg').value = lang === 'en' ? 'Hello Joachim,\n\nI have a project to suggest:\n\n' : 'Bonjour Joachim,\n\nJ\'ai un projet à vous proposer :\n\n';
            $('#contact').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
            setTimeout(() => $('#fName').focus({ preventScroll: true }), reduce ? 0 : 700);
        });

        /* ---------- Contact form (opens the mail client) ---------- */
        $('#contactForm').addEventListener('submit', e => {
            e.preventDefault();
            const out = $('#formOut');
            const name = $('#fName').value.trim(), mail = $('#fMail').value.trim(), msg = $('#fMsg').value.trim();
            if (!name || !mail || !msg) { out.style.color = 'var(--red)'; out.textContent = t('✖ erreur : tous les champs sont requis'); return; }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) { out.style.color = 'var(--red)'; out.textContent = t('✖ erreur : adresse email invalide'); return; }
            out.style.color = 'var(--green)';
            out.textContent = t('✔ ouverture de votre messagerie…');
            const subject = encodeURIComponent(`Contact portfolio - ${name}`);
            const body = encodeURIComponent(`${msg}\n\n- ${name} (${mail})`);
            location.href = `mailto:joachimjovinwabo@gmail.com?subject=${subject}&body=${body}`;
        });

        /* ---------- Go ---------- */
        if (document.readyState === 'complete') runLoader();
        else addEventListener('load', runLoader);
        // safety net: never block the page if something goes wrong
        setTimeout(endLoader, 9000);
    })();
