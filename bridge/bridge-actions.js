// The actions this site shares with other agent sites, through its action bridge.
// The build names this file in bridge/agent-manifest.json. When another site's assistant
// calls this site, the bridge loads it in a hidden frame on this site's origin, which has
// no page. Only the names in the manifest's "actions.agentTools" reach a partner's agents.
//
// Every action here returns only what this public page already shows: the SKB 2027 dates
// and the long-weekend arithmetic over them. No personal data, no page state.
import { CalendarData } from "../calendar-data.js";

/**
 * Shares this site's reads with the partner sites that call its network.
 */
class BridgeActions {
  /**
   * Every site on the web. These reads return only the public page's facts (the SKB
   * 2027 holiday list and the leave arithmetic over it), so any caller may use them.
   */
  static EVERY_SITE = ["*"];

  /**
   * Register the shared reads.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.calendarStateAction());
    actions.register(BridgeActions.planLongWeekendAction());
    actions.register(BridgeActions.checkLeaveRangeAction());
  }

  static calendarStateAction() {
    return {
      name: "get_calendar_state",
      description: "Read the 2027 Indonesian holiday calendar: every hari libur nasional and cuti bersama date with weekday and name, the totals, and the source (SKB 3 Menteri 2027). Changes nothing. Call it before answering about 2027 holiday dates.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.calendarState,
    };
  }

  static async calendarState() {
    return CalendarData.getState();
  }

  static planLongWeekendAction() {
    return {
      name: "plan_long_weekend",
      description: "Find long-weekend windows in 2027 that need at most maxLeaveDays leave days. Weekends and hari libur nasional cost 0; cuti bersama and ordinary weekdays cost 1 each. Returns each window's start, end, totalDays, leaveDays, leave dates, holidays and a day-by-day summary.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          month: { type: "integer", minimum: 1, maximum: 12, description: "Only windows that touch this month (1-12). Leave out for the whole year." },
          maxLeaveDays: { type: "integer", minimum: 0, maximum: 6, description: "Most leave days the visitor will spend. Leave out for 1." },
          limit: { type: "integer", minimum: 1, maximum: 20, description: "How many windows to return, longest first. Leave out for 5." },
        },
      },
      execute: BridgeActions.planLongWeekend,
    };
  }

  static async planLongWeekend(args) {
    return CalendarData.planLongWeekend(args);
  }

  static checkLeaveRangeAction() {
    return {
      name: "check_leave_range",
      description: "Check a 2027 date range in the Indonesian holiday calendar: total days, which days are hari libur nasional, which are cuti bersama, and which ordinary weekdays need annual leave. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["start", "end"],
        properties: {
          start: { type: "string", format: "date", description: "First day, YYYY-MM-DD, in 2027." },
          end: { type: "string", format: "date", description: "Last day, YYYY-MM-DD, in 2027, at most 12 days after start." },
        },
      },
      execute: BridgeActions.checkLeaveRange,
    };
  }

  static async checkLeaveRange(args) {
    const start = new Date(`${args.start}T00:00:00Z`);
    const end = new Date(`${args.end}T00:00:00Z`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return { ok: false, reason: "Tanggal tidak valid." };
    }
    if (!args.start.startsWith(`${CalendarData.YEAR}-`) || !args.end.startsWith(`${CalendarData.YEAR}-`)) {
      return { ok: false, reason: `Hanya tanggal tahun ${CalendarData.YEAR} yang ada di kalender ini.` };
    }
    if (args.end < args.start) {
      return { ok: false, reason: "Tanggal selesai harus sama atau setelah tanggal mulai." };
    }
    const days = Math.round((end - start) / 86400000) + 1;
    if (days > 12) {
      return { ok: false, reason: "Rentang maksimal 12 hari." };
    }
    const leave = [];
    const holidays = [];
    for (let i = 0; i < days; i += 1) {
      const iso = new Date(start.getTime() + i * 86400000).toISOString().slice(0, 10);
      const info = CalendarData.describeDate(new Date(`${iso}T00:00:00Z`));
      if (!info.free) {
        leave.push({ date: info.date, weekday: info.weekday, kind: info.kind, name: info.name });
      }
      if (info.kind === "libur") {
        holidays.push({ date: info.date, weekday: info.weekday, name: info.name });
      }
    }
    return { ok: true, start: args.start, end: args.end, days, leaveDays: leave.length, leaveDates: leave, holidays };
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
