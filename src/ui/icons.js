// Oʻyin iconkalari. Hammasi bir xil uslubda: 24×24 maydon, qalin yumaloq chiziq, ichi ikkinchi rang bilan.
// Rang CSS orqali beriladi: chiziq — currentColor, ichki boʻyoq — var(--icon-fill).

const wrap = (body, extra = '') =>
  `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${body}</svg>`;

const F = 'fill="var(--icon-fill, none)"';

export const icons = {
  // Menyu
  gear: wrap(`<path ${F} d="M10.3 3.2h3.4l.5 2.3 1.7.8 2-1.3 2.4 2.4-1.3 2 .8 1.7 2.3.5v3.4l-2.3.5-.8 1.7 1.3 2-2.4 2.4-2-1.3-1.7.8-.5 2.3h-3.4l-.5-2.3-1.7-.8-2 1.3-2.4-2.4 1.3-2-.8-1.7-2.3-.5v-3.4l2.3-.5.8-1.7-1.3-2 2.4-2.4 2 1.3 1.7-.8z"/><circle cx="12" cy="12" r="3"/>`),
  keyboard: wrap(`<rect ${F} x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M6 13.5h.01M18 13.5h.01M8.5 14.5h7"/>`),
  close: wrap(`<path d="M6 6l12 12M18 6L6 18"/>`),
  retry: wrap(`<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4 4.5v4h4"/>`),
  home: wrap(`<path ${F} d="M4 11l8-6.5 8 6.5v8.5a1 1 0 0 1-1 1h-4.5v-5.5h-5V20.5H5a1 1 0 0 1-1-1z"/>`),
  trophy: wrap(`<path ${F} d="M7.5 4h9v5a4.5 4.5 0 0 1-9 0z"/><path d="M7.5 6H4.5a3 3 0 0 0 3 4M16.5 6h3a3 3 0 0 1-3 4M12 13.5V17M8.5 20.5h7M9.5 17h5"/>`),

  // Oʻyin rejimlari
  dummy: wrap(`<circle ${F} cx="12" cy="6" r="3"/><path ${F} d="M8 10.5h8l-1 6H9z"/><path d="M5 12.5h3M16 12.5h3M12 16.5v5M9 21.5h6"/>`),
  duo: wrap(`<circle ${F} cx="8" cy="8" r="3"/><circle cx="16.5" cy="8.5" r="2.6"/><path ${F} d="M2.5 19.5c.4-3.5 2.6-5.5 5.5-5.5s5.1 2 5.5 5.5z"/><path d="M14.5 14.3c.6-.2 1.3-.3 2-.3 2.6 0 4.5 1.9 4.9 5.5h-5"/>`),
  swords: wrap(`<path d="M4 4l9.5 9.5M20 4l-9.5 9.5"/><path d="M4 4v3.2M4 4h3.2M20 4v3.2M20 4h-3.2"/><path d="M12 16l-3.5 3.5M12 16l3.5 3.5M7 15l2 2M17 15l-2 2"/><path d="M6.2 20.8l1.6-1.6M17.8 20.8l-1.6-1.6"/>`),

  // Qurollar (oʻyindagi har bir qurol uchun)
  sword: wrap(`<path ${F} d="M18.5 3.5l2 2-9.5 9.5-2-2z"/><path d="M6.5 13l4.5 4.5M8.8 15.2l-3.3 3.3"/><circle cx="4.6" cy="19.4" r="1.2"/>`),
  hammer: wrap(`<path ${F} d="M12.5 3.5l6.5 6.5-3 3-6.5-6.5z"/><path d="M11.8 10.8L4 18.6l1.4 1.4 7.8-7.8"/>`),
  halberd: wrap(`<path d="M4 20L18 6"/><path ${F} d="M13 5.5c2.8-.5 5 .2 6.5 2-1.4 1.6-3.5 2.3-6 2z"/><path d="M18 6l2.5-2.5"/>`),
  katana: wrap(`<path ${F} d="M20.5 3.5c-3 4.5-6.5 8-10.5 10.5l-1-1c2.8-4 6.3-7.3 11.5-9.5z"/><path d="M7.5 13.5l3 3M8.8 15.2l-4.3 4.3"/>`),
  daggers: wrap(`<path ${F} d="M7 3.5l1.5 8-1.5 1.5-1.5-1.5z"/><path ${F} d="M17 3.5l1.5 8-1.5 1.5-1.5-1.5z"/><path d="M4.5 13h5M14.5 13h5M7 13v6M17 13v6"/>`),
  sickle: wrap(`<path ${F} d="M10 4.5c5-1.5 9.5 1.5 10 6-2.5-2.5-5.5-3.2-8.5-2z"/><path d="M11.5 8.5l-4 6"/><path d="M7.5 14.5c-1.5 2-1 4 1 4.5s3.5 1.5 2.5 3" stroke-dasharray="1.5 2"/>`),
  staff: wrap(`<path d="M6 21l9-12"/><path ${F} d="M16.5 2.5l3 3.5-3 3.5-3-3.5z"/>`),
  rapier: wrap(`<path d="M20.5 3.5L9.5 14.5"/><path ${F} d="M7.8 12.5a3.5 3.5 0 0 0 3.7 3.7"/><path d="M8.5 15.5l-4 4"/>`),
  glaive: wrap(`<path d="M5 20L16 9"/><path ${F} d="M14 7c2-3.5 5.5-4 7-2.5-1 .3-3 1.5-4 4.5z"/>`),

  // Sensor tugmalar
  jump: wrap(`<path d="M12 19V6M6.5 11L12 5.5l5.5 5.5"/>`),
  shield: wrap(`<path ${F} d="M12 3l7.5 3v5.5c0 4.5-3.2 8-7.5 9.5-4.3-1.5-7.5-5-7.5-9.5V6z"/>`),
  dodge: wrap(`<path d="M3.5 12h11M10.5 7.5L15 12l-4.5 4.5"/><path d="M18 6.5v11M21 8.5v7"/>`),
  slash: wrap(`<path d="M5 19C9 15 14 9.5 19 5"/><path d="M8.5 19.5c3-2.5 6.5-6 9-10"/>`),
  heavy: wrap(`<path ${F} d="M7 10.5V7a1.6 1.6 0 0 1 3.2 0v2.5-4a1.6 1.6 0 0 1 3.2 0v4-3a1.6 1.6 0 0 1 3.2 0V12c0 4.5-2.5 8-6.5 8S6 17.5 6 14.5c0-1.5.5-2.6 1-4z"/>`),
  spark: wrap(`<path ${F} d="M12 2.5l2.2 6.3 6.3 2.2-6.3 2.2L12 19.5l-2.2-6.3L3.5 11l6.3-2.2z"/>`),
  swap: wrap(`<path d="M4 9h13.5M14 5.5L17.5 9 14 12.5"/><path d="M20 15H6.5M10 11.5L6.5 15l3.5 3.5"/>`),
};

// Qurol id → iconka
export const weaponIcon = {
  sword: icons.sword,
  hammer: icons.hammer,
  halberd: icons.halberd,
  katana: icons.katana,
  daggers: icons.daggers,
  kusarigama: icons.sickle,
  staff: icons.staff,
  rapier: icons.rapier,
  glaive: icons.glaive,
};
