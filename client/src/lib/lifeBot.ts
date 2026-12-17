// Guided life-insurance assistant: screens Missouri residents, then books a
// call or collects fast-quote details. Runs fully in the browser (static site).

export type Answers = Record<string, string>;

export interface Option {
  label: string;
  value: string;
}

export interface Step {
  id: string;
  ask: (a: Answers) => string;
  kind: "choice" | "text" | "end";
  options?: (a: Answers) => Option[];
  placeholder?: string;
  inputType?: string;
  validate?: (v: string, a: Answers) => string | null; // returns error text
  normalize?: (v: string) => string;
  next?: (a: Answers) => string;
}

export const TZ = "America/Chicago";
export const AGENCY = "PRM Insurance";
export const PHONE = "(417) 766-1819";

// ---------- appointment slots (Central Time) ----------
const SLOT_TIMES = ["09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00"];

function chicagoParts(d: Date) {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false, weekday: "short",
  });
  const p: Record<string, string> = {};
  for (const x of f.formatToParts(d)) p[x.type] = x.value;
  return p;
}

/** UTC offset string like "-06:00" for Chicago on a given YYYY-MM-DD */
export function chicagoOffset(ymd: string) {
  const d = new Date(`${ymd}T12:00:00Z`);
  const name = new Intl.DateTimeFormat("en-US", { timeZone: TZ, timeZoneName: "shortOffset" })
    .formatToParts(d).find((x) => x.type === "timeZoneName")?.value || "GMT-6";
  const m = name.match(/GMT([+-])(\d+)/);
  const sign = m ? m[1] : "-";
  const hh = m ? m[2].padStart(2, "0") : "06";
  return `${sign}${hh}:00`;
}

export function businessDays(count = 8): Option[] {
  const out: Option[] = [];
  const now = new Date();
  const today = chicagoParts(now);
  const base = new Date(`${today.year}-${today.month}-${today.day}T12:00:00Z`);
  for (let i = 1; out.length < count && i < 30; i++) {
    const d = new Date(base.getTime() + i * 86400000);
    const dow = d.getUTCDay();
    if (dow === 0 || dow === 6) continue;
    const ymd = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
    out.push({ label, value: ymd });
  }
  return out;
}

export function fmtTime(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  const ap = h >= 12 ? "PM" : "AM";
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${ap}`;
}

export function slotOptions(): Option[] {
  return SLOT_TIMES.map((t) => ({ label: `${fmtTime(t)} CT`, value: t }));
}

export function fmtDay(ymd: string) {
  return new Date(`${ymd}T12:00:00Z`).toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric", timeZone: "UTC",
  });
}

export function apptStartEnd(a: Answers) {
  const off = chicagoOffset(a.day);
  const start = `${a.day}T${a.time}:00${off}`;
  const [h, m] = a.time.split(":").map(Number);
  const endMin = h * 60 + m + 30;
  const end = `${a.day}T${String(Math.floor(endMin / 60)).padStart(2, "0")}:${String(endMin % 60).padStart(2, "0")}:00${off}`;
  return { start, end };
}

// ---------- validators ----------
const MO_ZIP = /^6[3-5]\d{3}$/; // Missouri ZIPs run 63001–65899

function age(dob: string) {
  const m = dob.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return NaN;
  const d = new Date(Number(m[3]), Number(m[1]) - 1, Number(m[2]));
  if (d.getMonth() !== Number(m[1]) - 1) return NaN;
  const now = new Date();
  let a = now.getFullYear() - d.getFullYear();
  if (now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate())) a--;
  return a;
}

const digits = (v: string) => v.replace(/\D/g, "");

// ---------- conversation ----------
export const CONSENT_TEXT =
  `By tapping "I agree," you consent to ${AGENCY} contacting you about your request by phone call, text message, or email at the number and address you provided, including by automated means. Consent is not a condition of purchase. Msg & data rates may apply. Reply STOP to opt out of texts.`;

export const STEPS: Record<string, Step> = {
  start: {
    id: "start",
    kind: "choice",
    ask: () =>
      `Hi, I'm the ${AGENCY} life insurance assistant. I can book you a free, no-pressure call with a licensed agent, or get you a fast quote in about 2 minutes.\n\nFirst things first — do you live in Missouri?`,
    options: () => [
      { label: "Yes, I live in Missouri", value: "yes" },
      { label: "No", value: "no" },
    ],
    next: (a) => (a.start === "yes" ? "zip" : "notMo"),
  },
  notMo: {
    id: "notMo",
    kind: "end",
    ask: () =>
      `Thanks for checking with us. Right now we can only write life insurance for Missouri residents. If you move to Missouri or are shopping for someone who lives here, we'd be glad to help — call ${PHONE}.`,
  },
  zip: {
    id: "zip",
    kind: "text",
    ask: () => "Great. What's your ZIP code?",
    placeholder: "e.g. 65714",
    inputType: "text",
    normalize: (v) => digits(v).slice(0, 5),
    validate: (v) => (MO_ZIP.test(v) ? null : "That doesn't look like a Missouri ZIP code. Missouri ZIPs start with 63, 64, or 65 — please try again."),
    next: () => "goal",
  },
  goal: {
    id: "goal",
    kind: "choice",
    ask: () => "What's the main reason you're looking at life insurance?",
    options: () => [
      { label: "Protect my family's income", value: "Protect family income" },
      { label: "Pay off the mortgage / debts", value: "Mortgage / debt protection" },
      { label: "Final expenses", value: "Final expenses" },
      { label: "Retirement / cash value (IUL)", value: "Retirement / cash value (IUL)" },
      { label: "Not sure yet", value: "Not sure yet" },
    ],
    next: () => "path",
  },
  path: {
    id: "path",
    kind: "choice",
    ask: () => "How would you like to continue?",
    options: () => [
      { label: "Book a free 15-min call", value: "appointment" },
      { label: "Just send me a fast quote", value: "quote" },
    ],
    next: (a) => (a.path === "appointment" ? "meet" : "dob"),
  },

  // ----- appointment path -----
  meet: {
    id: "meet",
    kind: "choice",
    ask: () => "How would you like to meet with the agent?",
    options: () => [
      { label: "Phone call", value: "Phone call" },
      { label: "Video call", value: "Video call" },
      { label: "In person at our office", value: "In person at office" },
    ],
    next: () => "day",
  },
  day: {
    id: "day",
    kind: "choice",
    ask: () => "Pick a day that works for you:",
    options: () => businessDays(8),
    next: () => "time",
  },
  time: {
    id: "time",
    kind: "choice",
    ask: (a) => `What time on ${fmtDay(a.day)}? (Central Time)`,
    options: () => slotOptions(),
    next: () => "name",
  },

  // ----- fast-quote path -----
  dob: {
    id: "dob",
    kind: "text",
    ask: () => "What's your date of birth? (MM/DD/YYYY)",
    placeholder: "MM/DD/YYYY",
    normalize: (v) => {
      const d = digits(v);
      if (d.length === 8) return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
      return v.trim();
    },
    validate: (v) => {
      const a = age(v);
      if (isNaN(a)) return "Please enter your birth date as MM/DD/YYYY.";
      if (a < 18) return "You need to be at least 18 to apply. A parent can request a quote for you.";
      if (a > 85) return `For applicants over 85, please call us at ${PHONE} so an agent can look at options with you.`;
      return null;
    },
    next: () => "gender",
  },
  gender: {
    id: "gender",
    kind: "choice",
    ask: () => "Life insurance rates are based partly on sex at birth. Which applies to you?",
    options: () => [
      { label: "Male", value: "Male" },
      { label: "Female", value: "Female" },
    ],
    next: () => "tobacco",
  },
  tobacco: {
    id: "tobacco",
    kind: "choice",
    ask: () => "Have you used tobacco or nicotine (including vaping) in the last 12 months?",
    options: () => [
      { label: "No", value: "No" },
      { label: "Yes", value: "Yes" },
    ],
    next: () => "health",
  },
  health: {
    id: "health",
    kind: "choice",
    ask: () => "How would you describe your overall health?",
    options: () => [
      { label: "Excellent", value: "Excellent" },
      { label: "Good", value: "Good" },
      { label: "Fair", value: "Fair" },
      { label: "Some health issues", value: "Some health issues" },
    ],
    next: () => "hw",
  },
  hw: {
    id: "hw",
    kind: "text",
    ask: () => "About how tall are you and how much do you weigh? (This helps us get closer to your real rate.)",
    placeholder: `e.g. 5'10" 180 lbs`,
    validate: (v) => (v.trim().length >= 3 ? null : `Please enter height and weight, like 5'10" 180.`),
    next: () => "amount",
  },
  amount: {
    id: "amount",
    kind: "choice",
    ask: () => "How much coverage are you thinking about?",
    options: () => [
      { label: "$25,000 or less", value: "$25,000 or less" },
      { label: "$100,000", value: "$100,000" },
      { label: "$250,000", value: "$250,000" },
      { label: "$500,000", value: "$500,000" },
      { label: "$1,000,000+", value: "$1,000,000+" },
      { label: "Not sure — help me decide", value: "Not sure" },
    ],
    next: () => "ptype",
  },
  ptype: {
    id: "ptype",
    kind: "choice",
    ask: () => "Any preference on the type of policy?",
    options: () => [
      { label: "Term (10–30 years)", value: "Term" },
      { label: "Whole life (lifetime)", value: "Whole life" },
      { label: "IUL (cash value)", value: "Indexed universal life (IUL)" },
      { label: "Not sure", value: "Not sure" },
    ],
    next: () => "name",
  },

  // ----- shared contact steps -----
  name: {
    id: "name",
    kind: "text",
    ask: (a) =>
      a.path === "appointment"
        ? `Perfect — ${fmtDay(a.day)} at ${fmtTime(a.time)} CT. Who should the agent ask for? (First and last name)`
        : "Almost done. What's your first and last name?",
    placeholder: "First and last name",
    validate: (v) => (v.trim().split(/\s+/).length >= 2 ? null : "Please enter your first and last name."),
    normalize: (v) => v.trim().replace(/\s+/g, " "),
    next: () => "phone",
  },
  phone: {
    id: "phone",
    kind: "text",
    ask: (a) => `Thanks, ${a.name.split(" ")[0]}. What's the best phone number to reach you?`,
    placeholder: "(417) 555-0123",
    inputType: "tel",
    normalize: (v) => {
      let d = digits(v);
      if (d.length === 11 && d.startsWith("1")) d = d.slice(1);
      return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : v.trim();
    },
    validate: (v) => (/^\(\d{3}\) \d{3}-\d{4}$/.test(v) ? null : "Please enter a 10-digit phone number."),
    next: () => "email",
  },
  email: {
    id: "email",
    kind: "text",
    ask: (a) => (a.path === "appointment" ? "And your email, so we can send you a confirmation?" : "And your email, so we can send your quote?"),
    placeholder: "you@example.com",
    inputType: "email",
    normalize: (v) => v.trim(),
    validate: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? null : "Please enter a valid email address."),
    next: () => "consent",
  },
  consent: {
    id: "consent",
    kind: "choice",
    ask: () => CONSENT_TEXT,
    options: () => [
      { label: "I agree — submit", value: "yes" },
      { label: "Don't contact me", value: "no" },
    ],
    next: (a) => (a.consent === "yes" ? "submit" : "noConsent"),
  },
  noConsent: {
    id: "noConsent",
    kind: "end",
    ask: () => `No problem — we won't send anything. If you change your mind, you can call us anytime at ${PHONE}.`,
  },
};

export function displayAnswer(step: Step, value: string, a: Answers) {
  const opt = step.options?.(a).find((o) => o.value === value);
  return opt ? opt.label : value;
}

// ---------- calendar links ----------
export function calendarDetails(a: Answers) {
  const { start, end } = apptStartEnd(a);
  const subject = `Life insurance ${a.meet.toLowerCase()} — ${a.name}`;
  const body = [
    `${a.name} | ${a.phone} | ${a.email}`,
    `Meeting: ${a.meet}`,
    `ZIP: ${a.zip}`,
    `Goal: ${a.goal}`,
    "Booked through prmins.com life assistant",
  ].join("\n");
  return { start, end, subject, body };
}

function outlookLink(host: string, a: Answers) {
  const c = calendarDetails(a);
  const q = new URLSearchParams({
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: c.subject,
    startdt: c.start,
    enddt: c.end,
    body: c.body,
    location: a.meet,
  });
  return `https://${host}/calendar/0/deeplink/compose?${q.toString()}`;
}

export const outlookPersonalLink = (a: Answers) => outlookLink("outlook.live.com", a);
export const outlookWorkLink = (a: Answers) => outlookLink("outlook.office.com", a);

function icsDate(iso: string) {
  return new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** .ics file for the customer's own calendar */
export function customerIcs(a: Answers) {
  const { start, end } = apptStartEnd(a);
  const esc = (s: string) => s.replace(/[,;\\]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//PRM Insurance//Life Assistant//EN",
    "BEGIN:VEVENT",
    `UID:${Date.now()}@prmins.com`,
    `DTSTAMP:${icsDate(new Date().toISOString())}`,
    `DTSTART:${icsDate(start)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${esc(`Life insurance ${a.meet.toLowerCase()} with ${AGENCY}`)}`,
    `DESCRIPTION:${esc(`Your free life insurance consultation. Questions or need to reschedule? Call ${PHONE}.`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

// ---------- lead email ----------
export function leadEmail(a: Answers) {
  const common = {
    Name: a.name,
    Phone: a.phone,
    Email: a.email,
    "ZIP (Missouri)": a.zip,
    "Main goal": a.goal,
    "Contact consent": "Yes — agreed to calls/texts/email (incl. automated) via prmins.com",
    "Submitted": new Date().toLocaleString("en-US", { timeZone: TZ }) + " CT",
  };
  if (a.path === "appointment") {
    const when = `${fmtDay(a.day)} at ${fmtTime(a.time)} CT (30 min)`;
    return {
      subject: `NEW LIFE APPOINTMENT: ${a.name} — ${when}`,
      quoteType: "Life Appointment",
      fields: {
        "Lead Type": "LIFE INSURANCE — APPOINTMENT",
        "Appointment": when,
        "Meeting type": a.meet,
        ...common,
        "Add to Outlook (outlook.com)": outlookPersonalLink(a),
        "Add to Outlook (Microsoft 365)": outlookWorkLink(a),
      },
    };
  }
  return {
    subject: `NEW LIFE FAST QUOTE: ${a.name} — ${a.amount} ${a.ptype}`,
    quoteType: "Life Fast Quote",
    fields: {
      "Lead Type": "LIFE INSURANCE — FAST QUOTE",
      ...common,
      "Date of birth": a.dob,
      "Sex": a.gender,
      "Tobacco/nicotine (12 mo)": a.tobacco,
      "Health": a.health,
      "Height / weight": a.hw,
      "Coverage amount": a.amount,
      "Policy type": a.ptype,
    },
  };
}
