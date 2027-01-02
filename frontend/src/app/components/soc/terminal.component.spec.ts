import { ComponentFixture, TestBed } from '@angular/core/testing';
import { buildHost } from './engine/host-world';
import { SocTerminalComponent } from './terminal.component';

describe('SocTerminalComponent', () => {
  let fixture: ComponentFixture<SocTerminalComponent>;

  function create(saved?: SocTerminalComponent['saved']) {
    fixture = TestBed.createComponent(SocTerminalComponent);
    fixture.componentRef.setInput('shell', buildHost({ host: 'web01', files: { '/var/log/auth.log': 'one line\n' } }).shell);
    fixture.componentRef.setInput('hostName', 'web01');
    if (saved) fixture.componentRef.setInput('saved', saved);
    // Tests run in development mode, so this also fails on an ExpressionChangedAfterItHasBeenChecked error.
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => TestBed.configureTestingModule({ imports: [SocTerminalComponent] }));

  it('shows the welcome line on its first render', () => {
    const el = create();
    expect(el.querySelector('.ln.note')?.textContent).toContain('Type help for the commands');
  });

  it('restores the saved scrollback, history and folder before its first render', () => {
    const el = create({ lines: [{ k: 'in', t: 'analyst@web01:~$ ls' }, { k: 'out', t: 'notes.txt' }], history: ['ls'], cwd: '/var/log' });
    const shown = [...el.querySelectorAll('.ln')].map(l => l.textContent);
    expect(shown).toEqual(['analyst@web01:~$ ls', 'notes.txt']);
    expect(fixture.componentInstance.prompt).toBe('analyst@web01:/var/log$ ');
    expect(fixture.componentInstance.history).toEqual(['ls']);
  });
});
