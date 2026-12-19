"use client";

import { useState, type ReactNode } from "react";
import { CourseEnquiryForm } from "@/components/molecules/course-enquiry-form";

/** Opens the in-site enrolment enquiry (Individual/Corporate) instead of linking out to the LMS. */
export function EnrollButton({ courseId, courseTitle, className, children }: { courseId: string; courseTitle: string; className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {children}
      </button>
      {open && <CourseEnquiryForm courseId={courseId} courseTitle={courseTitle} onClose={() => setOpen(false)} />}
    </>
  );
}
