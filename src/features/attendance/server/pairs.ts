export type PunchLike = {
  type: "IN" | "OUT";
  punchedAt: Date;
};

export type PunchPair = {
  inAt: Date;
  outAt: Date | null;
};

export function pairPunches(punches: PunchLike[]): PunchPair[] {
  const ordered = [...punches].sort(
    (a, b) => a.punchedAt.getTime() - b.punchedAt.getTime(),
  );
  const pairs: PunchPair[] = [];
  let open: Date | null = null;

  for (const punch of ordered) {
    if (punch.type === "IN") {
      if (open) {
        pairs.push({ inAt: open, outAt: null });
      }
      open = punch.punchedAt;
      continue;
    }
    if (open) {
      pairs.push({ inAt: open, outAt: punch.punchedAt });
      open = null;
    }
  }
  if (open) {
    pairs.push({ inAt: open, outAt: null });
  }
  return pairs;
}

export function nextPunchType(punches: PunchLike[]): "IN" | "OUT" {
  const last = [...punches].sort(
    (a, b) => a.punchedAt.getTime() - b.punchedAt.getTime(),
  ).at(-1);
  return last?.type === "IN" ? "OUT" : "IN";
}

export function workedMs(pairs: PunchPair[], now = new Date()): number {
  return pairs.reduce((sum, pair) => {
    const end = pair.outAt ?? now;
    return sum + Math.max(0, end.getTime() - pair.inAt.getTime());
  }, 0);
}

export function firstIn(pairs: PunchPair[]): Date | null {
  return pairs[0]?.inAt ?? null;
}

export function lastOut(pairs: PunchPair[]): Date | null {
  const completed = [...pairs].reverse().find((pair) => pair.outAt);
  return completed?.outAt ?? null;
}
