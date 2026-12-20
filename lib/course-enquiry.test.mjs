import assert from "node:assert/strict";
import { test } from "node:test";
import { buildEnquiryPayload, CONSENT_TEXT, CONSENT_VERSION, DEFAULT_PHONE_PATTERN, PHONE_PATTERNS } from "./course-enquiry.ts";

test("phone patterns accept real-shaped numbers and reject obviously wrong ones, per country", () => {
  assert.equal(PHONE_PATTERNS["+65"].test("91234567"), true, "Singapore mobile");
  assert.equal(PHONE_PATTERNS["+65"].test("12345678"), false, "Singapore: wrong leading digit");
  assert.equal(PHONE_PATTERNS["+65"].test("9123456"), false, "Singapore: too short");
  assert.equal(PHONE_PATTERNS["+91"].test("9876543210"), true, "India mobile");
  assert.equal(PHONE_PATTERNS["+91"].test("1876543210"), false, "India: wrong leading digit");
  assert.equal(PHONE_PATTERNS["+86"].test("13812345678"), true, "China mobile");
  assert.equal(DEFAULT_PHONE_PATTERN.test("12345678901"), true, "unlisted country code falls back to generic digits check");
});

const base = {
  firstName: "Jane",
  lastName: "Tan",
  email: "jane@example.com",
  phoneCountry: "+65",
  phoneNumber: "91234567",
  courseName1: "ISO 27001 Lead Auditor",
  pdpaConsent: true,
  marketingOptIn: false,
};

test("individual enquiry maps to the existing submit_enquiry fields, nothing extra required on the backend", () => {
  const payload = buildEnquiryPayload({
    ...base,
    kind: "individual",
    nationality: "Singapore Citizen",
    ageGroup: "31-40",
    courseName2: "ISO 9001 Internal Auditor",
    message: "Looking to book for next month.",
    lang: "en",
  });
  assert.equal(payload.name, "Jane Tan");
  assert.equal(payload.email, "jane@example.com");
  assert.equal(payload.phone, "+65 91234567");
  assert.equal(payload.company, "", "individual enquiries carry no company");
  assert.equal(payload.type, "Course Enrollment – Individual");
  assert.equal(payload.subject, "ISO 27001 Lead Auditor");
  assert.equal(payload.topic, "ISO 9001 Internal Auditor", "second course listed in topic");
  assert.equal(payload.country, "Singapore Citizen", "nationality carried in country");
  assert.equal(payload.service, "", "no industry field for individuals");
  assert.equal(payload.request_type, "Course Enquiry - Individual");
  assert.equal(payload.job_title, "", "no job title for individuals");
  assert.equal(payload.no_of_employees, "", "no company size for individuals");
  assert.equal(payload.course_nationality, "Singapore Citizen", "nationality also lands on its own native field");
  assert.equal(payload.course_age_group, "31-40", "age group also lands on its own native field");
  assert.equal(payload.course_seniority_level, "", "no seniority level for individuals");
  assert.equal(payload.course_industry, "", "no industry for individuals");
  assert.match(payload.message, /Nationality: Singapore Citizen/);
  assert.match(payload.message, /Age group: 31-40/);
  assert.match(payload.message, /Looking to book for next month\.$/);
  assert.equal(payload.pdpa, "on");
  assert.equal(payload.marketing_email, false);
  assert.equal(payload.website, "");
  assert.equal(payload.consent.version, CONSENT_VERSION);
  assert.equal(payload.consent.pdpa_notice, true);
  assert.equal(payload.consent.email_text, CONSENT_TEXT);
});

test("corporate enquiry carries company, industry and seniority details without dropping any field", () => {
  const payload = buildEnquiryPayload({
    ...base,
    kind: "corporate",
    email: "jane.tan@acme.sg",
    jobFunction: "Human Resources",
    seniorityLevel: "Manager",
    industry: "Advanced Manufacturing",
    companyName: "Acme Pte Ltd",
    companySize: "51-200",
    courseName3: "WSH Awareness",
    marketingOptIn: true,
  });
  assert.equal(payload.company, "Acme Pte Ltd");
  assert.equal(payload.type, "Course Enrollment – Corporate");
  assert.equal(payload.request_type, "Course Enquiry - Corporate");
  assert.equal(payload.job_title, "Human Resources", "job function lands on Lead's native job_title");
  assert.equal(payload.no_of_employees, "51-200", "company size matches Lead's native select exactly");
  assert.equal(payload.course_seniority_level, "Manager", "seniority level lands on its own native field");
  assert.equal(payload.course_industry, "Advanced Manufacturing", "industry also lands on its own native field");
  assert.equal(payload.course_nationality, "", "no nationality for corporate");
  assert.equal(payload.course_age_group, "", "no age group for corporate");
  assert.equal(payload.service, "Advanced Manufacturing");
  assert.equal(payload.country, "", "no nationality field for corporate");
  assert.equal(payload.topic, "WSH Awareness");
  assert.match(payload.message, /Job function: Human Resources/);
  assert.match(payload.message, /Seniority level: Manager/);
  assert.match(payload.message, /Company size: 51-200/);
  assert.equal(payload.marketing_email, true);
});

test("declining PDPA consent is carried through, not silently dropped (frontend still must block submit)", () => {
  const payload = buildEnquiryPayload({ ...base, kind: "individual", pdpaConsent: false });
  assert.equal(payload.pdpa, "");
  assert.equal(payload.consent.pdpa_notice, false);
  assert.equal(payload.consent.email_text, null);
});

test("honeypot and page are forwarded as-is", () => {
  const payload = buildEnquiryPayload({ ...base, kind: "individual", website: "", page: "/training/calendar" });
  assert.equal(payload.website, "");
  assert.equal(payload.page, "/training/calendar");
});
