import type { Course } from "@/components/organisms/lms-calendar";
import { getFromFrappe } from "./frappe.ts";

type Row = Record<string, string | number | null>;

const MODE: Record<string, string> = { Offline: "Classroom", Online: "Live online" };
const hhmm = (time: Row[string]) => String(time).replace(/:\d\d$/, ""); // "9:00:00" → "9:00"

/** One Frappe LMS "LMS Batch" row → calendar entry. Field names checked against the LMS in the icfc-15 bench. */
export function mapFrappeBatch(b: Row, enrolled: number, lmsBase: string): Course {
  const seats = Number(b.seat_count);
  return {
    id: String(b.name),
    title: String(b.title),
    service: String(b.category ?? ""),
    mode: MODE[String(b.medium)] ?? String(b.medium ?? ""),
    start: String(b.start_date),
    end: String(b.end_date),
    // ponytail: LMS Batch has no duration field, so the daily times stand in; add one if ICFC wants hours shown.
    time: b.start_time && b.end_time ? `${hhmm(b.start_time)}–${hhmm(b.end_time)}` : "",
    // Full fee only, never a funded price (pack: Prices). Free or non-SGD runs show no fee.
    feeSGD: b.paid_batch && b.currency === "SGD" ? Number(b.amount) : null,
    seats: seats > 0 ? Math.max(0, seats - enrolled) : null,
    funding: b.custom_ssg_funded ? "SSG funding available. Eligibility is shown on the course page." : "",
    image: b.meta_image ? new URL(String(b.meta_image), lmsBase).href : null,
    url: new URL(`/lms/batches/${encodeURIComponent(String(b.name))}`, lmsBase).href,
  };
}

/** Upcoming public runs from the Frappe LMS guest API, cached for an hour. Empty if the LMS can't be read. */
export async function getUpcomingCourses(): Promise<Course[]> {
  if (!process.env.CRM_API_HOST) return [];
  try {
    const batches = await getFromFrappe<(Row & { enrolled: number })[]>("upcoming_courses");
    return batches.map((b) => mapFrappeBatch(b, b.enrolled, process.env.CRM_API_HOST!));
  } catch (error) {
    // warn, not error: an unreachable LMS is expected until it's live, and console.error opens the dev overlay.
    console.warn(`LMS course feed failed: ${error instanceof Error ? error.message : error}`);
    return [];
  }
}

/** A single upcoming run by its batch id, for the course detail page. Null if not found or unreadable. */
export async function getCourse(id: string): Promise<Course | null> {
  const courses = await getUpcomingCourses();
  return courses.find((c) => c.id === id) ?? null;
}

const fmtDate = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-GB", { timeZone: "UTC", ...o });

/** "14–16 Nov 2026", "30 Nov – 02 Dec 2026", "01 Nov 2026 – 31 Jan 2027" */
export function dateRange(start: string, end: string) {
  const a = new Date(start), b = new Date(end);
  const full = (d: Date) => fmtDate(d, { day: "2-digit", month: "short", year: "numeric" });
  if (start === end) return full(a);
  if (a.getUTCFullYear() !== b.getUTCFullYear()) return `${full(a)} – ${full(b)}`;
  if (a.getUTCMonth() !== b.getUTCMonth()) return `${fmtDate(a, { day: "2-digit", month: "short" })} – ${full(b)}`;
  return `${fmtDate(a, { day: "2-digit" })}–${full(b)}`;
}
