/* =========================================================
   CONFIG — edita aquí si cambia el equipo o la rotación
   ========================================================= */
const CONFIG = {
  // Orden de la rotación (el ciclo se repite en este orden)
  people: [
    { name: 'Alejandro', color: '#D9480F' },
    { name: 'Mafe',      color: '#B7791F' },
    { name: 'Isaac',     color: '#0C8599' },
    { name: 'Bryan',     color: '#5F3DC4' },
    { name: 'Solano',    color: '#C2255C' },
    { name: 'Jorge',     color: '#2F9E44' },
    { name: 'Frank',     color: '#1971C2' },
    { name: 'Emanuel',   color: '#495057' },
  ],
  // Fecha ancla conocida: viernes 13 de noviembre de 2026 → le toca a "Mafe"
  anchor: { year: 2026, month: 11, day: 13 },
  anchorPersonIndex: 1, // 0=Alejandro, 1=Mafe, 2=Isaac, 3=Bryan, 4=Solano, 5=Jorge, 6=Frank, 7=Emanuel
  eventWeekdays: [2, 5], // 2 = martes, 5 = viernes
  upcomingCount: 6,

  // Excepciones: días sueltos que se mueven de fecha (no alteran la rotación)
  // 'AAAA-MM-DD': 'Nombre'
  overrides: {
    '2026-11-23': 'Solano',    // lunes 23 nov (en lugar del martes 24)
    '2026-11-25': 'Jorge',     // miércoles 25 nov (en lugar del viernes 27)
    '2026-11-30': 'Frank',     // lunes 30 nov (en lugar del martes 1 dic)
    '2026-12-09': 'Alejandro', // miércoles 9 dic (en lugar del martes 8 dic)
    '2026-12-15': 'Mafe',      // martes 15 dic (en lugar del viernes 11 dic)
    '2027-01-12': 'Isaac',     // martes 12 ene (su turno del 15 dic, dentro de la pausa)
  },
  // Días sin buñuelos (turno movido o cancelado)
  skipped: ['2026-11-03', '2026-11-24', '2026-11-27', '2026-12-01', '2026-12-08', '2026-12-11'],
  // Pausa (vacaciones): sin turnos desde "from" hasta el día anterior a "resumeOn".
  // La rotación continúa con la persona que le habría tocado en "resumeOn"
  // si la pausa no hubiera consumido turnos (aquí, Bryan el 15 de enero).
  pause: { from: '2026-12-16', resumeOn: '2027-01-15' },
};

/* =========================================================
   Utilidades de fecha (todo en UTC para evitar saltos de DST)
   ========================================================= */
const DAY = 86400000;
const PEOPLE = CONFIG.people;

const utc = (y, m, d) => Date.UTC(y, m - 1, d);
const ANCHOR_MS = utc(CONFIG.anchor.year, CONFIG.anchor.month, CONFIG.anchor.day);
const ANCHOR_INDEX = CONFIG.anchorPersonIndex;
const ANCHOR_SLOT = CONFIG.eventWeekdays.indexOf(new Date(ANCHOR_MS).getUTCDay());

const dowOf = (ms) => new Date(ms).getUTCDay();
const mondayOf = (ms) => ms - ((dowOf(ms) + 6) % 7) * DAY;

const parseIso = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return utc(y, m, d);
};

// Pausa: los martes/viernes dentro de la pausa no son evento ni consumen turno.
const PAUSE = CONFIG.pause
  ? { from: parseIso(CONFIG.pause.from), to: parseIso(CONFIG.pause.resumeOn) }
  : null;
const inPause = (ms) => PAUSE !== null && ms >= PAUSE.from && ms < PAUSE.to;
let PAUSED_SLOTS = 0;
if (PAUSE) {
  for (let d = PAUSE.from; d < PAUSE.to; d += DAY) {
    if (CONFIG.eventWeekdays.includes(dowOf(d))) PAUSED_SLOTS++;
  }
}

/** Índice (1, 2, 3...) del evento martes/viernes, o null si el día no es evento. */
function slotOf(ms) {
  const slot = CONFIG.eventWeekdays.indexOf(dowOf(ms));
  if (slot === -1) return null;
  const weeks = Math.round((mondayOf(ms) - mondayOf(ANCHOR_MS)) / (7 * DAY));
  const base = ANCHOR_INDEX + weeks * CONFIG.eventWeekdays.length + (slot - ANCHOR_SLOT);
  return PAUSE && ms >= PAUSE.to ? base - PAUSED_SLOTS : base;
}

const isoOf = (ms) => new Date(ms).toISOString().slice(0, 10);

const OVERRIDES = new Map(
  Object.entries(CONFIG.overrides)
    .map(([date, name]) => [date, PEOPLE.find((p) => p.name === name)])
    .filter(([, person]) => Boolean(person))
);

const SKIPPED = new Set(CONFIG.skipped);

const isSpecial = (ms) => OVERRIDES.has(isoOf(ms));

function isEvent(ms) {
  const key = isoOf(ms);
  if (SKIPPED.has(key)) return false;
  if (OVERRIDES.has(key)) return true; // los turnos movidos valen incluso dentro de la pausa
  if (inPause(ms)) return false;
  return slotOf(ms) !== null;
}

function personFor(ms) {
  const key = isoOf(ms);
  if (SKIPPED.has(key)) return null;

  const moved = OVERRIDES.get(key);
  if (moved) return moved;
  if (inPause(ms)) return null;

  const slot = slotOf(ms);
  if (slot === null) return null;
  return PEOPLE[((slot % PEOPLE.length) + PEOPLE.length) % PEOPLE.length];
}

/** Hoy, como medianoche UTC del día local. */
function todayMs() {
  const n = new Date();
  return utc(n.getFullYear(), n.getMonth() + 1, n.getDate());
}

function nextEventFrom(ms) {
  for (let i = 0; i < 400; i++) {
    const d = ms + i * DAY;
    if (isEvent(d)) return d;
  }
  return ms;
}

const fmtLong = new Intl.DateTimeFormat('es-MX', {
  weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC',
});
const fmtShort = new Intl.DateTimeFormat('es-MX', {
  weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC',
});
const fmtMonth = new Intl.DateTimeFormat('es-MX', {
  month: 'long', year: 'numeric', timeZone: 'UTC',
});

const clean = (s) => s.replace(/\.$/, '');
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/* =========================================================
   Render
   ========================================================= */
const el = (id) => document.getElementById(id);
const TODAY = todayMs();

function renderNext() {
  const next = nextEventFrom(TODAY);
  const person = personFor(next);
  const diff = Math.round((next - TODAY) / DAY);

  el('nextEyebrow').textContent = diff === 0 ? 'Hoy le toca a' : 'El próximo en traer es';
  el('nextName').textContent = person.name;
  el('hero').style.setProperty('--c', person.color);
  el('nextDate').textContent = clean(fmtLong.format(new Date(next)));

  el('nextCountdown').textContent =
    diff === 0 ? '¡es hoy!' : diff === 1 ? 'mañana' : `en ${diff} días`;

  el('nextBadge').hidden = !isSpecial(next);

  el('railCount').textContent = `${PEOPLE.length} personas`;

  // Tira de turnos, empezando por el siguiente en la rotación
  const startIndex = PEOPLE.indexOf(person);
  const rail = el('rotation');
  rail.innerHTML = '';

  for (let i = 0; i < PEOPLE.length; i++) {
    const p = PEOPLE[(startIndex + i) % PEOPLE.length];
    const turn = document.createElement('span');
    turn.className = 'turn' + (i === 0 ? ' is-next' : '');
    turn.style.setProperty('--c', p.color);
    turn.innerHTML = `<span class="dot"></span><span class="lbl">${p.name}</span>`;
    if (i === 0) turn.title = 'Siguiente turno';
    rail.appendChild(turn);

    if (i < PEOPLE.length - 1) {
      const sep = document.createElement('span');
      sep.className = 'sep';
      sep.setAttribute('aria-hidden', 'true');
      sep.textContent = '→';
      rail.appendChild(sep);
    }
  }

  const loop = document.createElement('span');
  loop.className = 'sep sep-loop';
  loop.setAttribute('aria-hidden', 'true');
  loop.textContent = '↺';
  rail.appendChild(loop);

  return next;
}

/* ---------- Calendario ---------- */
let view = (() => {
  const d = new Date(TODAY);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
})();

const DOW_LABELS = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];

function renderCalendar() {
  const first = Date.UTC(view.y, view.m, 1);
  const offset = (dowOf(first) + 6) % 7;
  const daysInMonth = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
  const cells = Math.ceil((offset + daysInMonth) / 7) * 7;

  const next = nextEventFrom(TODAY);
  const grid = el('grid');
  grid.innerHTML = '';

  DOW_LABELS.forEach((label) => {
    const h = document.createElement('div');
    h.className = 'dow';
    h.textContent = label;
    grid.appendChild(h);
  });

  for (let i = 0; i < cells; i++) {
    const ms = first - offset * DAY + i * DAY;
    const d = new Date(ms);
    const inMonth = d.getUTCMonth() === view.m;
    const person = isEvent(ms) ? personFor(ms) : null;

    const cell = document.createElement('div');
    cell.className = 'cell';
    if (!inMonth) cell.classList.add('out');
    if (person && inMonth) cell.classList.add('event');
    if (person && inMonth && isSpecial(ms)) cell.classList.add('special');
    if (ms === TODAY) cell.classList.add('today');
    if (ms === next && inMonth) cell.classList.add('next');
    if (person) cell.style.setProperty('--c', person.color);

    const label = person
      ? `${clean(fmtLong.format(d))} — trae ${person.name}` +
        (isSpecial(ms) ? ' (turno movido)' : '')
      : clean(fmtLong.format(d));
    cell.setAttribute('role', 'gridcell');
    cell.setAttribute('aria-label', label);
    if (person) cell.title = label;

    const num = document.createElement('span');
    num.className = 'dnum';
    num.textContent = d.getUTCDate();
    cell.appendChild(num);

    if (person && inMonth) {
      const chip = document.createElement('span');
      chip.className = 'chip';
      chip.style.setProperty('--c', person.color);
      chip.innerHTML =
        `<span class="ini">${person.name[0]}</span>` +
        `<span class="nm">${person.name}</span>`;
      cell.appendChild(chip);
    }

    grid.appendChild(cell);
  }

  el('monthLabel').textContent = cap(fmtMonth.format(new Date(Date.UTC(view.y, view.m, 1))));
}

/* ---------- Próximas fechas ---------- */
function renderUpcoming() {
  const box = el('upcoming');
  box.innerHTML = '';
  let ms = nextEventFrom(TODAY);

  for (let i = 0; i < CONFIG.upcomingCount; i++) {
    const person = personFor(ms);
    const row = document.createElement('div');
    row.className = 'u-row' + (i === 0 ? ' is-next' : '');
    row.innerHTML =
      `<span class="u-date">${cap(clean(fmtShort.format(new Date(ms))))}</span>` +
      `<span class="chip" style="--c:${person.color}">` +
      `<span class="nm">${person.name}</span>` +
      `<span class="ini">${person.name[0]}</span>` +
      `</span>` +
      (isSpecial(ms) ? '<span class="badge-special">turno movido</span>' : '') +
      (i === 0 ? '<span class="u-tag">siguiente</span>' : '');
    box.appendChild(row);

    ms = nextEventFrom(ms + DAY);
  }
}

/* ---------- Navegación ---------- */
el('prevBtn').addEventListener('click', () => {
  view.m--;
  if (view.m < 0) { view.m = 11; view.y--; }
  renderCalendar();
});

el('nextBtn').addEventListener('click', () => {
  view.m++;
  if (view.m > 11) { view.m = 0; view.y++; }
  renderCalendar();
});

el('todayBtn').addEventListener('click', () => {
  const d = new Date(TODAY);
  view = { y: d.getUTCFullYear(), m: d.getUTCMonth() };
  renderCalendar();
});

renderNext();
renderCalendar();
renderUpcoming();
