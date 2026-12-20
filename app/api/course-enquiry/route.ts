import { postToFrappe } from "../../../lib/frappe.ts";

// Same guest API as /api/contact (icfc_grants/api/website.submit_enquiry): validation, the Lead
// (with PDPA consent record) and the ICFC notification all happen in Frappe. No backend change here.
export async function POST(request: Request) {
  // Compare against the Host the browser/proxy actually targeted, not request.url's origin - behind
  // a reverse proxy (Hostinger) that can be an internal address, which rejected real submissions.
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || new URL(request.url).host;
  if (origin && new URL(origin).host !== host) {
    return Response.json({ error: "Invalid request origin." }, { status: 403 });
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }
  // Honeypot: accept silently, send nothing.
  if (body.website) return Response.json({ success: true });
  return postToFrappe(request, "submit_enquiry", body);
}
