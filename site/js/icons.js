// One icon per category: a line drawing on a 24 × 24 grid, or a letter where the symbol says it best.

const DRAWINGS = {
  currency: '<circle cx="12" cy="12" r="9"/><path d="M15 8.6c-.7-.9-1.8-1.3-3-1.3-1.7 0-3 .8-3 2.2 0 3.2 6 1.6 6 4.9 0 1.5-1.4 2.3-3 2.3-1.3 0-2.5-.5-3.2-1.5M12 5.5v13"/>',
  length: '<path d="M3 8.5h18v7H3zM7 8.5v3M11 8.5v4M15 8.5v3M19 8.5v3"/>',
  mass: '<path d="M6.5 9h11l2.5 11H4zM9 9a3 3 0 1 1 6 0"/>',
  temperature: '<path d="M10 13.5V5.5a2 2 0 1 1 4 0v8a4 4 0 1 1-4 0zM12 9v7"/>',
  volume: '<path d="M6 4h12l-1.5 16h-9zM6.7 11h10.6"/>',
  area: '<path d="M4 4h16v16H4zM4 14h6v6M14 4v6h6"/>',
  speed: '<path d="M4.5 18a9 9 0 1 1 15 0M12 14l4-5"/><circle cx="12" cy="14" r="1.2"/>',
  time: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  data: '<ellipse cx="12" cy="6" rx="7.5" ry="3"/><path d="M4.5 6v12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3"/>',
  datarate: '<path d="M8 20V5M8 5L4 9M8 5l4 4M16 4v15M16 19l-4-4M16 19l4-4"/>',
  energy: '<path d="M13 3L5.5 13.5H12L11 21l7.5-10.5H12z"/>',
  fuel: '<path d="M5 20V5.5A1.5 1.5 0 0 1 6.5 4h6A1.5 1.5 0 0 1 14 5.5V20M3.5 20h12M7.5 7.5h4v3.5h-4zM14 12h2a1.5 1.5 0 0 1 1.5 1.5V16a1.5 1.5 0 0 0 3 0V9L17.5 6"/>',
  ev: '<path d="M4 16v-4l2-5.5h12L20 12v4zM4 12h16M6 16v2.5M18 16v2.5"/><path d="M12.7 7.5L11 10.5h2l-1.7 3.5"/>',
  pressure: '<circle cx="12" cy="11" r="8"/><path d="M12 11l-3.5-3.5M10 19v2.5h4V19"/>',
  power: '<path d="M12 3v8M7 6.3a8 8 0 1 0 10 0"/>',
  angle: '<path d="M19 5L5 19h15M12.5 19a7 7 0 0 0-2.3-5.2"/>',
  typography: '<path d="M4 7V5h11v2M9.5 5v14M7.5 19h4M14 12v-1.5h7V12M17.5 10.5V19M16 19h3"/>',
  force: '<path d="M3 12h13M12 7.5l4.5 4.5-4.5 4.5M20.5 5v14"/>',
  torque: '<path d="M19.5 9A8 8 0 1 0 20 13M20 4v5h-5"/><circle cx="12" cy="12" r="1.5"/>',
  frequency: '<path d="M3 12c1.5-9 4.5-9 6 0s4.5 9 6 0 4.5-9 6 0"/>',
  flow: '<path d="M3 8c3-3 6 3 9 0s6 3 9 0M3 13c3-3 6 3 9 0s6 3 9 0M3 18c3-3 6 3 9 0s6 3 9 0"/>',
  dynvisc: '<path d="M12 3.5s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  bloodsugar: '<path d="M12 3.5s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11zM12 12v5M9.5 14.5h5"/>',
  illuminance: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
};

const LETTERS = {
  ratio: '%', acceleration: 'g', density: 'ρ', massflow: 'ṁ', kinvisc: 'ν', current: 'A', voltage: 'V',
  resistance: 'Ω', capacitance: 'F', inductance: 'H', charge: 'C', magfield: 'T', magflux: 'Φ',
  luminance: 'nt', cholesterol: 'LDL', amount: 'mol', radioactivity: 'Bq', absdose: 'Gy', eqdose: 'Sv',
};

export function categoryIcon(id) {
  const span = document.createElement('span');
  span.className = 'icon';
  span.setAttribute('aria-hidden', 'true');
  if (DRAWINGS[id]) span.innerHTML = `<svg viewBox="0 0 24 24">${DRAWINGS[id]}</svg>`;
  else {
    span.textContent = LETTERS[id];
    span.dataset.length = LETTERS[id].length;
  }
  return span;
}
