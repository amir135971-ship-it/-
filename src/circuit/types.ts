export type CircuitType = 'single' | 'double' | 'twoway';

export type ComponentId =
  | 'power'
  | 'singleSwitch'
  | 'doubleSwitch'
  | 'switch1'
  | 'switch2'
  | 'lamp'
  | 'lamp2';

export type BayIndex = 0 | 1 | 2 | 3;

export type SwitchPosition = 'L1' | 'L2';

export type TerminalId =
  | 'power.L'
  | 'power.N'
  | 'sp.L'
  | 'sp.1'
  | 'dp.L'
  | 'dp.1'
  | 'dp.2'
  | 'switch1.COM'
  | 'switch1.L1'
  | 'switch1.L2'
  | 'switch2.COM'
  | 'switch2.L1'
  | 'switch2.L2'
  | 'lamp.L'
  | 'lamp.N'
  | 'lamp2.L'
  | 'lamp2.N';

export interface WireEdge {
  id: string;
  from: TerminalId;
  to: TerminalId;
  color: string;
  label: string;
  laneZ?: number;
  laneY?: number;
}

export interface CircuitState {
  circuitType: CircuitType;
  /** Maps each component id to a bay index (0..3), or null if not placed on board */
  placements: Record<ComponentId, BayIndex | null>;
  wires: WireEdge[];
  powerOn: boolean;
  /** Single-pole switch state (ON/OFF) */
  singleOn: boolean;
  /** Double-gang switch pole 1 & pole 2 states */
  dp1On: boolean;
  dp2On: boolean;
  /** Two-way SPDT switch states */
  switch1Pos: SwitchPosition;
  switch2Pos: SwitchPosition;
}

export interface EnergizedSegment {
  wireId: string;
  from: TerminalId;
  to: TerminalId;
  role: 'phase' | 'neutral' | 'traveler-l1' | 'traveler-l2';
}

export interface SolverResult {
  /** True if at least one lamp is illuminated */
  lampLit: boolean;
  lamp1Lit: boolean;
  lamp2Lit: boolean;
  shortCircuit: boolean;
  activeTraveler: 'L1' | 'L2' | 'mixed' | 'none';
  energizedWireIds: Set<string>;
  flowSegments: EnergizedSegment[];
  liveTerminals: Set<TerminalId>;
  neutralTerminals: Set<TerminalId>;
  statusCode: 'lit' | 'off-switch' | 'power-off' | 'incomplete' | 'short-circuit' | 'missing-parts';
  statusTitle: string;
  statusDetail: string;
  placedCount: number;
  requiredCount: number;
  wiredCount: number;
  standardWireCount: number;
}

export type ToolMode = 'simulate' | 'place' | 'wire';

export type ViewMode = '3d' | '2d';

export type CameraPreset = 'isometric' | 'top' | 'switches' | 'lamp';

export type LightingPreset = 'studio' | 'evening';

export interface TerminalSpec {
  id: TerminalId;
  componentId: ComponentId;
  shortLabel: string;
  persianLabel: string;
  localPos: [number, number, number];
  accentHex: string;
}

export interface ComponentMeta {
  id: ComponentId;
  name: string;
  shortName: string;
  description: string;
  terminals: TerminalId[];
}
