/* ======== Chinook ÉTS – Accueil, version 3 ======== */

/* L'éolienne tourne doucement, et accélère quand on défile ou qu'on bouge la souris :
   le visiteur fait le vent. */
{
    const REPOS = 40;       // degrés par seconde
    const MAX = 900;

    const rotor = document.getElementById("rotor");
    const affiche = document.querySelector(".poster");
    const calme = matchMedia("(prefers-reduced-motion: reduce)");
    let angle = 12, vitesse = REPOS, avant = 0, boucle = 0, visible = true, defile = scrollY;

    const tourner = () => rotor.setAttribute("transform", `rotate(${angle.toFixed(2)} 300 270)`);

    const image = (t) => {
        const dt = Math.min((t - avant) / 1000, 0.05);
        avant = t;
        vitesse += (REPOS - vitesse) * Math.min(dt * 0.9, 1);   // ralentit toute seule
        angle = (angle + vitesse * dt) % 360;
        tourner();
        boucle = requestAnimationFrame(image);
    };

    const relancer = () => {
        cancelAnimationFrame(boucle);
        if (calme.matches || !visible) return;
        avant = performance.now();
        boucle = requestAnimationFrame(image);
    };

    const souffler = (force) => { vitesse = Math.min(vitesse + force, MAX); };

    addEventListener("scroll", () => {
        souffler(Math.abs(scrollY - defile) * 0.8);
        defile = scrollY;
    }, { passive: true });
    affiche.addEventListener("pointermove", (e) => souffler(Math.hypot(e.movementX, e.movementY) * 0.5));

    const vue = new IntersectionObserver(([e]) => { visible = e.isIntersecting; relancer(); });
    vue.observe(affiche);
    calme.addEventListener("change", relancer);
    tourner();
}

/* Ferme le menu avec Échap ou en cliquant ailleurs */
{
    const nav = document.querySelector(".nav");
    document.addEventListener("click", (e) => { if (!nav.contains(e.target)) nav.open = false; });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && nav.open) { nav.open = false; nav.querySelector("summary").focus(); }
    });
}
