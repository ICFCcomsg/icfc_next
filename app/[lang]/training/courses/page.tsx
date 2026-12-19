import type { Metadata } from "next";
import { TrainingCoursesPageContent } from "@/components/pages/training-courses";
import { pageMetadata } from "@/lib/i18n";

export function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  return params.then(({ lang }) =>
    pageMetadata(
      lang,
      "/training/courses",
      "Online Courses | ICFC Pte Ltd",
      "Upcoming online and classroom courses on the ICFC Digital LMS, with fees, funding and seats left.",
    ),
  );
}

export default function TrainingCoursesPage() {
  return <TrainingCoursesPageContent />;
}
