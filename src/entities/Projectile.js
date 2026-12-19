// Uchib boruvchi snaryadlar: ninjaning kunaisi va sehrgarning muz oʻqlari
export class Projectile {
  constructor(options) {
    this.ownerId = options.ownerId; // 'p1' | 'p2'
    this.type = options.type;       // 'kunai' | 'frost_bolt' | 'frost_shard' | 'fire_wave'
    this.element = options.element; // 'shadow' | 'frost' | 'fire'

    this.x = options.x;
    this.y = options.y;
    this.vx = options.vx;
    this.vy = options.vy || 0;
    this.radius = options.radius || 10;
    this.damage = options.damage || 12;
    this.life = options.life || 1.5;
    this.slowDuration = options.slowDuration || 0;
    this.slowPercent = options.slowPercent || 0;

    this.isActive = true;
    this.trailTimer = 0;
  }

  update(dt, particleSystem) {
    if (!this.isActive) return;

    this.life -= dt;
    if (this.life <= 0) {
      this.isActive = false;
      return;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Dum zarralari (Trail)
    this.trailTimer += dt;
    if (this.trailTimer > 0.04 && particleSystem) {
      this.trailTimer = 0;
      let color = '#ffb347';
      if (this.element === 'shadow') color = '#c9b8ff';
      if (this.element === 'frost') color = '#d9f6ff';

      particleSystem.emit('spark', this.x, this.y, 2, {
        color,
        size: 3,
        life: 0.25,
        speed: 20,
      });
    }

    // Devorlar bilan to'qnashuv
    if (this.x < 30 || this.x > 1250) {
      this.isActive = false;
      if (particleSystem) {
        particleSystem.emit('spark', this.x, this.y, 6, {
          color: this.element === 'frost' ? '#d9f6ff' : '#e9e1cf',
          speed: 140,
        });
      }
    }
  }

  // O'yinchi bilan to'qnashuvni tekshirish
  checkHit(fighter) {
    if (!this.isActive || fighter.id === this.ownerId || fighter.isDead || fighter.isInvulnerable) {
      return false;
    }

    const hurtbox = fighter.getHurtbox();
    const closestX = Math.max(hurtbox.x, Math.min(this.x, hurtbox.x + hurtbox.width));
    const closestY = Math.max(hurtbox.y, Math.min(this.y, hurtbox.y + hurtbox.height));
    const dx = this.x - closestX;
    const dy = this.y - closestY;

    if (dx * dx + dy * dy < this.radius * this.radius) {
      this.isActive = false;
      return true;
    }
    return false;
  }

  render(ctx) {
    if (!this.isActive) return;
    const dir = this.vx >= 0 ? 1 : -1;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#2a1d14';

    if (this.type === 'kunai') {
      // Kunai: uchli tigʻ, bint oʻralgan dasta va halqa
      ctx.scale(dir, 1);
      ctx.fillStyle = '#e9e1cf';
      ctx.fillRect(-16, -2.5, 10, 5);
      ctx.strokeRect(-16, -2.5, 10, 5);
      ctx.beginPath(); ctx.arc(-19, 0, 3.5, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#dfe6ec';
      ctx.beginPath(); ctx.moveTo(-6, -5); ctx.lineTo(16, 0); ctx.lineTo(-6, 5); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Orqasidagi tezlik chiziqlari
      ctx.strokeStyle = 'rgba(201, 184, 255, 0.7)';
      ctx.lineCap = 'round';
      for (const yy of [-6, 0, 6]) { ctx.beginPath(); ctx.moveTo(-26, yy); ctx.lineTo(-38 - Math.abs(yy), yy); ctx.stroke(); }
    } else {
      // Muz kristali — aylanib uchadi; kuchli zarba kattaroq
      const big = this.type === 'frost_shard';
      const r = big ? 12 : 8;
      ctx.rotate(performance.now() / 120 * dir);
      ctx.fillStyle = '#bfefff';
      ctx.beginPath(); ctx.moveTo(0, -r * 1.4); ctx.lineTo(r, 0); ctx.lineTo(0, r * 1.4); ctx.lineTo(-r, 0); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(0, -r * 1.1); ctx.lineTo(r * 0.35, -r * 0.2); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
}
