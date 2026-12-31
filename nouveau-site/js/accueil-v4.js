/* ======== Chinook ÉTS – Accueil, version 4 ======== */

const calme = matchMedia("(prefers-reduced-motion: reduce)");

/* Textes modifiés par le script, selon la langue de la page (<html lang="...">) */
const TEXTES = {
    fr: { nombres: "fr-CA", menu: "Menu", fermer: "Fermer", pause: "Pause", reprendre: "Reprendre", en: "en" },
    en: { nombres: "en-CA", menu: "Menu", fermer: "Close", pause: "Pause", reprendre: "Resume", en: "in" }
}[document.documentElement.lang === "en" ? "en" : "fr"];

/* ======== En-tête : fond blanc dès qu'on défile, menu mobile ======== */
{
    const top = document.getElementById("top");
    const btn = document.getElementById("menu-btn");
    const menu = document.getElementById("menu");

    const maj = () => top.classList.toggle("solid", scrollY > 40 || menu.classList.contains("open"));
    const ouvrir = (oui) => {
        menu.classList.toggle("open", oui);
        btn.setAttribute("aria-expanded", oui);
        btn.textContent = oui ? TEXTES.fermer : TEXTES.menu;
        maj();
    };

    btn.addEventListener("click", () => ouvrir(!menu.classList.contains("open")));
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && menu.classList.contains("open")) { ouvrir(false); btn.focus(); }
    });
    addEventListener("scroll", maj, { passive: true });
    maj();
}

/* ======== Changement de langue : on reste à la même place dans la page ======== */
/* La place est notée en « section + fraction de cette section », car les textes n'ont pas la même
   longueur dans les deux langues. Les deux versions doivent donc garder les mêmes sections. */
{
    const MENU = 62;   // hauteur du menu fixe, en pixels
    const sections = [...document.querySelectorAll("main > section, footer")];
    const finDePage = () => document.documentElement.scrollHeight - innerHeight;

    // Au clic : ajoute la place actuelle au lien, par exemple #place=3-0.4210
    for (const lien of document.querySelectorAll("a[hreflang]")) {
        lien.addEventListener("click", () => {
            const adresse = lien.href.split("#")[0];
            if (scrollY < 10) { lien.href = adresse; return; }
            if (scrollY > finDePage() - 10) { lien.href = `${adresse}#place=fin`; return; }
            let i = sections.findIndex((el) => el.getBoundingClientRect().bottom > MENU);
            if (i < 0) i = sections.length - 1;
            const r = sections[i].getBoundingClientRect();
            lien.href = `${adresse}#place=${i}-${Math.max((MENU - r.top) / r.height, 0).toFixed(4)}`;
        });
    }

    // À l'arrivée : retrouve la place, puis nettoie l'adresse
    const place = location.hash.match(/^#place=(?:(fin)|(\d+)-([\d.]+))$/);
    if (place) {
        const aller = () => {
            const el = sections[Number(place[2])];
            let y = finDePage();
            if (!place[1] && el) {
                const r = el.getBoundingClientRect();
                y = scrollY + r.top + r.height * Number(place[3]) - MENU;
            }
            scrollTo({ top: y, behavior: "instant" });
        };
        history.replaceState(null, "", location.pathname + location.search);
        aller();

        // Les polices et les images peuvent décaler la page : on se replace, sauf si le visiteur a bougé
        let bouge = false;
        for (const evt of ["wheel", "touchstart", "keydown", "pointerdown"]) {
            addEventListener(evt, () => { bouge = true; }, { once: true, passive: true });
        }
        const replacer = () => { if (!bouge) aller(); };
        document.fonts.ready.then(replacer);
        addEventListener("load", replacer, { once: true });
    }
}

/* ======== Bannière : lignes de vent qui se resserrent dans le diffuseur ======== */
if (document.getElementById("hero-wind")) {
    // Position du diffuseur dans la photo, en fraction de sa largeur et de sa hauteur
    const DIFFUSEUR = { x: 0.645, y: 0.31, r: 0.25 };
    const NB = 64;

    const hero = document.getElementById("hero");
    const photo = document.getElementById("hero-photo");
    const canvas = document.getElementById("hero-wind");
    const ctx = canvas.getContext("2d");
    let L = 0, H = 0, haut = 0, bas = 0, cx = 0, cy = 0, r = 1, colonnes = true, visible = true, boucle = 0, avant = 0;

    const traits = Array.from({ length: NB }, (_, i) => ({
        x: Math.random(),
        y: (i + Math.random()) / NB,
        v: 0.6 + Math.random() * 0.8,
        long: 0.07 + Math.random() * 0.13,
        a: 0.4 + Math.random() * 0.5
    }));

    const mesurer = () => {
        const h = hero.getBoundingClientRect(), p = photo.getBoundingClientRect();
        const dpr = Math.min(devicePixelRatio || 1, 2);
        L = h.width; H = h.height;
        canvas.width = L * dpr; canvas.height = H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        // Même calcul que object-fit: cover pour retrouver le diffuseur à l'écran
        const nw = photo.naturalWidth || 2733, nh = photo.naturalHeight || 1822;
        const s = Math.max(p.width / nw, p.height / nh);
        const [px, py] = getComputedStyle(photo).objectPosition.split(" ").map((v) => parseFloat(v) / 100);
        const x0 = p.left - h.left + (p.width - nw * s) * px;
        const y0 = p.top - h.top + (p.height - nh * s) * py;
        cx = x0 + nw * s * DIFFUSEUR.x;
        cy = y0 + nh * s * DIFFUSEUR.y;
        r = nh * s * DIFFUSEUR.r;
        colonnes = !matchMedia("(max-width: 960px)").matches;   // même seuil que style-v4.css
        haut = Math.max(colonnes ? 84 : p.top - h.top + p.height * 0.12, cy - r * 1.5);   // sous le menu
        bas = Math.min(H, cy + r * 1.35);   // au-dessus de la coque
    };

    // Hauteur d'une ligne d'air à l'abscisse x : elle se resserre à l'approche du diffuseur
    const ligne = (x, y) => {
        const d = (x - cx) / (r * 0.9), e = (y - cy) / (r * 1.3);
        return cy + (y - cy) * (1 - 0.38 * Math.exp(-d * d) * Math.exp(-e * e));
    };

    // Sur grand écran, le vent s'efface derrière le texte pour ne pas gêner la lecture
    const fondu = (x) => {
        if (!colonnes) return 1;
        const k = Math.min(Math.max((x / L - 0.4) / 0.12, 0), 1);
        return k * k * (3 - 2 * k);
    };

    const dessiner = () => {
        ctx.clearRect(0, 0, L, H);
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 1.5;
        const PAS = 12;
        for (const t of traits) {
            const y = haut + t.y * (bas - haut);
            const long = t.long * Math.max(L, 700);
            const tete = t.x * (L + long);
            for (let i = 0; i < PAS; i++) {
                const a = tete - long * (1 - i / PAS), b = tete - long * (1 - (i + 1) / PAS);
                ctx.globalAlpha = t.a * ((i + 1) / PAS) * fondu(a);
                ctx.beginPath();
                ctx.moveTo(a, ligne(a, y));
                ctx.lineTo(b, ligne(b, y));
                ctx.stroke();
            }
        }
        ctx.globalAlpha = 1;
    };

    const image = (maintenant) => {
        const dt = Math.min((maintenant - avant) / 1000, 0.05);
        avant = maintenant;
        for (const t of traits) {
            const d = (t.x * L - cx) / r, e = (haut + t.y * (bas - haut) - cy) / r;
            const pousse = 1 + 0.9 * Math.exp(-d * d - e * e);   // l'air accélère dans le diffuseur
            t.x += dt * 0.2 * t.v * pousse;
            if (t.x > 1) t.x -= 1;
        }
        dessiner();
        boucle = requestAnimationFrame(image);
    };

    const relancer = () => {
        cancelAnimationFrame(boucle);
        if (calme.matches || !visible) { dessiner(); return; }
        avant = performance.now();
        boucle = requestAnimationFrame(image);
    };

    const tailles = new ResizeObserver(() => { mesurer(); dessiner(); });
    tailles.observe(hero);
    const vue = new IntersectionObserver(([e]) => { visible = e.isIntersecting; relancer(); });
    vue.observe(hero);
    photo.addEventListener("load", () => { mesurer(); dessiner(); });
    calme.addEventListener("change", relancer);
}

/* ======== Simulateur : 600 m face au vent ======== */
if (document.getElementById("track")) {
    const DISTANCE = 600;      // mètres
    const ACCELERE = 18;       // la course est jouée 18 fois plus vite
    const vent = document.getElementById("wind");
    const sortie = document.getElementById("wind-out");
    const bouton = document.getElementById("race-go");
    const pause = document.getElementById("race-pause");
    const couloirs = [...document.querySelectorAll("#track .lane")].map((el) => ({
        ratio: Number(el.dataset.ratio),
        coureur: el.querySelector(".runner"),
        vitesse: el.querySelector("[data-speed]"),
        temps: el.querySelector("[data-time]")
    }));
    let anim = 0;

    // La course s'arrête quand le plus rapide franchit la ligne (le Chinook 13 bat le vent)
    const MEILLEUR = Math.max(...couloirs.map((c) => c.ratio));

    // part = fraction des 600 m déjà parcourue par le plus rapide
    const placer = (part) => couloirs.forEach((c) => c.coureur.style.setProperty("--p", part * c.ratio / MEILLEUR));

    const calculer = () => {
        const kmh = Number(vent.value);
        sortie.textContent = `${kmh}\u00a0km/h`;
        vent.style.setProperty("--niveau", (kmh - vent.min) / (vent.max - vent.min));   // barre du curseur
        for (const c of couloirs) {
            const v = kmh * c.ratio;
            c.vitesse.textContent = `${v.toLocaleString(TEXTES.nombres, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}\u00a0km/h`;
            c.temps.textContent = `600\u00a0m ${TEXTES.en} ${Math.round(DISTANCE / (v / 3.6))}\u00a0s`;
        }
    };

    let part = 1, avant = 0;       // part = 1 : course terminée
    let etat = "arret";            // "arret", "course" ou "pause"

    const changer = (nouveau) => {
        etat = nouveau;
        pause.disabled = etat === "arret";
        pause.textContent = etat === "pause" ? TEXTES.reprendre : TEXTES.pause;
    };

    const arreter = () => {
        cancelAnimationFrame(anim);
        part = 1;
        placer(part);
        changer("arret");
    };

    const pas = (t) => {
        const duree = DISTANCE / (Number(vent.value) * MEILLEUR / 3.6) / ACCELERE * 1000;
        part = Math.min(part + Math.max(t - avant, 0) / duree, 1);
        avant = t;
        placer(part);
        if (part < 1) anim = requestAnimationFrame(pas);
        else changer("arret");
    };

    const rouler = () => {
        cancelAnimationFrame(anim);
        avant = performance.now();
        changer("course");
        anim = requestAnimationFrame(pas);
    };

    const lancer = () => {
        if (calme.matches) { arreter(); return; }
        part = 0;
        placer(part);
        rouler();
    };

    const basculer = () => {
        if (etat === "pause") { rouler(); return; }
        cancelAnimationFrame(anim);
        changer("pause");
    };

    vent.addEventListener("input", () => { arreter(); calculer(); });
    bouton.addEventListener("click", lancer);
    pause.addEventListener("click", basculer);
    calculer();
    placer(1);
}

/* ======== Les véhicules : la pastille de la barre suit le prototype affiché ======== */
if (document.getElementById("rides-nav")) {
    const liste = document.querySelector(".rides-list");
    const pastille = liste.querySelector(".glider");
    const liens = [...liste.querySelectorAll("a")];
    const sections = liens.map((a) => document.querySelector(a.getAttribute("href")));
    let actif = -2, attente = false;

    const suivre = () => {
        attente = false;
        // Le dernier prototype dont le haut a dépassé 40 % de l'écran
        const i = sections.findLastIndex((el) => el.getBoundingClientRect().top < innerHeight * 0.4);
        if (i === actif) return;
        actif = i;
        liens.forEach((a, n) => { if (n === i) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
        pastille.classList.toggle("on", i >= 0);
        if (i < 0) return;
        pastille.style.setProperty("--rang", i);
        // Petit écran : garde le numéro actif au milieu de la barre
        liste.scrollTo({ left: liens[i].offsetLeft - (liste.clientWidth - liens[i].offsetWidth) / 2, behavior: calme.matches ? "auto" : "smooth" });
    };
    const demander = () => { if (!attente) { attente = true; requestAnimationFrame(suivre); } };
    addEventListener("scroll", demander, { passive: true });
    addEventListener("resize", demander);
    suivre();
}

/* ======== Contact : bouton pour copier le courriel ======== */
for (const bouton of document.querySelectorAll(".copier")) {
    const bulle = bouton.querySelector(".bulle");
    const avant = bulle.textContent;
    let minuterie = 0;
    bouton.hidden = false;
    bouton.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(bouton.dataset.copie);
        } catch {
            // Presse-papiers moderne refusé ou absent : ancienne méthode
            const champ = document.createElement("textarea");
            champ.value = bouton.dataset.copie;
            champ.style.cssText = "position: fixed; top: 0; opacity: 0;";
            document.body.append(champ);
            champ.select();
            const ok = document.execCommand("copy");
            champ.remove();
            bouton.focus({ preventScroll: true });
            if (!ok) return;
        }
        bulle.textContent = bouton.dataset.fait;
        bouton.classList.add("fait");
        clearTimeout(minuterie);
        minuterie = setTimeout(() => { bouton.classList.remove("fait"); bulle.textContent = avant; }, 2000);
    });
}

/* ======== Contact : « Voir sur la carte » ouvre une fenêtre sur la page ======== */
if (document.getElementById("carte")) {
    const carte = document.getElementById("carte");
    const cadre = carte.querySelector("iframe");

    document.getElementById("carte-lien").addEventListener("click", (e) => {
        // Ctrl + clic ou clic du milieu : le lien Google Maps garde son comportement normal
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        if (!cadre.src) cadre.src = cadre.dataset.src;
        carte.showModal();
    });
    carte.querySelector(".carte-fermer").addEventListener("click", () => carte.close());
    // Un clic à côté de la fenêtre la ferme (la touche Échap le fait déjà)
    carte.addEventListener("click", (e) => { if (e.target === carte) carte.close(); });
}
