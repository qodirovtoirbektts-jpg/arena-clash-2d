// Maydondagi platformalar va vaqti-vaqti bilan chiqadigan bonus (jon yoki kuch).
const INK = '#2a1d14';

// Bonus chiqadigan joylar — hammasiga sakrab yoki yurib yetish mumkin
const SPOTS = [
  { x: 290, y: 352 },
  { x: 990, y: 352 },
  { x: 640, y: 478 },
  { x: 640, y: 232 },
];

export class ArenaObjects {
  constructor() {
    this.platforms = [
      { id: 'left_plat', x: 180, y: 390, width: 220, height: 16 },
      { id: 'right_plat', x: 880, y: 390, width: 220, height: 16 },
      { id: 'mid_plat', x: 480, y: 270, width: 320, height: 16 },
    ];
    this.reset();
  }

  reset() {
    this.powerupTimer = 12;
    this.activePowerup = null;
    this.lastSpot = -1;
  }

  update(dt, particleSystem) {
    if (!this.activePowerup) {
      this.powerupTimer -= dt;
      if (this.powerupTimer <= 0) {
        let i = Math.floor(Math.random() * SPOTS.length);
        if (i === this.lastSpot) i = (i + 1) % SPOTS.length;
        this.lastSpot = i;
        const spot = SPOTS[i];
        this.activePowerup = {
          type: Math.random() < 0.5 ? 'health' : 'damage',
          x: spot.x,
          y: spot.y,
          baseY: spot.y,
          radius: 18,
          bob: 0,
          life: 12,
          pop: 0,
        };
        if (particleSystem) particleSystem.emit('dust', spot.x, spot.y, 8, { color: '#fff4dc', speed: 90, gravity: 0 });
      }
      return;
    }
    const p = this.activePowerup;
    p.bob += dt * 3;
    p.pop = Math.min(1, p.pop + dt * 4);
    p.y = p.baseY + Math.sin(p.bob) * 6;
    p.life -= dt;
    if (p.life <= 0) {
      this.activePowerup = null;
      this.powerupTimer = 12;
    }
  }

  checkPowerupPickup(fighter, particleSystem) {
    const p = this.activePowerup;
    if (!p || fighter.isDead) return;
    const dx = fighter.x - p.x;
    const dy = (fighter.y - 45) - p.y;
    if (dx * dx + dy * dy > (p.radius + 32) ** 2) return;

    this.activePowerup = null;
    this.powerupTimer = 12;
    if (p.type === 'health') {
      fighter.hp = Math.min(fighter.maxHp, fighter.hp + 20);
      if (particleSystem) particleSystem.addDamageText(fighter.x, fighter.y - 110, '+20 jon', '#9be07a', true);
    } else {
      fighter.damageBuffTimer = 6.0;
      if (particleSystem) particleSystem.addDamageText(fighter.x, fighter.y - 110, 'Zarba kuchaydi', '#f6c84c', true);
    }
    if (particleSystem) particleSystem.addImpact(p.x, p.y, p.type === 'health' ? '#9be07a' : '#f6c84c', 0.8);
  }

  render(ctx, arena = 'castle') {
    for (const plat of this.platforms) this.drawPlatform(ctx, plat, arena);
    if (this.activePowerup) this.drawPowerup(ctx, this.activePowerup);
  }

  drawPlatform(ctx, p, arena) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    const { x, y, width: w } = p;

    if (arena === 'ice') {
      // Muz parchasi, tagida osilgan sumalaklar
      ctx.fillStyle = '#bfe3f5';
      ctx.beginPath();
      ctx.moveTo(x + 6, y); ctx.lineTo(x + w - 6, y); ctx.lineTo(x + w, y + 8); ctx.lineTo(x + w - 10, y + 18); ctx.lineTo(x + 10, y + 18); ctx.lineTo(x, y + 8);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 12, y + 3, w - 24, 4);
      ctx.fillStyle = '#d9f1fb';
      for (let i = 20; i < w - 10; i += 34) {
        const len = 10 + ((i * 7) % 11);
        ctx.beginPath(); ctx.moveTo(i + x - 5, y + 18); ctx.lineTo(i + x, y + 18 + len); ctx.lineTo(i + x + 5, y + 18); ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
    } else {
      // Yogʻoch: qalʼada tayanchli soʻri, bogʻda arqonli koʻprikcha
      const wood = arena === 'bamboo' ? '#a8743f' : '#a06a3c';
      const dark = '#6e4524';
      if (arena === 'castle') {
        for (const px of [x + 24, x + w - 24]) {
          ctx.fillStyle = dark;
          ctx.fillRect(px - 5, y + 16, 10, 520 - y - 16);
          ctx.strokeRect(px - 5, y + 16, 10, 520 - y - 16);
        }
      } else {
        ctx.strokeStyle = '#3b2a1a';
        ctx.lineWidth = 2;
        for (const px of [x + 10, x + w - 10]) {
          ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px, -40); ctx.stroke();
        }
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
      }
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.rect(x, y + 8, w, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = wood;
      ctx.beginPath(); ctx.rect(x - 4, y, w + 8, 10); ctx.fill(); ctx.stroke();
      // Taxtalar orasidagi chiziq va mixlar
      ctx.lineWidth = 2;
      for (let i = 40; i < w; i += 40) {
        ctx.beginPath(); ctx.moveTo(x + i, y + 1); ctx.lineTo(x + i, y + 9); ctx.stroke();
        ctx.fillStyle = INK;
        ctx.fillRect(x + i - 6, y + 4, 2, 2);
      }
    }
    ctx.restore();
  }

  drawPowerup(ctx, p) {
    const blink = p.life < 3 && Math.floor(p.life * 6) % 2 === 0;
    if (blink) return;
    const s = 0.4 + p.pop * 0.6;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(s, s);

    // Atrofida aylanuvchi uchqunlar
    ctx.fillStyle = '#fff4dc';
    for (let i = 0; i < 3; i++) {
      const a = p.bob * 0.8 + (i * Math.PI * 2) / 3;
      ctx.beginPath(); ctx.arc(Math.cos(a) * 28, Math.sin(a) * 28, 2.5, 0, Math.PI * 2); ctx.fill();
    }

    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.fillStyle = '#fff4dc';
    ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    if (p.type === 'health') {
      // Yurak
      ctx.fillStyle = '#e8553e';
      ctx.beginPath();
      ctx.moveTo(0, 9);
      ctx.bezierCurveTo(-13, 0, -11, -11, -5, -11);
      ctx.bezierCurveTo(-2, -11, 0, -8, 0, -6);
      ctx.bezierCurveTo(0, -8, 2, -11, 5, -11);
      ctx.bezierCurveTo(11, -11, 13, 0, 0, 9);
      ctx.closePath();
      ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke();
    } else {
      // Mushtum oʻrniga chaqmoq — "kuch"
      ctx.fillStyle = '#f6c84c';
      ctx.beginPath();
      ctx.moveTo(3, -13); ctx.lineTo(-8, 2); ctx.lineTo(-1, 2); ctx.lineTo(-4, 13); ctx.lineTo(8, -3); ctx.lineTo(1, -3);
      ctx.closePath();
      ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke();
    }
    ctx.restore();
  }
}
