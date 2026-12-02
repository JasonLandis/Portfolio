const visualOrbits = document.querySelectorAll('.visual-orbit');
const blackCovers = document.querySelectorAll('.black-cover');
const satellites = document.querySelectorAll('.satellite');
const logo = document.getElementById('logo');
const projectContainer = document.getElementById('project-container');
const projects = document.querySelectorAll('.projects');
const projectBackground = document.getElementById('project-background');
const globalContainer = document.querySelector('.global-container');

let view = '';
let satellitesDisabled = false;
let logoDisabled = false;

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canHoverDevice = matchMedia('(hover: hover) and (pointer: fine)').matches;
const rootStyle = getComputedStyle(document.documentElement);

function projectColor(project) {
    const name = project === 'about' ? 'logo' : project;
    return rootStyle.getPropertyValue(`--${name}-glow`).trim() || 'white';
}

satellites.forEach(satellite => {
    satellite.style.setProperty('--glow', `var(--${satellite.id}-glow)`);
});

const pointer = { x: 0, y: 0, tx: 0, ty: 0, clientX: -1000, clientY: -1000 };
const cursorGlow = document.getElementById('cursor-glow');

if (canHoverDevice && !reduceMotion) {
    window.addEventListener('mousemove', event => {
        pointer.tx = (event.clientX / window.innerWidth) * 2 - 1;
        pointer.ty = (event.clientY / window.innerHeight) * 2 - 1;
        pointer.clientX = event.clientX;
        pointer.clientY = event.clientY;
        cursorGlow.classList.add('active');
    });
    document.addEventListener('mouseleave', () => {
        pointer.tx = 0;
        pointer.ty = 0;
        cursorGlow.classList.remove('active');
    });
}

const starfield = (() => {
    const canvas = document.getElementById('starfield');
    const ctx = canvas.getContext('2d');
    const coarse = matchMedia('(pointer: coarse)').matches;
    const tints = ['255,255,255', '255,255,255', '255,255,255', '190,215,255', '255,230,200', '200,190,255'];

    let width = 0;
    let height = 0;
    let maxRadius = 0;
    let stars = [];
    let shootingStars = [];
    let warp = 0;
    let warpTarget = 0;
    let skyRotation = 0;
    let nextShootingStar = performance.now() + 3000;
    let lastTime = performance.now();

    function makeStar(radius) {
        const depth = Math.random() ** 2 * 0.9 + 0.1;
        return {
            angle: Math.random() * Math.PI * 2,
            radius: radius ?? Math.sqrt(Math.random()) * maxRadius,
            depth,
            size: depth * 2.2 + 0.6,
            alpha: depth * 0.5 + 0.5,
            twinkleSpeed: Math.random() * 2 + 0.5,
            twinklePhase: Math.random() * Math.PI * 2,
            tint: tints[Math.floor(Math.random() * tints.length)]
        };
    }

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        maxRadius = Math.hypot(width, height) / 2 + 20;
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const count = Math.min(900, Math.round((width * height) / (coarse ? 5000 : 2600)));
        stars = Array.from({ length: count }, () => makeStar());
    }

    function spawnShootingStar() {
        const angle = Math.PI * (0.15 + Math.random() * 0.2) * (Math.random() < 0.5 ? 1 : -1) + Math.PI / 2;
        const fromLeft = Math.cos(angle) > 0;
        shootingStars.push({
            x: fromLeft ? Math.random() * width * 0.5 : width * 0.5 + Math.random() * width * 0.5,
            y: Math.random() * height * 0.4,
            vx: Math.cos(angle - Math.PI / 2) * (fromLeft ? 1 : -1),
            vy: Math.abs(Math.sin(angle - Math.PI / 2)) + 0.3,
            speed: 900 + Math.random() * 600,
            life: 0,
            duration: 0.7 + Math.random() * 0.5
        });
    }

    function frame(now) {
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        warp += (warpTarget - warp) * Math.min(dt * 3, 1);
        skyRotation += dt * 0.006 * (1 + warp * 4);

        pointer.x += (pointer.tx - pointer.x) * Math.min(dt * 4, 1);
        pointer.y += (pointer.ty - pointer.y) * Math.min(dt * 4, 1);

        if (!reduceMotion) {
            globalContainer.style.setProperty('--tilt-x', `${(-pointer.y * 4).toFixed(3)}deg`);
            globalContainer.style.setProperty('--tilt-y', `${(pointer.x * 5).toFixed(3)}deg`);
            cursorGlow.style.transform = `translate(${pointer.clientX}px, ${pointer.clientY}px)`;
        }

        ctx.clearRect(0, 0, width, height);

        const cx = width / 2;
        const cy = height / 2;
        const time = now / 1000;

        for (const star of stars) {
            if (warp > 0.01) {
                star.radius += (40 + star.radius * 2.2) * star.depth * warp * dt * 3;
                if (star.radius > maxRadius) {
                    Object.assign(star, makeStar(Math.random() * maxRadius * 0.25));
                }
            }

            const angle = star.angle + skyRotation;
            const cos = Math.cos(angle);
            const sin = Math.sin(angle);
            const offsetX = -pointer.x * 40 * star.depth;
            const offsetY = -pointer.y * 40 * star.depth;
            const x = cx + cos * star.radius + offsetX;
            const y = cy + sin * star.radius + offsetY;

            const twinkle = reduceMotion ? 1 : 0.65 + 0.35 * Math.sin(time * star.twinkleSpeed + star.twinklePhase);
            const alpha = star.alpha * twinkle;

            if (warp > 0.05) {
                const length = (star.radius * 0.12 + 4) * warp * star.depth * 2.5;
                ctx.strokeStyle = `rgba(${star.tint},${Math.min(1, alpha + warp * 0.3)})`;
                ctx.lineWidth = star.size;
                ctx.beginPath();
                ctx.moveTo(x - cos * length, y - sin * length);
                ctx.lineTo(x, y);
                ctx.stroke();
            } else {
                ctx.fillStyle = `rgba(${star.tint},${alpha})`;
                if (star.size > 1.4) {
                    ctx.beginPath();
                    ctx.arc(x, y, star.size / 2, 0, Math.PI * 2);
                    ctx.fill();
                } else {
                    ctx.fillRect(x, y, star.size, star.size);
                }
            }
        }

        if (!reduceMotion && now > nextShootingStar) {
            spawnShootingStar();
            nextShootingStar = now + 4000 + Math.random() * 7000;
        }

        shootingStars = shootingStars.filter(s => s.life < s.duration);
        for (const s of shootingStars) {
            s.life += dt;
            s.x += s.vx * s.speed * dt;
            s.y += s.vy * s.speed * dt;
            const fade = Math.sin((s.life / s.duration) * Math.PI);
            const tailX = s.x - s.vx * 160;
            const tailY = s.y - s.vy * 160;
            const gradient = ctx.createLinearGradient(s.x, s.y, tailX, tailY);
            gradient.addColorStop(0, `rgba(255,255,255,${fade})`);
            gradient.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.strokeStyle = gradient;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(s.x, s.y);
            ctx.lineTo(tailX, tailY);
            ctx.stroke();
        }

        requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener('resize', resize);
    requestAnimationFrame(frame);

    return {
        setWarp(value) {
            warpTarget = reduceMotion ? 0 : value;
        }
    };
})();

const scrambleChars = '!<>-_\\/[]{}=+*^?#01';

function scrambleText(element) {
    if (reduceMotion || !element) {
        return;
    }

    const finalText = element.dataset.text || element.textContent;
    element.dataset.text = finalText;
    const start = performance.now();
    const duration = 650;

    function update(now) {
        const progress = Math.min((now - start) / duration, 1);
        const revealed = Math.floor(progress * finalText.length);
        let output = finalText.slice(0, revealed);
        for (let i = revealed; i < finalText.length; i++) {
            output += finalText[i] === ' '
                ? ' '
                : scrambleChars[Math.floor(Math.random() * scrambleChars.length)];
        }
        element.textContent = output;
        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }

    requestAnimationFrame(update);
}

function spawnRipple(element, color) {
    if (reduceMotion) {
        return;
    }

    const rect = element.getBoundingClientRect();
    const ripple = document.createElement('div');
    ripple.className = 'ripple';
    ripple.style.left = `${rect.left + rect.width / 2}px`;
    ripple.style.top = `${rect.top + rect.height / 2}px`;
    ripple.style.setProperty('--glow', color);
    ripple.addEventListener('animationend', () => ripple.remove());
    document.body.appendChild(ripple);
}

function setAccent(project) {
    const color = project ? projectColor(project) : 'rgba(0, 0, 0, 0)';
    document.body.style.setProperty('--accent', color);
}

function revealPanel(project) {
    const panel = document.getElementById(`${project}-info`);
    if (panel) {
        scrambleText(panel.querySelector('.title'));
    }
}

function satelliteHover(project, direction) {
    if (view === project) {
        return;
    }

    cursorGlow.style.setProperty('--cursor-color', direction === 1 ? projectColor(project) : 'white');

    if (direction === 1) {
        visualOrbits.forEach(element => {
            element.classList.add(project);
        });
    } else {
        visualOrbits.forEach(element => {
            element.classList.remove(project);
        });
    }
}

function satelliteClick(project) {
    if (satellitesDisabled === true) {
        return;
    }

    satellitesDisabled = true;

    spawnRipple(document.getElementById(project), projectColor(project));

    if (project === view) {
        view = '';

        setAccent('');
        projectContainer.classList.remove('opacity');

        setTimeout(() => {
            projects.forEach(element => {
                if (element.id === `${project}-info`) {
                    element.classList.add('hidden');
                }
            });
            projectBackground.classList.remove(project);

            satellites.forEach(element => {
                element.classList.remove('disappear');
                element.classList.remove('circle');
            });

            const canHover = matchMedia('(hover: hover)').matches;

            visualOrbits.forEach(element => {
                element.classList.remove('circle');
                element.classList.remove('small-shadow');
                if (!canHover) {
                    element.classList.remove(project);
                }
            });

            blackCovers.forEach(element => {
                element.classList.remove('circle');
            });

            logo.classList.remove('disappear');

            setTimeout(() => {
                satellitesDisabled = false;
            }, 500);
        }, 250);
    } else {
        view = project;

        setAccent(project);

        satellites.forEach(element => {
            element.classList.add('circle');
            if (element.id !== project) {
                element.classList.add('disappear');
            }
        });

        visualOrbits.forEach(element => {
            element.classList.add('circle');
            element.classList.add(project);
            element.classList.add('small-shadow');
        });

        blackCovers.forEach(element => {
            element.classList.add('circle');
        });

        logo.classList.add('disappear');

        setTimeout(() => {
            projects.forEach(element => {
                if (element.id === `${project}-info`) {
                    element.classList.remove('hidden');
                } else {
                    element.classList.add('hidden');
                }
            });
            projectBackground.classList.add(project);
            projectContainer.classList.add('opacity');
            revealPanel(project);

            satellitesDisabled = false;
        }, 500);
    }
}

function animatePlaybackRate(animation, targetRate) {
    const startRate = animation.playbackRate;
    const startTime = performance.now();

    function update(now) {
        const progress = Math.min((now - startTime) / 1000, 1);

        const eased = progress * progress * (3 - 2 * progress);

        animation.playbackRate = startRate + (targetRate - startRate) * eased;

        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }

    requestAnimationFrame(update);
}

function logoHover(direction) {
    if (logoDisabled) {
        return;
    }

    if (direction === 1) {
        visualOrbits.forEach(element => {
            element.classList.add("logo");
        });

        if (view !== 'about') {
            starfield.setWarp(1);
        }
        cursorGlow.style.setProperty('--cursor-color', projectColor('about'));

        if (!satellitesDisabled) {
            satellites.forEach(element => {
                animatePlaybackRate(element.getAnimations()[0], (Math.random() + 0.5) * 20);
            });
        }
    } else {
        visualOrbits.forEach(element => {
            element.classList.remove("logo");
        });

        starfield.setWarp(0);
        cursorGlow.style.setProperty('--cursor-color', 'white');

        if (!satellitesDisabled) {
            satellites.forEach(element => {
                animatePlaybackRate(element.getAnimations()[0], 1);
            });
        }
    }
}

function logoClick() {
    if (logoDisabled === true) {
        return;
    }

    logoDisabled = true;

    starfield.setWarp(0);

    visualOrbits.forEach(element => {
        element.classList.remove("logo");
    });

    satellites.forEach(element => {
        animatePlaybackRate(element.getAnimations()[0], 1);
    });

    if (view === 'about') {
        view = '';

        setAccent('');
        projectContainer.classList.remove('opacity');

        setTimeout(() => {
            logo.classList.remove('about');

            projects.forEach(element => {
                element.classList.add('hidden');
            });

            projectBackground.classList.remove('about');

            visualOrbits.forEach(element => {
                element.classList.remove('circle');
                element.classList.remove('logo-active');
            });

            blackCovers.forEach(element => {
                element.classList.remove('circle');
            });

            satellites.forEach(element => {
                element.classList.remove('disappear');
            });

            logoDisabled = false;
        }, 250);
    } else {
        view = 'about';

        setAccent('about');

        satellites.forEach(element => {
            element.classList.add('disappear');
        });

        visualOrbits.forEach(element => {
            element.classList.add('box');
            element.classList.add('logo');
        });

        blackCovers.forEach(element => {
            element.classList.add('box');
        });

        setTimeout(() => {
            visualOrbits.forEach(element => {
                element.classList.remove('box');
                element.classList.add('circle');
                element.classList.add('logo-active');
            });

            blackCovers.forEach(element => {
                element.classList.remove('box');
                element.classList.add('circle');
            });

            setTimeout(() => {
                logo.classList.add('about');

                projects.forEach(element => {
                    if (element.id === 'about-info') {
                        element.classList.remove('hidden');
                    } else {
                        element.classList.add('hidden');
                    }
                });

                projectBackground.classList.add('about');
                projectContainer.classList.add('opacity');
                revealPanel('about');

                logoDisabled = false;
            }, 500);
        }, 1000);
    }
}

satellites.forEach(satellite => {
    satellite.addEventListener('mouseenter', () => satelliteHover(satellite.id, 1));
    satellite.addEventListener('mouseleave', () => satelliteHover(satellite.id, 0));
});

satellites.forEach(satellite => {
    satellite.addEventListener('click', () => satelliteClick(satellite.id));
});

logo.addEventListener('mouseenter', () => logoHover(1));
logo.addEventListener('mouseleave', () => logoHover(0));

logo.addEventListener('click', () => logoClick());


function updateScale() {
  const { clientWidth, clientHeight } = document.documentElement;
  const scale = Math.min(1, (clientWidth - 24) / 900, (clientHeight - 24) / 900);
  globalContainer.style.setProperty('--ui-scale', scale);
}

updateScale();
window.addEventListener('resize', updateScale);
