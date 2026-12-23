/* ======== Chinook ÉTS – Accueil, version 2 ======== */

const calme = matchMedia("(prefers-reduced-motion: reduce)");

/* ======== En-tête : fond blanc dès qu'on défile, menu mobile ======== */
{
    const top = document.getElementById("top");
    const btn = document.getElementById("menu-btn");
    const menu = document.getElementById("menu");

    const maj = () => top.classList.toggle("solid", scrollY > 40 || menu.classList.contains("open"));
    const ouvrir = (oui) => {
        menu.classList.toggle("open", oui);
        btn.setAttribute("aria-expanded", oui);
        btn.textContent = oui ? "Fermer" : "Menu";
        maj();
    };

    btn.addEventListener("click", () => ouvrir(!menu.classList.contains("open")));
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && menu.classList.contains("open")) { ouvrir(false); btn.focus(); }
    });
    addEventListener("scroll", maj, { passive: true });
    maj();
}

/* ======== Bannière : lignes de vent qui se resserrent dans le diffuseur ======== */
{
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
        colonnes = !matchMedia("(max-width: 960px)").matches;   // même seuil que style-v2.css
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
{
    const DISTANCE = 600;      // mètres
    const ACCELERE = 18;       // la course est jouée 18 fois plus vite
    const vent = document.getElementById("wind");
    const sortie = document.getElementById("wind-out");
    const bouton = document.getElementById("race-go");
    const couloirs = [...document.querySelectorAll("#track .lane")].map((el) => ({
        ratio: Number(el.dataset.ratio),
        coureur: el.querySelector(".runner"),
        vitesse: el.querySelector("[data-speed]"),
        temps: el.querySelector("[data-time]")
    }));
    let anim = 0;

    // part = fraction des 600 m déjà parcourue par le vent
    const placer = (part) => couloirs.forEach((c) => c.coureur.style.setProperty("--p", part * c.ratio));

    const calculer = () => {
        const kmh = Number(vent.value);
        sortie.textContent = `${kmh}\u00a0km/h`;
        for (const c of couloirs) {
            const v = kmh * c.ratio;
            c.vitesse.textContent = `${v.toLocaleString("fr-CA", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}\u00a0km/h`;
            c.temps.textContent = `600\u00a0m en ${Math.round(DISTANCE / (v / 3.6))}\u00a0s`;
        }
    };

    const arreter = () => { cancelAnimationFrame(anim); placer(1); };

    const lancer = () => {
        cancelAnimationFrame(anim);
        if (calme.matches) { placer(1); return; }
        const duree = DISTANCE / (Number(vent.value) / 3.6) / ACCELERE * 1000;
        const debut = performance.now();
        const pas = (t) => {
            const part = Math.min(Math.max(t - debut, 0) / duree, 1);
            placer(part);
            if (part < 1) anim = requestAnimationFrame(pas);
        };
        anim = requestAnimationFrame(pas);
    };

    vent.addEventListener("input", () => { arreter(); calculer(); });
    bouton.addEventListener("click", lancer);
    calculer();
    placer(1);
}

/* ======== Fonctionnement : relie les points de la photo à la liste ======== */
{
    const elements = [...document.querySelectorAll("[data-part]")];
    const montrer = (n) => elements.forEach((el) => el.classList.toggle("on", el.dataset.part === n));
    for (const el of elements) {
        for (const evt of ["pointerenter", "focus", "click"]) {
            el.addEventListener(evt, () => montrer(el.dataset.part));
        }
    }
    montrer("1");
}
