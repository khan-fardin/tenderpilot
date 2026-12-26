// Every price, customer count and cost here is an assumption; every total is a projection.
export const TIERS = [
  { key: "small", name: "Small", price: 3000, cost: 540, cac: 600 },
  { key: "mid", name: "Mid-size", price: 24000, cost: 4800, cac: 6000 },
  { key: "ent", name: "Enterprise", price: 70000, cost: 17500, cac: 25000 },
] as const;
export const YEARS = [[100, 5, 0], [900, 80, 10], [3000, 350, 60], [7000, 800, 180], [12000, 1500, 400]];
export const revenue = (c: number[]) => c.map((n, i) => n * TIERS[i].price);
export const total = (n: number[]) => n.reduce((a, b) => a + b, 0);
export const costToServe = (c: number[]) => c.map((n, i) => n * TIERS[i].cost);
export const paybackMonths = (i: number) => Math.round((TIERS[i].cac / ((TIERS[i].price - TIERS[i].cost) / 12)) * 10) / 10;
export const millions = (n: number) => (n === 0 ? "$0" : `$${(n / 1e6).toFixed(2)}M`);
