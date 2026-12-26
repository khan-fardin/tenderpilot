export const POST = `One expired trade licence can lose a tender that took 40 hours to write.

We built TenderPilot for the small teams who answer government tenders and donor calls with Word, Excel, email and WhatsApp.

It reads the RFP and lists every mandatory clause. It drafts answers only from your own evidence and shows the record behind each sentence. If there is no evidence, it says so and asks a person. Before you submit, it blocks a bid that has an expired document.

People still approve every answer and submit every bid.

We are starting in Dhaka and looking for software firms to run a 14-day pilot on one live bid. Try the demo with sample data, then tell us which tender you want to test.`;

export const EMAIL_SUBJECT = "A 14-day pilot on your next tender";
export const EMAIL = `Hello [name],

Your team answers public tenders, so you know how one missed clause or expired certificate can end a bid.

TenderPilot reads the RFP, lists each mandatory requirement and drafts answers from your own documents. It names the evidence behind every claim and warns you before submission if something is missing.

We are offering a 14-day pilot on one live bid. We will set it up with you and measure two things: gaps found and hours used.

The demo runs on sample data and needs no account. Would 20 minutes on Tuesday or Wednesday suit you?

Regards,
[your name]`;

export const PLAN = [
  { target: 20, channel: "Direct outreach to Dhaka software firms", owner: "Founder", weekly: "5 a week, weeks 1 to 4", measure: "Demos booked, pilots started, contracts signed" },
  { target: 30, channel: "Trade association workshops", owner: "Partnerships lead", weekly: "5 a week, weeks 3 to 8", measure: "Attendees, pilots started, contracts signed" },
  { target: 25, channel: "Bid consultant partners", owner: "Partnerships lead", weekly: "5 a week, weeks 5 to 9", measure: "Active consultants, customers each one brings" },
  { target: 15, channel: "Free compliance checks", owner: "Bid specialist", weekly: "3 a week, weeks 4 to 8", measure: "Checks done, gaps found, share that convert" },
  { target: 10, channel: "Referrals", owner: "Customer success", weekly: "2 a week, weeks 8 to 12", measure: "Introductions, contracts signed" },
];
export const PILOT = [
  ["Gaps found", "At least 1 mandatory gap found before submission"],
  ["Hours used", "16 staff hours or fewer on the pilot bid"],
  ["Paid conversion", "3 in 10 pilots become paying customers"],
];
export const CALENDAR: [string, string[]][] = [
  ["Week 1: prepare", ["List 60 Dhaka software firms that bid for public work", "Check the demo on a slow connection", "Recruit 2 bid managers to review the wording", "Fix the wording they found unclear", "Publish the launch post", "Email the first 15 firms", "Review replies and update the email"]],
  ["Week 2: first pilots", ["Run 3 demos", "Email 15 more firms", "Start pilot 1 on a live bid", "Offer 5 free compliance checks", "Run 3 demos", "Start pilot 2", "Write down every missed clause"]],
  ["Week 3: workshops", ["Agree a workshop date with a trade association", "Email 15 more firms", "Do 3 free compliance checks", "Hold the first workshop", "Follow up with every attendee", "Start pilots 3 and 4", "Review pilot 1 hours and gaps"]],
  ["Week 4: partners", ["Meet 5 bid consultants", "Email the last 15 firms", "Do 3 free compliance checks", "Sign the first consultant partner", "Review pilot 2 hours and gaps", "Ask pilot users for introductions", "Offer paid plans to finished pilots"]],
  ["Days 29 and 30: decide", ["Compare results with the pilot targets", "Choose the two best channels for month 2"]],
];
