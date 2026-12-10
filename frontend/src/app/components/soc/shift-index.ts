/**
 * The shifts in order, small enough for Today to list without loading the shifts themselves.
 * engine.spec.ts keeps it in step with SHIFTS.
 */
export const SHIFT_INDEX: readonly { id: string; number: number; title: string }[] = [
  { id: 'ssh', number: 1, title: 'First morning: the web server' },
  { id: 'phish', number: 2, title: 'Mid-morning: the invoice' },
  { id: 'night', number: 3, title: 'Night watch' },
  { id: 'net', number: 4, title: 'Afternoon: the network' },
];
