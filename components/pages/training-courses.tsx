/* eslint-disable @next/next/no-img-element -- course images come from the Frappe LMS host, not a configured Next.js image domain */
import { notFound } from "next/navigation";
import { SiteBreadcrumb } from "@/components/molecules/site-breadcrumb";
import { SitePageTemplate } from "@/components/templates/site-page-template";
import { SiteLink } from "@/components/atoms/site-link";
import { Container } from "@/components/atoms/container";
import { getUpcomingCourses, dateRange } from "@/lib/lms";
import { getSiteFlags } from "@/lib/frappe";

/** Online courses: every upcoming public run as a card, each linking to its own detail page. Pack: "/training/courses". */
export async function TrainingCoursesPageContent() {
  if (!(await getSiteFlags()).enable_online_course) notFound();
  const courses = (await getUpcomingCourses()).sort((a, b) => a.start.localeCompare(b.start));

  return (
    <SitePageTemplate route="training/courses">
      <main>
        <SiteBreadcrumb
          title="Online courses"
          description="Upcoming runs on the ICFC Digital LMS. Pick a course to see full details and enrol."
        />
        <section className="py-20 max-[767px]:py-12">
          <Container>
            {courses.length === 0 ? (
              <p className="text-[16px] text-[#616C74]">No upcoming courses are scheduled yet. Please check back soon.</p>
            ) : (
              <div className="grid grid-cols-3 gap-6 max-[1199px]:grid-cols-2 max-[575px]:grid-cols-1">
                {courses.map((c) => (
                  <SiteLink
                    key={c.id}
                    href={`/training/courses/${encodeURIComponent(c.id)}`}
                    className="flex flex-col overflow-hidden rounded-2xl border border-[#DBDEE1] bg-white transition-colors hover:border-[#AB052D]"
                  >
                    {c.image && (
                      <img src={c.image} alt="" className="aspect-video w-full object-cover" loading="lazy" />
                    )}
                    <div className="flex flex-col p-6 grow">
                    <div className="mb-4 flex items-center justify-between gap-2">
                      <span className="rounded-full bg-[rgba(171,5,45,0.08)] px-2.5 py-1 text-[13px] font-semibold text-[#AB052D]">
                        {dateRange(c.start, c.end)}
                      </span>
                      {c.time && <span className="text-[13px] text-[#616C74]">{c.time}</span>}
                    </div>
                    <h3 className="mt-0 mb-2 text-[18px] font-semibold leading-snug text-[#2B3944]">{c.title}</h3>
                    <p className="mt-0 mb-1 text-[14px] text-[#616C74]">Mode: {c.mode}</p>
                    {c.seats != null && <p className="mt-0 mb-5 text-[14px] text-[#616C74]">{c.seats} seats left</p>}
                    <p className="mt-auto text-[15px] font-medium text-[#AB052D]">
                      {c.feeSGD != null ? `S$${c.feeSGD.toLocaleString("en-SG")}` : "View pricing"} →
                    </p>
                    </div>
                  </SiteLink>
                ))}
              </div>
            )}
          </Container>
        </section>
      </main>
    </SitePageTemplate>
  );
}
