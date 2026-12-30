/**
 * Official MCA State/ROC and Company Type lookup tables.
 *
 * Sources:
 * - MCA Notification S.O. 4850(E) (23 Oct 2025, effective 16 Feb 2026): ROC splits (DC, MR, ME, UW, WR)
 * - FalconEbiz CIN Guide (updated 22 Nov 2026): 36 States/UTs + legacy & ROC codes
 * - IncorpX CIN Format Guide (Oct 2026) & Bajaj Finserv CIN Guide: 12 MCA company type codes
 */

export const MCA_SOURCES = [
  "MCA Notification S.O. 4850(E) (23 Oct 2025, effective 16 Feb 2026)",
  "FalconEbiz CIN Guide (22 Nov 2026)",
  "IncorpX CIN Format Guide (Oct 2026)",
  "Bajaj Finserv CIN Guide"
];

export const MCA_STATE_CODES = Object.freeze({
  // Standard States & Union Territories (36)
  AN: { state: "Andaman and Nicobar Islands", note: null },
  AP: { state: "Andhra Pradesh", note: null },
  AR: { state: "Arunachal Pradesh", note: null },
  AS: { state: "Assam", note: null },
  BR: { state: "Bihar", note: null },
  CH: { state: "Chandigarh", note: null },
  CT: { state: "Chhattisgarh", note: null },
  DD: { state: "Daman and Diu", note: null },
  DL: { state: "Delhi", note: null },
  DN: { state: "Dadra and Nagar Haveli", note: null },
  GA: { state: "Goa", note: null },
  GJ: { state: "Gujarat", note: null },
  HP: { state: "Himachal Pradesh", note: null },
  HR: { state: "Haryana", note: null },
  JH: { state: "Jharkhand", note: null },
  JK: { state: "Jammu and Kashmir", note: null },
  KA: { state: "Karnataka", note: null },
  KL: { state: "Kerala", note: null },
  LD: { state: "Lakshadweep", note: null },
  LH: { state: "Ladakh", note: null },
  MH: { state: "Maharashtra", note: null },
  ML: { state: "Meghalaya", note: null },
  MN: { state: "Manipur", note: null },
  MP: { state: "Madhya Pradesh", note: null },
  MZ: { state: "Mizoram", note: null },
  NL: { state: "Nagaland", note: null },
  OD: { state: "Odisha", note: null },
  PB: { state: "Punjab", note: null },
  PY: { state: "Puducherry", note: null },
  RJ: { state: "Rajasthan", note: null },
  SK: { state: "Sikkim", note: null },
  TN: { state: "Tamil Nadu", note: null },
  TR: { state: "Tripura", note: null },
  TS: { state: "Telangana", note: null },
  UP: { state: "Uttar Pradesh", note: null },
  WB: { state: "West Bengal", note: null },

  // Legacy State Aliases (3)
  OR: { state: "Odisha", note: "Legacy code (replaced by OD)" },
  TG: { state: "Telangana", note: "Legacy code (replaced by TS)" },
  UR: { state: "Uttarakhand", note: "Legacy code (replaced by UT)" },

  // ROC-Specific Jurisdiction Codes (7)
  PN: { state: "Maharashtra", note: "ROC Pune" },
  TZ: { state: "Tamil Nadu", note: "ROC Coimbatore" },
  DC: { state: "Delhi", note: "ROC Delhi-II (eff. 16 Feb 2026)" },
  MR: { state: "Maharashtra", note: "ROC Mumbai-II / Navi Mumbai (eff. 16 Feb 2026)" },
  ME: { state: "Maharashtra", note: "ROC Nagpur (eff. 16 Feb 2026)" },
  UW: { state: "Uttar Pradesh", note: "ROC Uttar Pradesh-II / Noida (eff. 16 Feb 2026)" },
  WR: { state: "West Bengal", note: "ROC Kolkata-II (eff. 16 Feb 2026)" }
});

export const MCA_COMPANY_TYPES = Object.freeze({
  PTC: "Private Limited Company",
  PLC: "Public Limited Company",
  OPC: "One Person Company",
  NPL: "Not-for-Profit Company (Section 8)",
  FTC: "Foreign Company Subsidiary (Private)",
  FLC: "Financial Lease Company / Foreign Subsidiary (Public)",
  GOI: "Central Government Company",
  SGC: "State Government Company",
  GAP: "Public Company Limited by Guarantee",
  GAT: "Private Company Limited by Guarantee",
  ULL: "Public Company with Unlimited Liability",
  ULT: "Private Company with Unlimited Liability"
});