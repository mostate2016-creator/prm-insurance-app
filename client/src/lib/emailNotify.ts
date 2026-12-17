// Lead delivery. Primary: Web3Forms (set WEB3FORMS_KEY). Backup: FormSubmit.co.
// The Web3Forms access key is public by design — it is an alias for LEAD_EMAIL.
export const LEAD_EMAIL = "jpritchett2@farmersagent.com";
export const WEB3FORMS_KEY = "5a5c11a3-b681-459c-91ee-b2d11eec0f9f";

async function viaWeb3Forms(data: { subject: string; fields: Record<string, string> }) {
  if (!WEB3FORMS_KEY) return false;
  // FormData = "simple" request (no CORS preflight), most reliable on phones.
  const fd = new FormData();
  fd.append("access_key", WEB3FORMS_KEY);
  fd.append("subject", data.subject);
  fd.append("from_name", "prmins.com Leads");
  if (data.fields["Email"]) fd.append("replyto", data.fields["Email"]);
  for (const [k, v] of Object.entries(data.fields)) fd.append(k, v);
  const res = await fetch("https://api.web3forms.com/submit", { method: "POST", body: fd });
  const result = await res.json();
  return result.success === true || result.success === "true";
}

async function viaFormSubmit(data: { subject: string; fields: Record<string, string> }) {
  const res = await fetch(`https://formsubmit.co/ajax/${LEAD_EMAIL}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      _subject: data.subject,
      _template: "table",
      _captcha: "false",
      ...(data.fields["Email"] ? { _replyto: data.fields["Email"] } : {}),
      ...data.fields,
    }),
  });
  const result = await res.json();
  return result.success === true || result.success === "true";
}

function withTimeout<T>(p: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([p, new Promise<T>((r) => setTimeout(() => r(fallback), ms))]);
}

export async function sendEmailNotification(data: {
  subject: string;
  quoteType: string;
  fields: Record<string, string>;
}) {
  for (const send of [viaWeb3Forms, viaFormSubmit]) {
    try {
      if (await withTimeout(send(data), 15000, false)) return true;
    } catch (e) {
      console.error("[Email] send failed", e);
    }
  }
  return false;
}

/** mailto: link so a lead can still be sent from the visitor's own email app */
export function mailtoFallback(data: { subject: string; fields: Record<string, string> }) {
  const body = Object.entries(data.fields)
    .filter(([k]) => !k.startsWith("Add to"))
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");
  return `mailto:${LEAD_EMAIL}?subject=${encodeURIComponent(data.subject)}&body=${encodeURIComponent(body)}`;
}

export function formatAutoQuoteEmail(quote: {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  vehicleYear: string;
  vehicleMake: string;
  vehicleModel: string;
  vin?: string;
  dateOfBirth: string;
  licenseNumber?: string;
  currentInsurer?: string;
  coverageType: string;
  additionalNotes?: string;
}) {
  const coverageLabels: Record<string, string> = {
    liability: "Liability Only",
    standard: "Standard (Liability + Collision)",
    full: "Full Coverage (Comprehensive)",
    "not-sure": "Not Sure — Help Me Decide",
  };

  return {
    subject: `New Auto Quote: ${quote.firstName} ${quote.lastName} — ${quote.vehicleYear} ${quote.vehicleMake} ${quote.vehicleModel}`,
    quoteType: "Auto Insurance",
    fields: {
      "Quote Type": "AUTO INSURANCE",
      "Name": `${quote.firstName} ${quote.lastName}`,
      "Email": quote.email,
      "Phone": quote.phone,
      "Address": `${quote.address}, ${quote.city}, ${quote.state} ${quote.zip}`,
      "Vehicle": `${quote.vehicleYear} ${quote.vehicleMake} ${quote.vehicleModel}`,
      ...(quote.vin ? { "VIN": quote.vin } : {}),
      "Date of Birth": quote.dateOfBirth,
      ...(quote.licenseNumber ? { "License Number": quote.licenseNumber } : {}),
      ...(quote.currentInsurer ? { "Current Insurer": quote.currentInsurer } : {}),
      "Coverage Type": coverageLabels[quote.coverageType] || quote.coverageType,
      ...(quote.additionalNotes ? { "Additional Notes": quote.additionalNotes } : {}),
    },
  };
}

export function formatHomeQuoteEmail(quote: {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  propertyAddress: string;
  propertyCity: string;
  propertyState: string;
  propertyZip: string;
  propertyType: string;
  yearBuilt: string;
  squareFootage: string;
  numberOfBedrooms: string;
  numberOfBathrooms: string;
  roofType?: string;
  hasPool?: string;
  hasSecuritySystem?: string;
  currentInsurer?: string;
  estimatedHomeValue?: string;
  additionalNotes?: string;
}) {
  const propertyTypeLabels: Record<string, string> = {
    "single-family": "Single Family Home",
    townhouse: "Townhouse",
    condo: "Condo",
    duplex: "Duplex",
    manufactured: "Manufactured / Mobile Home",
  };

  const roofTypeLabels: Record<string, string> = {
    "asphalt-shingle": "Asphalt Shingle",
    metal: "Metal",
    tile: "Tile",
    "wood-shake": "Wood Shake",
    slate: "Slate",
    other: "Other",
  };

  return {
    subject: `New Home Quote: ${quote.firstName} ${quote.lastName} — ${propertyTypeLabels[quote.propertyType] || quote.propertyType} in ${quote.propertyCity}, ${quote.propertyState}`,
    quoteType: "Home Insurance",
    fields: {
      "Quote Type": "HOME INSURANCE",
      "Name": `${quote.firstName} ${quote.lastName}`,
      "Email": quote.email,
      "Phone": quote.phone,
      "Property Address": `${quote.propertyAddress}, ${quote.propertyCity}, ${quote.propertyState} ${quote.propertyZip}`,
      "Property Type": propertyTypeLabels[quote.propertyType] || quote.propertyType,
      "Year Built": quote.yearBuilt,
      "Square Footage": `${quote.squareFootage} sq ft`,
      "Bedrooms": quote.numberOfBedrooms,
      "Bathrooms": quote.numberOfBathrooms,
      ...(quote.roofType ? { "Roof Type": roofTypeLabels[quote.roofType] || quote.roofType } : {}),
      "Swimming Pool": quote.hasPool === "yes" ? "Yes" : "No",
      "Security System": quote.hasSecuritySystem === "yes" ? "Yes" : "No",
      ...(quote.estimatedHomeValue ? { "Estimated Home Value": quote.estimatedHomeValue } : {}),
      ...(quote.currentInsurer ? { "Current Insurer": quote.currentInsurer } : {}),
      ...(quote.additionalNotes ? { "Additional Notes": quote.additionalNotes } : {}),
    },
  };
}

export function formatLifeQuoteEmail(quote: {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  dateOfBirth: string;
  gender: string;
  height?: string;
  weight?: string;
  tobaccoUse: string;
  generalHealth: string;
  majorHealthConditions?: string;
  coverageAmount: string;
  policyType: string;
  currentInsurer?: string;
  beneficiary?: string;
  additionalNotes?: string;
}) {
  const policyTypeLabels: Record<string, string> = {
    term: "Term Life",
    whole: "Whole Life",
    universal: "Universal Life",
    "not-sure": "Not Sure \u2014 Help Me Decide",
  };

  const healthLabels: Record<string, string> = {
    excellent: "Excellent",
    good: "Good",
    average: "Average",
    "below-average": "Below Average",
  };

  return {
    subject: `New Life Quote: ${quote.firstName} ${quote.lastName} \u2014 ${policyTypeLabels[quote.policyType] || quote.policyType}`,
    quoteType: "Life Insurance",
    fields: {
      "Quote Type": "LIFE INSURANCE",
      "Name": `${quote.firstName} ${quote.lastName}`,
      "Email": quote.email,
      "Phone": quote.phone,
      "Address": `${quote.address}, ${quote.city}, ${quote.state} ${quote.zip}`,
      "Date of Birth": quote.dateOfBirth,
      "Gender": quote.gender,
      ...(quote.height ? { "Height": quote.height } : {}),
      ...(quote.weight ? { "Weight": `${quote.weight} lbs` } : {}),
      "Tobacco Use": quote.tobaccoUse === "yes" ? "Yes" : "No",
      "General Health": healthLabels[quote.generalHealth] || quote.generalHealth,
      ...(quote.majorHealthConditions ? { "Health Conditions": quote.majorHealthConditions } : {}),
      "Coverage Amount": quote.coverageAmount,
      "Policy Type": policyTypeLabels[quote.policyType] || quote.policyType,
      ...(quote.beneficiary ? { "Beneficiary": quote.beneficiary } : {}),
      ...(quote.currentInsurer ? { "Current Insurer": quote.currentInsurer } : {}),
      ...(quote.additionalNotes ? { "Additional Notes": quote.additionalNotes } : {}),
    },
  };
}
