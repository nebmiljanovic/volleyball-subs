import type { Sub } from "./types";

/** Build substitution chains from a list of subs.
 *  Each chain groups all players connected by substitutions.
 *  Returns chains of player IDs and a parallel version with player numbers. */
export function buildChains(subs: Sub[]) {
  // Group players into connected sets using sub pairs
  const groups: Set<string>[] = [];
  const idToNum = new Map<string, string>();

  for (const sub of subs) {
    idToNum.set(sub.playerIn.id, sub.playerIn.number);
    idToNum.set(sub.playerOut.id, sub.playerOut.number);

    const inGroup = groups.find((g) => g.has(sub.playerIn.id));
    const outGroup = groups.find((g) => g.has(sub.playerOut.id));

    if (inGroup && outGroup) {
      if (inGroup !== outGroup) {
        // Merge
        for (const id of outGroup) inGroup.add(id);
        groups.splice(groups.indexOf(outGroup), 1);
      }
    } else if (inGroup) {
      inGroup.add(sub.playerOut.id);
    } else if (outGroup) {
      outGroup.add(sub.playerIn.id);
    } else {
      groups.push(new Set([sub.playerOut.id, sub.playerIn.id]));
    }
  }

  // For each group, build the ordered chain from the subs
  return groups.map((group) => {
    const relevant = subs.filter((s) => group.has(s.playerIn.id));
    const ordered: string[] = [];
    // Find the first player who was subbed out but never subbed in within this group
    const subbedIn = new Set(relevant.map((s) => s.playerIn.id));
    const first = [...group].find((id) => !subbedIn.has(id));
    if (first) {
      ordered.push(first);
      let current = first;
      while (true) {
        const next = relevant.find((s) => s.playerOut.id === current);
        if (!next || ordered.includes(next.playerIn.id)) break;
        ordered.push(next.playerIn.id);
        current = next.playerIn.id;
      }
    }
    return {
      ids: ordered.length > 0 ? ordered : [...group],
      numbers: (ordered.length > 0 ? ordered : [...group]).map((id) => idToNum.get(id) ?? id),
    };
  });
}
