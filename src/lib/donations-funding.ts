type FundingArea = { id: string; reportersRegistered: number };

/** Modelled allocation only: exact whole-stipend sums, not payment attribution. */
export function allocateFunding(children: FundingArea[], total: number): Map<string, number> {
  const registered = children.reduce((sum, child) => sum + child.reportersRegistered, 0);
  const budget = Math.max(0, Math.min(Math.floor(total), registered));
  const ranks = children.map(child => {
    const ideal = registered ? budget * child.reportersRegistered / registered : 0;
    return { id: child.id, value: Math.floor(ideal), remainder: ideal % 1 };
  }).sort((a, b) => b.remainder - a.remainder || a.id.localeCompare(b.id));
  let left = budget - ranks.reduce((sum, child) => sum + child.value, 0);
  for (const child of ranks) if (left-- > 0) child.value++;
  return new Map(ranks.map(child => [child.id, child.value]));
}
