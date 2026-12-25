/**
 * Syncing progress between devices. Each device keeps its own copy in localStorage and works offline; when sync is
 * on, the copies are combined (mergeSynced) and an encrypted copy is kept in the cloud under a sync code.
 *
 * The sync code is the only secret. It is turned into two things that cannot be worked back to it: the id of the
 * cloud document, and the key that encrypts it. The cloud only ever holds scrambled data, and without the code
 * nobody can find the document, let alone read it.
 */

import { SrsCard, dayKey } from './srs';
import {
  CARD_KINDS, CardKind, CardRecord, ExamRecord, LessonRecord, LessonTiming, PORT_ANSWER_KINDS, PortDay, ProgressData, capDues, capReviews, liveMixups, liveRemovals,
  parseProgress,
} from './progress';

/** Everything that syncs. Device preferences (theme, lesson view) and an exam in progress stay on each device. */
export interface SyncPayload {
  progress: ProgressData;
}

// ── Combining two copies ──────────────────────────────────────────────

const newer = <T extends { at: number }>(a: T | undefined, b: T | undefined): T | undefined =>
  !a ? b : !b ? a : b.at > a.at ? b : a;

/** The record with the later timestamp for every key in either map. */
function mergeByTime<T extends { at: number }>(
  a: Record<string, T>, b: Record<string, T>, pick: (x: T | undefined, y: T) => T = (x, y) => newer(x, y)!,
): Record<string, T> {
  const out: Record<string, T> = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = pick(out[k], v);
  return out;
}

/**
 * The newer of two copies of a card. Copies answered at the same moment can still differ in when they are due (a
 * card brought forward by an exam mix-up, or capped by the exam date): the earlier wins, whichever device merges.
 */
const newerCard = (x: SrsCard | undefined, y: SrsCard): SrsCard => (!x || y.at > x.at || (y.at === x.at && y.due < x.due) ? y : x);

const lessonTime = (l: LessonRecord) => l.at ?? Math.max(l.completedAt ?? 0, l.check?.at ?? 0);

/**
 * Time spent on each part of a lesson. Each device's count only grows, so the larger is the newer; a part finished
 * on either device is finished.
 */
function mergeTiming(a: Record<string, LessonTiming> = {}, b: Record<string, LessonTiming> = {}): Record<string, LessonTiming> {
  const out: Record<string, LessonTiming> = { ...a };
  for (const [key, y] of Object.entries(b)) {
    const x = out[key];
    if (!x) { out[key] = y; continue; }
    const [seconds, minutes] = y[0] > x[0] ? y : x;
    out[key] = x[2] || y[2] ? [seconds, minutes, 1] : [seconds, minutes];
  }
  return out;
}

function mergeLesson(a: LessonRecord | undefined, b: LessonRecord | undefined): LessonRecord {
  if (!a || !b) return (a ?? b)!;
  const [older, latest] = lessonTime(b) > lessonTime(a) ? [a, b] : [b, a];
  const pbqs = { ...older.pbqs };
  for (const [id, f] of Object.entries(latest.pbqs)) pbqs[id] = Math.max(pbqs[id] ?? 0, f);
  const done = [a.completedAt, b.completedAt].filter((t): t is number => t !== undefined);
  const out: LessonRecord = { ...older, ...latest, pbqs };
  if (a.work || b.work) out.work = mergeByTime(older.work ?? {}, latest.work ?? {});
  if (a.timing || b.timing) out.timing = mergeTiming(a.timing, b.timing);
  const check = newer(a.check, b.check);
  if (check) out.check = check;
  if (done.length) out.completedAt = Math.min(...done);
  return out;
}

/** Drops everything recorded before a reset, so a reset on one device is not undone by another device's old copy. */
function sinceReset(d: ProgressData, resetAt: number): ProgressData {
  if (!resetAt) return d;
  const keep = <T extends { at: number }>(m: Record<string, T>) => Object.fromEntries(Object.entries(m).filter(([, v]) => v.at >= resetAt));
  const resetDay = dayKey(resetAt);
  return {
    ...d,
    exams: d.exams.filter(e => e.at >= resetAt),
    questions: keep(d.questions),
    cards: keep(d.cards),
    lessons: Object.fromEntries(Object.entries(d.lessons).filter(([, l]) => lessonTime(l) >= resetAt)),
    ...(d.mixups ? { mixups: Object.fromEntries(Object.entries(d.mixups).filter(([, at]) => at >= resetAt)) } : {}),
    ...(d.removed ? { removed: Object.fromEntries(Object.entries(d.removed).filter(([, at]) => at >= resetAt)) } : {}),
    days: Object.fromEntries(Object.entries(d.days).filter(([day]) => day >= resetDay)),
    ...(d.portDays ? { portDays: Object.fromEntries(Object.entries(d.portDays).filter(([day]) => day >= resetDay)) } : {}),
  };
}

/**
 * Daily Ports trainer answers from two devices. Each device's count for a day only grows (an undo aside), so for each
 * day and question type the copy with more answers is the newer one. Answers on two devices on the same day are not
 * added up: the larger count wins, as for the study streak.
 */
function mergePortDays(a: Record<string, PortDay> = {}, b: Record<string, PortDay> = {}): Record<string, PortDay> {
  const out: Record<string, PortDay> = {};
  for (const day of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const merged: PortDay = {};
    for (const kind of PORT_ANSWER_KINDS) {
      const x = a[day]?.[kind], y = b[day]?.[kind];
      const pick = !x ? y : !y ? x : y[0] + y[1] > x[0] + x[1] ? y : x;
      if (pick) merged[kind] = [pick[0], pick[1]];
    }
    if (Object.keys(merged).length) out[day] = merged;
  }
  return out;
}

/**
 * Combines two copies of the study progress so nothing studied on either device is lost: for each card, question
 * and lesson the most recent result wins, exams from both are kept, and settings come from whichever changed last.
 */
export function mergeProgress(a: ProgressData, b: ProgressData): ProgressData {
  const resetAt = Math.max(a.resetAt ?? 0, b.resetAt ?? 0);
  const x = sinceReset(a, resetAt), y = sinceReset(b, resetAt);

  // The same attempt from both copies is kept once, with its answers if either copy still has them.
  const byKey = new Map<string, ExamRecord>();
  for (const e of [...x.exams, ...y.exams]) {
    const key = `${e.at}|${e.length}|${e.scaled}`;
    const had = byKey.get(key);
    if (!had || (!had.review && e.review)) byKey.set(key, e);
  }
  const exams = capReviews([...byKey.values()].sort((p, q) => p.at - q.at));

  const lessons: Record<string, LessonRecord> = { ...x.lessons };
  for (const [slug, l] of Object.entries(y.lessons)) lessons[slug] = mergeLesson(lessons[slug], l);

  const days = { ...x.days };
  for (const [day, n] of Object.entries(y.days)) days[day] = Math.max(days[day] ?? 0, n);

  const settings = (y.settingsAt ?? 0) > (x.settingsAt ?? 0) ? y : x;
  // Both daily counts only grow during a day, so on the same day the larger of each is the newer.
  const sameDay = x.review.day === y.review.day;
  const later = x.review.day > y.review.day ? x : y;
  const larger = (p?: Record<CardKind, number>, q?: Record<CardKind, number>) =>
    Object.fromEntries(CARD_KINDS.map(k => [k, Math.max(p?.[k] ?? 0, q?.[k] ?? 0)])) as Record<CardKind, number>;
  const counts = sameDay ? larger(x.review.newToday, y.review.newToday) : { ...later.review.newToday };
  const extra = sameDay ? larger(x.review.extraToday, y.review.extraToday) : larger(later.review.extraToday);

  // A card deleted on purpose stays deleted unless it was answered again after the deletion.
  const removedAt: Record<string, number> = { ...x.removed };
  for (const [k, at] of Object.entries(y.removed ?? {})) removedAt[k] = Math.max(removedAt[k] ?? 0, at);
  const cards: Record<string, CardRecord> = mergeByTime(x.cards, y.cards, newerCard);
  for (const [k, at] of Object.entries(removedAt)) if (cards[k] && cards[k].at <= at) delete cards[k];

  const out: ProgressData = {
    version: 1,
    exams,
    questions: mergeByTime(x.questions, y.questions),
    cards,
    lessons,
    review: {
      newPerDay: settings.review.newPerDay, typeAnswers: settings.review.typeAnswers,
      ...(settings.review.retention !== undefined ? { retention: settings.review.retention } : {}),
      day: later.review.day, newToday: counts,
      ...(CARD_KINDS.some(k => extra[k] > 0) ? { extraToday: extra } : {}),
      ...pastBudget(x, y),
    },
    plan: { ...settings.plan },
    days,
  };
  const portDays = mergePortDays(x.portDays, y.portDays);
  if (Object.keys(portDays).length) out.portDays = portDays;
  const settingsAt = Math.max(x.settingsAt ?? 0, y.settingsAt ?? 0);
  if (settingsAt) out.settingsAt = settingsAt;
  if (resetAt) out.resetAt = resetAt;
  const flagged = { ...x.mixups };
  for (const [k, at] of Object.entries(y.mixups ?? {})) flagged[k] = Math.max(flagged[k] ?? 0, at);
  const mixups = liveMixups(flagged, out.cards);
  if (Object.keys(mixups).length) out.mixups = mixups;
  const removed = liveRemovals(removedAt, out.cards);
  if (Object.keys(removed).length) out.removed = removed;
  // Either copy may have been scheduled under an older exam date, or before the longest wait existed.
  return capDues(out);
}

/** The later day either device chose to keep studying cards past the day's time. */
function pastBudget(x: ProgressData, y: ProgressData): { pastBudget?: string } {
  const day = [x.review.pastBudget, y.review.pastBudget].filter((v): v is string => !!v).sort().pop();
  return day ? { pastBudget: day } : {};
}

/** Combines two whole synced copies. */
export function mergeSynced(a: SyncPayload, b: SyncPayload): SyncPayload {
  return { progress: mergeProgress(a.progress, b.progress) };
}

/** Reads a payload from the cloud defensively, the same way stored progress is read. Older copies also held brain dump ratings, which are ignored. */
export function parsePayload(value: unknown): SyncPayload {
  const v = (value && typeof value === 'object' ? value : {}) as Partial<SyncPayload>;
  return { progress: parseProgress(JSON.stringify(v.progress ?? null)) };
}

/** JSON with object keys sorted, so two copies holding the same data compare equal whatever order they were built in. */
export function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') {
    const entries = Object.entries(value).filter(([, v]) => v !== undefined).sort(([p], [q]) => (p < q ? -1 : p > q ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

// ── Sync codes ────────────────────────────────────────────────────────

/** Crockford's base 32: digits and capitals without I, L, O and U, so nothing is mistaken for something else. */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const CODE_LENGTH = 12;

/** A new random sync code: 12 characters, 60 bits, shown as "K7P2-9XMA-QR4T". */
export function newSyncCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
  return [...bytes].map(b => ALPHABET[b % 32]).join('');
}

/**
 * Reads a typed sync code, forgiving case, spaces, dashes and the look-alikes O (zero) and I or L (one).
 * Returns null when it cannot be a sync code.
 */
export function normalizeSyncCode(input: string): string | null {
  const code = input.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  return code.length === CODE_LENGTH && [...code].every(c => ALPHABET.includes(c)) ? code : null;
}

export const formatSyncCode = (code: string) => code.match(/.{1,4}/g)?.join('-') ?? code;

// ── Encryption ────────────────────────────────────────────────────────

/** Slows down guessing codes against a stolen copy of the cloud data. */
const PBKDF2_ROUNDS = 210_000;
const SALT = new TextEncoder().encode('secplus-study-sync-v1');

export interface SyncKeys {
  /** The cloud document's name: 64 hex characters. */
  id: string;
  key: CryptoKey;
}

const hex = (bytes: Uint8Array) => [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');

/** Turns a sync code into the document id and the encryption key, the same way on every device. */
export async function deriveSyncKeys(code: string): Promise<SyncKeys> {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: SALT, iterations: PBKDF2_ROUNDS }, base, 512));
  const key = await crypto.subtle.importKey('raw', bits.slice(32), 'AES-GCM', false, ['encrypt', 'decrypt']);
  return { id: hex(bits.slice(0, 32)), key };
}

/** What is stored in the cloud: the encrypted, compressed payload and the random value it was encrypted with. */
export interface Sealed {
  iv: string;
  data: string;
  /** Whether the payload was compressed before encrypting (every current browser can). */
  z: boolean;
}

const toBase64 = (bytes: Uint8Array) => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};
const fromBase64 = (text: string) => Uint8Array.from(atob(text), c => c.charCodeAt(0));

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(stream));
  return new Uint8Array(await out.arrayBuffer());
}

const canCompress = () => typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';

export async function seal(keys: SyncKeys, payload: SyncPayload): Promise<Sealed> {
  const z = canCompress();
  const plain = new TextEncoder().encode(JSON.stringify(payload));
  const body = z ? await pipe(plain, new CompressionStream('deflate-raw')) : plain;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, keys.key, body as BufferSource));
  return { iv: toBase64(iv), data: toBase64(data), z };
}

/** Decrypts a stored copy. Throws when the key is wrong or the data was changed. */
export async function unseal(keys: SyncKeys, sealed: Sealed): Promise<SyncPayload> {
  const body = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(sealed.iv) as BufferSource }, keys.key, fromBase64(sealed.data) as BufferSource));
  const plain = sealed.z ? await pipe(body, new DecompressionStream('deflate-raw')) : body;
  return parsePayload(JSON.parse(new TextDecoder().decode(plain)));
}
