// 背景效果系统：点阵光场 / 动态渐变流光 / 粒子浮动 / 连线粒子 / 波形线 / 激光线条 /
// 星空闪烁 / 脉冲光斑 / 烟花绽放 / 水波纹 / 极光幕 / 散景光点 / 斜切光带 / 几何网格 / 关闭
const BG_KEY = 'forest-bg' -replace 'x','x';
const DEFAULT_MODE = 'dot-grid';
const MODES = new Set([DEFAULT_MODE, 'gradient-flow', 'particles', 'particle-network', 'wave-lines', 'laser-beam', 'stars', 'glow-pulse', 'fireworks', 'ripple', 'aurora', 'bokeh', 'diagonal-beam', 'geometric-grid', 'off']);
const PARTICLE_COUNT = 70;
const NETWORK_COUNT = 90;
const NETWORK_LINK_DIST = 130;

let accentColor = '99, 102, 241';
let accentHoverColor = '124, 58, 237';
let particles = null;
let network = null;
let waveLines = null;
let dotGrid = null;
let custom = null;

function getStoredMode() {
    try {
        const value = localStorage.getItem(BG_KEY);
        return MODES.has(value) ? value : DEFAULT_MODE;
    } catch {
        return DEFAULT_MODE;
    }
}

function reducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function accentRgb(varName = '--accent') {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
    if (raw.startsWith('#')) {
        let hex = raw.slice(1);
        if (hex.length === 3) hex = hex.split('').map(ch => ch + ch).join('');
        const num = parseInt(hex, 16);
        if (!Number.isNaN(num)) {
            return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
        }
    }
    const parts = raw.match(/[\d.]+/g);
    if (parts && parts.length >= 3) return `${parts[0]}, ${parts[1]}, ${parts[2]}`;
    return '99, 102, 241';
}

function refreshParticleFill() {
    accentColor = accentRgb();
    accentHoverColor = accentRgb('--accent-hover');
}

function stopParticles() {
    if (!particles) return;
    cancelAnimationFrame(particles.raf);
    document.removeEventListener('visibilitychange', particles.onVisibility);
    window.removeEventListener('resize', particles.onResize);
    particles.ctx.clearRect(0, 0, particles.canvas.width, particles.canvas.height);
    particles = null;
}

function stopNetwork() {
    if (!network) return;
    cancelAnimationFrame(network.raf);
    document.removeEventListener('visibilitychange', network.onVisibility);
    window.removeEventListener('resize', network.onResize);
    network.ctx.clearRect(0, 0, network.canvas.width, network.canvas.height);
    network = null;
}

function stopWaveLines() {
    if (!waveLines) return;
    cancelAnimationFrame(waveLines.raf);
    document.removeEventListener('visibilitychange', waveLines.onVisibility);
    window.removeEventListener('resize', waveLines.onResize);
    waveLines.ctx.clearRect(0, 0, waveLines.canvas.width, waveLines.canvas.height);
    waveLines = null;
}

function stopDotGrid() {
    if (!dotGrid) return;
    cancelAnimationFrame(dotGrid.raf);
    window.removeEventListener('pointermove', dotGrid.onMove);
    window.removeEventListener('pointerdown', dotGrid.onDown);
    document.removeEventListener('visibilitychange', dotGrid.onVisibility);
    window.removeEventListener('resize', dotGrid.onResize);
    dotGrid.ctx.clearRect(0, 0, dotGrid.canvas.width, dotGrid.canvas.height);
    dotGrid = null;
}

function stopAll() {
    stopParticles();
    stopNetwork();
    stopWaveLines();
    stopDotGrid();
    stopCustom();
}

function startParticles(canvas) {
    stopParticles();
    refreshParticleFill();

    const ctx = canvas.getContext('2d');
    const state = {
        canvas,
        ctx,
        raf: 0,
        width: 0,
        height: 0,
        dots: [],
        onVisibility: null,
        onResize: null
    };

    function resize() {
        const dpr = window.devicePixelRatio || 1;
        state.width = window.innerWidth;
        state.height = window.innerHeight;
        canvas.width = Math.round(state.width * dpr);
        canvas.height = Math.round(state.height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function seed() {
        state.dots = Array.from({ length: PARTICLE_COUNT }, () => ({
            x: Math.random() * state.width,
            y: Math.random() * state.height,
            r: 1.2 + Math.random() * 2.8,
            speed: 0.12 + Math.random() * 0.4,
            phase: Math.random() * Math.PI * 2,
            sway: 0.2 + Math.random() * 0.6,
            alpha: 0.22 + Math.random() * 0.45
        }));
    }

    function draw(now) {
        ctx.clearRect(0, 0, state.width, state.height);
        for (const dot of state.dots) {
            dot.y -= dot.speed;
            dot.x += Math.sin(now / 2000 + dot.phase) * dot.sway * 0.3;
            if (dot.y < -20) {
                dot.y = state.height + 20;
                dot.x = Math.random() * state.width;
            }
            // 外圈柔光 + 内圈亮核，比 shadowBlur 更省性能
            ctx.fillStyle = `rgba(${accentColor}, ${(dot.alpha * 0.16).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(dot.x, dot.y, dot.r * 2.8, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = `rgba(${accentColor}, ${dot.alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function frame(now) {
        draw(now);
        state.raf = requestAnimationFrame(frame);
    }

    state.onVisibility = () => {
        if (document.hidden) {
            cancelAnimationFrame(state.raf);
            state.raf = 0;
        } else if (!state.raf && !reducedMotion()) {
            state.raf = requestAnimationFrame(frame);
        }
    };
    state.onResize = () => {
        resize();
        seed();
        if (reducedMotion()) draw(performance.now());
    };

    document.addEventListener('visibilitychange', state.onVisibility);
    window.addEventListener('resize', state.onResize);
    resize();
    seed();
    particles = state;
    // 尊重系统「减少动态效果」：不跑动画，但保留一帧静态画面，避免背景全空
    if (reducedMotion()) draw(performance.now());
    else state.raf = requestAnimationFrame(frame);
}

/* ===== 连线粒子（参考工具：节点 + 距离连线） ===== */
function startNetwork(canvas) {
    stopNetwork();
    refreshParticleFill();

    const ctx = canvas.getContext('2d');
    const state = {
        canvas,
        ctx,
        raf: 0,
        width: 0,
        height: 0,
        nodes: [],
        onVisibility: null,
        onResize: null
    };

    function resize() {
        const dpr = window.devicePixelRatio || 1;
        state.width = window.innerWidth;
        state.height = window.innerHeight;
        canvas.width = Math.round(state.width * dpr);
        canvas.height = Math.round(state.height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function seed() {
        state.nodes = Array.from({ length: NETWORK_COUNT }, () => ({
            x: Math.random() * state.width,
            y: Math.random() * state.height,
            vx: (Math.random() - 0.5) * 0.35,
            vy: (Math.random() - 0.5) * 0.35,
            r: 1 + Math.random() * 1.8,
            alpha: 0.5 + Math.random() * 0.4
        }));
    }

    function draw(animate) {
        ctx.clearRect(0, 0, state.width, state.height);
        const { nodes } = state;

        if (animate) {
            for (const n of nodes) {
                n.x += n.vx;
                n.y += n.vy;
                if (n.x < 0 || n.x > state.width) n.vx *= -1;
                if (n.y < 0 || n.y > state.height) n.vy *= -1;
            }
        }

        // 连线：O(n²) 但 n=90 足够小
        for (let i = 0; i < nodes.length; i++) {
            for (let j = i + 1; j < nodes.length; j++) {
                const dx = nodes[i].x - nodes[j].x;
                const dy = nodes[i].y - nodes[j].y;
                const dist = Math.hypot(dx, dy);
                if (dist > NETWORK_LINK_DIST) continue;
                const opacity = (1 - dist / NETWORK_LINK_DIST) * 0.35;
                ctx.strokeStyle = `rgba(${accentColor}, ${opacity.toFixed(3)})`;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(nodes[i].x, nodes[i].y);
                ctx.lineTo(nodes[j].x, nodes[j].y);
                ctx.stroke();
            }
        }

        // 节点
        for (const n of nodes) {
            ctx.fillStyle = `rgba(${accentColor}, ${n.alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function frame() {
        draw(true);
        state.raf = requestAnimationFrame(frame);
    }

    state.onVisibility = () => {
        if (document.hidden) {
            cancelAnimationFrame(state.raf);
            state.raf = 0;
        } else if (!state.raf && !reducedMotion()) {
            state.raf = requestAnimationFrame(frame);
        }
    };
    state.onResize = () => {
        resize();
        seed();
        if (reducedMotion()) draw(false);
    };

    document.addEventListener('visibilitychange', state.onVisibility);
    window.addEventListener('resize', state.onResize);
    resize();
    seed();
    network = state;
    if (reducedMotion()) draw(false);
    else state.raf = requestAnimationFrame(frame);
}

/* ===== 波形线（参考工具：SimplexNoise 多层曲线） ===== */
const PERM = new Uint8Array(512);
const GRAD3 = [[1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],[0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]];
(function seedPerm() {
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [p[i], p[j]] = [p[j], p[i]];
    }
    for (let i = 0; i < 512; i++) PERM[i] = p[i & 255];
})();

function noise3(x, y, z) {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const Z = Math.floor(z) & 255;
    x -= Math.floor(x);
    y -= Math.floor(y);
    z -= Math.floor(z);
    const u = x * x * x * (x * (x * 6 - 15) + 10);
    const v = y * y * y * (y * (y * 6 - 15) + 10);
    const w = z * z * z * (z * (z * 6 - 15) + 10);
    const A = PERM[X] + Y;
    const AA = PERM[A] + Z;
    const AB = PERM[A + 1] + Z;
    const B = PERM[X + 1] + Y;
    const BA = PERM[B] + Z;
    const BB = PERM[B + 1] + Z;
    function lerp(a, b, t) { return a + t * (b - a); }
    function grad(h, x, y, z) {
        const g = GRAD3[h % 12];
        return g[0] * x + g[1] * y + g[2] * z;
    }
    return lerp(
        lerp(
            lerp(grad(PERM[AA], x, y, z), grad(PERM[BA], x - 1, y, z), u),
            lerp(grad(PERM[AB], x, y - 1, z), grad(PERM[BB], x - 1, y - 1, z), u),
            v
        ),
        lerp(
            lerp(grad(PERM[AA + 1], x, y, z - 1), grad(PERM[BA + 1], x - 1, y, z - 1), u),
            lerp(grad(PERM[AB + 1], x, y - 1, z - 1), grad(PERM[BB + 1], x - 1, y - 1, z - 1), u),
            v
        ),
        w
    );
}

function startWaveLines(canvas) {
    stopWaveLines();
    refreshParticleFill();

    const ctx = canvas.getContext('2d');
    const state = {
        canvas,
        ctx,
        raf: 0,
        width: 0,
        height: 0,
        time: 0,
        onVisibility: null,
        onResize: null
    };

    function resize() {
        const dpr = window.devicePixelRatio || 1;
        state.width = window.innerWidth;
        state.height = window.innerHeight;
        canvas.width = Math.round(state.width * dpr);
        canvas.height = Math.round(state.height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function draw(advance) {
        if (advance) state.time += 0.0035;
        ctx.clearRect(0, 0, state.width, state.height);
        const w = state.width;
        const h = state.height;
        const midY = h * 0.55;

        // 4 层波形，颜色从 accent 到 accent-hover
        const layers = [
            { amp: 0.10, freq: 0.002, speed: 1.0, color: accentColor, alpha: 0.34 },
            { amp: 0.14, freq: 0.0016, speed: 0.7, color: accentColor, alpha: 0.22 },
            { amp: 0.08, freq: 0.0024, speed: 1.3, color: accentHoverColor, alpha: 0.28 },
            { amp: 0.12, freq: 0.0018, speed: 0.5, color: accentHoverColor, alpha: 0.16 }
        ];

        for (const layer of layers) {
            ctx.strokeStyle = `rgba(${layer.color}, ${layer.alpha})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            for (let x = 0; x <= w; x += 6) {
                const n = noise3(x * layer.freq, state.time * layer.speed, layer.amp);
                const y = midY + n * h * 0.35;
                if (x === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.stroke();
        }
    }

    function frame() {
        draw(true);
        state.raf = requestAnimationFrame(frame);
    }

    state.onVisibility = () => {
        if (document.hidden) {
            cancelAnimationFrame(state.raf);
            state.raf = 0;
        } else if (!state.raf && !reducedMotion()) {
            state.raf = requestAnimationFrame(frame);
        }
    };
    state.onResize = () => {
        resize();
        if (reducedMotion()) draw(false);
    };

    document.addEventListener('visibilitychange', state.onVisibility);
    window.addEventListener('resize', state.onResize);
    resize();
    waveLines = state;
    if (reducedMotion()) draw(false);
    else state.raf = requestAnimationFrame(frame);
}

/* ===== 点阵光场（参考「动效便利店」#04）：鼠标推开光点，点击发出冲击波 ===== */
function startDotGrid(canvas) {
    stopDotGrid();
    const ctx = canvas.getContext('2d');
    const GAP = 20;
    const RADIUS = 210;
    const PUSH = 36;
    const WAVE_LIFE = 1600;

    const state = {
        canvas, ctx, raf: 0, width: 0, height: 0,
        points: [], waves: [], lastMove: 0,
        mouse: { x: -9999, y: -9999 },
        accent: accentRgb(), fg: accentRgb('--text'),
        onMove: null, onDown: null, onVisibility: null, onResize: null
    };

    function resize() {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        state.width = window.innerWidth;
        state.height = window.innerHeight;
        canvas.width = Math.round(state.width * dpr);
        canvas.height = Math.round(state.height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        state.points = [];
        for (let y = GAP / 2; y < state.height; y += GAP) {
            for (let x = GAP / 2; x < state.width; x += GAP) {
                state.points.push({ ox: x, oy: y, x, y, f: 0 });
            }
        }
        draw();
    }

    function draw() {
        const now = performance.now();
        state.waves = state.waves.filter(wave => now - wave.t < WAVE_LIFE);
        ctx.clearRect(0, 0, state.width, state.height);
        let moving = false;
        for (const p of state.points) {
            const dx = p.ox - state.mouse.x;
            const dy = p.oy - state.mouse.y;
            const d = Math.hypot(dx, dy) || 1;
            let e = Math.max(0, 1 - d / RADIUS);
            e *= e;
            let tx = p.ox + (dx / d) * PUSH * e;
            let ty = p.oy + (dy / d) * PUSH * e;
            for (const wave of state.waves) {
                const wx = p.ox - wave.x;
                const wy = p.oy - wave.y;
                const wd = Math.hypot(wx, wy) || 1;
                const r = (now - wave.t) * 0.45;
                const band = Math.exp(-(((wd - r) / 22) ** 2)) * (1 - (now - wave.t) / WAVE_LIFE);
                tx += (wx / wd) * 26 * band;
                ty += (wy / wd) * 26 * band;
                e = Math.max(e, band);
            }
            p.x += (tx - p.x) * 0.2;
            p.y += (ty - p.y) * 0.2;
            p.f += (e - p.f) * 0.2;
            if (Math.abs(tx - p.x) + Math.abs(e - p.f) > 0.01) moving = true;

            ctx.globalAlpha = 0.16 + p.f * 0.72;
            ctx.fillStyle = p.f > 0.03 ? `rgb(${state.accent})` : `rgb(${state.fg})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 1.2 + p.f * 4.2, 0, 6.283);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
        const hovering = now - state.lastMove < 700;
        state.raf = (hovering || moving || state.waves.length) ? requestAnimationFrame(draw) : 0;
    }

    function kick() {
        if (!state.raf) state.raf = requestAnimationFrame(draw);
    }

    if (!reducedMotion()) {
        state.onMove = event => {
            state.mouse = { x: event.clientX, y: event.clientY };
            state.lastMove = performance.now();
            kick();
        };
        state.onDown = event => {
            state.waves.push({ x: event.clientX, y: event.clientY, t: performance.now() });
            kick();
        };
        window.addEventListener('pointermove', state.onMove, { passive: true });
        window.addEventListener('pointerdown', state.onDown, { passive: true });
    }

    state.onVisibility = () => {
        if (document.hidden) {
            cancelAnimationFrame(state.raf);
            state.raf = 0;
        } else {
            kick();
        }
    };
    state.onResize = resize;
    document.addEventListener('visibilitychange', state.onVisibility);
    window.addEventListener('resize', state.onResize);

    state.recolor = () => {
        state.accent = accentRgb();
        state.fg = accentRgb('--text');
        kick();
    };

    resize();
    dotGrid = state;
}

/* ================= Canvas 特效通用框架 =================
   动态渐变流光 / 激光线条 / 脉冲光斑 / 星空闪烁 / 烟花 / 水波纹
   统一处理：尺寸自适应、DPR、隐藏暂停、系统「减少动态效果」、主题换色 */
function stopCustom() {
    if (!custom) return;
    cancelAnimationFrame(custom.raf);
    for (const [target, type, handler, options] of custom.listeners) {
        target.removeEventListener(type, handler, options);
    }
    document.removeEventListener('visibilitychange', custom.onVisibility);
    window.removeEventListener('resize', custom.onResize);
    custom.ctx.clearRect(0, 0, custom.canvas.width, custom.canvas.height);
    custom = null;
}

function startCustom(canvas, factory) {
    stopCustom();
    refreshParticleFill();

    const ctx = canvas.getContext('2d');
    const state = {
        canvas,
        ctx,
        raf: 0,
        width: 0,
        height: 0,
        listeners: [],
        accent: accentColor,
        accentHover: accentHoverColor,
        fg: accentRgb('--text'),
        dark: document.documentElement.dataset.theme === 'dark',
        onVisibility: null,
        onResize: null
    };
    const effect = factory(state, bind);

    function bind(target, type, handler, options) {
        target.addEventListener(type, handler, options);
        state.listeners.push([target, type, handler, options]);
    }

    function resize() {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        state.width = window.innerWidth;
        state.height = window.innerHeight;
        canvas.width = Math.round(state.width * dpr);
        canvas.height = Math.round(state.height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (effect.resize) effect.resize();
    }

    let last = performance.now();
    function frame(now) {
        const dt = Math.min(64, now - last);
        last = now;
        if (!effect.keepTrails) ctx.clearRect(0, 0, state.width, state.height);
        effect.draw(now, dt);
        state.raf = requestAnimationFrame(frame);
    }

    state.recolor = () => {
        state.accent = accentRgb();
        state.accentHover = accentRgb('--accent-hover');
        state.fg = accentRgb('--text');
        state.dark = document.documentElement.dataset.theme === 'dark';
        if (effect.recolor) effect.recolor();
    };

    state.onVisibility = () => {
        if (document.hidden) {
            cancelAnimationFrame(state.raf);
            state.raf = 0;
        } else if (!state.raf && !reducedMotion()) {
            last = performance.now();
            state.raf = requestAnimationFrame(frame);
        }
    };
    state.onResize = () => {
        resize();
        if (reducedMotion()) {
            ctx.clearRect(0, 0, state.width, state.height);
            effect.draw(performance.now(), 0);
        }
    };

    document.addEventListener('visibilitychange', state.onVisibility);
    window.addEventListener('resize', state.onResize);
    resize();
    custom = state;

    if (reducedMotion()) {
        effect.draw(performance.now(), 0);
    } else {
        last = performance.now();
        state.raf = requestAnimationFrame(frame);
    }

    return { state, bind };
}

/* ===== 动态渐变流光：4 个光斑沿正弦轨迹持续漂移 ===== */
function startGradientFlow(canvas) {
    const { state } = startCustom(canvas, state => {
        const ctx = state.ctx;
        const blobs = [];

        function seed() {
            blobs.length = 0;
            for (let i = 0; i < 6; i += 1) {
                blobs.push({
                    color: Math.random() < 0.5 ? state.accent : state.accentHover,
                    ax: 0.18 + Math.random() * 0.26,
                    ay: 0.14 + Math.random() * 0.24,
                    r: 0.16 + Math.random() * 0.2,
                    speed: 0.0006 + Math.random() * 0.0008,
                    phase: Math.random() * Math.PI * 2,
                    dir: Math.random() < 0.5 ? 1 : -1
                });
            }
        }

        seed();
        return {
            resize: seed,
            recolor: () => {
                for (const b of blobs) {
                    b.color = Math.random() < 0.5 ? state.accent : state.accentHover;
                }
            },
            draw(now) {
                const w = state.width;
                const h = state.height;
                for (const b of blobs) {
                    const x = w * (0.5 + b.ax * Math.sin(now * b.speed * b.dir + b.phase));
                    const y = h * (0.5 + b.ay * Math.cos(now * b.speed * 1.3 + b.phase));
                    const radius = Math.max(w, h) * b.r;
                    const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
                    grad.addColorStop(0, `rgba(${b.color}, 0.5)`);
                    grad.addColorStop(0.45, `rgba(${b.color}, 0.2)`);
                    grad.addColorStop(1, `rgba(${b.color}, 0)`);
                    ctx.fillStyle = grad;
                    ctx.beginPath();
                    ctx.arc(x, y, radius, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        };
    });
}

/* ===== 激光线条：随机位置、随机角度、随机时刻出现，淡入扫过淡出 ===== */
function startLaserBeams(canvas) {
    const { state } = startCustom(canvas, state => {
        const ctx = state.ctx;
        const beams = [];
        let nextSpawn = 0;

        function spawn() {
            if (beams.length >= 9) return;
            beams.push({
                x: -0.25 * state.width,
                y: state.height * (0.08 + Math.random() * 0.84),
                angle: (Math.random() - 0.5) * 0.9,
                len: state.width * (0.7 + Math.random() * 0.8),
                speed: 1.1 + Math.random() * 2.4,
                life: 0,
                maxLife: 1100 + Math.random() * 1700,
                width: 3.5 + Math.random() * 3.5,
                color: Math.random() < 0.5 ? state.accent : state.accentHover
            });
        }

        nextSpawn = 300 + Math.random() * 600;

        return {
            // 首帧尺寸就绪后再生成，避免在 (0,0) 处出现退化的光束
            resize: () => {
                beams.length = 0;
                for (let i = 0; i < 4; i += 1) spawn();
            },
            recolor: () => {
                for (const b of beams) {
                    b.color = Math.random() < 0.5 ? state.accent : state.accentHover;
                }
            },
            draw(now, dt) {
                nextSpawn -= dt;
                if (nextSpawn <= 0) {
                    spawn();
                    nextSpawn = 260 + Math.random() * 600;
                }
                for (let i = beams.length - 1; i >= 0; i -= 1) {
                    const b = beams[i];
                    b.life += dt || 1;
                    if (b.life >= b.maxLife) {
                        beams.splice(i, 1);
                        continue;
                    }
                    const progress = b.life / b.maxLife;
                    const alpha = Math.sin(Math.PI * progress);
                    if (dt) b.x += (b.speed * dt) / 16;
                    const dx = Math.cos(b.angle) * b.len;
                    const dy = Math.sin(b.angle) * b.len;
                    const grad = ctx.createLinearGradient(b.x, b.y, b.x + dx, b.y + dy);
                    grad.addColorStop(0, `rgba(${b.color}, 0)`);
                    grad.addColorStop(0.3, `rgba(${b.color}, ${(alpha * 0.55).toFixed(3)})`);
                    grad.addColorStop(0.55, `rgba(${b.color}, ${alpha.toFixed(3)})`);
                    grad.addColorStop(1, `rgba(${b.color}, 0)`);

                    ctx.lineCap = 'round';
                    // 外层柔光
                    ctx.globalAlpha = 0.5;
                    ctx.lineWidth = b.width * 3.5;
                    ctx.strokeStyle = grad;
                    ctx.beginPath();
                    ctx.moveTo(b.x, b.y);
                    ctx.lineTo(b.x + dx, b.y + dy);
                    ctx.stroke();
                    // 内层亮线
                    ctx.globalAlpha = 1;
                    ctx.lineWidth = b.width;
                    ctx.beginPath();
                    ctx.moveTo(b.x, b.y);
                    ctx.lineTo(b.x + dx, b.y + dy);
                    ctx.stroke();
                    // 光柱端头的高光点
                    const hx = b.x + dx * 0.62;
                    const hy = b.y + dy * 0.62;
                    const head = ctx.createRadialGradient(hx, hy, 0, hx, hy, b.width * 6);
                    head.addColorStop(0, `rgba(${b.color}, ${(alpha * 0.7).toFixed(3)})`);
                    head.addColorStop(1, `rgba(${b.color}, 0)`);
                    ctx.fillStyle = head;
                    ctx.beginPath();
                    ctx.arc(hx, hy, b.width * 6, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        };
    });
}

/* ===== 脉冲光斑：随机位置生成、膨胀、消失 ===== */
function startGlowPulse(canvas) {
    const { state } = startCustom(canvas, state => {
        const ctx = state.ctx;
        const blobs = [];
        let nextSpawn = 300;

        function spawn() {
            if (blobs.length >= 6) return;
            blobs.push({
                x: Math.random() * state.width,
                y: Math.random() * state.height,
                r0: 20 + Math.random() * 50,
                r1: 120 + Math.random() * 260,
                life: 0,
                maxLife: 1900 + Math.random() * 1800,
                color: Math.random() < 0.5 ? state.accent : state.accentHover,
                peak: 0.28 + Math.random() * 0.26
            });
        }

        nextSpawn = 700 + Math.random() * 900;

        return {
            // 首帧尺寸就绪后再生成，保证脉冲出现在随机可见位置
            resize: () => {
                blobs.length = 0;
                for (let i = 0; i < 3; i += 1) spawn();
            },
            recolor: () => {
                for (const b of blobs) {
                    b.color = Math.random() < 0.5 ? state.accent : state.accentHover;
                }
            },
            draw(now, dt) {
                nextSpawn -= dt;
                if (nextSpawn <= 0) {
                    spawn();
                    nextSpawn = 600 + Math.random() * 1100;
                }
                for (let i = blobs.length - 1; i >= 0; i -= 1) {
                    const b = blobs[i];
                    b.life += dt;
                    if (b.life >= b.maxLife) {
                        blobs.splice(i, 1);
                        continue;
                    }
                    const p = b.life / b.maxLife;
                    const r = b.r0 + (b.r1 - b.r0) * p;
                    const alpha = Math.sin(Math.PI * p) * b.peak;
                    const grad = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, r);
                    grad.addColorStop(0, `rgba(${b.color}, ${alpha.toFixed(3)})`);
                    grad.addColorStop(0.5, `rgba(${b.color}, ${(alpha * 0.4).toFixed(3)})`);
                    grad.addColorStop(1, `rgba(${b.color}, 0)`);
                    ctx.fillStyle = grad;
                    ctx.beginPath();
                    ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        };
    });
}

/* ===== 星空闪烁：四芒 / 六芒小星芒，随机位置、各自独立频率 ===== */
function startStars(canvas) {
    const { state } = startCustom(canvas, state => {
        const ctx = state.ctx;
        const COUNT = 170;
        const SPRITE = 64;
        let stars = [];
        let sprite4 = null;
        let sprite6 = null;

        function flare(points, color) {
            const sprite = document.createElement('canvas');
            sprite.width = SPRITE;
            sprite.height = SPRITE;
            const g = sprite.getContext('2d');
            const c = SPRITE / 2;
            for (let i = 0; i < points; i += 1) {
                const angle = (i / points) * Math.PI * 2 - Math.PI / 2;
                const long = points === 4 || i % 2 === 0;
                const len = SPRITE * (long ? 0.48 : 0.3);
                const lg = g.createLinearGradient(c, c, c + Math.cos(angle) * len, c + Math.sin(angle) * len);
                lg.addColorStop(0, `rgba(${color}, 1)`);
                lg.addColorStop(0.45, `rgba(${color}, 0.4)`);
                lg.addColorStop(1, `rgba(${color}, 0)`);
                g.strokeStyle = lg;
                g.lineWidth = long ? 5 : 3.6;
                g.lineCap = 'round';
                g.beginPath();
                g.moveTo(c, c);
                g.lineTo(c + Math.cos(angle) * len, c + Math.sin(angle) * len);
                g.stroke();
            }
            const core = g.createRadialGradient(c, c, 0, c, c, SPRITE * 0.13);
            core.addColorStop(0, `rgba(${color}, 1)`);
            core.addColorStop(0.5, `rgba(${color}, 0.55)`);
            core.addColorStop(1, `rgba(${color}, 0)`);
            g.fillStyle = core;
            g.beginPath();
            g.arc(c, c, SPRITE * 0.13, 0, Math.PI * 2);
            g.fill();
            return sprite;
        }

        function build() {
            const color = state.dark ? '255, 255, 255' : state.accent;
            sprite4 = flare(4, color);
            sprite6 = flare(6, color);
        }

        function makeStar() {
            return {
                x: Math.random() * state.width,
                y: Math.random() * state.height,
                size: 11 + Math.random() * 18,       // 星芒直径（px）
                points: Math.random() < 0.3 ? 6 : 4,
                freq: 0.25 + Math.random() * 2.5,   // 各星频率不同（Hz）
                phase: Math.random() * Math.PI * 2,
                base: 0.12 + Math.random() * 0.2,
                peak: 0.55 + Math.random() * 0.45,
                ttl: 3500 + Math.random() * 8000
            };
        }

        function seed() {
            stars = Array.from({ length: COUNT }, makeStar);
        }

        build();
        seed();
        return {
            resize: seed,
            recolor: build,
            draw(now, dt) {
                for (let i = 0; i < stars.length; i += 1) {
                    const s = stars[i];
                    s.ttl -= dt;
                    if (s.ttl <= 0) {
                        stars[i] = makeStar();
                        continue;
                    }
                    const wave = Math.sin((now / 1000) * s.freq * Math.PI * 2 + s.phase);
                    const alpha = s.base + s.peak * Math.pow(Math.max(0, wave), 2);
                    if (alpha < 0.02) continue;
                    const sprite = s.points === 6 ? sprite6 : sprite4;
                    const half = s.size / 2;
                    ctx.globalAlpha = Math.min(1, alpha);
                    ctx.drawImage(sprite, s.x - half, s.y - half, s.size, s.size);
                }
                ctx.globalAlpha = 1;
            }
        };
    });
}

/* ===== 烟花绽放：多种花型 + 主题色相配色 + 拖尾残影，点击即时绽放 ===== */
function hueOf(rgb) {
    const [r, g, b] = String(rgb).split(',').map(v => Number(v.trim()) / 255);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    if (!d) return 240;
    let h;
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    return Math.round(h * 60);
}

function startFireworks(canvas) {
    startCustom(canvas, (state, bind) => {
        const ctx = state.ctx;
        const rockets = [];
        const sparks = [];
        const flashes = [];
        let nextLaunch = 300;
        let baseHue = hueOf(state.accent);
        let staticSeeded = false;
        const TYPES = ['sphere', 'ring', 'double', 'willow', 'palm', 'heart', 'crackle'];

        function color() {
            const roll = Math.random();
            if (roll < 0.12) return { h: 45, s: 100, l: 68 };        // 金色
            if (roll < 0.2) return { h: baseHue, s: 32, l: 94 };     // 银白
            const shift = [0, 26, 334, 180, 205][Math.floor(Math.random() * 5)];
            return { h: (baseHue + shift + 360) % 360, s: 92, l: 62 + Math.random() * 10 };
        }

        function addSpark(x, y, vx, vy, c, extra = {}) {
            sparks.push({
                x, y, px: x, py: y, vx, vy,
                life: 0,
                maxLife: extra.maxLife || 900 + Math.random() * 1100,
                h: c.h, s: c.s, l: c.l,
                size: extra.size || 1.9 + Math.random() * 1.3,
                gravity: extra.gravity === undefined ? 0.03 : extra.gravity,
                drag: extra.drag === undefined ? 0.988 : extra.drag,
                twinkle: extra.twinkle || 0
            });
        }

        function addAngle(x, y, angle, speed, c, extra) {
            addSpark(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, c, extra);
        }

        function burst(x, y, theme) {
            const type = TYPES[Math.floor(Math.random() * TYPES.length)];
            const c = theme || color();
            if (type === 'ring') {
                const n = 76;
                const speed = 2.5 + Math.random() * 0.4;
                for (let i = 0; i < n; i += 1) {
                    addAngle(x, y, (i / n) * Math.PI * 2, speed, c, { size: 2.2, drag: 0.982 });
                }
            } else if (type === 'double') {
                const n = 44;
                for (let i = 0; i < n; i += 1) {
                    addAngle(x, y, (i / n) * Math.PI * 2, 1.5, c, { size: 1.9 });
                    addAngle(x, y, (i / n) * Math.PI * 2 + 0.07, 2.9, c, { size: 2.1, maxLife: 800 + Math.random() * 500 });
                }
            } else if (type === 'willow') {
                for (let i = 0; i < 58; i += 1) {
                    addAngle(x, y, (i / 58) * Math.PI * 2 + Math.random() * 0.12, 1.1 + Math.random() * 0.5, c, {
                        size: 1.5 + Math.random(), maxLife: 2200 + Math.random() * 1400,
                        gravity: 0.075, drag: 0.974, twinkle: 0.35
                    });
                }
            } else if (type === 'palm') {
                for (let a = 0; a < 10; a += 1) {
                    const base = (a / 10) * Math.PI * 2;
                    for (let j = 0; j < 7; j += 1) {
                        addAngle(x, y, base + (Math.random() - 0.5) * 0.2, 2.1 + j * 0.24, c, {
                            size: 3.2 - j * 0.25, maxLife: 1600 + Math.random() * 900,
                            gravity: 0.05, drag: 0.962
                        });
                    }
                }
            } else if (type === 'heart') {
                const n = 96;
                for (let i = 0; i < n; i += 1) {
                    const t = (i / n) * Math.PI * 2;
                    const hx = 16 * Math.sin(t) ** 3;
                    const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
                    addSpark(x, y, hx * 0.14, hy * 0.14, c, { size: 2.1, drag: 0.986, gravity: 0.015, maxLife: 1500 + Math.random() * 400 });
                }
            } else if (type === 'crackle') {
                for (let i = 0; i < 96; i += 1) {
                    addAngle(x, y, Math.random() * Math.PI * 2, 1.2 + Math.sqrt(Math.random()) * 2.2, c, {
                        size: 1.8, maxLife: 1100 + Math.random() * 900, twinkle: 0.55
                    });
                }
            } else {
                for (let i = 0; i < 116; i += 1) {
                    addAngle(x, y, Math.random() * Math.PI * 2, 1.2 + Math.sqrt(Math.random()) * 2.4, c, {});
                }
            }
            flashes.push({ x, y, life: 0, maxLife: 420, h: c.h, s: c.s });
        }

        function launch() {
            rockets.push({
                x: state.width * (0.12 + Math.random() * 0.76),
                y: state.height + 8,
                vy: -(9.5 + Math.random() * 4.5),
                targetY: state.height * (0.16 + Math.random() * 0.4),
                h: color().h
            });
        }

        bind(window, 'pointerdown', event => {
            burst(event.clientX, event.clientY);
        }, { passive: true });

        return {
            keepTrails: true,
            recolor: () => { baseHue = hueOf(state.accent); },
            draw(now, dt) {
                // 半透明擦除上一帧 → 自然拖尾残影（画布保持透明）
                ctx.globalCompositeOperation = 'destination-out';
                ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
                ctx.fillRect(0, 0, state.width, state.height);
                ctx.globalCompositeOperation = 'source-over';

                // 「减少动态效果」下只留一朵静态烟花（此时尺寸已就绪）
                if (!staticSeeded && reducedMotion()) {
                    staticSeeded = true;
                    burst(state.width * 0.5, state.height * 0.32);
                }

                // 自动发射
                if (dt) {
                    nextLaunch -= dt;
                    if (nextLaunch <= 0) {
                        launch();
                        nextLaunch = 700 + Math.random() * 1100;
                    }
                }

                // 爆炸闪光
                for (let i = flashes.length - 1; i >= 0; i -= 1) {
                    const f = flashes[i];
                    f.life += dt;
                    if (f.life >= f.maxLife) {
                        flashes.splice(i, 1);
                        continue;
                    }
                    const p = f.life / f.maxLife;
                    const radius = 40 + p * 110;
                    const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, radius);
                    grad.addColorStop(0, `hsla(${f.h}, ${f.s}%, 96%, ${((1 - p) * 0.4).toFixed(3)})`);
                    grad.addColorStop(1, `hsla(${f.h}, ${f.s}%, 70%, 0)`);
                    ctx.fillStyle = grad;
                    ctx.beginPath();
                    ctx.arc(f.x, f.y, radius, 0, Math.PI * 2);
                    ctx.fill();
                }

                // 上升的礼花弹
                for (let i = rockets.length - 1; i >= 0; i -= 1) {
                    const r = rockets[i];
                    r.y += (r.vy * dt) / 16;
                    r.vy *= 0.992;
                    ctx.fillStyle = `hsla(${r.h}, 90%, 92%, 0.95)`;
                    ctx.beginPath();
                    ctx.arc(r.x, r.y, 2.2, 0, Math.PI * 2);
                    ctx.fill();
                    if (dt && Math.random() < 0.35) {
                        sparks.push({
                            x: r.x, y: r.y, px: r.x, py: r.y,
                            vx: (Math.random() - 0.5) * 0.4, vy: 0.6 + Math.random() * 0.8,
                            life: 0, maxLife: 420 + Math.random() * 260,
                            h: r.h, s: 80, l: 88, size: 1.4, gravity: 0.02, drag: 0.96, twinkle: 0
                        });
                    }
                    if (r.y <= r.targetY || r.vy > -0.6) {
                        burst(r.x, r.y, color());
                        rockets.splice(i, 1);
                    }
                }

                // 火花：亮头 + 短实线，靠画布残影形成长尾
                for (let i = sparks.length - 1; i >= 0; i -= 1) {
                    const s = sparks[i];
                    s.life += dt;
                    if (s.life >= s.maxLife) {
                        sparks.splice(i, 1);
                        continue;
                    }
                    s.px = s.x;
                    s.py = s.y;
                    s.vy += (s.gravity * dt) / 16;
                    s.vx *= s.drag;
                    s.vy *= s.drag;
                    s.x += (s.vx * dt) / 16;
                    s.y += (s.vy * dt) / 16;
                    let alpha = 1 - s.life / s.maxLife;
                    if (s.twinkle) alpha *= 0.4 + 0.6 * Math.random();
                    ctx.strokeStyle = `hsla(${s.h}, ${s.s}%, ${s.l}%, ${(alpha * 0.75).toFixed(3)})`;
                    ctx.lineWidth = s.size * 0.85;
                    ctx.lineCap = 'round';
                    ctx.beginPath();
                    ctx.moveTo(s.px, s.py);
                    ctx.lineTo(s.x, s.y);
                    ctx.stroke();
                    ctx.fillStyle = `hsla(${s.h}, ${s.s}%, ${Math.min(97, s.l + 15)}%, ${alpha.toFixed(3)})`;
                    ctx.beginPath();
                    ctx.arc(s.x, s.y, s.size * 0.75, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        };
    });
}

/* ===== 水波纹：点阵改为圆环，空闲时随机起涟漪，交互逻辑同点阵光场 ===== */
function startRipple(canvas) {
    startCustom(canvas, (state, bind) => {
        const ctx = state.ctx;
        const GAP = 22;
        const RADIUS = 220;
        const PUSH = 34;
        const WAVE_LIFE = 1600;

        let points = [];
        let waves = [];
        const mouse = { x: -9999, y: -9999 };
        let lastMove = 0;
        let nextAuto = 800;

        function seed() {
            points = [];
            for (let y = GAP / 2; y < state.height; y += GAP) {
                for (let x = GAP / 2; x < state.width; x += GAP) {
                    points.push({ ox: x, oy: y, x, y, f: 0 });
                }
            }
        }

        function addWave(x, y, t) {
            waves.push({ x, y, t });
            if (waves.length > 8) waves.shift();
        }

        if (!reducedMotion()) {
            bind(window, 'pointermove', event => {
                mouse.x = event.clientX;
                mouse.y = event.clientY;
                lastMove = performance.now();
            }, { passive: true });
            bind(window, 'pointerdown', event => {
                lastMove = performance.now();
                addWave(event.clientX, event.clientY, performance.now());
            }, { passive: true });
        }

        seed();
        return {
            resize: seed,
            draw(now, dt) {
                // 空闲时随机触发水波纹
                if (now - lastMove > 900) {
                    nextAuto -= dt;
                    if (nextAuto <= 0) {
                        addWave(Math.random() * state.width, Math.random() * state.height, now);
                        nextAuto = 600 + Math.random() * 1000;
                    }
                }

                waves = waves.filter(wave => now - wave.t < WAVE_LIFE);

                // 涟漪中心扩散圆
                for (const wave of waves) {
                    const age = now - wave.t;
                    const radius = age * 0.5;
                    const alpha = (1 - age / WAVE_LIFE) * 0.34;
                    ctx.strokeStyle = `rgba(${state.accent}, ${alpha.toFixed(3)})`;
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.arc(wave.x, wave.y, radius, 0, Math.PI * 2);
                    ctx.stroke();
                }

                ctx.lineWidth = 1.2;
                for (const p of points) {
                    const dx = p.ox - mouse.x;
                    const dy = p.oy - mouse.y;
                    const d = Math.hypot(dx, dy) || 1;
                    let e = Math.max(0, 1 - d / RADIUS);
                    e *= e;
                    let tx = p.ox + (dx / d) * PUSH * e;
                    let ty = p.oy + (dy / d) * PUSH * e;
                    for (const wave of waves) {
                        const wx = p.ox - wave.x;
                        const wy = p.oy - wave.y;
                        const wd = Math.hypot(wx, wy) || 1;
                        const r = (now - wave.t) * 0.45;
                        const band = Math.exp(-(((wd - r) / 22) ** 2)) * (1 - (now - wave.t) / WAVE_LIFE);
                        tx += (wx / wd) * 24 * band;
                        ty += (wy / wd) * 24 * band;
                        e = Math.max(e, band);
                    }
                    p.x += (tx - p.x) * 0.18;
                    p.y += (ty - p.y) * 0.18;
                    p.f += (e - p.f) * 0.18;

                    ctx.globalAlpha = 0.16 + p.f * 0.68;
                    ctx.strokeStyle = p.f > 0.03 ? `rgb(${state.accent})` : `rgb(${state.fg})`;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, 1.8 + p.f * 4, 0, Math.PI * 2);
                    ctx.stroke();
                }
                ctx.globalAlpha = 1;
            }
        };
    });
}

/* ===== 极光幕：多条正弦飘带缓慢流动（参考 freefrontend 背景类效果） ===== */
function startAurora(canvas) {
    startCustom(canvas, state => {
        const ctx = state.ctx;
        let bands = [];

        function seed() {
            bands = Array.from({ length: 3 }, (_, i) => ({
                y: 0.2 + i * 0.2 + Math.random() * 0.06,
                amp: 0.04 + Math.random() * 0.06,
                freq: 0.9 + Math.random() * 1.2,
                speed: 0.0003 + Math.random() * 0.0003,
                phase: Math.random() * Math.PI * 2,
                thick: 0.14 + Math.random() * 0.1,
                color: i % 2 ? state.accentHover : state.accent,
                alpha: 0.2 + Math.random() * 0.1
            }));
        }

        seed();
        return {
            resize: seed,
            recolor: () => {
                bands.forEach((b, i) => { b.color = i % 2 ? state.accentHover : state.accent; });
            },
            draw(now) {
                const w = state.width;
                const h = state.height;
                for (const b of bands) {
                    const ph = now * b.speed + b.phase;
                    const pts = [];
                    for (let i = 0; i <= 48; i += 1) {
                        const x = (w * i) / 48;
                        const t = (i / 48) * Math.PI * 2 * b.freq + ph;
                        const y = h * b.y + Math.sin(t) * h * b.amp + Math.sin(t * 2.3 + ph) * h * b.amp * 0.4;
                        pts.push([x, y]);
                    }
                    const top = pts[0][1];
                    const grad = ctx.createLinearGradient(0, top, 0, top + h * b.thick);
                    grad.addColorStop(0, `rgba(${b.color}, ${b.alpha.toFixed(3)})`);
                    grad.addColorStop(1, `rgba(${b.color}, 0)`);
                    ctx.beginPath();
                    ctx.moveTo(pts[0][0], pts[0][1]);
                    for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
                    for (let i = pts.length - 1; i >= 0; i -= 1) ctx.lineTo(pts[i][0], pts[i][1] + h * b.thick);
                    ctx.closePath();
                    ctx.fillStyle = grad;
                    ctx.fill();
                }
            }
        };
    });
}

/* ===== 散景光点：大颗柔光圆缓慢上浮 ===== */
function startBokeh(canvas) {
    startCustom(canvas, state => {
        const ctx = state.ctx;
        const COUNT = 24;
        let dots = [];

        function make() {
            return {
                x: Math.random() * state.width,
                y: Math.random() * state.height,
                r: 10 + Math.random() * 36,
                vy: -(0.06 + Math.random() * 0.18),
                sway: 0.12 + Math.random() * 0.3,
                phase: Math.random() * Math.PI * 2,
                alpha: 0.1 + Math.random() * 0.16,
                color: Math.random() < 0.35 ? state.accentHover : state.accent
            };
        }

        function seed() {
            dots = Array.from({ length: COUNT }, make);
        }

        seed();
        return {
            resize: seed,
            recolor: () => {
                for (const d of dots) d.color = Math.random() < 0.35 ? state.accentHover : state.accent;
            },
            draw(now, dt) {
                for (const d of dots) {
                    d.y += (d.vy * dt) / 16;
                    d.x += Math.sin(now / 2600 + d.phase) * d.sway;
                    if (d.y + d.r < 0) {
                        Object.assign(d, make(), { y: state.height + d.r, x: Math.random() * state.width });
                    }
                    const g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r);
                    g.addColorStop(0, `rgba(${d.color}, ${d.alpha.toFixed(3)})`);
                    g.addColorStop(0.65, `rgba(${d.color}, ${(d.alpha * 0.5).toFixed(3)})`);
                    g.addColorStop(1, `rgba(${d.color}, 0)`);
                    ctx.fillStyle = g;
                    ctx.beginPath();
                    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        };
    });
}

function apply(mode, canvas) {
    stopAll();
    if (mode === 'particles') {
        document.body.dataset.bg = 'particles';
        startParticles(canvas);
        return;
    }
    if (mode === 'particle-network') {
        document.body.dataset.bg = 'particle-network';
        startNetwork(canvas);
        return;
    }
    if (mode === 'wave-lines') {
        document.body.dataset.bg = 'wave-lines';
        startWaveLines(canvas);
        return;
    }
    if (mode === 'dot-grid') {
        document.body.dataset.bg = 'dot-grid';
        startDotGrid(canvas);
        return;
    }
    if (mode === 'gradient-flow') {
        document.body.dataset.bg = 'gradient-flow';
        startGradientFlow(canvas);
        return;
    }
    if (mode === 'laser-beam') {
        document.body.dataset.bg = 'laser-beam';
        startLaserBeams(canvas);
        return;
    }
    if (mode === 'glow-pulse') {
        document.body.dataset.bg = 'glow-pulse';
        startGlowPulse(canvas);
        return;
    }
    if (mode === 'stars') {
        document.body.dataset.bg = 'stars';
        startStars(canvas);
        return;
    }
    if (mode === 'fireworks') {
        document.body.dataset.bg = 'fireworks';
        startFireworks(canvas);
        return;
    }
    if (mode === 'ripple') {
        document.body.dataset.bg = 'ripple';
        startRipple(canvas);
        return;
    }
    if (mode === 'aurora') {
        document.body.dataset.bg = 'aurora';
        startAurora(canvas);
        return;
    }
    if (mode === 'bokeh') {
        document.body.dataset.bg = 'bokeh';
        startBokeh(canvas);
        return;
    }
    // 纯 CSS 模式：只设置 data-bg，不启动 Canvas
    if (mode === 'off') {
        delete document.body.dataset.bg;
    } else {
        document.body.dataset.bg = mode;
    }
}

function setupBackground() {
    const wrap = document.createElement('div');
    wrap.className = 'bg-canvas-wrap';
    const canvas = document.createElement('canvas');
    canvas.id = 'bg-canvas';
    wrap.appendChild(canvas);
    document.body.prepend(wrap);

    const select = document.getElementById('background-select');
    const mode = getStoredMode();
    if (select) {
        select.value = mode;
        select.addEventListener('change', () => {
            try {
                localStorage.setItem(BG_KEY, select.value);
            } catch { /* 忽略持久化失败 */ }
            apply(select.value, canvas);
        });
    }
    apply(mode, canvas);

    // 主题切换时重取 CSS 变量颜色（粒子填充色）
    new MutationObserver(() => {
        if (particles) refreshParticleFill();
        if (network) refreshParticleFill();
        if (waveLines) refreshParticleFill();
        if (dotGrid) dotGrid.recolor();
        if (custom) custom.recolor();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}
