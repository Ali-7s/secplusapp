import { Component } from '@angular/core';

interface Box {
  x: number; y: number; w: number; h: number;
  name: string;
  /** What it does, in a few words, under the name (security devices only). */
  role?: string;
  /** A security device from the placement table, drawn in the accent colour. */
  guard?: boolean;
}

interface Zone { x: number; y: number; w: number; h: number; name: string; tone: number }

/**
 * A drawing of one small network with every security device in its usual place: the internet above the edge, the
 * edge firewall right below it with the screened subnet on its third leg, the IPS inline behind it, the IDS on the
 * core switch's mirror port, and the inside zones below. Static: the placement table explains each box.
 */
@Component({
  selector: 'app-placement-map',
  standalone: true,
  template: `
    <figure class="pmap">
      <svg viewBox="0 0 400 532" role="img" [attr.aria-label]="description">
        <defs>
          <marker id="pm-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" class="arrow-head" />
          </marker>
        </defs>

        <!-- The internet and the edge -->
        <rect class="cloud" x="40" y="6" width="120" height="42" rx="21" />
        <text class="cloud-text" x="100" y="27">Internet</text>
        <text class="edge-title" x="392" y="24" text-anchor="end">THE EDGE</text>
        <text class="note edge-note" x="392" y="40" text-anchor="end">where your network meets the internet</text>
        <line class="edge" x1="6" y1="60" x2="394" y2="60" />
        <text class="side" x="8" y="54">outside</text>
        <text class="side" x="8" y="74">inside</text>

        <!-- Zones -->
        @for (z of zones; track z.name) {
          <rect class="zone" [attr.data-tone]="z.tone" [attr.x]="z.x" [attr.y]="z.y" [attr.width]="z.w" [attr.height]="z.h" rx="10" />
          <text class="zone-title" [attr.data-tone]="z.tone" [attr.x]="z.x + z.w / 2" [attr.y]="z.y + 17">{{ z.name }}</text>
        }

        <!-- Cables: traffic passes through every box on them -->
        @for (d of wires; track d) { <path class="wire" [attr.d]="d" /> }
        @for (d of arrows; track d) { <path class="wire" [attr.d]="d" marker-end="url(#pm-arrow)" /> }
        <!-- The mirror port: a copy only -->
        <path class="wire mirror" d="M170,262 H236" />
        <text class="note" x="203" y="255" text-anchor="middle">mirror port</text>

        @for (b of boxes; track b.name) {
          <rect class="box" [class.guard]="b.guard" [attr.x]="b.x" [attr.y]="b.y" [attr.width]="b.w" [attr.height]="b.h" rx="7" />
          @if (b.role) {
            <text class="name" [attr.x]="b.x + b.w / 2" [attr.y]="b.y + b.h / 2 - 6">{{ b.name }}</text>
            <text class="role" [attr.x]="b.x + b.w / 2" [attr.y]="b.y + b.h / 2 + 10">{{ b.role }}</text>
          } @else {
            <text class="name" [attr.x]="b.x + b.w / 2" [attr.y]="b.y + b.h / 2 + 1">{{ b.name }}</text>
          }
        }
        <text class="note" x="330" y="444" text-anchor="middle">manages the servers</text>

        <!-- Key -->
        <path class="wire" d="M12,500 H40" />
        <text class="key" x="46" y="504">Cable: traffic passes through</text>
        <path class="wire mirror" d="M214,500 H242" />
        <text class="key" x="248" y="504">Mirror port: a copy</text>
        <rect class="box guard" x="12" y="514" width="28" height="14" rx="4" />
        <text class="key" x="46" y="525">Security device from the table below</text>
      </svg>
    </figure>
  `,
  styleUrl: './placement-map.component.scss',
})
export class PlacementMapComponent {
  readonly description = 'A network diagram. The internet sits above a dashed line, the edge. Right below the edge is the '
    + 'edge firewall. Its third leg leads to the screened subnet, where a web application firewall stands in front of the '
    + 'web server, next to the VPN concentrator. Inline behind the edge firewall comes the intrusion prevention system, then '
    + 'the core switch, whose mirror port feeds a copy of the traffic to the intrusion detection system. Below the switch '
    + 'are three zones: users with their PCs and the forward proxy, servers behind an internal firewall, and a management '
    + 'zone with the jump box.';

  readonly zones: Zone[] = [
    { x: 204, y: 76, w: 188, h: 154, name: 'SCREENED SUBNET (DMZ)', tone: 2 },
    { x: 8, y: 360, w: 124, h: 114, name: 'USERS', tone: 1 },
    { x: 138, y: 360, w: 124, h: 114, name: 'SERVERS', tone: 3 },
    { x: 268, y: 360, w: 124, h: 114, name: 'MANAGEMENT', tone: 0 },
  ];

  readonly boxes: Box[] = [
    { x: 50, y: 76, w: 120, h: 44, name: 'Edge firewall', role: 'allows or denies', guard: true },
    { x: 226, y: 104, w: 158, h: 36, name: 'WAF', role: 'reads every web request', guard: true },
    { x: 226, y: 152, w: 158, h: 24, name: 'Web server' },
    { x: 226, y: 186, w: 158, h: 36, name: 'VPN concentrator', role: 'remote users come in', guard: true },
    { x: 50, y: 146, w: 120, h: 44, name: 'IPS', role: 'inline, can block', guard: true },
    { x: 50, y: 246, w: 120, h: 32, name: 'Core switch' },
    { x: 236, y: 240, w: 136, h: 44, name: 'IDS', role: 'gets a copy, alerts', guard: true },
    { x: 134, y: 310, w: 132, h: 38, name: 'Internal firewall', role: 'between zones', guard: true },
    { x: 16, y: 388, w: 108, h: 26, name: 'PCs' },
    { x: 16, y: 424, w: 108, h: 38, name: 'Forward proxy', role: 'filters web use', guard: true },
    { x: 146, y: 388, w: 108, h: 26, name: 'File server' },
    { x: 146, y: 424, w: 108, h: 26, name: 'Database' },
    { x: 276, y: 388, w: 108, h: 38, name: 'Jump box', role: "admins' way in", guard: true },
  ];

  readonly wires = [
    'M100,48 V76',           // internet to the edge firewall, across the edge
    'M170,98 H204',          // the firewall's third leg, to the screened subnet
    'M110,120 V146',         // edge firewall to the IPS
    'M110,190 V246',         // IPS to the core switch
    'M110,278 V296',         // core switch down to the inside zones
    'M70,296 H330',
    'M70,296 V360',          // to the users
    'M200,296 V310',         // to the internal firewall
    'M200,348 V360',         // internal firewall to the servers
    'M330,296 V360',         // to the management zone
  ];

  /** Traffic that must pass the box below first: the WAF before the web server, the proxy before the web. */
  readonly arrows = ['M305,140 V151', 'M70,414 V423'];
}
