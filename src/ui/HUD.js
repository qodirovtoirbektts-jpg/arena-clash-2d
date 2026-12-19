// Jang paytidagi ekran paneli: jon chiziqlari, taymer, raund belgilari, kombo va eʼlonlar.
const FONT = 'Rubik, "Trebuchet MS", sans-serif';
const INK = '#2a1d14';      // qalin kontur rangi (multfilm chizig'i)
const CREAM = '#fff4dc';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class HUD {
  constructor() {
    this.bannerText = '';
    this.bannerTimer = 0;
    this.bannerDuration = 1;
    this.bannerType = 'normal';
    this.round = 1;
    this.p1Wins = 0;
    this.p2Wins = 0;
  }

  showBanner(text, duration = 2.0, type = 'normal') {
    this.bannerText = text;
    this.bannerTimer = duration;
    this.bannerDuration = duration;
    this.bannerType = type;
  }

  update(dt) {
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
  }

  render(ctx, p1, p2, roundTime = 90) {
    if (!p1 || !p2) return;

    // Tepadagi yumshoq soya: fonda nima boʻlishidan qatʼi nazar jon chiziqlari va taymer aniq oʻqiladi
    const band = ctx.createLinearGradient(0, 0, 0, 130);
    band.addColorStop(0, 'rgba(20, 14, 10, 0.55)');
    band.addColorStop(1, 'rgba(20, 14, 10, 0)');
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, 1280, 130);

    this.renderHealthBar(ctx, p1, 36, 30, false);
    this.renderHealthBar(ctx, p2, 1280 - 36 - 420, 30, true);
    this.renderTimerAndRounds(ctx, roundTime);

    if (p1.currentComboCount >= 3) this.renderCombo(ctx, p1.currentComboCount, 40, 150, 'left');
    if (p2.currentComboCount >= 3) this.renderCombo(ctx, p2.currentComboCount, 1240, 150, 'right');

    if (this.bannerTimer > 0 && this.bannerText) this.renderBanner(ctx);

    if (p1.hp < p1.maxHp * 0.25 && !p1.isDead) this.renderVignette(ctx);
  }

  renderHealthBar(ctx, fighter, x, y, isRight) {
    const width = 420;
    const height = 26;
    const pal = fighter.heroConfig.palette;

    ctx.save();
    ctx.translate(x, y);

    // Ism va qurol bir qatorda, chiziq ustida
    ctx.font = `800 17px ${FONT}`;
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.fillStyle = CREAM;
    ctx.textAlign = isRight ? 'right' : 'left';
    const nameX = isRight ? width : 0;
    ctx.strokeText(fighter.name, nameX, 18);
    ctx.fillText(fighter.name, nameX, 18);

    if (fighter.getCurrentWeapon) {
      const nameW = ctx.measureText(fighter.name).width;
      const weapon = fighter.getCurrentWeapon();
      ctx.font = `600 13px ${FONT}`;
      ctx.fillStyle = 'rgba(255, 244, 220, 0.75)';
      ctx.strokeStyle = 'rgba(42, 29, 20, 0.8)';
      ctx.lineWidth = 3;
      const wx = isRight ? width - nameW - 12 : nameW + 12;
      ctx.strokeText(weapon.name, wx, 17);
      ctx.fillText(weapon.name, wx, 17);
    }

    const barY = 26;

    // Tashqi qalin kontur
    roundRect(ctx, 0, barY, width, height, 13);
    ctx.fillStyle = INK;
    ctx.fill();
    roundRect(ctx, 3, barY + 3, width - 6, height - 6, 10);
    ctx.fillStyle = '#5b4636';
    ctx.fill();

    const inner = width - 6;
    const fillRect = (pct, color) => {
      const w = Math.max(0, inner * pct);
      if (w < 2) return;
      ctx.save();
      roundRect(ctx, 3, barY + 3, inner, height - 6, 10);
      ctx.clip();
      ctx.fillStyle = color;
      if (isRight) ctx.fillRect(3 + inner - w, barY + 3, w, height - 6);
      else ctx.fillRect(3, barY + 3, w, height - 6);
      ctx.restore();
    };

    fillRect(Math.max(0, fighter.ghostHp / fighter.maxHp), '#f6d28b');
    const hpPct = Math.max(0, fighter.hp / fighter.maxHp);
    const hpColor = hpPct > 0.5 ? '#7cc85a' : hpPct > 0.25 ? '#f2b33d' : '#e8553e';
    fillRect(hpPct, hpColor);

    // Yuqoridagi yaltiroq yoʻlak (multfilmdagi "blik")
    ctx.save();
    roundRect(ctx, 3, barY + 3, inner, height - 6, 10);
    ctx.clip();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fillRect(3, barY + 5, inner, 5);
    ctx.restore();

    // Qahramon rangi bilan kichik nishon
    ctx.beginPath();
    ctx.arc(isRight ? width + 2 : -2, barY + height / 2, 9, 0, Math.PI * 2);
    ctx.fillStyle = pal.accent;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Chidamlilik (stamina) — ingichka chiziq
    const stY = barY + height + 6;
    const stW = 200;
    const stX = isRight ? width - stW : 0;
    roundRect(ctx, stX, stY, stW, 8, 4);
    ctx.fillStyle = INK;
    ctx.fill();
    const stPct = Math.max(0, fighter.stamina / fighter.maxStamina);
    if (stPct > 0.02) {
      const w = (stW - 4) * stPct;
      roundRect(ctx, isRight ? stX + 2 + (stW - 4 - w) : stX + 2, stY + 2, w, 4, 2);
      ctx.fillStyle = '#6fc3df';
      ctx.fill();
    }

    ctx.restore();
  }

  renderTimerAndRounds(ctx, roundTime) {
    ctx.save();
    ctx.translate(640, 52);

    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.fillStyle = INK;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.fillStyle = roundTime <= 10 ? '#e8553e' : '#f3e3c3';
    ctx.fill();

    ctx.fillStyle = roundTime <= 10 ? CREAM : INK;
    ctx.font = `800 26px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(Math.max(0, Math.ceil(roundTime))), 0, 2);

    // Yutilgan raundlar — yulduzchalar oʻrniga oddiy doiralar
    for (let i = 0; i < 2; i++) {
      this.drawRoundPip(ctx, -50 - i * 20, 0, i < this.p1Wins);
      this.drawRoundPip(ctx, 50 + i * 20, 0, i < this.p2Wins);
    }
    ctx.restore();
  }

  drawRoundPip(ctx, x, y, won) {
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fillStyle = won ? '#f6c84c' : '#5b4636';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  renderCombo(ctx, count, x, y, align) {
    ctx.save();
    const pulse = 1 + Math.min(0.25, (count - 3) * 0.03);
    ctx.translate(x, y);
    ctx.scale(pulse, pulse);
    ctx.font = `900 30px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 7;
    ctx.strokeStyle = INK;
    const text = `${count} zarba!`;
    ctx.strokeText(text, 0, 0);
    ctx.fillStyle = '#ffd45c';
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  renderBanner(ctx) {
    // Yozuv kattalashib chiqadi va oxirida soʻnadi
    const t = 1 - this.bannerTimer / this.bannerDuration;
    const pop = t < 0.12 ? 0.6 + (t / 0.12) * 0.5 : t < 0.2 ? 1.1 - ((t - 0.12) / 0.08) * 0.1 : 1;
    const alpha = this.bannerTimer < 0.3 ? this.bannerTimer / 0.3 : 1;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(640, 190);
    ctx.scale(pop, pop);
    ctx.font = `900 54px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 12;
    ctx.strokeStyle = INK;
    ctx.strokeText(this.bannerText, 0, 0);
    ctx.fillStyle = this.bannerType === 'hazard' ? '#ffd45c' : CREAM;
    ctx.fillText(this.bannerText, 0, 0);
    ctx.restore();
  }

  renderVignette(ctx) {
    ctx.save();
    const grad = ctx.createRadialGradient(640, 360, 380, 640, 360, 740);
    grad.addColorStop(0, 'rgba(200, 40, 30, 0)');
    grad.addColorStop(1, 'rgba(200, 40, 30, 0.35)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1280, 720);
    ctx.restore();
  }
}
