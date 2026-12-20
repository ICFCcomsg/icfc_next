import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TrainingCourseDetailPageContent } from "@/components/pages/training-course-detail";
import { pageMetadata } from "@/lib/i18n";
import { getCourse } from "@/lib/lms";
import { getSiteFlags } from "@/lib/frappe";

type Props = { params: Promise<{ lang: string; batch: string }> };

// Course runs change on the LMS day to day, so this isn't statically known at build time.
export const dynamicParams = true;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, batch } = await params;
  const course = await getCourse(decodeURIComponent(batch));
  return pageMetadata(lang, `/training/courses/${batch}`, course ? `${course.title} | ICFC Pte Ltd` : undefined, course?.funding);
}

export default async function TrainingCourseDetailPage({ params }: Props) {
  const { batch } = await params;
  if (!(await getSiteFlags()).enable_online_course) notFound();
  const course = await getCourse(decodeURIComponent(batch));
  if (!course) notFound();
  return <TrainingCourseDetailPageContent course={course} />;
}
