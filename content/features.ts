export const FEATURES = [
  { id: "F1", name: "Requirement extraction", where: "/app/extract", act: "Choose sample RFP A, click Extract", see: "14 requirements, 12 Mandatory and 2 Optional, each with a clause number." },
  { id: "F2", name: "Paste or upload an RFP", where: "/app/extract", act: "Click Use example text or upload a .txt file, then click Extract", see: "A new requirements table from that text." },
  { id: "F3", name: "Go/no-go score", where: "/app/score", act: "Click Calculate", see: "86, Go, and five sub-scores with reasons." },
  { id: "F4", name: "Cited draft answers", where: "/app/draft", act: "Choose clause 2.4, click Draft", see: "An answer under 120 words with evidence IDs. Clause 2.3 shows “No evidence found, needs a person”." },
  { id: "F5", name: "Readiness gate", where: "/app/readiness", act: "Click Replace expired licence", see: "The score change from 49 Blocked to 84.3." },
  { id: "F6", name: "Addendum impact", where: "/app/addendum", act: "Click Apply Addendum 1", see: "Old and new deadline, affected clauses and reset approvals." },
  { id: "F7", name: "Team collaboration and approval", where: "/app/review", act: "On one answer, choose an owner, add a comment, then click Approve", see: "The owner, the comment, status Approved and new entries at /audit." },
  { id: "F8", name: "Submission tracker and pack", where: "/app/tracker", act: "Move sample bid B, which is seeded as Ready, to Submitted, then click Download pack", see: "A timestamp and a downloaded HTML file with matrix, answers and evidence list." },
];
