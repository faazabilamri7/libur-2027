// Halaman Libur 2027: render kalender, rencana libur panjang, dan operasi yang
// dipanggil asisten (lewat site-actions.js). Logika tanggal ada di calendar-data.js.
import { CalendarData, formatDate, monthGrid } from "./calendar-data.js";

const MONTHS = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

/** Escape text for an iCalendar TEXT value (RFC 5545). */
function icsText(value) {
  return String(value).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

/** Date-only iCalendar value: 2027-03-06 -> 20270306. */
function icsDate(iso) {
  return iso.replaceAll("-", "");
}

/**
 * The page's operations. The page's own buttons and the assistant's actions both call
 * these, so there is one set of rules.
 */
export class App {
  static page = {
    /** Everything the page knows: the 26 SKB dates and their totals. */
    getState() {
      return CalendarData.getState();
    },

    /** Long-weekend windows for a month (or all months) within a leave budget. */
    plan({ month = null, maxLeaveDays = 1, limit = 5 } = {}) {
      return CalendarData.planLongWeekend({ month, maxLeaveDays, limit });
    },

    /**
     * Check an .ics export before anything is built. Returns {ok, reason} or the plan.
     */
    checkExport({ start, end, title }) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end)) {
        return { ok: false, reason: "Tanggal harus format YYYY-MM-DD." };
      }
      const startDate = new Date(`${start}T00:00:00Z`);
      const endDate = new Date(`${end}T00:00:00Z`);
      if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
        return { ok: false, reason: "Tanggal tidak valid." };
      }
      if (!start.startsWith(`${CalendarData.YEAR}-`) || !end.startsWith(`${CalendarData.YEAR}-`)) {
        return { ok: false, reason: `Hanya tanggal tahun ${CalendarData.YEAR} yang ada di kalender ini.` };
      }
      if (end < start) {
        return { ok: false, reason: "Tanggal selesai harus sama atau setelah tanggal mulai." };
      }
      const days = Math.round((endDate - startDate) / 86400000) + 1;
      if (days > 12) {
        return { ok: false, reason: "Rentang maksimal 12 hari." };
      }
      if (String(title || "").trim().length < 1) {
        return { ok: false, reason: "Judul rencana wajib diisi." };
      }
      if (String(title).length > 80) {
        return { ok: false, reason: "Judul maksimal 80 karakter." };
      }
      const leave = [];
      const holidays = [];
      for (let i = 0; i < days; i += 1) {
        const iso = new Date(startDate.getTime() + i * 86400000).toISOString().slice(0, 10);
        const info = CalendarData.describeDate(new Date(`${iso}T00:00:00Z`));
        if (!info.free) {
          leave.push(info);
        }
        if (info.kind === "libur") {
          holidays.push(info);
        }
      }
      return { ok: true, start, end, days, leave, holidays, title: String(title).trim() };
    },

    /**
     * Build the .ics text for a date range, without downloading. Pure, so tests can read it.
     */
    buildIcs(args) {
      const check = App.page.checkExport(args);
      if (!check.ok) {
        return check;
      }
      const uid = `libur2027-${check.start}-${check.end}@libur2027.local`;
      const lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Libur 2027//ID",
        "CALSCALE:GREGORIAN",
        "BEGIN:VEVENT",
        `UID:${uid}`,
        `DTSTAMP:${icsDate(new Date().toISOString().slice(0, 10))}T000000Z`,
        `DTSTART;VALUE=DATE:${icsDate(check.start)}`,
        `DTEND;VALUE=DATE:${icsDate(new Date(new Date(`${check.end}T00:00:00Z`).getTime() + 86400000).toISOString().slice(0, 10))}`,
        `SUMMARY:${icsText(check.title)}`,
        `DESCRIPTION:${icsText(`Libur panjang ${check.days} hari, ${check.leave.length} hari cuti. Sumber: ${CalendarData.SOURCE.title}.`)}`,
        "END:VEVENT",
        "END:VCALENDAR",
        "",
      ];
      return {
        ok: true,
        filename: `libur-${check.start}-${check.end}.ics`,
        start: check.start,
        end: check.end,
        days: check.days,
        leaveDays: check.leave.length,
        leaveDates: check.leave.map((d) => d.date),
        holidays: check.holidays.map((d) => d.date),
        text: lines.join("\r\n"),
        message: `File libur-${check.start}-${check.end}.ics berisi ${check.days} hari (${check.leave.length} hari cuti).`,
      };
    },

    /**
     * Build an .ics file for a date range and download it. Irreversible: the download
     * starts and the browser's download list keeps it.
     */
    exportIcs(args) {
      const built = App.page.buildIcs(args);
      if (!built.ok) {
        return built;
      }
      if (typeof window !== "undefined" && typeof URL.createObjectURL === "function") {
        const blob = new Blob([built.text], { type: "text/calendar" });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = built.filename;
        if (typeof link.click === "function") {
          link.click();
        }
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      }
      return {
        ok: true,
        filename: built.filename,
        start: built.start,
        end: built.end,
        days: built.days,
        leaveDays: built.leaveDays,
        leaveDates: built.leaveDates,
        holidays: built.holidays,
        message: built.message,
      };
    },
  };
}

/** Draw the 12 month grids into #calendar. */
function renderCalendar() {
  const host = document.getElementById("calendar");
  if (!host) {
    return;
  }
  host.replaceChildren();
  for (let month = 1; month <= 12; month += 1) {
    const box = document.createElement("div");
    box.className = "month";
    const heading = document.createElement("h3");
    heading.textContent = `${MONTHS[month - 1]} ${CalendarData.YEAR}`;
    const grid = document.createElement("div");
    grid.className = "month-grid";
    for (const dow of ["M", "S", "S", "R", "K", "J", "S"]) {
      const cell = document.createElement("span");
      cell.className = "dow";
      cell.textContent = dow;
      grid.append(cell);
    }
    for (const day of monthGrid(month)) {
      const cell = document.createElement("span");
      cell.className = "cell";
      if (!day) {
        cell.textContent = "";
      } else {
        cell.textContent = String(Number(day.date.slice(8)));
        if (day.kind === "libur") {
          cell.className = "cell libur";
          cell.title = day.name;
        } else if (day.kind === "cuti") {
          cell.className = "cell cuti";
          cell.title = `Cuti bersama: ${day.name}`;
        } else if (day.kind === "weekend") {
          cell.className = "cell weekend";
        }
      }
      grid.append(cell);
    }
    box.append(heading, grid);
    host.append(box);
  }
  const legend = document.createElement("p");
  legend.className = "legend";
  legend.textContent = "Merah: hari libur nasional. Kuning: cuti bersama (mengurangi cuti tahunan). Biru: akhir pekan.";
  host.append(legend);
}

/** Draw the plan list from the form's current values. */
function renderPlans() {
  const list = document.getElementById("plan-list");
  const status = document.getElementById("plan-status");
  if (!list || !status) {
    return;
  }
  const maxLeaveDays = Number(document.getElementById("plan-leave").value);
  const monthValue = document.getElementById("plan-month").value;
  const month = monthValue ? Number(monthValue) : null;
  const result = App.page.plan({ month, maxLeaveDays, limit: 6 });
  list.replaceChildren();
  for (const plan of result.plans) {
    const item = document.createElement("li");
    const days = document.createElement("div");
    days.className = "days";
    days.textContent = `${plan.startLabel} – ${plan.endLabel}: ${plan.totalDays} hari`;
    const note = document.createElement("div");
    note.className = "note";
    note.textContent = plan.leaveDays === 0
      ? "Tanpa cuti."
      : `Pakai ${plan.leaveDays} hari cuti: ${plan.leaveDates.map((d) => formatDate(d.date)).join(", ")}.`;
    item.append(days, note);
    list.append(item);
  }
  status.textContent = result.totalPlans === 0
    ? "Tidak ada rentang yang cocok."
    : `${result.totalPlans} rentang ditemukan, menampilkan ${result.plans.length} terpanjang.`;
}

if (typeof document !== "undefined") {
  renderCalendar();
  renderPlans();
  const form = document.getElementById("plan-form");
  if (form) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      renderPlans();
    });
  }
  for (const id of ["plan-leave", "plan-month"]) {
    const select = document.getElementById(id);
    if (select) {
      select.addEventListener("change", renderPlans);
    }
  }
}
