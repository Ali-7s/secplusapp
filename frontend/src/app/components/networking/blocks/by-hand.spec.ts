/** Guards by-hand.ts: every worked sum ends on the right answer, in words that say what was done. */
import { aroSteps, cash, netSteps, percentSteps, savedSteps, shareSteps, timesSteps } from './by-hand';

/** The last amount in bold, which is the sum's answer. */
function answer(steps: string[]): number {
  const m = /.*\*\*(−?)\$?([\d,.]+)\*\*/.exec(steps[steps.length - 1]);
  return m ? (m[1] ? -1 : 1) * Number(m[2].replace(/,/g, '')) : NaN;
}

describe('risk sums worked by hand', () => {
  const AMOUNTS = [800, 1000, 1234, 25_000, 70_000, 130_000, 250_000, 400_000, 999_999, 3_000_000];
  const wrong: string[] = [];
  const check = (what: string, steps: string[], want: number) => {
    const text = steps.join(' ');
    if (!(Math.abs(answer(steps) - want) < 0.0051) || /NaN|undefined|Infinity/.test(text)) wrong.push(`${what}: ${text} (want ${want})`);
  };
  beforeEach(() => { wrong.length = 0; });

  it('reaches the right answer for every percentage, rate and difference', () => {
    for (const v of AMOUNTS) {
      for (let pct = 0; pct <= 100; pct++) check(`${v} × ${pct}%`, percentSteps(v, pct), (v * pct) / 100);
      for (let years = 1; years <= 100; years++) check(`${v} ÷ ${years}`, shareSteps(v, years), v / years);
      for (let n = 0; n <= 99; n++) check(`${v} × ${n}`, timesSteps(v, n), v * n);
      for (const w of AMOUNTS) {
        check(`${v} − ${w}`, savedSteps(v, w), v - w);
        check(`net ${v} − ${w}`, netSteps(v, w), v - w);
        check(`net −${v} − ${w}`, netSteps(-v, w), -v - w);
      }
    }
    expect(wrong).toEqual([]);
  });

  it('handles odd input: nothing at risk, part percentages and part years', () => {
    check('nothing', percentSteps(0, 50), 0);
    check('12.5%', percentSteps(400_000, 12.5).slice(0, 2).map(s => s.replace(/Rounding.*/, '')), 50_000);
    check('half a year', shareSteps(10_000, 0.5), 20_000);
    check('no loss', shareSteps(0, 5), 0);
    check('every 2000 years', shareSteps(200_000, 2000), 100);
    check('365 a year', timesSteps(100, 365), 36_500);
    check('0.2 a year', timesSteps(200_000, 0.2), 40_000);
    expect(wrong).toEqual([]);
    expect(aroSteps(0)).toEqual(['Type how many years there are between events.']);
  });

  it('turns years into an ARO by sharing a dollar', () => {
    for (const [years, aro] of [[2, 0.5], [4, 0.25], [5, 0.2], [8, 0.125], [10, 0.1], [20, 0.05], [25, 0.04], [50, 0.02], [100, 0.01], [3, 0.33]]) {
      expect(aroSteps(years)[1]).withContext(`${years}`).toContain(`**${aro}**`);
    }
    expect(aroSteps(25)[0]).toContain('4 cents');
  });

  it('shows the moves the lesson teaches', () => {
    expect(percentSteps(400_000, 50)).toEqual(['50% means 50 out of every 100, which is half. Cover the last three zeros: half of 400 is 200. Uncover them: **$200,000**.']);
    expect(shareSteps(200_000, 5).join(' ')).toContain('Drop one zero: $200,000 becomes **$20,000**.');
    expect(savedSteps(40_000, 8_000)[1]).toBe('Start at 8 and count up to 40: 2 more makes 10, then 30 more makes 40. Add the jumps: 2 + 30 = **32**.');
    expect(savedSteps(262_500, 500)[1]).toBe('Every digit is big enough to take from, so go one digit at a time: 2,625 − 5 = **2,620**.');
    expect(cash(1562.5)).toBe('$1,562.50');
  });
});
