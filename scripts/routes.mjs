export const ROUTES = {
  "/": "Find every requirement", "/app": "Dashboard", "/app/extract": "Extract requirements", "/app/score": "Go/no-go score", "/app/draft": "Draft answers", "/app/readiness": "Readiness gate",
  "/app/addendum": "Addendum impact", "/app/review": "Review and approve", "/app/tracker": "Submission tracker", "/features": "Features", "/demo-user": "Bid manager demo", "/demo-admin": "Admin demo", "/admin": "Admin",
  "/data": "Data", "/security": "Security", "/architecture": "Architecture", "/presentation": "Presentation", "/pitchdeck": "Pitch deck", "/audit": "Audit", "/launch": "Launch plan",
};
export const BASE = (process.argv[2] ?? process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
