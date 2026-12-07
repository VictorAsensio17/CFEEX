/* ============================================
   MOVIMIENTO - CLUB FINANZAS EXTREMADURA
   Aparición al hacer scroll, contador de cifras,
   imagen de cabecera y estado de la barra de navegación.
   Todo respeta prefers-reduced-motion.
   ============================================ */

(function () {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = document.documentElement;

    /* --- Barra de navegación: sombra al desplazarse --- */
    const navbar = document.querySelector('.navbar');
    if (navbar) {
        const updateNavbar = () => navbar.classList.toggle('is-scrolled', window.scrollY > 8);
        window.addEventListener('scroll', updateNavbar, { passive: true });
        updateNavbar();
    }

    if (reduceMotion) return;

    root.classList.add('cfx-motion');

    /* --- Imagen de cabecera: aparece cuando ha cargado --- */
    document.querySelectorAll('.hero > img').forEach((img) => {
        const show = () => requestAnimationFrame(() => img.classList.add('is-loaded'));
        if (img.complete) {
            show();
        } else {
            img.addEventListener('load', show, { once: true });
            img.addEventListener('error', show, { once: true });
        }
    });

    if (!('IntersectionObserver' in window)) return;

    /* --- Aparición al hacer scroll --- */
    // Contenedores cuyos hijos entran escalonados
    const GROUPS = [
        '.pillars-grid',
        '.events-grid',
        '.stats-grid',
        '.resources-grid',
        '.contact-grid',
        '.team-grid',
        '.footer-content'
    ];
    const isGroup = (el) => GROUPS.some((selector) => el.matches(selector));

    const targets = [];
    const addTarget = (el, index) => {
        if (el.hasAttribute('data-reveal')) return;
        el.setAttribute('data-reveal', '');
        el.style.setProperty('--reveal-i', String(Math.min(index, 5)));
        targets.push(el);
    };

    // Hijos directos del contenedor de cada sección (excepto la cabecera)
    document.querySelectorAll('section:not(.hero) > .container, .footer > .container').forEach((container) => {
        let singleIndex = 0;
        Array.from(container.children).forEach((child) => {
            if (child.tagName === 'STYLE' || child.tagName === 'SCRIPT') return;
            if (isGroup(child)) {
                Array.from(child.children).forEach((item, i) => addTarget(item, i));
            } else {
                addTarget(child, singleIndex);
                singleIndex += 1;
            }
        });
    });

    // Rejillas anidadas que no son hijas directas del contenedor
    // (salvo las de carruseles horizontales, que entran como bloque)
    document.querySelectorAll(GROUPS.join(',')).forEach((group) => {
        if (group.closest('.resources-carousel, .hero')) return;
        Array.from(group.children).forEach((item, i) => addTarget(item, i));
    });

    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            el.classList.add('is-visible');
            // Al terminar, vuelve a la transición normal para que el hover sea inmediato
            el.addEventListener('transitionend', function done(event) {
                if (event.target !== el || event.propertyName !== 'opacity') return;
                el.classList.add('is-revealed');
                el.removeEventListener('transitionend', done);
            });
            revealObserver.unobserve(el);
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    targets.forEach((el) => revealObserver.observe(el));

    /* --- Contador de cifras ("60+", "3+") --- */
    const easeOutExpo = (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

    const countUp = (el) => {
        const match = el.textContent.trim().match(/^(\D*)(\d+)(.*)$/);
        if (!match) return;
        const [, prefix, digits, suffix] = match;
        const target = parseInt(digits, 10);
        el.setAttribute('aria-label', el.textContent.trim());
        const duration = Math.min(1600, 700 + target * 12);
        const start = performance.now();

        el.style.display = 'inline-block';
        el.style.minWidth = `${(prefix + digits + suffix).length}ch`;

        const tick = (now) => {
            const progress = Math.min(1, (now - start) / duration);
            el.textContent = `${prefix}${Math.round(target * easeOutExpo(progress))}${suffix}`;
            if (progress < 1) requestAnimationFrame(tick);
        };
        el.textContent = `${prefix}0${suffix}`;
        requestAnimationFrame(tick);
    };

    const countObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            countUp(entry.target);
            countObserver.unobserve(entry.target);
        });
    }, { threshold: 0.6 });

    document.querySelectorAll('.stat-number').forEach((el) => countObserver.observe(el));
})();
