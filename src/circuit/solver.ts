import {
  BayIndex,
  CircuitState,
  CircuitType,
  ComponentId,
  ComponentMeta,
  EnergizedSegment,
  SolverResult,
  TerminalId,
  TerminalSpec,
  WireEdge,
} from './types';

/** 3D world positions of the 4 physical mounting bays on top of the trainer board (y = 0) */
export const BAY_POSITIONS: Record<BayIndex, [number, number, number]> = {
  0: [-4.65, 0, 0.15],
  1: [-1.55, 0, 0.15],
  2: [1.55, 0, 0.15],
  3: [4.65, 0, 0.15],
};

export const BAY_LABELS: Record<BayIndex, string> = {
  0: 'A',
  1: 'B',
  2: 'C',
  3: 'D',
};

export const ALL_COMPONENT_IDS: ComponentId[] = [
  'power',
  'singleSwitch',
  'doubleSwitch',
  'switch1',
  'switch2',
  'lamp',
  'lamp2',
];

export const COMPONENT_META: Record<ComponentId, ComponentMeta> = {
  power: {
    id: 'power',
    name: 'منبع تغذیه و فیوز',
    shortName: 'منبع تغذیه',
    description: 'تغذیه ۲۲۰ ولت متناوب با کلید مینیاتوری حفاظتی',
    terminals: ['power.L', 'power.N'],
  },
  singleSwitch: {
    id: 'singleSwitch',
    name: 'کلید یک پل',
    shortName: 'کلید یک پل',
    description: 'کلید ساده دو ترمیناله (L و 1) برای کنترل یک لامپ',
    terminals: ['sp.L', 'sp.1'],
  },
  doubleSwitch: {
    id: 'doubleSwitch',
    name: 'کلید دوپل',
    shortName: 'کلید دوپل',
    description: 'کلید دو شاسی با ورودی مشترک L و دو خروجی مستقل (1 و 2)',
    terminals: ['dp.L', 'dp.1', 'dp.2'],
  },
  switch1: {
    id: 'switch1',
    name: 'کلید تبدیل ۱',
    shortName: 'کلید تبدیل ۱',
    description: 'کلید سه ترمیناله (COM, L1, L2) نقطه اول',
    terminals: ['switch1.COM', 'switch1.L1', 'switch1.L2'],
  },
  switch2: {
    id: 'switch2',
    name: 'کلید تبدیل ۲',
    shortName: 'کلید تبدیل ۲',
    description: 'کلید سه ترمیناله (COM, L1, L2) نقطه دوم',
    terminals: ['switch2.COM', 'switch2.L1', 'switch2.L2'],
  },
  lamp: {
    id: 'lamp',
    name: 'سرپیچ و لامپ ۱',
    shortName: 'لامپ ۱',
    description: 'سرپیچ سرامیکی E27 همراه با لامپ رشته‌ای شیشه‌ای',
    terminals: ['lamp.L', 'lamp.N'],
  },
  lamp2: {
    id: 'lamp2',
    name: 'سرپیچ و لامپ ۲',
    shortName: 'لامپ ۲',
    description: 'سرپیچ سرامیکی E27 دوم برای کنترل مستقل در مدار دوپل',
    terminals: ['lamp2.L', 'lamp2.N'],
  },
};

/** Exact local-space terminal screw coordinates — shared by 3D models & wire router */
export const TERMINAL_SPECS: Record<TerminalId, TerminalSpec> = {
  'power.L': {
    id: 'power.L',
    componentId: 'power',
    shortLabel: 'L',
    persianLabel: 'فاز (L)',
    localPos: [0.62, 0.34, -0.78],
    accentHex: '#dc2626',
  },
  'power.N': {
    id: 'power.N',
    componentId: 'power',
    shortLabel: 'N',
    persianLabel: 'نول (N)',
    localPos: [0.62, 0.34, 0.78],
    accentHex: '#2563eb',
  },
  'sp.L': {
    id: 'sp.L',
    componentId: 'singleSwitch',
    shortLabel: 'L',
    persianLabel: 'ورودی فاز (L)',
    localPos: [-0.88, 0.32, 0],
    accentHex: '#dc2626',
  },
  'sp.1': {
    id: 'sp.1',
    componentId: 'singleSwitch',
    shortLabel: '1',
    persianLabel: 'خروجی به لامپ (1)',
    localPos: [0.88, 0.32, 0],
    accentHex: '#ca8a04',
  },
  'dp.L': {
    id: 'dp.L',
    componentId: 'doubleSwitch',
    shortLabel: 'L',
    persianLabel: 'مشترک فاز (L)',
    localPos: [-0.88, 0.32, 0],
    accentHex: '#dc2626',
  },
  'dp.1': {
    id: 'dp.1',
    componentId: 'doubleSwitch',
    shortLabel: '1',
    persianLabel: 'خروجی پل ۱',
    localPos: [0.88, 0.32, -0.68],
    accentHex: '#d97706',
  },
  'dp.2': {
    id: 'dp.2',
    componentId: 'doubleSwitch',
    shortLabel: '2',
    persianLabel: 'خروجی پل ۲',
    localPos: [0.88, 0.32, 0.68],
    accentHex: '#7c3aed',
  },
  'switch1.COM': {
    id: 'switch1.COM',
    componentId: 'switch1',
    shortLabel: 'COM',
    persianLabel: 'مشترک (COM)',
    localPos: [-0.88, 0.32, 0],
    accentHex: '#dc2626',
  },
  'switch1.L1': {
    id: 'switch1.L1',
    componentId: 'switch1',
    shortLabel: 'L1',
    persianLabel: 'رابط L1',
    localPos: [0.88, 0.32, -0.68],
    accentHex: '#d97706',
  },
  'switch1.L2': {
    id: 'switch1.L2',
    componentId: 'switch1',
    shortLabel: 'L2',
    persianLabel: 'رابط L2',
    localPos: [0.88, 0.32, 0.68],
    accentHex: '#7c3aed',
  },
  'switch2.COM': {
    id: 'switch2.COM',
    componentId: 'switch2',
    shortLabel: 'COM',
    persianLabel: 'مشترک (COM)',
    localPos: [0.88, 0.32, 0],
    accentHex: '#ca8a04',
  },
  'switch2.L1': {
    id: 'switch2.L1',
    componentId: 'switch2',
    shortLabel: 'L1',
    persianLabel: 'رابط L1',
    localPos: [-0.88, 0.32, -0.68],
    accentHex: '#d97706',
  },
  'switch2.L2': {
    id: 'switch2.L2',
    componentId: 'switch2',
    shortLabel: 'L2',
    persianLabel: 'رابط L2',
    localPos: [-0.88, 0.32, 0.68],
    accentHex: '#7c3aed',
  },
  'lamp.L': {
    id: 'lamp.L',
    componentId: 'lamp',
    shortLabel: 'L',
    persianLabel: 'فاز لامپ ۱ (L)',
    localPos: [-0.9, 0.3, -0.35],
    accentHex: '#ca8a04',
  },
  'lamp.N': {
    id: 'lamp.N',
    componentId: 'lamp',
    shortLabel: 'N',
    persianLabel: 'نول لامپ ۱ (N)',
    localPos: [-0.9, 0.3, 0.35],
    accentHex: '#2563eb',
  },
  'lamp2.L': {
    id: 'lamp2.L',
    componentId: 'lamp2',
    shortLabel: 'L',
    persianLabel: 'فاز لامپ ۲ (L)',
    localPos: [-0.9, 0.3, -0.35],
    accentHex: '#7c3aed',
  },
  'lamp2.N': {
    id: 'lamp2.N',
    componentId: 'lamp2',
    shortLabel: 'N',
    persianLabel: 'نول لامپ ۲ (N)',
    localPos: [-0.9, 0.3, 0.35],
    accentHex: '#2563eb',
  },
};

export interface StandardWireTemplate {
  id: string;
  from: TerminalId;
  to: TerminalId;
  color: string;
  label: string;
  laneZ: number;
  laneY: number;
}

export interface CircuitTypeSpec {
  id: CircuitType;
  label: string;
  fullTitle: string;
  subtitle: string;
  requiredComponents: ComponentId[];
  defaultPlacements: Record<ComponentId, BayIndex | null>;
  standardWires: StandardWireTemplate[];
}

function emptyPlacements(): Record<ComponentId, BayIndex | null> {
  return {
    power: null,
    singleSwitch: null,
    doubleSwitch: null,
    switch1: null,
    switch2: null,
    lamp: null,
    lamp2: null,
  };
}

export const CIRCUIT_TYPE_SPECS: Record<CircuitType, CircuitTypeSpec> = {
  single: {
    id: 'single',
    label: 'یک پل',
    fullTitle: 'مدار کلید یک پل',
    subtitle: 'کنترل یک لامپ از یک نقطه',
    requiredComponents: ['power', 'singleSwitch', 'lamp'],
    defaultPlacements: {
      ...emptyPlacements(),
      power: 0,
      singleSwitch: 1,
      lamp: 3,
    },
    standardWires: [
      {
        id: 'sp-w-phase',
        from: 'power.L',
        to: 'sp.L',
        color: '#dc2626',
        label: 'فاز به کلید یک پل',
        laneZ: -1.15,
        laneY: 0.48,
      },
      {
        id: 'sp-w-lamp',
        from: 'sp.1',
        to: 'lamp.L',
        color: '#ca8a04',
        label: 'برگشت فاز به لامپ',
        laneZ: -0.95,
        laneY: 0.48,
      },
      {
        id: 'sp-w-neutral',
        from: 'lamp.N',
        to: 'power.N',
        color: '#2563eb',
        label: 'نول به لامپ',
        laneZ: 2.15,
        laneY: 0.32,
      },
    ],
  },
  double: {
    id: 'double',
    label: 'دوپل',
    fullTitle: 'مدار کلید دوپل',
    subtitle: 'کنترل مستقل دو لامپ از یک نقطه',
    requiredComponents: ['power', 'doubleSwitch', 'lamp', 'lamp2'],
    defaultPlacements: {
      ...emptyPlacements(),
      power: 0,
      doubleSwitch: 1,
      lamp: 2,
      lamp2: 3,
    },
    standardWires: [
      {
        id: 'dp-w-phase',
        from: 'power.L',
        to: 'dp.L',
        color: '#dc2626',
        label: 'فاز به مشترک کلید دوپل',
        laneZ: -1.15,
        laneY: 0.48,
      },
      {
        id: 'dp-w-l1',
        from: 'dp.1',
        to: 'lamp.L',
        color: '#d97706',
        label: 'خروجی پل ۱ به لامپ ۱',
        laneZ: -0.95,
        laneY: 0.56,
      },
      {
        id: 'dp-w-l2',
        from: 'dp.2',
        to: 'lamp2.L',
        color: '#7c3aed',
        label: 'خروجی پل ۲ به لامپ ۲',
        laneZ: -1.68,
        laneY: 0.34,
      },
      {
        id: 'dp-w-n12',
        from: 'lamp.N',
        to: 'lamp2.N',
        color: '#2563eb',
        label: 'نول مشترک لامپ ۱ و ۲',
        laneZ: 1.72,
        laneY: 0.36,
      },
      {
        id: 'dp-w-n0',
        from: 'lamp.N',
        to: 'power.N',
        color: '#2563eb',
        label: 'برگشت نول به منبع',
        laneZ: 2.18,
        laneY: 0.32,
      },
    ],
  },
  twoway: {
    id: 'twoway',
    label: 'تبدیل',
    fullTitle: 'مدار کلید تبدیل',
    subtitle: 'کنترل یک لامپ از دو نقطه مختلف',
    requiredComponents: ['power', 'switch1', 'switch2', 'lamp'],
    defaultPlacements: {
      ...emptyPlacements(),
      power: 0,
      switch1: 1,
      switch2: 2,
      lamp: 3,
    },
    standardWires: [
      {
        id: 'w-phase',
        from: 'power.L',
        to: 'switch1.COM',
        color: '#dc2626',
        label: 'فاز به مشترک کلید ۱',
        laneZ: -1.15,
        laneY: 0.48,
      },
      {
        id: 'w-t1',
        from: 'switch1.L1',
        to: 'switch2.L1',
        color: '#d97706',
        label: 'سیم رابط L1',
        laneZ: -1.12,
        laneY: 0.56,
      },
      {
        id: 'w-t2',
        from: 'switch1.L2',
        to: 'switch2.L2',
        color: '#7c3aed',
        label: 'سیم رابط L2',
        laneZ: 1.12,
        laneY: 0.56,
      },
      {
        id: 'w-lamp-l',
        from: 'switch2.COM',
        to: 'lamp.L',
        color: '#ca8a04',
        label: 'برگشت فاز به لامپ',
        laneZ: -0.78,
        laneY: 0.48,
      },
      {
        id: 'w-neutral',
        from: 'lamp.N',
        to: 'power.N',
        color: '#2563eb',
        label: 'نول سراسری به منبع',
        laneZ: 2.18,
        laneY: 0.32,
      },
    ],
  },
};

export const STANDARD_WIRES = CIRCUIT_TYPE_SPECS.twoway.standardWires;

export function makeWireColor(
  from: TerminalId,
  to: TerminalId,
  circuitType: CircuitType = 'twoway',
): {
  color: string;
  label: string;
  laneZ: number;
  laneY: number;
} {
  const pair = [from, to].sort().join('--');
  const pool = [
    ...CIRCUIT_TYPE_SPECS[circuitType].standardWires,
    ...CIRCUIT_TYPE_SPECS.single.standardWires,
    ...CIRCUIT_TYPE_SPECS.double.standardWires,
    ...CIRCUIT_TYPE_SPECS.twoway.standardWires,
  ];
  const match = pool.find((w) => [w.from, w.to].sort().join('--') === pair);
  if (match) {
    return {
      color: match.color,
      label: match.label,
      laneZ: match.laneZ,
      laneY: match.laneY,
    };
  }
  if (
    from === 'power.N' ||
    to === 'power.N' ||
    from === 'lamp.N' ||
    to === 'lamp.N' ||
    from === 'lamp2.N' ||
    to === 'lamp2.N'
  ) {
    return { color: '#2563eb', label: 'سیم نول', laneZ: 2.05, laneY: 0.36 };
  }
  if (from.endsWith('.L2') || to.endsWith('.L2') || from === 'dp.2' || to === 'dp.2') {
    return { color: '#7c3aed', label: 'سیم رابط سفارشی', laneZ: 1.35, laneY: 0.62 };
  }
  if (from.endsWith('.L1') || to.endsWith('.L1') || from === 'dp.1' || to === 'dp.1') {
    return { color: '#d97706', label: 'سیم رابط سفارشی', laneZ: -1.35, laneY: 0.62 };
  }
  return { color: '#dc2626', label: 'سیم فاز سفارشی', laneZ: -1.65, laneY: 0.56 };
}

export function createCircuitPreset(
  circuitType: CircuitType,
  kind: 'full' | 'unwired' | 'empty' = 'full',
): CircuitState {
  const spec = CIRCUIT_TYPE_SPECS[circuitType];
  return {
    circuitType,
    placements: kind === 'empty' ? emptyPlacements() : { ...spec.defaultPlacements },
    wires: kind === 'full' ? spec.standardWires.map((w) => ({ ...w })) : [],
    powerOn: kind !== 'empty',
    singleOn: true,
    dp1On: true,
    dp2On: true,
    switch1Pos: 'L1',
    switch2Pos: 'L1',
  };
}

export function createInitialCircuitState(): CircuitState {
  return createCircuitPreset('twoway', 'full');
}

export function getTerminalWorldPosition(
  terminalId: TerminalId,
  placements: Record<ComponentId, BayIndex | null>,
): [number, number, number] | null {
  const spec = TERMINAL_SPECS[terminalId];
  const bay = placements[spec.componentId];
  if (bay === null || bay === undefined) return null;
  const bayPos = BAY_POSITIONS[bay];
  return [
    bayPos[0] + spec.localPos[0],
    bayPos[1] + spec.localPos[1],
    bayPos[2] + spec.localPos[2],
  ];
}

export function wireExists(wires: WireEdge[], a: TerminalId, b: TerminalId): boolean {
  return wires.some((w) => (w.from === a && w.to === b) || (w.from === b && w.to === a));
}

export function wireMatchesPair(w: WireEdge, a: TerminalId, b: TerminalId): boolean {
  return (w.from === a && w.to === b) || (w.from === b && w.to === a);
}

interface GraphEdge {
  to: TerminalId;
  wireId: string | null;
  role: 'phase' | 'neutral' | 'traveler-l1' | 'traveler-l2';
}

function addUndirected(
  adj: Map<TerminalId, GraphEdge[]>,
  a: TerminalId,
  b: TerminalId,
  wireId: string | null,
  role: GraphEdge['role'],
) {
  if (!adj.has(a)) adj.set(a, []);
  if (!adj.has(b)) adj.set(b, []);
  adj.get(a)!.push({ to: b, wireId, role });
  adj.get(b)!.push({ to: a, wireId, role });
}

function classifyWireRole(w: WireEdge): GraphEdge['role'] {
  if (
    w.from === 'power.N' ||
    w.to === 'power.N' ||
    w.from === 'lamp.N' ||
    w.to === 'lamp.N' ||
    w.from === 'lamp2.N' ||
    w.to === 'lamp2.N'
  ) {
    return 'neutral';
  }
  if (w.from.endsWith('.L1') || w.to.endsWith('.L1') || w.from === 'dp.1' || w.to === 'dp.1') {
    return 'traveler-l1';
  }
  if (w.from.endsWith('.L2') || w.to.endsWith('.L2') || w.from === 'dp.2' || w.to === 'dp.2') {
    return 'traveler-l2';
  }
  return 'phase';
}

function bfsPath(
  adj: Map<TerminalId, GraphEdge[]>,
  start: TerminalId,
  goal: TerminalId,
): EnergizedSegment[] | null {
  const visited = new Set<TerminalId>([start]);
  const prev = new Map<TerminalId, { node: TerminalId; edge: GraphEdge }>();
  const queue: TerminalId[] = [start];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr === goal) {
      const segments: EnergizedSegment[] = [];
      let trace: TerminalId = goal;
      while (trace !== start) {
        const step = prev.get(trace)!;
        if (step.edge.wireId) {
          segments.push({
            wireId: step.edge.wireId,
            from: step.node,
            to: trace,
            role: step.edge.role,
          });
        }
        trace = step.node;
      }
      segments.reverse();
      return segments;
    }
    const edges = adj.get(curr) ?? [];
    for (const e of edges) {
      if (!visited.has(e.to)) {
        visited.add(e.to);
        prev.set(e.to, { node: curr, edge: e });
        queue.push(e.to);
      }
    }
  }
  return null;
}

function bfsReachable(adj: Map<TerminalId, GraphEdge[]>, start: TerminalId): Set<TerminalId> {
  const visited = new Set<TerminalId>([start]);
  const queue: TerminalId[] = [start];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const e of adj.get(curr) ?? []) {
      if (!visited.has(e.to)) {
        visited.add(e.to);
        queue.push(e.to);
      }
    }
  }
  return visited;
}

function solveLampPath(
  adj: Map<TerminalId, GraphEdge[]>,
  lampL: TerminalId,
  lampN: TerminalId,
): EnergizedSegment[] | null {
  const pL_to_lL = bfsPath(adj, 'power.L', lampL);
  const lN_to_pN = bfsPath(adj, lampN, 'power.N');
  if (pL_to_lL && lN_to_pN) return [...pL_to_lL, ...lN_to_pN];

  const pL_to_lN = bfsPath(adj, 'power.L', lampN);
  const lL_to_pN = bfsPath(adj, lampL, 'power.N');
  if (pL_to_lN && lL_to_pN) return [...pL_to_lN, ...lL_to_pN];

  return null;
}

export function solveCircuit(state: CircuitState): SolverResult {
  const spec = CIRCUIT_TYPE_SPECS[state.circuitType];
  const requiredCount = spec.requiredComponents.length;
  const placedCount = spec.requiredComponents.filter((id) => state.placements[id] !== null).length;

  const activeWires = state.wires.filter((w) => {
    const cA = TERMINAL_SPECS[w.from].componentId;
    const cB = TERMINAL_SPECS[w.to].componentId;
    return state.placements[cA] !== null && state.placements[cB] !== null;
  });

  const adj = new Map<TerminalId, GraphEdge[]>();
  const adjAllClosed = new Map<TerminalId, GraphEdge[]>();

  for (const w of activeWires) {
    const role = classifyWireRole(w);
    addUndirected(adj, w.from, w.to, w.id, role);
    addUndirected(adjAllClosed, w.from, w.to, w.id, role);
  }

  // Internal switch bridges (active state vs all-possible-closed check)
  if (state.placements.singleSwitch !== null) {
    if (state.singleOn) addUndirected(adj, 'sp.L', 'sp.1', null, 'phase');
    addUndirected(adjAllClosed, 'sp.L', 'sp.1', null, 'phase');
  }
  if (state.placements.doubleSwitch !== null) {
    if (state.dp1On) addUndirected(adj, 'dp.L', 'dp.1', null, 'traveler-l1');
    if (state.dp2On) addUndirected(adj, 'dp.L', 'dp.2', null, 'traveler-l2');
    addUndirected(adjAllClosed, 'dp.L', 'dp.1', null, 'traveler-l1');
    addUndirected(adjAllClosed, 'dp.L', 'dp.2', null, 'traveler-l2');
  }
  if (state.placements.switch1 !== null) {
    const target: TerminalId = state.switch1Pos === 'L1' ? 'switch1.L1' : 'switch1.L2';
    addUndirected(adj, 'switch1.COM', target, null, state.switch1Pos === 'L1' ? 'traveler-l1' : 'traveler-l2');
    addUndirected(adjAllClosed, 'switch1.COM', 'switch1.L1', null, 'traveler-l1');
    addUndirected(adjAllClosed, 'switch1.COM', 'switch1.L2', null, 'traveler-l2');
  }
  if (state.placements.switch2 !== null) {
    const target: TerminalId = state.switch2Pos === 'L1' ? 'switch2.L1' : 'switch2.L2';
    addUndirected(adj, 'switch2.COM', target, null, state.switch2Pos === 'L1' ? 'traveler-l1' : 'traveler-l2');
    addUndirected(adjAllClosed, 'switch2.COM', 'switch2.L1', null, 'traveler-l1');
    addUndirected(adjAllClosed, 'switch2.COM', 'switch2.L2', null, 'traveler-l2');
  }

  const hasPower = state.placements.power !== null;
  const hasLamp1 = state.placements.lamp !== null;
  const hasLamp2 = state.placements.lamp2 !== null;

  const neutralTerminals = hasPower ? bfsReachable(adj, 'power.N') : new Set<TerminalId>();
  const liveTerminals =
    hasPower && state.powerOn ? bfsReachable(adj, 'power.L') : new Set<TerminalId>();

  if (placedCount < requiredCount) {
    return {
      lampLit: false,
      lamp1Lit: false,
      lamp2Lit: false,
      shortCircuit: false,
      activeTraveler: 'none',
      energizedWireIds: new Set(),
      flowSegments: [],
      liveTerminals,
      neutralTerminals,
      statusCode: 'missing-parts',
      statusTitle: 'مدار ناقص است',
      statusDetail: `${placedCount} از ${requiredCount} قطعه روی برد نصب شده`,
      placedCount,
      requiredCount,
      wiredCount: activeWires.length,
      standardWireCount: spec.standardWires.length,
    };
  }

  if (hasPower && state.powerOn) {
    const shortPath = bfsPath(adj, 'power.L', 'power.N');
    if (shortPath !== null) {
      return {
        lampLit: false,
        lamp1Lit: false,
        lamp2Lit: false,
        shortCircuit: true,
        activeTraveler: 'none',
        energizedWireIds: new Set(shortPath.map((s) => s.wireId)),
        flowSegments: shortPath,
        liveTerminals,
        neutralTerminals,
        statusCode: 'short-circuit',
        statusTitle: 'اتصال کوتاه',
        statusDetail: 'فاز و نول مستقیماً به هم متصل شده‌اند',
        placedCount,
        requiredCount,
        wiredCount: activeWires.length,
        standardWireCount: spec.standardWires.length,
      };
    }
  }

  if (!state.powerOn) {
    return {
      lampLit: false,
      lamp1Lit: false,
      lamp2Lit: false,
      shortCircuit: false,
      activeTraveler: 'none',
      energizedWireIds: new Set(),
      flowSegments: [],
      liveTerminals: new Set(),
      neutralTerminals,
      statusCode: 'power-off',
      statusTitle: 'برق اصلی قطع است',
      statusDetail: 'کلید مینیاتوری را روشن کنید',
      placedCount,
      requiredCount,
      wiredCount: activeWires.length,
      standardWireCount: spec.standardWires.length,
    };
  }

  const segs1 = hasPower && hasLamp1 ? solveLampPath(adj, 'lamp.L', 'lamp.N') : null;
  const segs2 = hasPower && hasLamp2 ? solveLampPath(adj, 'lamp2.L', 'lamp2.N') : null;

  const lamp1Lit = Boolean(segs1);
  const lamp2Lit = Boolean(segs2);
  const lampLit = lamp1Lit || lamp2Lit;

  if (lampLit) {
    // Deduplicate flow segments while preserving direction
    const combined: EnergizedSegment[] = [];
    const seenKeys = new Set<string>();
    for (const s of [...(segs1 ?? []), ...(segs2 ?? [])]) {
      const k = `${s.wireId}:${s.from}->${s.to}`;
      if (!seenKeys.has(k)) {
        seenKeys.add(k);
        combined.push(s);
      }
    }
    const energizedWireIds = new Set(combined.map((s) => s.wireId));
    const usesL1 = combined.some((s) => s.role === 'traveler-l1');
    const usesL2 = combined.some((s) => s.role === 'traveler-l2');
    const activeTraveler: SolverResult['activeTraveler'] =
      usesL1 && usesL2 ? 'mixed' : usesL1 ? 'L1' : usesL2 ? 'L2' : 'none';

    let statusTitle = 'لامپ روشن';
    let statusDetail = 'مدار بسته و جریان برقرار است';

    if (state.circuitType === 'double') {
      if (lamp1Lit && lamp2Lit) {
        statusTitle = 'هر دو لامپ روشن';
        statusDetail = 'پل ۱ و پل ۲ هر دو متصل هستند';
      } else if (lamp1Lit) {
        statusTitle = 'لامپ ۱ روشن';
        statusDetail = 'فقط پل ۱ کلید دوپل وصل است';
      } else {
        statusTitle = 'لامپ ۲ روشن';
        statusDetail = 'فقط پل ۲ کلید دوپل وصل است';
      }
    } else if (state.circuitType === 'twoway') {
      statusDetail =
        activeTraveler === 'L1'
          ? 'جریان از سیم رابط L1 می‌گذرد'
          : activeTraveler === 'L2'
            ? 'جریان از سیم رابط L2 می‌گذرد'
            : activeTraveler === 'mixed'
              ? 'جریان از مسیر رابط ضربدری می‌گذرد'
              : 'مدار بسته و لامپ روشن است';
    } else {
      statusDetail = 'کلید یک پل وصل است و جریان عبور می‌کند';
    }

    return {
      lampLit,
      lamp1Lit,
      lamp2Lit,
      shortCircuit: false,
      activeTraveler,
      energizedWireIds,
      flowSegments: combined,
      liveTerminals,
      neutralTerminals,
      statusCode: 'lit',
      statusTitle,
      statusDetail,
      placedCount,
      requiredCount,
      wiredCount: activeWires.length,
      standardWireCount: spec.standardWires.length,
    };
  }

  const completable =
    (hasLamp1 && solveLampPath(adjAllClosed, 'lamp.L', 'lamp.N') !== null) ||
    (hasLamp2 && solveLampPath(adjAllClosed, 'lamp2.L', 'lamp2.N') !== null);

  if (completable) {
    return {
      lampLit: false,
      lamp1Lit: false,
      lamp2Lit: false,
      shortCircuit: false,
      activeTraveler: 'none',
      energizedWireIds: new Set(),
      flowSegments: [],
      liveTerminals,
      neutralTerminals,
      statusCode: 'off-switch',
      statusTitle: state.circuitType === 'double' ? 'لامپ‌ها خاموش' : 'لامپ خاموش',
      statusDetail:
        state.circuitType === 'twoway'
          ? 'مسیر کلیدها باز است؛ هر کلیدی را بزنید روشن می‌شود'
          : 'مدار باز است؛ کلید را بزنید تا لامپ روشن شود',
      placedCount,
      requiredCount,
      wiredCount: activeWires.length,
      standardWireCount: spec.standardWires.length,
    };
  }

  return {
    lampLit: false,
    lamp1Lit: false,
    lamp2Lit: false,
    shortCircuit: false,
    activeTraveler: 'none',
    energizedWireIds: new Set(),
    flowSegments: [],
    liveTerminals,
    neutralTerminals,
    statusCode: 'incomplete',
    statusTitle: 'سیم‌کشی ناقص',
    statusDetail: 'برای بستن مدار، سیم‌های بین ترمینال‌ها را متصل کنید',
    placedCount,
    requiredCount,
    wiredCount: activeWires.length,
    standardWireCount: spec.standardWires.length,
  };
}
