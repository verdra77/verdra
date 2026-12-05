/**
 * ลูกเล่นหน้าแรก: Cursor Aura แบบนุ่มนวล และอนุภาคแสงลอยบน Canvas 60fps
 */
(function () {
    function initCursorAura() {
        const aura = document.getElementById('cursorAura');
        const isFinePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
        if (!aura || !isFinePointer) return;

        let targetX = window.innerWidth / 2;
        let targetY = window.innerHeight / 2;
        let currentX = targetX;
        let currentY = targetY;
        let active = false;

        window.addEventListener('mousemove', (e) => {
            targetX = e.clientX;
            targetY = e.clientY;
            if (!active) {
                active = true;
                aura.style.opacity = '1';
            }
        });

        window.addEventListener('mouseleave', () => {
            active = false;
            aura.style.opacity = '0';
        });

        function tick() {
            currentX += (targetX - currentX) * 0.1;
            currentY += (targetY - currentY) * 0.1;
            aura.style.transform = `translate3d(${currentX.toFixed(1)}px, ${currentY.toFixed(1)}px, 0)`;
            requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
    }

    function initCanvasParticles() {
        const canvas = document.getElementById('homeCanvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let w = 0;
        let h = 0;
        const particles = [];
        const COUNT = 48;
        const pointer = { x: -9999, y: -9999 };

        function resize() {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            w = window.innerWidth;
            h = window.innerHeight;
            canvas.width = w * dpr;
            canvas.height = h * dpr;
            canvas.style.width = w + 'px';
            canvas.style.height = h + 'px';
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        function createParticle(randomY = false) {
            return {
                x: Math.random() * w,
                y: randomY ? Math.random() * h : h + Math.random() * 60,
                r: Math.random() * 1.7 + 0.7,
                vx: (Math.random() - 0.5) * 0.22,
                vy: -(Math.random() * 0.42 + 0.14),
                alpha: Math.random() * 0.55 + 0.22,
                phase: Math.random() * Math.PI * 2
            };
        }

        resize();
        for (let i = 0; i < COUNT; i++) {
            particles.push(createParticle(true));
        }

        window.addEventListener('resize', resize);
        window.addEventListener('mousemove', (e) => {
            pointer.x = e.clientX;
            pointer.y = e.clientY;
        });
        window.addEventListener('mouseleave', () => {
            pointer.x = -9999;
            pointer.y = -9999;
        });

        function draw() {
            ctx.clearRect(0, 0, w, h);

            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                p.phase += 0.018;
                p.x += p.vx + Math.sin(p.phase) * 0.1;
                p.y += p.vy;

                const dx = p.x - pointer.x;
                const dy = p.y - pointer.y;
                const dist = Math.hypot(dx, dy);
                if (dist > 0 && dist < 110) {
                    const force = (110 - dist) / 110;
                    p.x += (dx / dist) * force * 0.9;
                    p.y += (dy / dist) * force * 0.9;
                }

                if (p.y < -15 || p.x < -20 || p.x > w + 20) {
                    particles[i] = createParticle(false);
                    continue;
                }

                const twinkle = p.alpha * (0.72 + 0.28 * Math.sin(p.phase * 1.4));

                // วงแสงนอกแบบเบา (ไม่ใช้ shadowBlur เพื่อให้วิ่งลื่น 60fps+)
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r * 2.4, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(255, 255, 255, ${(twinkle * 0.18).toFixed(3)})`;
                ctx.fill();

                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(255, 255, 255, ${twinkle.toFixed(3)})`;
                ctx.fill();
            }

            requestAnimationFrame(draw);
        }
        requestAnimationFrame(draw);
    }

    function initIntroSequence() {
        const video = document.querySelector('video.main-bg');
        let minDelayDone = false;
        let videoReady = !video || video.readyState >= 2;
        let revealed = false;

        const showHero = () => {
            if (revealed) return;
            revealed = true;
            document.body.classList.add('hero-reveal');
        };

        const tryReveal = () => {
            if (minDelayDone && videoReady) {
                showHero();
            }
        };

        if (video) {
            const markVideoReady = () => {
                video.classList.add('bg-ready');
                if (!videoReady) {
                    videoReady = true;
                    tryReveal();
                }
            };

            if (video.readyState >= 2) {
                markVideoReady();
            } else {
                video.addEventListener('loadeddata', markVideoReady, { once: true });
                video.addEventListener('canplay', markVideoReady, { once: true });
                video.addEventListener('playing', markVideoReady, { once: true });
                video.addEventListener('error', markVideoReady, { once: true });
            }
        }

        // โชว์ดาวและพื้นหลังให้เห็นก่อนอย่างน้อย ~1.1 วินาที แล้วค่อยเปิดข้อความและปุ่มขึ้นมา
        setTimeout(() => {
            minDelayDone = true;
            tryReveal();
        }, 1100);

        // กันค้างกรณีเน็ตช้าหรือวิดีโอโหลดนาน ให้ตัวหนังสือขึ้นอย่างช้าสุดไม่เกิน 2.6 วินาที
        setTimeout(() => {
            if (video) video.classList.add('bg-ready');
            showHero();
        }, 2600);
    }

    document.addEventListener('DOMContentLoaded', () => {
        initIntroSequence();
        initCursorAura();
        initCanvasParticles();
    });
})();
