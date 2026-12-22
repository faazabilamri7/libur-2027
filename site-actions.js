// Registers this website's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// Every action wraps a function on App.page, so the assistant and the page share one set
// of rules. Facts about the calendar come from calendar-data.js only.
import { App } from "./script.js";

/**
 * Describes the site's operations as actions the agents can call.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.calendarStateAction());
    actions.register(SiteActions.planLongWeekendAction());
    actions.register(SiteActions.checkLeaveRangeAction());
    actions.register(SiteActions.exportIcsAction());
  }

  /**
   * Read: the 26 SKB 2027 dates (18 hari libur nasional, 8 cuti bersama) with weekday and
   * name, plus the source.
   */
  static calendarStateAction() {
    return {
      name: "get_calendar_state",
      description: "Read the full 2027 holiday calendar on this page: every hari libur nasional and cuti bersama date with its weekday and name, the totals, and the source (SKB 3 Menteri 2027). Call it before answering any question about 2027 holiday dates, and again in each turn that needs it.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.calendarState,
    };
  }

  /** Return the calendar data, as the page shows it. */
  static calendarState() {
    return App.page.getState();
  }

  /**
   * Read: long-weekend windows within a leave budget. Computed by code from the SKB dates.
   */
  static planLongWeekendAction() {
    return {
      name: "plan_long_weekend",
      description: "Find long-weekend windows in 2027 that need at most maxLeaveDays leave days. Weekends and hari libur nasional cost 0; cuti bersama and ordinary weekdays cost 1 leave day each. Returns each window with start, end, totalDays, leaveDays, the leave dates, the holidays inside it and a day-by-day summary. Call it for any question about cuti panjang, jembatan libur, or how many days off a leave budget buys. Use numbers from the result only.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          month: {
            type: "integer",
            minimum: 1,
            maximum: 12,
            description: "Only windows that touch this month (1-12). Leave out for the whole year.",
          },
          maxLeaveDays: {
            type: "integer",
            minimum: 0,
            maximum: 6,
            description: "Most leave days the visitor will spend. Leave out for 1.",
          },
          limit: {
            type: "integer",
            minimum: 1,
            maximum: 20,
            description: "How many windows to return, longest first. Leave out for 5.",
          },
        },
      },
      execute: SiteActions.planLongWeekend,
    };
  }

  static planLongWeekend(args) {
    return App.page.plan(args);
  }

  /**
   * Read: check a date range the visitor names. How many days, which need leave, which
   * are holidays.
   */
  static checkLeaveRangeAction() {
    return {
      name: "check_leave_range",
      description: "Check a 2027 date range in this calendar: total days, which days are hari libur nasional, which are cuti bersama, and which ordinary weekdays need annual leave. Call it before telling the visitor how much leave a specific range costs, and before calling website_export_ics, in the same turn.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["start", "end"],
        properties: {
          start: {
            type: "string",
            format: "date",
            description: "First day of the range, YYYY-MM-DD, in 2027.",
          },
          end: {
            type: "string",
            format: "date",
            description: "Last day of the range, YYYY-MM-DD, in 2027, at most 12 days after start.",
          },
        },
      },
      execute: SiteActions.checkLeaveRange,
    };
  }

  static checkLeaveRange(args) {
    const check = App.page.checkExport({ start: args.start, end: args.end, title: "x" });
    if (!check.ok) {
      return check;
    }
    return {
      ok: true,
      start: check.start,
      end: check.end,
      days: check.days,
      leaveDays: check.leave.length,
      leaveDates: check.leave.map((d) => ({ date: d.date, weekday: d.weekday, kind: d.kind, name: d.name })),
      holidays: check.holidays.map((d) => ({ date: d.date, weekday: d.weekday, name: d.name })),
    };
  }

  /**
   * Irreversible: downloads an .ics file for a 2027 date range.
   */
  static exportIcsAction() {
    return {
      name: "export_ics",
      description: "Download an .ics calendar file for a 2027 date range, so the visitor can add the plan to their calendar app. Ask for the range and a short title first. In the turn you call it, first call website_check_leave_range with the same start and end and wait for its result: the browser asks the visitor to confirm, and the site refuses a range it cannot export. Returns the filename and the days it covers.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["start", "end", "title"],
        properties: {
          start: {
            type: "string",
            format: "date",
            description: "First day, YYYY-MM-DD, in 2027.",
          },
          end: {
            type: "string",
            format: "date",
            description: "Last day, YYYY-MM-DD, in 2027, at most 12 days after start.",
          },
          title: {
            type: "string",
            minLength: 1,
            maxLength: 80,
            description: "Short event title, such as Libur panjang Maret.",
          },
        },
      },
      execute: SiteActions.exportIcs,
    };
  }

  static exportIcs(args) {
    return App.page.exportIcs(args);
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
