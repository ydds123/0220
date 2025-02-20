class Firework {
    constructor(x, y, targetX, targetY) {
        this.x = x;
        this.y = y;
        this.startX = x;
        this.startY = y;
        this.targetX = targetX;
        this.targetY = targetY;
        this.distanceToTarget = Math.sqrt(Math.pow(targetX - x, 2) + Math.pow(targetY - y, 2));
        this.distanceTraveled = 0;
        this.coordinates = [];
        this.coordinateCount = 5;
        this.progress = 0;
        this.controlPoint1 = {
            x: x + (targetX - x) * 0.25 + random(-100, 100),
            y: y + (targetY - y) * 0.5 + random(-50, 50)
        };
        this.controlPoint2 = {
            x: x + (targetX - x) * 0.75 + random(-100, 100),
            y: y + (targetY - y) * 0.25 + random(-50, 50)
        };
        this.speed = 0.01;
        this.acceleration = 1.03;
        this.brightness = random(50, 70);
        this.alpha = 1;
        this.decay = 0.015;
        this.hue = random(0, 360);

        for (let i = 0; i < this.coordinateCount; i++) {
            this.coordinates.push([x, y]);
        }
    }

    update() {
        this.coordinates.pop();
        this.coordinates.unshift([this.x, this.y]);

        this.progress += this.speed;
        this.speed *= this.acceleration;

        if (this.progress >= 1) {
            createParticles(this.targetX, this.targetY, this.hue);
            return false;
        }

        const t = this.progress;
        const u = 1 - t;
        this.x = u * u * u * this.startX +
                3 * u * u * t * this.controlPoint1.x +
                3 * u * t * t * this.controlPoint2.x +
                t * t * t * this.targetX;
        this.y = u * u * u * this.startY +
                3 * u * u * t * this.controlPoint1.y +
                3 * u * t * t * this.controlPoint2.y +
                t * t * t * this.targetY;

        return true;
    }

    draw() {
        ctx.beginPath();
        for(let i = 0; i < this.coordinates.length - 1; i++) {
            const [x1, y1] = this.coordinates[i];
            const [x2, y2] = this.coordinates[i + 1];
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
        }
        ctx.strokeStyle = `hsla(${this.hue}, 100%, ${this.brightness}%, ${this.alpha})`;
        ctx.lineWidth = 2;
        ctx.stroke();
    }
}

class Particle {
    constructor(x, y, hue) {
        this.x = x;
        this.y = y;
        this.coordinates = [];
        this.coordinateCount = 6;
        this.angle = random(0, Math.PI * 2);
        this.speed = random(2, 15);
        this.friction = 0.95;
        this.gravity = 0.8;
        this.hue = hue + random(-20, 20);
        this.brightness = random(50, 80);
        this.alpha = 1;
        this.decay = random(0.01, 0.02);
        this.rotationSpeed = random(-0.1, 0.1);

        for (let i = 0; i < this.coordinateCount; i++) {
            this.coordinates.push([x, y]);
        }
    }

    update() {
        this.coordinates.pop();
        this.coordinates.unshift([this.x, this.y]);
        this.speed *= this.friction;
        this.x += Math.cos(this.angle) * this.speed;
        this.y += Math.sin(this.angle) * this.speed + this.gravity;
        this.alpha -= this.decay;

        return this.alpha >= 0.1;
    }

    draw() {
        ctx.beginPath();
        ctx.moveTo(this.coordinates[this.coordinates.length - 1][0], this.coordinates[this.coordinates.length - 1][1]);
        ctx.lineTo(this.x, this.y);
        ctx.strokeStyle = `hsla(${this.hue}, 100%, ${this.brightness}%, ${this.alpha})`;
        ctx.stroke();
    }
}

const canvas = document.getElementById('fireworks');
const ctx = canvas.getContext('2d');
let fireworks = [];
let particles = [];

function random(min, max) {
    return Math.random() * (max - min) + min;
}

function createParticles(x, y, hue) {
    const particleCount = 50;
    for (let i = 0; i < particleCount; i++) {
        particles.push(new Particle(x, y, hue));
    }
}

function loop() {
    requestAnimationFrame(loop);

    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'lighter';

    fireworks = fireworks.filter(firework => firework.update());
    particles = particles.filter(particle => particle.update());

    fireworks.forEach(firework => firework.draw());
    particles.forEach(particle => particle.draw());

    if (Math.random() < 0.05) {
        fireworks.push(new Firework(canvas.width / 2, canvas.height, random(0, canvas.width), random(0, canvas.height / 2)));
    }
}

canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    fireworks.push(new Firework(canvas.width / 2, canvas.height, x, y));
});

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

window.addEventListener('resize', resize);
resize();
loop();