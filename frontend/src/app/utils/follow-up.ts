import type { QuestionRecord } from './progress';

/**
 * A follow-up exam's questions, in the order they were chosen. First a new question for each one missed, on the
 * lesson part that teaches it (its `teach` link): the same kind (PBQ or multiple choice) if that part has one free,
 * else the other kind, and only when the part has nothing free, its objective. Then more on those parts, one per miss
 * in turn, then more on their objectives, until there are `size`. At most `maxPbqs` PBQs; a missed PBQ past that gets
 * multiple choice on its part. A question in `avoid` (the attempt's own) is never chosen. Among the rest, one never
 * answered comes first, then one answered longest ago, and one whose last answer was wrong only when nothing else is
 * left, so the follow-up asks what you have not just seen.
 */
export function followUpQuestions<Q extends { id: string; objective: string; teach?: string }>(
  missed: readonly Q[],
  pool: readonly Q[],
  records: Record<string, QuestionRecord>,
  isPbq: (q: Q) => boolean,
  avoid: ReadonlySet<string>,
  size: number,
  maxPbqs: number,
): Q[] {
  const byPart = new Map<string, Q[]>(), byObjective = new Map<string, Q[]>();
  const add = (map: Map<string, Q[]>, key: string, q: Q) => { const list = map.get(key); if (list) list.push(q); else map.set(key, [q]); };
  for (const q of pool) {
    if (q.teach) add(byPart, q.teach, q);
    add(byObjective, q.objective, q);
  }
  const wrongBefore = (q: Q) => (records[q.id]?.last === false ? 1 : 0);
  const answeredAt = (q: Q) => records[q.id]?.at ?? -1;
  const picked: Q[] = [];
  const used = new Set(avoid);
  let pbqs = 0;
  /** Takes the best free question of the list, the miss's own kind first; false when there is none. */
  const take = (list: readonly Q[] | undefined, miss: Q): boolean => {
    if (!list || picked.length >= size) return false;
    for (const pbq of isPbq(miss) ? [true, false] : [false, true]) {
      if (pbq && pbqs >= maxPbqs) continue;
      const q = list.filter(o => !used.has(o.id) && isPbq(o) === pbq)
        .sort((a, b) => wrongBefore(a) - wrongBefore(b) || answeredAt(a) - answeredAt(b))[0];
      if (!q) continue;
      picked.push(q);
      used.add(q.id);
      if (pbq) pbqs++;
      return true;
    }
    return false;
  };
  const part = (q: Q) => (q.teach ? byPart.get(q.teach) : undefined);
  for (const q of missed) if (!take(part(q), q)) take(byObjective.get(q.objective), q);
  for (const topic of [part, (q: Q) => byObjective.get(q.objective)]) {
    let more = true;
    while (more && picked.length < size) {
      more = false;
      for (const q of missed) if (take(topic(q), q)) more = true;
    }
  }
  return picked;
}
