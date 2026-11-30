// 动效层：参考「动效便利店」（动效清单 69 款，按桌面工具场景取用）
// 原则：只动 transform / opacity；预判到 prefers-reduced-motion 时整体降级

const CARD_SELECTOR = '.tool-card, .ts-stat-card, .ff-card, .it-stat-card, .sys-card, .x1-ppt-card, .example-card';
const GLOW_ONLY_SELECTOR = '.sys-hero';
const TILT_SELECTOR = CARD_SELECTOR;
const MODAL_CARD = '.app-modal-card';
const MAGNET_SELECTOR = '.header-actions button, .header-actions label, #convert-btn, .pdf-btn, .action-btn';

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// #49 弹簧缓动：linear() 分段模拟轻微回弹
const SPRING_EASING = 'linear(0, 0.008 1.2%, 0.035 2.9%, 0.098 5.2%, 0.213 8.4%, 0.395 13%, 0.62 18.4%, 0.788 23.4%, 0.9 28.4%, 0.958 33.4%, 0.987 39%, 1.003 47%, 1.004 56%, 1 100%)';

// #26 文字乱码解密：面板标题切换时逐字归位
const SCRAMBLE_CHARS = '!<>-_\\/[]{}—=+*^?#$%&01';
const scrambleTimers = new WeakMap();

function scrambleHeading(panel) {
    const heading = panel.querySelector('h2');
    if (!heading || heading.children.length) return;
    const original = heading.dataset.fxText || heading.textContent;
    heading.dataset.fxText = original;
    cancelAnimationFrame(scrambleTimers.get(heading) || 0);

    const total = Math.min(16, 8 + Math.floor(original.length / 2));
    let frame = 0;

    const tick = () => {
        frame += 1;
        const progress = frame / total;
        heading.textContent = [...original].map((char, index) => {
            if (char === ' ') return ' ';
            return index / Math.max(original.length, 1) <= progress - 0.2
                ? char
                : SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
        }).join('');

        if (frame < total) {
            scrambleTimers.set(heading, requestAnimationFrame(tick));
        } else {
            heading.textContent = original;
            scrambleTimers.delete(heading);
        }
    };

    scrambleTimers.set(heading, requestAnimationFrame(tick));
}

/* ---------- #02 模糊渐显 + #66 故障字 + #01 液态玻璃 ---------- */
function setupTitle() {
    const title = document.querySelector('header h1');
    if (title && !title.dataset.fxSplit) {
        title.dataset.fxSplit = '1';
        title.classList.add('fx-glitch', 'fx-glass-plaque');
        const text = title.textContent || '';
        title.textContent = '';
        [...text].forEach((char, index) => {
            const span = document.createElement('span');
            span.className = 'fx-char';
            span.textContent = char === ' ' ? '\u00a0' : char;
            span.style.animationDelay = `${index * 55}ms`;
            title.appendChild(span);
        });

        // 玻璃镜面高光跟随 + 「贴近」触发移动（页头内距标题 ≤ 90px 即生效）
        const header = title.closest('header');
        const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
        let rafId = 0;

        const resetNear = () => {
            title.classList.remove('is-near');
            title.style.setProperty('--fx-sx', '28%');
            title.style.setProperty('--fx-sy', '-12%');
            title.style.setProperty('--fx-lx', '0px');
            title.style.setProperty('--fx-ly', '0px');
        };

        header?.addEventListener('pointermove', event => {
            if (event.pointerType !== 'mouse' || reduceMotion()) return;
            if (rafId) return;
            rafId = requestAnimationFrame(() => {
                rafId = 0;
                const rect = title.getBoundingClientRect();
                const dx = Math.max(rect.left - event.clientX, 0, event.clientX - rect.right);
                const dy = Math.max(rect.top - event.clientY, 0, event.clientY - rect.bottom);
                const near = Math.hypot(dx, dy) <= 90;
                title.classList.toggle('is-near', near);

                title.style.setProperty('--fx-sx', `${((event.clientX - rect.left) / rect.width) * 100}%`);
                title.style.setProperty('--fx-sy', `${((event.clientY - rect.top) / rect.height) * 100}%`);

                if (near) {
                    const ox = (event.clientX - (rect.left + rect.width / 2)) / rect.width;
                    const oy = (event.clientY - (rect.top + rect.height / 2)) / rect.height;
                    title.style.setProperty('--fx-lx', `${clamp(ox * 16, -7, 7).toFixed(1)}px`);
                    title.style.setProperty('--fx-ly', `${clamp(oy * 12, -5, 5).toFixed(1)}px`);
                } else {
                    title.style.setProperty('--fx-lx', '0px');
                    title.style.setProperty('--fx-ly', '0px');
                }
            });
        }, { passive: true });

        header?.addEventListener('pointerleave', resetNear);
        title.addEventListener('pointerleave', resetNear);
    }

    // 页头工具坞玻璃底
    document.querySelector('.header-actions')?.classList.add('fx-glass-dock');

    // #42 文字扫光 + #65 行遮罩揭示
    const subtitle = document.querySelector('header p');
    subtitle?.classList.add('fx-shimmer', 'fx-line-reveal');
}

/* ---------- #27 磁吸按钮 ---------- */
function setupMagnetic() {
    document.querySelectorAll(MAGNET_SELECTOR).forEach(element => {
        if (element.dataset.fxMagnet) return;
        element.dataset.fxMagnet = '1';
        element.classList.add('fx-magnetic');

        element.addEventListener('pointermove', event => {
            if (event.pointerType !== 'mouse') return;
            const rect = element.getBoundingClientRect();
            const dx = (event.clientX - (rect.left + rect.width / 2)) * 0.22;
            const dy = (event.clientY - (rect.top + rect.height / 2)) * 0.22;
            element.style.setProperty('--fx-tx', `${Math.max(-6, Math.min(6, dx))}px`);
            element.style.setProperty('--fx-ty', `${Math.max(-6, Math.min(6, dy))}px`);
        });

        element.addEventListener('pointerleave', () => {
            element.style.setProperty('--fx-tx', '0px');
            element.style.setProperty('--fx-ty', '0px');
        });
    });
}

/* ---------- #32 点击涟漪 ---------- */
function setupRipple() {
    document.addEventListener('pointerdown', event => {
        if (reduceMotion()) return;
        const button = event.target.closest('button');
        if (!button || button.disabled) return;

        button.classList.add('fx-ripple');
        const rect = button.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height) * 2;
        const dot = document.createElement('span');
        dot.className = 'fx-ripple-dot';
        dot.style.width = `${size}px`;
        dot.style.height = `${size}px`;
        dot.style.left = `${event.clientX - rect.left}px`;
        dot.style.top = `${event.clientY - rect.top}px`;
        button.appendChild(dot);
        dot.addEventListener('animationend', () => dot.remove());
        setTimeout(() => dot.remove(), 700);
    }, { passive: true });
}

/* ---------- #06 边框追光 + #24 聚光灯 + #21 三维倾斜 ---------- */
function markCard(card, { tilt = true, spot = true } = {}) {
    if (!card || card.dataset.fxCard) return;
    card.dataset.fxCard = '1';
    card.classList.add('fx-card');
    if (tilt) card.classList.add('fx-tilt');

    const glow = document.createElement('div');
    glow.className = 'fx-glow';
    glow.setAttribute('aria-hidden', 'true');
    card.prepend(glow);

    if (spot) {
        const spotLayer = document.createElement('div');
        spotLayer.className = 'fx-spot';
        spotLayer.setAttribute('aria-hidden', 'true');
        card.prepend(spotLayer);
    }
}

function refreshCards(root = document) {
    root.querySelectorAll(CARD_SELECTOR).forEach(card => markCard(card));
    root.querySelectorAll(GLOW_ONLY_SELECTOR).forEach(card => {
        markCard(card, { tilt: false });
        card.classList.add('fx-beam-ring');
    });
    root.querySelectorAll(MODAL_CARD).forEach(card => markCard(card, { tilt: false, spot: false }));
    setupMagnetic();
}

function setupCardPointer() {
    let hovered = null;
    let rafId = 0;

    function clearCard(card) {
        if (!card) return;
        card.classList.remove('is-hot');
        card.style.setProperty('--fx-mx', '-500px');
        card.style.setProperty('--fx-my', '-500px');
        card.style.setProperty('--fx-rx', '0deg');
        card.style.setProperty('--fx-ry', '0deg');
    }

    document.addEventListener('pointermove', event => {
        if (event.pointerType !== 'mouse' || reduceMotion()) return;
        if (rafId) return;
        rafId = requestAnimationFrame(() => {
            rafId = 0;
            const card = event.target.closest('.fx-card');
            if (!card) {
                clearCard(hovered);
                hovered = null;
                return;
            }

            if (hovered && hovered !== card) clearCard(hovered);
            hovered = card;
            card.classList.add('is-hot');

            const rect = card.getBoundingClientRect();
            const x = event.clientX - rect.left;
            const y = event.clientY - rect.top;
            card.style.setProperty('--fx-mx', `${x}px`);
            card.style.setProperty('--fx-my', `${y}px`);

            if (card.classList.contains('fx-tilt') && rect.width > 0 && rect.height > 0) {
                const ry = ((x - rect.width / 2) / rect.width) * 5;
                const rx = ((rect.height / 2 - y) / rect.height) * 5;
                card.style.setProperty('--fx-rx', `${rx.toFixed(2)}deg`);
                card.style.setProperty('--fx-ry', `${ry.toFixed(2)}deg`);
            }
        });
    }, { passive: true });
}

/* ---------- #38 错峰入场 + #40 页面转场 ---------- */
function playPanelEntrance(panel, direction = 1) {
    if (!panel) return;
    refreshCards(panel);
    if (reduceMotion()) return;
    scrambleHeading(panel);

    // 翻页转场：按导航方向轻微三维翻入
    panel.animate(
        [
            { opacity: 0, transform: `perspective(1200px) rotateY(${-7 * direction}deg) translateX(${18 * direction}px) scale(0.99)` },
            { opacity: 1, transform: 'none' }
        ],
        { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' }
    );

    const children = [...panel.children].filter(element => {
        if (element.hidden) return false;
        return getComputedStyle(element).display !== 'none';
    });

    children.slice(0, 9).forEach((element, index) => {
        element.animate(
            [
                { opacity: 0, transform: 'translateY(14px)', filter: 'blur(6px)' },
                { opacity: 1, transform: 'none', filter: 'blur(0)' }
            ],
            {
                duration: 470,
                delay: index * 45,
                easing: SPRING_EASING,
                fill: 'both'
            }
        );
    });
}

/* ---------- 侧边栏导航入场 ---------- */
function playNavEntrance() {
    if (reduceMotion()) return;
    document.querySelectorAll('#tool-nav .tool-group').forEach((group, index) => {
        group.animate(
            [
                { opacity: 0, transform: 'translateX(-12px)' },
                { opacity: 1, transform: 'none' }
            ],
            { duration: 380, delay: Math.min(index, 8) * 40, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' }
        );
    });
}

/* ---------- #34 视差：页头日期卡 ---------- */
function setupParallax() {
    const header = document.querySelector('header');
    const card = document.querySelector('.date-time-weather');
    if (!header || !card) return;

    let rafId = 0;
    header.addEventListener('pointermove', event => {
        if (event.pointerType !== 'mouse' || reduceMotion()) return;
        if (rafId) return;
        rafId = requestAnimationFrame(() => {
            rafId = 0;
            const rect = header.getBoundingClientRect();
            const dx = (event.clientX - (rect.left + rect.width / 2)) / rect.width;
            const dy = (event.clientY - (rect.top + rect.height / 2)) / rect.height;
            card.style.setProperty('--fx-px', `${(dx * 8).toFixed(1)}px`);
            card.style.setProperty('--fx-py', `${(dy * 5).toFixed(1)}px`);
        });
    }, { passive: true });

    header.addEventListener('pointerleave', () => {
        card.style.setProperty('--fx-px', '0px');
        card.style.setProperty('--fx-py', '0px');
    });
}

/* ---------- #45 噪点颗粒 ---------- */
function setupGrain() {
    if (document.querySelector('.fx-grain')) return;
    const grain = document.createElement('div');
    grain.className = 'fx-grain';
    grain.setAttribute('aria-hidden', 'true');
    document.body.appendChild(grain);
}

/* ---------- #53 Toast 堆叠 ---------- */
function ensureToastStack() {
    let stack = document.querySelector('.fx-toast-stack');
    if (!stack) {
        stack = document.createElement('div');
        stack.className = 'fx-toast-stack';
        stack.setAttribute('role', 'status');
        document.body.appendChild(stack);
    }
    return stack;
}

function showToast(message, type = 'info') {
    if (!message) return;
    const stack = ensureToastStack();
    const toast = document.createElement('div');
    toast.className = `fx-toast is-${type}`;
    toast.textContent = message;
    stack.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('is-out');
        setTimeout(() => toast.remove(), 320);
    }, 2200);
}

/* ---------- #12 彩纸庆祝 ---------- */
function burstConfetti(originElement) {
    if (reduceMotion() || !originElement) return;
    const rect = originElement.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const colors = ['#4f46e5', '#07c160', '#f59e0b', '#ec4899', '#38bdf8'];

    for (let index = 0; index < 14; index += 1) {
        const dot = document.createElement('span');
        dot.className = 'fx-confetti-dot';
        dot.style.left = `${cx}px`;
        dot.style.top = `${cy}px`;
        dot.style.background = colors[index % colors.length];
        dot.style.transform = 'translate(-50%, -50%)';
        document.body.appendChild(dot);

        const angle = (Math.PI * 2 * index) / 14 + Math.random() * 0.4;
        const distance = 46 + Math.random() * 54;
        const dx = Math.cos(angle) * distance;
        const dy = Math.sin(angle) * distance - 26;

        dot.animate(
            [
                { transform: 'translate(-50%, -50%) rotate(0deg)', opacity: 1 },
                {
                    transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${(Math.random() * 360).toFixed(0)}deg)`,
                    opacity: 0
                }
            ],
            { duration: 720 + Math.random() * 320, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' }
        ).onfinish = () => dot.remove();
    }
}

/* ---------- 动态内容补标记（工具面板多为异步渲染） ---------- */
function setupCardObserver() {
    const main = document.querySelector('main');
    if (!main || main.dataset.fxObserver) return;
    main.dataset.fxObserver = '1';

    let timer = 0;
    const observer = new MutationObserver(() => {
        clearTimeout(timer);
        timer = setTimeout(() => refreshCards(main), 180);
    });
    observer.observe(main, { childList: true, subtree: true });
}

/* ---------- #36 滚动驱动：顶部阅读进度 ---------- */
function setupScrollProgress() {
    if (document.querySelector('.fx-scroll-progress')) return;
    const bar = document.createElement('div');
    bar.className = 'fx-scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);

    let rafId = 0;
    function update() {
        rafId = 0;
        const root = document.scrollingElement || document.documentElement;
        const max = root.scrollHeight - window.innerHeight;
        const progress = max > 0 ? Math.min(1, window.scrollY / max) : 0;
        bar.style.setProperty('--fx-progress', progress.toFixed(3));
    }
    window.addEventListener('scroll', () => {
        if (!rafId) rafId = requestAnimationFrame(update);
    }, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
}

/* ---------- 页头外框特效：底色流动 + 随机轮换 + 底部流光边 ---------- */
function setupHeaderSheen() {
    const header = document.querySelector('header');
    if (!header || header.dataset.fxSheen) return;
    header.dataset.fxSheen = '1';
    header.classList.add('fx-header-frame');
    if (reduceMotion()) return;

    const hue = document.createElement('div');
    hue.className = 'fx-header-hue';
    hue.setAttribute('aria-hidden', 'true');

    const fx = document.createElement('div');
    fx.className = 'fx-header-fx';
    fx.setAttribute('aria-hidden', 'true');
    const layers = [0, 1].map(() => {
        const layer = document.createElement('div');
        layer.className = 'fx-fx-layer';
        fx.appendChild(layer);
        return layer;
    });

    const edge = document.createElement('div');
    edge.className = 'fx-header-edge';
    edge.setAttribute('aria-hidden', 'true');

    header.append(hue, fx, edge);

    // 四种页头特效随机轮换，两层交叉淡入淡出
    const VARIANTS = ['sweep', 'aurora', 'mesh', 'beams'];
    let active = 0;
    let last = '';
    const pick = () => {
        const pool = VARIANTS.filter(variant => variant !== last);
        last = pool[Math.floor(Math.random() * pool.length)];
        return last;
    };
    const swap = () => {
        const idle = layers[1 - active];
        idle.dataset.variant = pick();
        idle.classList.add('is-on');
        layers[active].classList.remove('is-on');
        active = 1 - active;
        window.setTimeout(swap, 5200 + Math.random() * 4200);
    };

    layers[0].dataset.variant = pick();
    layers[0].classList.add('is-on');
    window.setTimeout(swap, 5200 + Math.random() * 4200);
}

/* ---------- 总入口 ---------- */
function setupMotion() {
    setupTitle();
    setupHeaderSheen();
    setupMagnetic();
    setupRipple();
    refreshCards(document);
    setupCardObserver();
    setupCardPointer();
    playNavEntrance();
    setupParallax();
    setupGrain();
    setupScrollProgress();
}
