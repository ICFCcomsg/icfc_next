"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { usePathname } from "next/navigation";
import { Modal } from "@/components/atoms/modal";
import { SiteLink } from "@/components/atoms/site-link";
import {
  AGE_GROUPS,
  COMPANY_SIZES,
  DEFAULT_PHONE_PATTERN,
  INDUSTRIES,
  JOB_FUNCTIONS,
  NATIONALITIES,
  PHONE_COUNTRIES,
  PHONE_PATTERNS,
  SENIORITY_LEVELS,
  buildEnquiryPayload,
  type EnquiryKind,
} from "@/lib/course-enquiry";

const input =
  "mt-0 mr-0 mb-0 ml-0 text-[16px] leading-[inherit] bg-transparent h-12.5 w-full border border-[#DBDEE1] rounded-[3px] text-black ps-5 pe-5 focus:border-[#AB052D] placeholder:text-[#2B3944] bg-white transition-all duration-300";
const select =
  "mt-0 mr-0 mb-0 ml-0 text-[15px] w-full h-12.5 px-4 font-normal text-[#2B3944] bg-white border border-[#DBDEE1] rounded-[3px] focus:border-[#AB052D]";
const label = "mb-1.5 block text-[14px] font-semibold text-[#2B3944]";
const field = "mb-4";

// One enrolment enquiry per course per browser session (not a blanket lock — enquiring about a
// different course is always allowed). Keyed by course id so a second open for the SAME course
// shows a locked message instead of the form, but other courses are unaffected.
const SESSION_KEY = "icfc_course_enquiry_submitted";
function submittedCourseIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "[]");
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}
function markCourseSubmitted(courseId: string) {
  const ids = submittedCourseIds();
  if (!ids.includes(courseId)) sessionStorage.setItem(SESSION_KEY, JSON.stringify([...ids, courseId]));
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Individual/Corporate course enrolment enquiry, styled after the ICFC contact form. Modeled on the
 * reference enquiry form's field set (see lib/course-enquiry.ts for the exact mapping). */
export function CourseEnquiryForm({ courseId, courseTitle, onClose }: { courseId: string; courseTitle: string; onClose: () => void }) {
  const [kind, setKind] = useState<EnquiryKind>("individual");
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [lockedOnMount] = useState(() => submittedCourseIds().includes(courseId));
  const [done, setDone] = useState(false);
  const submitting = useRef(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const statusId = useId();
  const pathname = usePathname();

  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const text = (name: string) => String(data.get(name) ?? "").trim();

    const firstName = text("firstName");
    const lastName = text("lastName");
    const email = text("email");
    const phoneCountry = text("phoneCountry") || "+65";
    const phoneDigits = text("phoneNumber").replace(/[\s-]/g, "");
    const phonePattern = PHONE_PATTERNS[phoneCountry] || DEFAULT_PHONE_PATTERN;
    const pdpaConsent = data.get("pdpaConsent") === "on";

    let error: string | null = null;
    if (!firstName) error = "Please enter your first name.";
    else if (!lastName) error = "Please enter your last name.";
    else if (!EMAIL_RE.test(email)) error = "Please enter a valid email address.";
    else if (!phonePattern.test(phoneDigits)) error = `Please enter a valid phone number for the selected country (${phoneCountry}).`;
    else if (kind === "corporate" && !text("jobFunction")) error = "Please select a job function.";
    else if (kind === "corporate" && !text("seniorityLevel")) error = "Please select a seniority level.";
    else if (kind === "corporate" && !text("industry")) error = "Please select an industry.";
    else if (kind === "corporate" && !text("companySize")) error = "Please select a company size.";
    else if (kind === "corporate" && !text("companyName")) error = "Please enter your company name.";
    else if (!pdpaConsent) error = "Please agree to the Privacy Policy to continue.";

    if (error) {
      setStatus({ ok: false, text: error });
      return;
    }

    const payload = buildEnquiryPayload({
      kind,
      firstName,
      lastName,
      email,
      phoneCountry,
      phoneNumber: text("phoneNumber"),
      nationality: kind === "individual" ? text("nationality") : undefined,
      ageGroup: kind === "individual" ? text("ageGroup") : undefined,
      jobFunction: kind === "corporate" ? text("jobFunction") : undefined,
      seniorityLevel: kind === "corporate" ? text("seniorityLevel") : undefined,
      industry: kind === "corporate" ? text("industry") : undefined,
      companyName: kind === "corporate" ? text("companyName") : undefined,
      companySize: kind === "corporate" ? text("companySize") : undefined,
      courseName1: text("courseName1"),
      courseName2: text("courseName2"),
      courseName3: text("courseName3"),
      message: text("message"),
      pdpaConsent,
      marketingOptIn: data.get("marketingOptIn") === "on",
      page: pathname,
      website: text("website"),
    });
    submitting.current = true;
    setPending(true);
    setStatus({ ok: true, text: "Sending..." });
    try {
      const response = await fetch("/api/course-enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to submit your enrolment enquiry.");
      setStatus({ ok: true, text: "Thank you! Your enquiry has been submitted. We'll be in touch by email shortly." });
      markCourseSubmitted(courseId);
      setDone(true);
      form.reset();
      closeTimer.current = setTimeout(onClose, 1800);
    } catch (error) {
      setStatus({ ok: false, text: error instanceof Error ? error.message : "Unable to submit. Please try again." });
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <Modal
      label="Course enrolment enquiry"
      className="fixed inset-0 m-auto h-fit max-h-[90dvh] w-165 max-w-[calc(100%-2rem)] overflow-y-auto rounded-2xl border-0 p-8 max-[575px]:p-6 backdrop:bg-black/50"
      onClose={onClose}
    >
      <h2 className="mb-1 text-[26px] font-bold text-[#111]">Enrol in this course</h2>
      <p className="mb-6 text-[15px] text-[#616C74]">{courseTitle}</p>

      {lockedOnMount ? (
        <p className="text-[15px] leading-relaxed text-[#2B3944]">
          You&apos;ve already submitted an enrolment enquiry for this course. Our team will be in touch by email shortly.
          If you need to submit another enquiry for this course, please contact us at <a href="mailto:admin@icfc.com.sg" className="font-semibold text-[#AB052D] underline">admin@icfc.com.sg</a>.
        </p>
      ) : (
      <>
      <div role="tablist" aria-label="Enquiry type" className="mb-6 flex rounded-lg bg-[#F1F3F5] p-1">
        {(["individual", "corporate"] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={kind === k}
            onClick={() => setKind(k)}
            className={`flex-1 rounded-md py-2.5 text-[14px] font-semibold uppercase tracking-wide transition-colors ${
              kind === k ? "bg-[#2B3944] text-white" : "text-[#2B3944] hover:bg-white"
            }`}
          >
            {k}
          </button>
        ))}
      </div>

      <form onSubmit={submit} aria-describedby={statusId} aria-busy={pending}>
        <fieldset disabled={pending || done} className="m-0 min-w-0 border-0 p-0">
          <input type="hidden" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

          <div className="grid grid-cols-2 gap-4 max-[575px]:grid-cols-1">
            <div className={field}>
              <label className={label} htmlFor="firstName">First Name*</label>
              <input id="firstName" name="firstName" type="text" required maxLength={70} className={input} />
            </div>
            <div className={field}>
              <label className={label} htmlFor="lastName">Last Name*</label>
              <input id="lastName" name="lastName" type="text" required maxLength={70} className={input} />
            </div>
          </div>

          <div className={field}>
            <label className={label} htmlFor="email">
              {kind === "corporate" ? "Company Email Address*" : "Email*"}
            </label>
            <input id="email" name="email" type="email" required maxLength={254} className={input} />
          </div>

          <div className="grid grid-cols-[auto_1fr] gap-3">
            <div className={field}>
              <label className={label} htmlFor="phoneCountry">Country</label>
              <select id="phoneCountry" name="phoneCountry" defaultValue="+65" className={`${select} w-30`}>
                {PHONE_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>{c.label}</option>
                ))}
              </select>
            </div>
            <div className={field}>
              <label className={label} htmlFor="phoneNumber">Phone Number*</label>
              <input id="phoneNumber" name="phoneNumber" type="tel" required maxLength={20} className={input} />
            </div>
          </div>

          {kind === "individual" ? (
            <div className="grid grid-cols-2 gap-4 max-[575px]:grid-cols-1">
              <div className={field}>
                <label className={label} htmlFor="nationality">Nationality</label>
                <select id="nationality" name="nationality" defaultValue="" className={select}>
                  <option value="">— Please select —</option>
                  {NATIONALITIES.map((n) => <option key={n}>{n}</option>)}
                </select>
              </div>
              <div className={field}>
                <label className={label} htmlFor="ageGroup">Age Group</label>
                <select id="ageGroup" name="ageGroup" defaultValue="" className={select}>
                  <option value="">— Please select —</option>
                  {AGE_GROUPS.map((a) => <option key={a}>{a}</option>)}
                </select>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 max-[575px]:grid-cols-1">
                <div className={field}>
                  <label className={label} htmlFor="jobFunction">Job Function*</label>
                  <select id="jobFunction" name="jobFunction" required defaultValue="" className={select}>
                    <option value="" disabled>— Please select —</option>
                    {JOB_FUNCTIONS.map((j) => <option key={j}>{j}</option>)}
                  </select>
                </div>
                <div className={field}>
                  <label className={label} htmlFor="seniorityLevel">Seniority Level*</label>
                  <select id="seniorityLevel" name="seniorityLevel" required defaultValue="" className={select}>
                    <option value="" disabled>— Please select —</option>
                    {SENIORITY_LEVELS.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 max-[575px]:grid-cols-1">
                <div className={field}>
                  <label className={label} htmlFor="industry">Industry*</label>
                  <select id="industry" name="industry" required defaultValue="" className={select}>
                    <option value="" disabled>— Please select —</option>
                    {INDUSTRIES.map((g) => (
                      <optgroup key={g.group} label={g.group}>
                        {g.options.map((o) => <option key={o}>{o}</option>)}
                      </optgroup>
                    ))}
                  </select>
                </div>
                <div className={field}>
                  <label className={label} htmlFor="companySize">Company Size*</label>
                  <select id="companySize" name="companySize" required defaultValue="" className={select}>
                    <option value="" disabled>— Please select —</option>
                    {COMPANY_SIZES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div className={field}>
                <label className={label} htmlFor="companyName">Full Company Name*</label>
                <input id="companyName" name="companyName" type="text" required maxLength={200} className={input} />
              </div>
            </>
          )}

          <div className="grid grid-cols-3 gap-4 max-[575px]:grid-cols-1">
            <div className={field}>
              <label className={label} htmlFor="courseName1">Course Name #1*</label>
              <input id="courseName1" name="courseName1" type="text" required readOnly defaultValue={courseTitle} className={`${input} bg-[#F8F8F9]`} />
            </div>
            <div className={field}>
              <label className={label} htmlFor="courseName2">Course Name #2</label>
              <input id="courseName2" name="courseName2" type="text" maxLength={200} className={input} />
            </div>
            <div className={field}>
              <label className={label} htmlFor="courseName3">Course Name #3</label>
              <input id="courseName3" name="courseName3" type="text" maxLength={200} className={input} />
            </div>
          </div>

          <div className={field}>
            <label className={label} htmlFor="message">Message</label>
            <textarea
              id="message"
              name="message"
              rows={3}
              maxLength={5000}
              defaultValue={`I would like to learn more about ${courseTitle}`}
              className={`${input} h-auto resize-y py-3`}
            />
          </div>

          <div className="mb-4 flex items-start gap-2.5">
            <input id="pdpaConsent" name="pdpaConsent" type="checkbox" required className="mt-1 size-4 shrink-0" />
            <label htmlFor="pdpaConsent" className="text-[13px] leading-relaxed text-[#2B3944]">
              I have read and I agree to the{" "}
              <SiteLink href="/privacy-policy" target="_blank" className="font-semibold text-[#AB052D] underline">
                Privacy Policy
              </SiteLink>
              . I hereby consent to the collection, use and disclosure of my personal data in accordance with the terms of the Privacy Policy. I also consent to ICFC following up on my course enquiry and providing me with additional information.*
            </label>
          </div>
          <div className="mb-6 flex items-start gap-2.5">
            <input id="marketingOptIn" name="marketingOptIn" type="checkbox" className="mt-1 size-4 shrink-0" />
            <label htmlFor="marketingOptIn" className="text-[13px] leading-relaxed text-[#2B3944]">
              I would like to opt-in to receive marketing or promotional information. I understand that I can opt-out of receiving marketing information at any point in time.
            </label>
          </div>

          <button
            type="submit"
            className="w-full rounded-[3px] bg-[#2B3944] py-3.5 text-[16px] font-medium text-white transition-colors hover:bg-[#AB052D] disabled:opacity-60"
          >
            {pending ? "Submitting…" : done ? "Submitted" : "Get In Touch"}
          </button>
        </fieldset>
      </form>
      <p id={statusId} role="status" className={`mt-3 text-sm ${status && !status.ok ? "text-[#AB052D]" : "text-[#2B3944]"}`}>
        {status?.text}
      </p>
      </>
      )}
    </Modal>
  );
}
