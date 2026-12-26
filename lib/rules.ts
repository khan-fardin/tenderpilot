export type Rule = { id: string; title: string; text: string; blocks: boolean };

export const RULES: Rule[] = [
  { id: "R1", title: "Obligation words", text: "“must”, “shall” and “required” mean Mandatory. “should”, “may” and “preferred” mean Optional.", blocks: false },
  { id: "R2", title: "Mandatory documents", text: "Any missing or expired mandatory document blocks submission.", blocks: true },
  { id: "R3", title: "Late bids", text: "A bid after the deadline is late. Submission locks and is never backdated.", blocks: true },
  { id: "R4", title: "Tender security validity", text: "Tender security must stay valid for the bid validity period plus the extra days in the RFP.", blocks: true },
  { id: "R5", title: "Addenda override", text: "The latest addendum overrides the earlier clause. Both versions are kept and affected approvals are reset.", blocks: false },
  { id: "R6", title: "Separate envelopes", text: "When the RFP asks for separate envelopes, a price in the technical offer is an error.", blocks: true },
  { id: "R7", title: "QCBS scoring", text: "Financial score = 100 × lowest price ÷ our price. Combined = technical × technical weight + financial × financial weight.", blocks: false },
  { id: "R8", title: "Evidence for every claim", text: "Every factual claim in an answer needs an evidence ID. No evidence means no claim.", blocks: true },
  { id: "R9", title: "Buyer’s document first", text: "The buyer’s document always takes priority over TenderPilot’s general rules.", blocks: false },
];

export const REQUEST_LIMITS = { chars: 20_000, localChars: 200 * 1024, clauses: 200, words: 120, fileBytes: 200 * 1024 };
export const REVIEW_THRESHOLD = 0.7;

export const PROFILES: Record<string, { name: string; points: string[] }> = {
  Bangladesh: { name: "Bangladesh", points: ["Public Procurement Act 2006", "Current Public Procurement Rules", "e-GP portal"] },
  "United States": { name: "United States", points: ["Federal Acquisition Regulation (FAR)", "SAM.gov registration", "Section L instructions and Section M evaluation"] },
  "European Union": { name: "European Union", points: ["Public procurement directives", "TED notices", "ESPD self-declaration"] },
};
