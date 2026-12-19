// Bot raqib. Qiyinlik darajasi reaksiya tezligi, hujum tezligi va himoya ehtimoliga taʼsir qiladi.
const PROFILES = {
  easy:   { reaction: 0.42, parry: 0.05, attack: 0.40, block: 0.12, dodge: 0.20, hesitate: 0.30, aggro: 0.45 },
  medium: { reaction: 0.32, parry: 0.12, attack: 0.52, block: 0.28, dodge: 0.40, hesitate: 0.18, aggro: 0.65 },
  hard:   { reaction: 0.14, parry: 0.40, attack: 0.80, block: 0.60, dodge: 0.60, hesitate: 0.06, aggro: 0.85 },
};

const emptyInput = () => ({
  moveX: 0,
  moveY: 0,
  face: 0,
  jump: false,
  drop: false,
  lightAttack: false,
  heavyAttack: false,
  skill: false,
  dodge: false,
  block: false,
  noParry: false,
  taunt: false,
  switchWeapon: false,
});

export class BotAI {
  constructor(difficulty = 'medium') {
    this.difficulty = difficulty;
    this.p = PROFILES[difficulty] || PROFILES.medium;
    this.decisionTimer = 0;
    this.restTimer = 0;      // hujumlar orasidagi tanaffus
    this.chainCount = 0;     // ketma-ket berilgan yengil zarbalar
    this.currentInput = emptyInput();
  }

  update(dt, bot, opponent, arenaObjects, projectiles = []) {
    this.decisionTimer -= dt;
    if (this.restTimer > 0) this.restTimer -= dt;
    if (this.decisionTimer > 0) {
      // Qaror oralig'ida bir martalik tugmalarni qayta bosmaymiz
      const held = this.currentInput;
      return { ...held, jump: false, lightAttack: false, heavyAttack: false, skill: false, dodge: false, switchWeapon: false };
    }

    // Reaksiya vaqti biroz tebranadi, mashinadek bir xil boʻlmasligi uchun
    this.decisionTimer = this.p.reaction * (0.75 + Math.random() * 0.5);
    const input = emptyInput();
    this.currentInput = input;

    if (bot.isDead || opponent.isDead) return input;

    const distX = opponent.x - bot.x;
    const distY = opponent.y - bot.y;
    const absDistX = Math.abs(distX);
    const absDistY = Math.abs(distY);
    input.face = distX >= 0 ? 1 : -1;

    // 1. Uchib kelayotgan snaryaddan qochish
    for (const proj of projectiles) {
      if (proj.isActive && proj.ownerId !== bot.id && Math.hypot(proj.x - bot.x, proj.y - bot.y) < 170) {
        if (Math.random() < this.p.dodge) input.jump = true;
        else if (Math.random() < this.p.block) { input.block = true; input.noParry = Math.random() > this.p.parry; }
        return input;
      }
    }

    // 2. Ikkilanish: baʼzan bot biroz chekinib, kutib turadi
    if (Math.random() < this.p.hesitate) {
      if (absDistX < 160) input.moveX = distX > 0 ? -1 : 1;
      this.decisionTimer += 0.25;
      return input;
    }

    // 3. Maydondagi bonus tomon yurish
    if (arenaObjects && arenaObjects.activePowerup && Math.random() < 0.3) {
      const pUp = arenaObjects.activePowerup;
      input.moveX = pUp.x > bot.x ? 1 : -1;
      if (pUp.y < bot.y - 40) input.jump = true;
      return input;
    }

    // 4. Raqib hujum qilyapti: himoya yoki qochish
    if (opponent.isAttacking && absDistX < 120 && absDistY < 70) {
      const r = Math.random();
      if (r < this.p.block) {
        input.block = true;
        // Koʻp hollarda bot oddiy blok qiladi; mukammal qaytarish kamdan-kam
        input.noParry = Math.random() > this.p.parry;
        return input;
      }
      if (r < this.p.block + this.p.dodge * 0.4 && bot.dodgeCooldown <= 0) {
        input.dodge = true;
        input.moveX = distX > 0 ? -1 : 1;
        return input;
      }
    }

    // 5. Masofa
    if (absDistX > 95) {
      if (Math.random() < this.p.aggro) input.moveX = distX > 0 ? 1 : -1;
    }

    if (distY < -60 && absDistX < 140) input.jump = true;
    else if (distY > 60 && absDistX < 80) input.drop = true;

    // 6. Qurol almashtirish
    if (bot.switchWeaponCooldown <= 0 && Math.random() < 0.04) {
      if ((absDistX > 180 && bot.currentWeaponIndex === 0) || (absDistX < 80 && bot.currentWeaponIndex !== 1)) {
        input.switchWeapon = true;
      }
    }

    // 7. Hujum
    if (absDistX < 95 && absDistY < 60) {
      if (this.restTimer > 0 || Math.random() > this.p.attack) return input;

      if (bot.skillCooldown <= 0 && Math.random() < 0.35) {
        input.skill = true;
        this.chainCount = 0;
      } else if (bot.heavyCooldown <= 0 && Math.random() < 0.3) {
        input.heavyAttack = true;
        this.chainCount = 0;
      } else {
        input.lightAttack = true;
        this.chainCount++;
      }

      // Uchta zarbadan keyin bot nafas oladi, oʻyinchiga javob qaytarish imkoni qoladi
      if (this.chainCount >= 3) {
        this.chainCount = 0;
        this.restTimer = 0.5 + Math.random() * 0.5;
      }
    } else if (absDistX > 200 && absDistX < 450 && bot.heroConfig.combat.heavyAttack.isProjectile) {
      if (bot.heavyCooldown <= 0 && Math.random() < 0.4) input.heavyAttack = true;
    }

    return input;
  }
}
