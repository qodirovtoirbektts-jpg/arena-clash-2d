// Zarralar: uchqunlar, chang, tutun, zarba portlashlari va suzuvchi raqamlar
export class ParticleSystem {
  constructor(maxParticles = 200) {
    this.maxParticles = maxParticles;
    this.particles = [];
    this.pool = [];
    this.floatingTexts = [];
    this.impacts = [];

    for (let i = 0; i < maxParticles; i++) {
      this.pool.push({
        active: false,
        x: 0, y: 0,
        vx: 0, vy: 0,
        size: 2,
        color: '#FFFFFF',
        alpha: 1,
        life: 0,
        maxLife: 1,
        type: 'spark',
        drag: 0.98,
        gravity: 0,
      });
    }
  }

  setMaxParticles(limit) {
    this.maxParticles = limit;
  }

  emit(type, x, y, count = 1, options = {}) {
    for (let i = 0; i < count; i++) {
      const p = this.pool.pop() || { active: false };
      p.active = true;
      p.type = type;
      p.x = x + (Math.random() * 16 - 8);
      p.y = y + (Math.random() * 16 - 8);
      p.maxLife = options.life || (0.3 + Math.random() * 0.4);
      p.life = p.maxLife;
      p.alpha = 1.0;
      p.color = options.color || '#FF5A1F';
      p.size = options.size || (2 + Math.random() * 4);
      p.drag = options.drag || 0.96;
      p.gravity = options.gravity ?? 200;

      const speed = options.speed ? options.speed * (0.45 + Math.random() * 0.75) : (100 + Math.random() * 200);
      const angle = options.angle !== undefined ? options.angle + (Math.random() * 0.6 - 0.3) : Math.random() * Math.PI * 2;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;

      this.particles.push(p);
      if (this.particles.length > this.maxParticles) {
        const oldest = this.particles.shift();
        oldest.active = false;
        this.pool.push(oldest);
      }
    }
  }

  // Komikslardagidek zarba portlashi (yulduz shakli, qisqa vaqt kattalashadi)
  addImpact(x, y, color = '#fff4dc', size = 1) {
    this.impacts.push({ x, y, color, size, life: 0.18, maxLife: 0.18, rot: Math.random() * Math.PI });
    if (this.impacts.length > 12) this.impacts.shift();
  }

  // Suzuvchi zarar raqamlari
  addDamageText(x, y, text, color = '#FF4757', isCrit = false, size = null) {
    // Bir vaqtda chiqqan yozuvlar ustma-ust tushmasligi uchun yuqoriroqqa suriladi
    const nearby = this.floatingTexts.filter(t => Math.abs(t.x - x) < 70 && t.life > t.maxLife * 0.4).length;
    this.floatingTexts.push({
      x: x + (Math.random() * 16 - 8),
      y: y - 20 - nearby * 24,
      text: String(text),
      color,
      isCrit,
      size: size || (isCrit ? 26 : 19),
      life: 0.8,
      maxLife: 0.8,
      vy: -60,
    });
  }

  update(dt) {
    // 1. Zarralar yangilanishi
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        this.pool.push(p);
        this.particles.splice(i, 1);
        continue;
      }

      p.vx *= p.drag;
      p.vy *= p.drag;
      p.vy += p.gravity * dt;

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha = Math.max(0, p.life / p.maxLife);
    }

    for (let i = this.impacts.length - 1; i >= 0; i--) {
      this.impacts[i].life -= dt;
      if (this.impacts[i].life <= 0) this.impacts.splice(i, 1);
    }

    // 2. Suzuvchi matnlar
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
      ft.vy *= 0.94;
    }
  }

  render(ctx) {
    ctx.save();
    ctx.lineCap = 'round';
    for (const p of this.particles) {
      ctx.globalAlpha = p.alpha;
      if (p.type === 'spark') {
        // Harakat yoʻnalishida choʻzilgan chiziqcha
        const len = Math.min(14, Math.hypot(p.vx, p.vy) * 0.04 + 3);
        const a = Math.atan2(p.vy, p.vx);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(2, p.size * 0.8);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - Math.cos(a) * len, p.y - Math.sin(a) * len);
        ctx.stroke();
      } else if (p.type === 'smoke' || p.type === 'dust' || p.type === 'steam') {
        // Yumshoq chang bulutchasi — vaqt oʻtishi bilan kattalashib, soʻnadi
        ctx.globalAlpha = p.alpha * 0.7;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (2.2 - p.alpha), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Zarba portlashlari
    for (const im of this.impacts) {
      const k = 1 - im.life / im.maxLife;
      const r = (16 + k * 26) * im.size;
      ctx.save();
      ctx.globalAlpha = 1 - k * 0.6;
      ctx.translate(im.x, im.y);
      ctx.rotate(im.rot);
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const rr = i % 2 === 0 ? r : r * 0.45;
        const ang = (i / 16) * Math.PI * 2;
        if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      }
      ctx.closePath();
      ctx.fillStyle = im.color;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#2a1d14';
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    }

    // Suzuvchi zarar matnlari
    for (const ft of this.floatingTexts) {
      const alpha = Math.min(1, ft.life / (ft.maxLife * 0.5));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = ft.color;
      ctx.font = `800 ${ft.size}px Rubik, "Trebuchet MS", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(20, 14, 10, 0.9)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }
}
