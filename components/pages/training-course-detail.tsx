/* eslint-disable @next/next/no-img-element -- course images come from the Frappe LMS host, not a configured Next.js image domain */
import { SiteBreadcrumb } from "@/components/molecules/site-breadcrumb";
import { SitePageTemplate } from "@/components/templates/site-page-template";
import { SiteLink } from "@/components/atoms/site-link";
import { EnrollButton } from "@/components/molecules/enroll-button";
import { Container } from "@/components/atoms/container";
import { dateRange } from "@/lib/lms";
import type { Course } from "@/components/organisms/lms-calendar";

const fmtTime = (iso: string, locale: string) =>
  new Date(iso + "T00:00:00").toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

const fact = "flex items-center justify-between gap-4 border-b border-[#DBDEE1] py-4 last:border-0";
const factLabel = "text-[15px] text-[#616C74]";
const factValue = "text-[15px] font-semibold text-[#2B3944]";

/** Course run detail: dates, mode, fee, seats and funding, with the enrolment CTA. Pack: "/training/courses/[batch]". */
export function TrainingCourseDetailPageContent({ course, locale = "en-SG" }: { course: Course; locale?: string }) {
  return (
    <SitePageTemplate route="training/calendar">
      <main>
        <SiteBreadcrumb
          title={course.title}
          description={`${course.mode}${course.service ? ` · ${course.service}` : ""} · ${dateRange(course.start, course.end)}`}
        />
        <section className="py-20 max-[767px]:py-12">
          <Container>
            <SiteLink href="/training/courses" className="mb-8 inline-block font-medium text-[#AB052D] hover:underline">
              ← All courses
            </SiteLink>
            {course.image && (
              <img
                src={course.image}
                alt={course.title}
                className="mb-8 aspect-21/9 w-full rounded-2xl object-cover max-[575px]:aspect-video"
                loading="eager"
              />
            )}
            <div className="grid grid-cols-[1.4fr_1fr] gap-10 max-[991px]:grid-cols-1">
              <div className="rounded-2xl border border-[#DBDEE1] bg-white p-8 max-[575px]:p-6">
                <h2 className="mt-0 mb-6 text-[22px] font-semibold text-[#2B3944]">Course run details</h2>
                <div className={fact}>
                  <span className={factLabel}>Starts</span>
                  <span className={factValue}>{fmtTime(course.start, locale)}</span>
                </div>
                <div className={fact}>
                  <span className={factLabel}>Ends</span>
                  <span className={factValue}>{fmtTime(course.end, locale)}</span>
                </div>
                {course.time && (
                  <div className={fact}>
                    <span className={factLabel}>Daily timing</span>
                    <span className={factValue}>{course.time}</span>
                  </div>
                )}
                <div className={fact}>
                  <span className={factLabel}>Mode</span>
                  <span className={factValue}>{course.mode}</span>
                </div>
                {course.service && (
                  <div className={fact}>
                    <span className={factLabel}>Area</span>
                    <span className={factValue}>{course.service}</span>
                  </div>
                )}
                {course.seats != null && (
                  <div className={fact}>
                    <span className={factLabel}>Seats left</span>
                    <span className={factValue}>{course.seats}</span>
                  </div>
                )}
                <div className={fact}>
                  <span className={factLabel}>Fee</span>
                  <span className={factValue}>{course.feeSGD != null ? `S$${course.feeSGD.toLocaleString("en-SG")}` : "Contact us for pricing"}</span>
                </div>
                {course.funding && <p className="mt-6 text-[14px] leading-relaxed text-[#616C74]">{course.funding}</p>}
              </div>

              <div className="h-fit rounded-2xl bg-[#F8F8F9] p-8 max-[575px]:p-6">
                <h2 className="mt-0 mb-3 text-[20px] font-semibold text-[#2B3944]">Ready to join?</h2>
                <p className="mt-0 mb-6 text-[15px] leading-relaxed text-[#616C74]">
                  Enrol as an individual or on behalf of your organisation. We&apos;ll confirm your seat by email.
                </p>
                <EnrollButton
                  courseId={course.id}
                  courseTitle={course.title}
                  className="block w-full rounded-lg bg-[#2B3944] py-3.5 text-center text-[16px] font-medium text-white transition-colors hover:bg-[#AB052D]"
                >
                  Enrol now
                </EnrollButton>
              </div>
            </div>
          </Container>
        </section>
      </main>
    </SitePageTemplate>
  );
}
