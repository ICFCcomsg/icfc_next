/**
 * Course enrolment enquiry: field options and the Individual/Corporate form payload,
 * sent to the existing guest endpoint `icfc_grants.api.website.submit_enquiry`
 * (see lib/frappe.ts and app/api/contact/route.ts). Company size, job title and the
 * "Course Enquiry" request type land on Lead's own native fields, not just free text —
 * see NATIVE_LEAD_FIELDS in icfc_grants/api/website/enquiry.py for the small, additive
 * backend extension this relies on.
 */

export type EnquiryKind = "individual" | "corporate";

export const PHONE_COUNTRIES = [
  { code: "+65", label: "Singapore (+65)" },
  { code: "+60", label: "Malaysia (+60)" },
  { code: "+62", label: "Indonesia (+62)" },
  { code: "+91", label: "India (+91)" },
  { code: "+86", label: "China (+86)" },
  { code: "+852", label: "Hong Kong (+852)" },
  { code: "+84", label: "Vietnam (+84)" },
  { code: "+63", label: "Philippines (+63)" },
  { code: "+66", label: "Thailand (+66)" },
] as const;

// Approximate national mobile-number shape per country code: strict enough to catch obviously wrong
// input (too short/long, wrong leading digit), lenient enough not to block real numbers. Falls back
// to a generic 7-15 digit check for any country code not listed here.
export const PHONE_PATTERNS: Record<string, RegExp> = {
  "+65": /^[3689]\d{7}$/, // Singapore: 8 digits, starts 3/6/8/9
  "+60": /^1\d{8,9}$/, // Malaysia: mobile starts with 1, 9-10 digits total
  "+62": /^8\d{8,11}$/, // Indonesia: mobile starts with 8, 9-12 digits total
  "+91": /^[6-9]\d{9}$/, // India: 10 digits, starts 6-9
  "+86": /^1\d{10}$/, // China: mobile, 11 digits starting with 1
  "+852": /^[2-9]\d{7}$/, // Hong Kong: 8 digits
  "+84": /^\d{9,10}$/, // Vietnam: 9-10 digits
  "+63": /^9\d{9}$/, // Philippines: mobile starts with 9, 10 digits total
  "+66": /^\d{9}$/, // Thailand: 9 digits
};
export const DEFAULT_PHONE_PATTERN = /^\d{7,15}$/;

export const NATIONALITIES = ["Singapore Citizen", "Singapore PR", "Foreigner"] as const;

// Exact strings match Lead's custom "course_age_group" select, so this writes straight onto that field.
export const AGE_GROUPS = ["Below 21", "21-30", "31-40", "41-50", "51-60", "Above 60"] as const;

export const JOB_FUNCTIONS = [
  "Human Resources",
  "Information Technology",
  "Finance & Accounting",
  "Sales & Marketing",
  "Operations",
  "Quality / Audit / Compliance",
  "Legal",
  "Engineering",
  "Administration",
  "Other",
] as const;

export const SENIORITY_LEVELS = [
  "Executive / Staff",
  "Senior Executive",
  "Manager",
  "Senior Manager",
  "Director",
  "C-Suite / VP and above",
] as const;

// Exact strings match Lead's native "No of Employees" select, so this writes straight onto that field.
export const COMPANY_SIZES = ["1-10", "11-50", "51-200", "201-500", "501-1000", "1000+"] as const;

// Same industry list offered on the contact form (components/organisms/contact/contact-section.tsx), grouped identically.
export const INDUSTRIES = [
  { group: "Digital & Technology", options: ["Financial Technology (FinTech)", "Cybersecurity", "Artificial Intelligence & Data Analytics", "E-Commerce & Digital Retail", "Telecommunications & Connectivity", "Government Technology (GovTech)", "Media, Gaming & Creative Tech", "Education Technology (EdTech)"] },
  { group: "Health & Life Sciences", options: ["Healthcare & MedTech", "Biomedical Sciences & Pharma"] },
  { group: "Manufacturing & Industry", options: ["Advanced Manufacturing", "Logistics & Supply Chain", "Food & Beverage / Agri-Food Tech", "Maritime & Port Services", "Aerospace & Aviation", "Chemicals & Energy"] },
  { group: "Professional & Business Services", options: ["Professional & Legal Services", "HR Technology & Workforce Solutions", "Insurance & Risk Management", "Tourism, MICE & Hospitality", "Retail & Consumer Goods", "Social Services & Non-Profit"] },
  { group: "Sustainability & Infrastructure", options: ["Green Technology & Sustainability", "Water, Utilities & Smart Infrastructure", "Construction & Real Estate"] },
] as const;

/** The PDPA consent wording recorded on submit, so what the visitor agreed to is auditable later. */
export const CONSENT_VERSION = "course-enquiry-v1";
export const CONSENT_TEXT =
  "I have read and I agree to the Privacy Policy. I hereby consent to the collection, use and disclosure of my personal data in accordance with the terms of the Privacy Policy. I also consent to ICFC following up on my course enquiry and providing me with additional information.";

export type EnquiryInput = {
  kind: EnquiryKind;
  firstName: string;
  lastName: string;
  email: string; // "Email" (individual) or "Company Email Address" (corporate)
  phoneCountry: string;
  phoneNumber: string;
  nationality?: string; // individual only
  ageGroup?: string; // individual only
  jobFunction?: string; // corporate only
  seniorityLevel?: string; // corporate only
  industry?: string; // corporate only
  companyName?: string; // corporate only
  companySize?: string; // corporate only
  courseName1: string;
  courseName2?: string;
  courseName3?: string;
  message?: string;
  pdpaConsent: boolean;
  marketingOptIn: boolean;
  page?: string;
  lang?: string;
  /** Honeypot: real visitors never fill this. */
  website?: string;
};

function detailLines(input: EnquiryInput): string[] {
  const lines: [string, string | undefined][] =
    input.kind === "corporate"
      ? [
          ["Job function", input.jobFunction],
          ["Seniority level", input.seniorityLevel],
          ["Company size", input.companySize],
        ]
      : [
          ["Nationality", input.nationality],
          ["Age group", input.ageGroup],
        ];
  return lines.filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`);
}

/** Maps the Individual/Corporate form to submit_enquiry's fields. job_title, no_of_employees,
 * request_type, course_seniority_level, course_industry, course_nationality and course_age_group
 * land on Lead's own native fields (see icfc_grants/api/website/enquiry.py's NATIVE_LEAD_FIELDS) -
 * nothing the visitor submits is left only inside the free-text message. */
export function buildEnquiryPayload(input: EnquiryInput) {
  const name = `${input.firstName} ${input.lastName}`.trim();
  const phone = `${input.phoneCountry} ${input.phoneNumber}`.trim();
  const extraCourses = [input.courseName2, input.courseName3].filter(Boolean).join(" · ");
  const details = detailLines(input);
  const message = [...details, details.length ? "" : null, (input.message || "").trim()].filter((l) => l !== null).join("\n").trim();

  return {
    name,
    email: input.email.trim(),
    phone,
    company: input.kind === "corporate" ? (input.companyName || "").trim() : "",
    type: input.kind === "corporate" ? "Course Enrollment – Corporate" : "Course Enrollment – Individual",
    request_type: input.kind === "corporate" ? "Course Enquiry - Corporate" : "Course Enquiry - Individual",
    job_title: input.kind === "corporate" ? input.jobFunction || "" : "",
    no_of_employees: input.kind === "corporate" ? input.companySize || "" : "",
    course_seniority_level: input.kind === "corporate" ? input.seniorityLevel || "" : "",
    course_industry: input.kind === "corporate" ? input.industry || "" : "",
    course_nationality: input.kind === "individual" ? input.nationality || "" : "",
    course_age_group: input.kind === "individual" ? input.ageGroup || "" : "",
    subject: input.courseName1,
    topic: extraCourses,
    service: input.kind === "corporate" ? input.industry || "" : "",
    country: input.kind === "individual" ? input.nationality || "" : "",
    page: input.page || "",
    message,
    consent: {
      at: new Date().toISOString(),
      version: CONSENT_VERSION,
      lang: input.lang || "en",
      pdpa_notice: input.pdpaConsent,
      email_text: input.pdpaConsent ? CONSENT_TEXT : null,
      phone_text: null,
    },
    marketing_email: input.marketingOptIn === true,
    marketing_phone: false,
    pdpa: input.pdpaConsent ? "on" : "",
    website: input.website || "",
  };
}
