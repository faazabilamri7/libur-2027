// Kalender libur nasional + cuti bersama Indonesia 2027, dari SKB 3 Menteri
// No. 1205 Tahun 2026 (Menag), No. 3 Tahun 2026 (Menaker), No. 2 Tahun 2026 (PANRB),
// ditetapkan 15 September 2026. Sumber: setneg.go.id + kemenag.go.id.
// Modul murni: tanpa DOM, dipakai halaman, site-actions.js, dan bridge/bridge-actions.js.

export const SOURCE = {
  title: "SKB 3 Menteri tentang Hari Libur Nasional dan Cuti Bersama Tahun 2027",
  numbers: "No. 1205 Tahun 2026 (Menag), No. 3 Tahun 2026 (Menaker), No. 2 Tahun 2026 (PANRB)",
  signed: "2026-09-15",
  url: "https://setneg.go.id/baca/index/inilah_skb_3_menteri_libur_nasional_dan_cuti_bersama_2027",
  pdf: "https://www.kemenkopmk.go.id/sites/default/files/pengumuman/2026-09/SKB%20Libur%20Nasional%20dan%20Cuti%20Bersama%20Tahun%202027.pdf",
  fetched: "2026-12-22",
  note: "18 hari libur nasional dan 8 hari cuti bersama. Cuti bersama mengurangi hak cuti tahunan pegawai (pasal cuti bersama di SKB).",
};

// kind: "libur" = hari libur nasional (tanggal merah, gratis); "cuti" = cuti bersama
// (tetap dihitung sebagai hari cuti yang diambil).
export const DAYS = [
  { date: "2027-01-01", kind: "libur", name: "Tahun Baru 2027 Masehi" },
  { date: "2027-01-05", kind: "libur", name: "Isra Mikraj Nabi Muhammad SAW 1448 H" },
  { date: "2027-02-05", kind: "cuti", name: "Tahun Baru Imlek 2578 Kongzili" },
  { date: "2027-02-06", kind: "libur", name: "Tahun Baru Imlek 2578 Kongzili" },
  { date: "2027-03-08", kind: "libur", name: "Hari Suci Nyepi (Tahun Baru Saka 1949)" },
  { date: "2027-03-09", kind: "cuti", name: "Idulfitri 1448 H" },
  { date: "2027-03-10", kind: "libur", name: "Idulfitri 1448 H" },
  { date: "2027-03-11", kind: "libur", name: "Idulfitri 1448 H" },
  { date: "2027-03-12", kind: "cuti", name: "Idulfitri 1448 H" },
  { date: "2027-03-15", kind: "cuti", name: "Idulfitri 1448 H" },
  { date: "2027-03-25", kind: "cuti", name: "Wafat Yesus Kristus" },
  { date: "2027-03-26", kind: "libur", name: "Wafat Yesus Kristus" },
  { date: "2027-03-28", kind: "libur", name: "Kebangkitan Yesus Kristus (Paskah)" },
  { date: "2027-05-01", kind: "libur", name: "Hari Buruh Internasional" },
  { date: "2027-05-06", kind: "libur", name: "Kenaikan Yesus Kristus" },
  { date: "2027-05-17", kind: "libur", name: "Iduladha 1448 H" },
  { date: "2027-05-18", kind: "cuti", name: "Iduladha 1448 H" },
  { date: "2027-05-19", kind: "cuti", name: "Hari Raya Waisak 2571 BE" },
  { date: "2027-05-20", kind: "libur", name: "Hari Raya Waisak 2571 BE" },
  { date: "2027-06-01", kind: "libur", name: "Hari Lahir Pancasila" },
  { date: "2027-06-06", kind: "libur", name: "1 Muharam Tahun Baru Islam 1449 H" },
  { date: "2027-08-15", kind: "libur", name: "Maulid Nabi Muhammad SAW" },
  { date: "2027-08-17", kind: "libur", name: "Proklamasi Kemerdekaan RI" },
  { date: "2027-12-24", kind: "cuti", name: "Kelahiran Yesus Kristus (Natal)" },
  { date: "2027-12-25", kind: "libur", name: "Kelahiran Yesus Kristus (Natal)" },
  { date: "2027-12-26", kind: "libur", name: "Isra Mikraj Nabi Muhammad SAW 1449 H" },
];

export const YEAR = 2027;
const DAY_NAMES = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

/** "2027-03-09" -> Date in UTC, so no timezone shifts the weekday. */
function toDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** "2027-03-09" -> "Selasa, 9 Maret 2027" */
export function formatDate(iso) {
  const date = toDate(iso);
  return `${DAY_NAMES[date.getUTCDay()]}, ${date.getUTCDate()} ${MONTH_NAMES[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

export function weekday(iso) {
  return DAY_NAMES[toDate(iso).getUTCDay()];
}

function iso(date) {
  return date.toISOString().slice(0, 10);
}

function addDays(date, n) {
  return new Date(date.getTime() + n * 86400000);
}

/** Map of iso date -> {kind, name} for the 26 SKB dates. */
const BY_DATE = new Map(DAYS.map((day) => [day.date, day]));

/** True for Saturday or Sunday. */
function isWeekend(date) {
  const d = date.getUTCDay();
  return d === 0 || d === 6;
}

/**
 * A date is free (no leave needed) when it is a weekend or a hari libur nasional.
 * Cuti bersama is NOT free: the SKB says it reduces annual leave.
 */
function isFree(date) {
  if (isWeekend(date)) {
    return true;
  }
  const entry = BY_DATE.get(iso(date));
  return Boolean(entry && entry.kind === "libur");
}

/** What the visitor needs to know about one date. */
export function describeDate(date) {
  const key = iso(date);
  const entry = BY_DATE.get(key);
  if (entry) {
    return { date: key, weekday: weekday(key), kind: entry.kind, name: entry.name, free: entry.kind === "libur" };
  }
  if (isWeekend(date)) {
    return { date: key, weekday: weekday(key), kind: "weekend", name: "Akhir pekan", free: true };
  }
  return { date: key, weekday: weekday(key), kind: "hari kerja", name: "Hari kerja", free: false };
}

/**
 * The site's data, for the assistant's read action and the bridge.
 * Returns every SKB date plus the totals, so the agent never has to remember a date.
 */
export function getState() {
  const byMonth = {};
  for (const day of DAYS) {
    const month = Number(day.date.slice(5, 7));
    (byMonth[month] ||= []).push({
      date: day.date,
      weekday: weekday(day.date),
      kind: day.kind,
      name: day.name,
    });
  }
  return {
    year: YEAR,
    source: SOURCE,
    totals: {
      hariLiburNasional: DAYS.filter((d) => d.kind === "libur").length,
      cutiBersama: DAYS.filter((d) => d.kind === "cuti").length,
    },
    days: DAYS.map((d) => ({ date: d.date, weekday: weekday(d.date), kind: d.kind, name: d.name })),
    byMonth,
  };
}

/**
 * Long-weekend plans: consecutive days off built from a hari libur nasional plus at
 * most maxLeaveDays leave days (cuti bersama or ordinary annual leave).
 * Deterministic: code picks the windows, the model only explains them.
 *
 * A window is maximal: adding the next day would cost another leave day (over budget)
 * or pass 12 days. Weekends and hari libur nasional cost 0; every other day costs 1.
 */
export function planLongWeekend({ month = null, maxLeaveDays = 1, limit = 5 } = {}) {
  const maxLeave = Math.min(Math.max(Math.trunc(maxLeaveDays), 0), 6);
  const cap = 12;
  const windows = new Map();
  for (let start = toDate(`${YEAR}-01-01`); iso(start) <= `${YEAR}-12-31`; start = addDays(start, 1)) {
    // Maximal backward too: a free day just before would make this a longer window.
    if (iso(start) > `${YEAR}-01-01` && isFree(addDays(start, -1))) {
      continue;
    }
    let cost = 0;
    let end = start;
    for (let length = 1; length <= cap; length += 1) {
      const day = addDays(start, length - 1);
      if (!isFree(day)) {
        cost += 1;
      }
      if (cost > maxLeave) {
        break;
      }
      end = day;
    }
    // Only windows that contain a hari libur nasional are worth a leave day.
    const days = [];
    let hasHoliday = false;
    for (let day = start; day <= end; day = addDays(day, 1)) {
      const info = describeDate(day);
      if (info.kind === "libur") {
        hasHoliday = true;
      }
      days.push(info);
    }
    if (!hasHoliday || days.length < 3) {
      continue;
    }
    // Maximal: the next day would break the budget or the cap.
    const next = addDays(end, 1);
    if (iso(next) <= `${YEAR}-12-31`) {
      const extraCost = isFree(next) ? 0 : 1;
      const lengthNow = days.length;
      if (extraCost === 0 && lengthNow < cap) {
        continue; // could extend for free, so this is not the full window
      }
    }
    const key = `${iso(start)}|${iso(end)}`;
    if (!windows.has(key)) {
      const leaveDays = days.filter((d) => !d.free);
      windows.set(key, {
        start: iso(start),
        end: iso(end),
        startLabel: formatDate(iso(start)),
        endLabel: formatDate(iso(end)),
        totalDays: days.length,
        leaveDays: leaveDays.length,
        leaveDates: leaveDays.map((d) => ({ date: d.date, weekday: d.weekday, kind: d.kind, name: d.name })),
        holidays: days
          .filter((d) => d.kind === "libur")
          .map((d) => ({ date: d.date, weekday: d.weekday, name: d.name })),
        summary: days.map((d) => `${d.date} ${d.weekday} ${d.kind === "libur" ? d.name : d.kind === "cuti" ? `cuti bersama ${d.name}` : d.kind}`),
      });
    }
  }
  let plans = [...windows.values()];
  if (month) {
    const prefix = `${YEAR}-${String(month).padStart(2, "0")}`;
    plans = plans.filter((plan) => plan.summary.some((line) => line.startsWith(prefix)));
  }
  plans.sort((a, b) => b.totalDays - a.totalDays || a.leaveDays - b.leaveDays || a.start.localeCompare(b.start));
  return {
    year: YEAR,
    maxLeaveDays: maxLeave,
    month: month || null,
    totalPlans: plans.length,
    plans: plans.slice(0, limit),
  };
}

/** The page's own rendering uses this; the actions do not. */
export function monthGrid(month) {
  const first = new Date(Date.UTC(YEAR, month - 1, 1));
  const daysInMonth = new Date(Date.UTC(YEAR, month, 0)).getUTCDate();
  const cells = [];
  for (let i = 0; i < first.getUTCDay(); i += 1) {
    cells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push(describeDate(new Date(Date.UTC(YEAR, month - 1, d))));
  }
  return cells;
}

export const CalendarData = { SOURCE, DAYS, YEAR, getState, planLongWeekend, formatDate, weekday, describeDate, monthGrid };
