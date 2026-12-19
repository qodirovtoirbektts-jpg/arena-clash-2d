// Oʻyindagi matnlar. Imlo: oʻ, gʻ (U+02BB) va tutuq belgisi ʼ (U+02BC).
export const uz = {
  appName: 'Arena Clash',
  tagline: 'Uch qahramon, bitta maydon',

  heroes: {
    blaze_knight: {
      name: 'Olovli ritsar',
      short: 'Ritsar',
      role: 'Ogʻir zirhli jangchi',
      blurb: 'Sekin yuradi, lekin zarbasi ogʻir va oson yiqilmaydi. Endi boshlaganlar uchun eng qulayi.',
      skill: 'Olovli hamla — oldinga otilib, yoʻlidagini urib ketadi',
      level: 'Oson',
    },
    shadow_ninja: {
      name: 'Soya qotili',
      short: 'Ninja',
      role: 'Chaqqon ninja',
      blurb: 'Ikki marta sakraydi va uzoqdan pichoq otadi. Joni kam, shuning uchun koʻp zarba yemaslik kerak.',
      skill: 'Soyadan oʻtish — bir zumda raqibning orqasiga oʻtadi',
      level: 'Qiyin',
    },
    frost_mage: {
      name: 'Muz sehrgari',
      short: 'Sehrgar',
      role: 'Uzoqdan uradigan sehrgar',
      blurb: 'Muz oʻqlari bilan raqibni yaqinlashtirmaydi. Yaqin jangda qiynaladi, shunda qurolni almashtiring.',
      skill: 'Muz portlashi — atrofidagilarni urib, sekinlashtiradi',
      level: 'Oʻrtacha',
    },
  },

  difficulty: { easy: 'Oson', medium: 'Oʻrtacha', hard: 'Qiyin' },

  controls: {
    p1: [
      ['A / D', 'Yurish'],
      ['W', 'Sakrash'],
      ['S', 'Platformadan tushish'],
      ['J', 'Zarba (3 tagacha ketma-ket)'],
      ['K', 'Kuchli zarba'],
      ['L', 'Maxsus usul'],
      ['U', 'Blok (oʻz vaqtida bosilsa — qaytarish)'],
      ['Shift', 'Dumalab qochish'],
      ['Q', 'Qurolni almashtirish'],
      ['T', 'Masxara qilish'],
    ],
    p2: [
      ['← / →', 'Yurish'],
      ['↑', 'Sakrash'],
      ['↓', 'Platformadan tushish'],
      ['N', 'Zarba'],
      ['M', 'Kuchli zarba'],
      [',', 'Maxsus usul'],
      ['/', 'Blok'],
      ['.', 'Dumalab qochish'],
      ['O', 'Qurolni almashtirish'],
      [';', 'Masxara qilish'],
    ],
  },
};
