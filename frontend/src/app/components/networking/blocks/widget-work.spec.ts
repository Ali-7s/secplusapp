import { Injector, runInInjectionContext } from '@angular/core';
import { Subject } from 'rxjs';
import { ContentService } from '../../../services/content.service';
import { LessonWork } from '../lesson-work.service';
import { HuntRow, HuntTask, KeyTask } from '../networking.model';
import { CaptureLabComponent } from './capture/capture-lab.component';
import { CiaSorterComponent } from './cia-sorter.component';
import { CidrReaderComponent } from './cidr-reader.component';
import { ByteSwitchesComponent, byteSwitches, byteValue } from './byte-switches.component';
import { DdosComponent } from './ddos.component';
import { EvidenceHuntComponent } from './evidence-hunt.component';
import { HashLabComponent } from './hash-lab.component';
import { KeyPickerComponent } from './key-picker.component';
import { LayerExplorerComponent } from './layer-explorer.component';
import { MalwareLabComponent } from './malware-lab.component';
import { OutbreakComponent } from './outbreak.component';
import { PbqPracticeComponent } from './pbq-practice.component';
import { RiskCalcComponent } from './risk-calc.component';

/** A lesson's saved work, kept in memory the way LessonWork keeps it in progress: null records a reset. */
function fakeWork() {
  const saved: Record<string, unknown> = {};
  const work = {
    slug: 'test',
    get: (key: string) => (saved[key] == null ? undefined : structuredClone(saved[key])),
    set: (key: string, value: unknown) => { saved[key] = value == null ? null : structuredClone(value); },
    clear: (key: string) => { if (saved[key] !== undefined) saved[key] = null; },
  };
  return { saved, work };
}

describe('lesson widgets keep their work', () => {
  let saved: Record<string, unknown>;
  let injector: Injector;
  const make = <T>(type: new () => T): T => runInInjectionContext(injector, () => new type());

  beforeEach(() => {
    const fake = fakeWork();
    saved = fake.saved;
    injector = Injector.create({ providers: [{ provide: LessonWork, useValue: fake.work }] });
  });

  it('keeps the flipped switches and adds up only the ones that are on', () => {
    expect(byteValue(byteSwitches(252))).toBe(252);
    expect(byteSwitches(192)).toEqual([true, true, false, false, false, false, false, false]);
    const first = make(ByteSwitchesComponent);
    first.ngOnInit();
    expect(first.value).toBe(192);
    first.flip(2);
    expect(first.value).toBe(224);
    expect(first.working).toBe('128 + 64 + 32 = ');
    expect(saved['bytes']).toBe(224);
    const again = make(ByteSwitchesComponent);
    again.ngOnInit();
    expect(again.pattern).toBe('11100000');
  });

  it('saves each half of the hash lab under its own key, and moves the old shared save to both', () => {
    saved['hashlab'] = { a: 'old', b: 'other', algo: 'SHA-256', pw: 'secret', salted: true };
    const digest = make(HashLabComponent);
    digest.show = 'digest';
    digest.ngOnInit();
    const salt = make(HashLabComponent);
    salt.show = 'salt';
    salt.ngOnInit();
    expect(saved['hashlab']).toBeNull();
    expect(digest.s.a).toBe('old');
    expect(salt.s.pw).toBe('secret');

    digest.set('a', 'new');
    salt.set('pw', 'changed');
    expect((saved['hashlab:digest'] as { a: string }).a).toBe('new');
    expect((saved['hashlab:salt'] as { pw: string }).pw).toBe('changed');

    digest.reset();
    expect(saved['hashlab:digest']).toBeNull();
    expect((saved['hashlab:salt'] as { pw: string }).pw).toBe('changed');
  });

  it('keeps the signature half apart, and accepts a signature only for the signed text and Alice\'s key', () => {
    const sign = make(HashLabComponent);
    sign.show = 'sign';
    sign.ngOnInit();
    expect(sign.signValid).toBeTrue();
    sign.set('doc', sign.signed.replace('4,000', '40,000'));
    expect(sign.signValid).toBeFalse();
    expect((saved['hashlab:sign'] as { doc: string }).doc).toContain('40,000');
    sign.set('doc', sign.signed);
    sign.set('signer', 'other');
    expect(sign.signValid).toBeFalse();
    expect(saved['hashlab:digest']).toBeUndefined();
    sign.reset();
    expect(saved['hashlab:sign']).toBeNull();
    expect(sign.signValid).toBeTrue();
  });

  it('drops saves that older pages wrote under the wrong round', () => {
    saved['cia-controls'] = { active: 2, picks: [['c']], checked: [true] };
    const cia = make(CiaSorterComponent);
    cia.show = 'controls';
    cia.ngOnInit();
    expect(saved['cia-controls']).toBeNull();
    expect(cia.active).toBe(0);

    saved['mlab:hidden'] = { phase: 'done' };
    const lab = make(MalwareLabComponent);
    lab.round = 'hidden';
    lab.ngOnInit();
    expect(saved['mlab:hidden']).toBeNull();
  });

  it('keeps a half-typed capture filter until it is applied', () => {
    let lab = make(CaptureLabComponent);
    lab.ngOnInit();
    lab.typeDraft('ip.addr == 10.');
    lab = make(CaptureLabComponent);
    lab.ngOnInit();
    expect(lab.draft).toBe('ip.addr == 10.');

    lab.setFilter('tcp');
    lab = make(CaptureLabComponent);
    lab.ngOnInit();
    expect(lab.draft).toBe('tcp');
    lab.restart();
    expect(lab.draft).toBe('');
  });

  it('remembers the address in the CIDR reader and the open layer', () => {
    let reader = make(CidrReaderComponent);
    reader.ngOnInit();
    reader.use('10.0.0.0/8');
    reader.togglePin('mask');
    reader = make(CidrReaderComponent);
    reader.ngOnInit();
    expect(reader.text).toBe('10.0.0.0/8');
    expect(reader.pinned).toBe('mask');
    expect(reader.result.ok).toBeTrue();

    let layers = make(LayerExplorerComponent);
    layers.ngOnInit();
    layers.toggle(7);
    layers = make(LayerExplorerComponent);
    layers.ngOnInit();
    expect(layers.open).toBe(7);
  });

  it('remembers an evidence hunt\'s search and filter, and forgets everything on Start over', () => {
    const rows: HuntRow[] = [{ id: '1', source: 'VPN', cells: ['1', 'login'] }, { id: '2', source: 'DNS', cells: ['2', 'query'] }];
    const tasks = [{ ask: 'Which?', answer: ['1'], why: 'Because.', hint: 'Look again.' }] as HuntTask[];
    const open = () => {
      const hunt = make(EvidenceHuntComponent);
      hunt.title = 'Night';
      hunt.rows = rows;
      hunt.tasks = tasks;
      hunt.ngOnChanges();
      return hunt;
    };
    let hunt = open();
    hunt.query = 'login';
    hunt.save();
    hunt.setSource('VPN');
    hunt = open();
    expect(hunt.query).toBe('login');
    expect(hunt.source).toBe('VPN');

    hunt.reset();
    expect(saved['hunt:Night']).toBeNull();
    expect(hunt.query).toBe('');
    expect(hunt.source).toBe('');
  });

  it('checks the key picker only when every task has both keys', () => {
    const picker = make(KeyPickerComponent);
    picker.title = 'Keys';
    picker.tasks = [
      { answer: ['bob-public', 'bob-private'] },
      { answer: ['alice-private', 'alice-public'] },
    ] as KeyTask[];
    picker.ngOnChanges();
    picker.pick(0, 0, 'bob-public');
    picker.pick(0, 1, 'bob-private');
    picker.check();
    expect(picker.checked).toBeFalse();
    picker.pick(1, 0, 'alice-private');
    picker.pick(1, 1, 'alice-public');
    picker.check();
    expect(picker.checked).toBeTrue();
  });

  it('starts the DDoS sandbox and the outbreak over from nothing', () => {
    const ddos = make(DdosComponent);
    ddos.ngOnInit();
    ddos.setBots(ddos.botSteps[0]);
    ddos.reset();
    expect(saved['ddos']).toBeNull();
    expect(ddos.challenge).toBeNull();
    expect(ddos.solved).toEqual([]);

    const outbreak = make(OutbreakComponent);
    outbreak.ngOnInit();
    outbreak.pickSample('virus');
    outbreak.reset();
    expect(saved['outbreak']).toBeNull();
    expect(outbreak.sample).toBe('worm');
    expect(outbreak.hour).toBe(-1);
  });

  it('lets a risk calculator box be cleared, and keeps numbers in range', () => {
    const calc = make(RiskCalcComponent);
    calc.ngOnInit();
    const typed = (value: string) => { const target = { value }; return { event: { target } as unknown as Event, target }; };

    const empty = typed('');
    const before = calc.a.av;
    calc.typeA('av', empty.event);
    expect(calc.a.av).toBe(before);
    expect(empty.target.value).toBe('');

    const tooBig = typed('150');
    calc.typeA('ef', tooBig.event, 100);
    expect(calc.a.ef).toBe(100);
    expect(tooBig.target.value).toBe('100');

    const negative = typed('-5');
    calc.typeU('mtbf', negative.event);
    expect(calc.u.mtbf).toBe(0);
  });

  it('works the risk calculator\'s eight lines by hand, agreeing with each line\'s answer', () => {
    const calc = make(RiskCalcComponent);
    calc.ngOnInit();
    const lines = () => calc.groups.flatMap(g => g.lines);
    const agree = () => {
      for (const l of lines()) {
        const last = l.steps.map(s => [...s.matchAll(/\*\*(.+?)\*\*/g)].map(m => m[1])).flat().pop();
        expect(last).withContext(`${l.n} ${l.name}: ${l.steps.join(' ')}`).toBe(l.answer.replace('+', ''));
      }
    };
    expect(lines().map(l => l.answer)).toEqual(['$200,000', '0.2', '$40,000', '$200,000', '0.04', '$8,000', '$32,000', '+$12,000']);
    expect(lines().map(l => l.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    // The control leaves the exposure factor alone here, so line 4 points back at line 1.
    expect(lines()[3].steps[0]).toContain('same damage as in line 1');
    agree();

    // The steps stay folded away until asked for, and what was opened is saved.
    expect(calc.open).toEqual([]);
    calc.toggle(3);
    expect(saved['risk:steps']).toEqual([3]);
    calc.toggleAll();
    expect(calc.open.length).toBe(8);
    calc.toggleAll();
    expect(saved['risk:steps']).toBeNull();

    calc.setA('ef2', 10);
    calc.setRate('rate', 'mode', 'per');
    calc.setRate('rate', 'n', 3);
    calc.setA('cost', 900_000);
    expect(lines()[7].answer).toBe('−$301,600');
    agree();
  });
});

describe('exam-level PBQs in a lesson', () => {
  it('start blank in another lesson, and ignore a bank that arrives after the lesson changed', () => {
    const loads: Subject<unknown[]>[] = [];
    const content = { getPracticeExam: () => { const s = new Subject<unknown[]>(); loads.push(s); return s; } };
    const injector = Injector.create({ providers: [{ provide: LessonWork, useValue: fakeWork().work }, { provide: ContentService, useValue: content }] });
    const pbqs = runInInjectionContext(injector, () => new PbqPracticeComponent());
    const q = (id: string, lesson: string) => ({ id, lesson, kind: 'order', domain: 5, objective: '5.2', stem: 'Order them.', items: ['a', 'b'], answer: [0, 1] });
    const pool = [q('r1', 'risk'), q('r2', 'risk'), q('a1', 'access-control')];

    pbqs.fromLesson = 'risk';
    pbqs.ngOnChanges();
    pbqs.start();
    loads[0].next(pool);
    expect(pbqs.list.map(x => x.id).sort()).toEqual(['r1', 'r2']);

    pbqs.fromLesson = 'access-control';
    pbqs.ngOnChanges();
    expect(pbqs.list).toEqual([]);
    expect(pbqs.index).toBe(0);

    pbqs.fromLesson = 'risk';
    pbqs.ngOnChanges();
    pbqs.fromLesson = 'access-control';
    pbqs.ngOnChanges();
    loads[loads.length - 1].next(pool);
    expect(pbqs.list).toEqual([]);
    expect(pbqs.loading).toBeFalse();
  });
});
