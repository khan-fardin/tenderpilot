export type Lang = "en" | "bn";
const D = {
  dashboard: ["Dashboard", "ড্যাশবোর্ড"], extract: ["Extract", "শর্ত বের করুন"], score: ["Go/no-go", "অংশ নেব কি না"], draft: ["Draft answers", "খসড়া উত্তর"],
  review: ["Review", "পর্যালোচনা"], readiness: ["Readiness", "প্রস্তুতি"], addendum: ["Addendum", "সংশোধনী"], tracker: ["Tracker", "জমার অবস্থা"],
  audit: ["Audit", "নিরীক্ষা"], admin: ["Admin", "অ্যাডমিন"], features: ["Features", "সুবিধাসমূহ"], data: ["Data", "তথ্য"], security: ["Security", "নিরাপত্তা"],
  architecture: ["Architecture", "কাঠামো"], presentation: ["Presentation", "উপস্থাপনা"], pitchdeck: ["Pitch deck", "পিচ ডেক"], launch: ["Launch", "উদ্বোধন"],
  workspace: ["Workspace", "কাজের জায়গা"], control: ["Control", "নিয়ন্ত্রণ"], about: ["About", "পরিচিতি"], menu: ["Menu", "মেনু"], close: ["Close", "বন্ধ করুন"],
  yourBids: ["Your bids", "আপনার বিডসমূহ"], attention: ["Needs attention", "যা এখনই দেখা দরকার"], recent: ["Recent activity", "সাম্প্রতিক কাজ"], hello: ["Good day", "শুভেচ্ছা"],
  bExtract: ["Extract", "শর্ত বের করুন"], bCalculate: ["Calculate", "হিসাব করুন"], bDraft: ["Draft", "খসড়া লিখুন"], bApprove: ["Approve", "অনুমোদন করুন"],
  bReplace: ["Replace expired licence", "মেয়াদোত্তীর্ণ লাইসেন্স বদলান"], bAddendum: ["Apply Addendum 1", "সংশোধনী ১ প্রয়োগ করুন"], bPack: ["Download pack", "প্যাক ডাউনলোড করুন"],
  bManager: ["Try as bid manager", "বিড ম্যানেজার হিসেবে দেখুন"], bAdmin: ["Try as admin", "অ্যাডমিন হিসেবে দেখুন"], bReset: ["Reset demo", "ডেমো রিসেট করুন"],
} as const;
export type Key = keyof typeof D;
export const translate = (k: Key, l: Lang) => D[k][l === "bn" ? 1 : 0];
