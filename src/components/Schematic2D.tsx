import {
  ALL_COMPONENT_IDS,
  BAY_LABELS,
  COMPONENT_META,
  TERMINAL_SPECS,
} from '../circuit/solver';
import {
  BayIndex,
  CircuitState,
  ComponentId,
  LightingPreset,
  SolverResult,
  TerminalId,
  ToolMode,
} from '../circuit/types';

interface Schematic2DProps {
  circuitState: CircuitState;
  solverResult: SolverResult;
  toolMode: ToolMode;
  pendingTerminal: TerminalId | null;
  lightingPreset: LightingPreset;
  onTogglePower: () => void;
  onToggleSwitch: (id: 'switch1' | 'switch2' | 'single' | 'dp1' | 'dp2') => void;
  onBayClick: (bayIndex: BayIndex) => void;
  onTerminalClick: (terminalId: TerminalId) => void;
  onWireClick: (wireId: string) => void;
}

const BAY_X: Record<BayIndex, number> = {
  0: 150,
  1: 400,
  2: 650,
  3: 900,
};
const BAY_Y = 230;

const LOCAL_TERM_2D: Record<TerminalId, [number, number]> = {
  'power.L': [68, -68],
  'power.N': [68, 68],
  'sp.L': [-74, 0],
  'sp.1': [74, 0],
  'dp.L': [-74, 0],
  'dp.1': [74, -56],
  'dp.2': [74, 56],
  'switch1.COM': [-74, 0],
  'switch1.L1': [74, -56],
  'switch1.L2': [74, 56],
  'switch2.COM': [74, 0],
  'switch2.L1': [-74, -56],
  'switch2.L2': [-74, 56],
  'lamp.L': [-72, -32],
  'lamp.N': [-72, 32],
  'lamp2.L': [-72, -32],
  'lamp2.N': [-72, 32],
};

function getTerm2D(tid: TerminalId, placements: CircuitState['placements']): [number, number] | null {
  const comp = TERMINAL_SPECS[tid].componentId;
  const bay = placements[comp];
  if (bay === null) return null;
  const [lx, ly] = LOCAL_TERM_2D[tid];
  return [BAY_X[bay] + lx, BAY_Y + ly];
}

function buildWirePath2D(
  a: [number, number],
  b: [number, number],
  from: TerminalId,
  to: TerminalId,
): string {
  const isNeutralSpan =
    (from.endsWith('.N') && to === 'power.N') ||
    (from === 'power.N' && to.endsWith('.N'));
  if (isNeutralSpan && Math.abs(a[0] - b[0]) > 200) {
    const channelY = 392;
    return `M ${a[0]} ${a[1]} L ${a[0]} ${channelY} L ${b[0]} ${channelY} L ${b[0]} ${b[1]}`;
  }
  const isLampNeutralPair =
    (from === 'lamp.N' && to === 'lamp2.N') || (from === 'lamp2.N' && to === 'lamp.N');
  if (isLampNeutralPair) {
    const channelY = 356;
    return `M ${a[0]} ${a[1]} L ${a[0]} ${channelY} L ${b[0]} ${channelY} L ${b[0]} ${b[1]}`;
  }
  const dx = Math.abs(a[0] - b[0]);
  if (dx > 340) {
    const dirY = (from === 'dp.2' || to === 'dp.2') ? 82 : (a[1] + b[1]) * 0.5 < BAY_Y ? 90 : 362;
    return `M ${a[0]} ${a[1]} L ${a[0]} ${dirY} L ${b[0]} ${dirY} L ${b[0]} ${b[1]}`;
  }
  const mx = (a[0] + b[0]) * 0.5;
  return `M ${a[0]} ${a[1]} C ${mx} ${a[1]}, ${mx} ${b[1]}, ${b[0]} ${b[1]}`;
}

export function Schematic2D({
  circuitState,
  solverResult,
  toolMode,
  pendingTerminal,
  lightingPreset,
  onTogglePower,
  onToggleSwitch,
  onBayClick,
  onTerminalClick,
  onWireClick,
}: Schematic2DProps) {
  const dark = lightingPreset === 'evening';
  const bg = dark ? '#0f1722' : '#f4f6f9';
  const gridStroke = dark ? 'rgba(148,163,184,0.1)' : 'rgba(100,116,139,0.14)';
  const cardFill = dark ? '#16202d' : '#ffffff';
  const cardStroke = dark ? '#334155' : '#cbd5e1';
  const ink = dark ? '#e2e8f0' : '#0f172a';
  const muted = dark ? '#94a3b8' : '#64748b';

  const getComponentAtBay = (bay: BayIndex): ComponentId | null => {
    for (const cid of ALL_COMPONENT_IDS) {
      if (circuitState.placements[cid] === bay) return cid;
    }
    return null;
  };

  const schematicCode =
    circuitState.circuitType === 'single'
      ? 'SINGLE-POLE SWITCH SCHEMATIC · 220V ~ 50Hz'
      : circuitState.circuitType === 'double'
        ? 'DOUBLE-GANG SWITCH SCHEMATIC · 220V ~ 50Hz'
        : 'TWO-WAY SPDT SCHEMATIC · 220V ~ 50Hz';

  return (
    <div
      className="w-full h-full flex items-center justify-center px-4 pt-16 pb-36"
      style={{ backgroundColor: bg }}
    >
      <svg
        viewBox="0 0 1050 460"
        className="w-full h-full max-w-[1160px] max-h-[540px]"
        role="img"
        aria-label="نقشه شماتیک دوبعدی مدار روشنایی"
      >
        <defs>
          <pattern id="schem-grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke={gridStroke} strokeWidth="1" />
          </pattern>
          <radialGradient id="lamp-glow-2d" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#f59e0b" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
          <style>{`
            @keyframes flowDash {
              from { stroke-dashoffset: 24; }
              to { stroke-dashoffset: 0; }
            }
            @keyframes flowDashRev {
              from { stroke-dashoffset: 0; }
              to { stroke-dashoffset: 24; }
            }
          `}</style>
        </defs>

        {/* Drafting board background */}
        <rect
          x="18"
          y="18"
          width="1014"
          height="424"
          rx="14"
          fill={dark ? '#111924' : '#ffffff'}
          stroke={cardStroke}
          strokeWidth="1.5"
        />
        <rect x="26" y="26" width="998" height="408" rx="10" fill="url(#schem-grid)" />

        <text
          x="48"
          y="54"
          fontSize="12"
          fontFamily="JetBrains Mono, monospace"
          fill={muted}
          direction="ltr"
        >
          {schematicCode}
        </text>
        <text
          x="1002"
          y="54"
          textAnchor="end"
          fontSize="13"
          fontWeight="600"
          fill={ink}
          direction="rtl"
          opacity="0.82"
        >
          مدرس امیر حسینی زاد
        </text>

        {/* Wires */}
        {circuitState.wires.map((w) => {
          const pA = getTerm2D(w.from, circuitState.placements);
          const pB = getTerm2D(w.to, circuitState.placements);
          if (!pA || !pB) return null;
          const d = buildWirePath2D(pA, pB, w.from, w.to);
          const energized = solverResult.energizedWireIds.has(w.id);
          const seg = solverResult.flowSegments.find((s) => s.wireId === w.id);
          const forward = !seg || seg.from === w.from;

          return (
            <g
              key={w.id}
              onClick={() => toolMode === 'wire' && onWireClick(w.id)}
              style={{ cursor: toolMode === 'wire' ? 'pointer' : 'default' }}
            >
              <path d={d} fill="none" stroke="transparent" strokeWidth="16" />
              <path
                d={d}
                fill="none"
                stroke={solverResult.shortCircuit && energized ? '#ef4444' : w.color}
                strokeWidth={energized ? '4.5' : '3.5'}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={energized || solverResult.shortCircuit ? 1 : 0.8}
              />
              {energized && (solverResult.lampLit || solverResult.shortCircuit) && (
                <path
                  d={d}
                  fill="none"
                  stroke={solverResult.shortCircuit ? '#fee2e2' : '#fef9c3'}
                  strokeWidth="2.2"
                  strokeDasharray="6 18"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{
                    animation: `${forward ? 'flowDash' : 'flowDashRev'} ${solverResult.shortCircuit ? '0.35s' : '0.9s'} linear infinite`,
                  }}
                />
              )}
            </g>
          );
        })}

        {/* 4 Mounting Bays */}
        {([0, 1, 2, 3] as BayIndex[]).map((bay) => {
          const cx = BAY_X[bay];
          const compId = getComponentAtBay(bay);
          const isPlaceMode = toolMode === 'place';

          return (
            <g
              key={bay}
              transform={`translate(${cx}, ${BAY_Y})`}
              onClick={() => isPlaceMode && onBayClick(bay)}
              style={{ cursor: isPlaceMode ? 'pointer' : 'default' }}
            >
              <rect
                x="-90"
                y="-102"
                width="180"
                height="204"
                rx="12"
                fill={compId ? cardFill : dark ? 'rgba(30,41,59,0.35)' : 'rgba(226,232,240,0.45)'}
                stroke={isPlaceMode ? (compId ? '#94a3b8' : '#d97706') : cardStroke}
                strokeWidth={isPlaceMode && !compId ? '2.5' : '1.5'}
                strokeDasharray={compId ? undefined : '7 5'}
              />

              <text
                x="0"
                y="-116"
                textAnchor="middle"
                fontSize="12"
                fontFamily="JetBrains Mono, monospace"
                fill={muted}
              >
                BAY {BAY_LABELS[bay]}
              </text>

              {!compId && (
                <text
                  x="0"
                  y="4"
                  textAnchor="middle"
                  fontSize="13"
                  fill={isPlaceMode ? '#d97706' : muted}
                >
                  {isPlaceMode ? 'برای نصب کلیک کنید' : 'جایگاه خالی'}
                </text>
              )}

              {compId && (
                <>
                  <text
                    x="0"
                    y="88"
                    textAnchor="middle"
                    fontSize="12.5"
                    fontWeight="600"
                    fill={ink}
                  >
                    {COMPONENT_META[compId].shortName}
                  </text>

                  {/* POWER SUPPLY / MCB */}
                  {compId === 'power' && (
                    <g
                      onClick={(e) => {
                        if (toolMode === 'simulate') {
                          e.stopPropagation();
                          onTogglePower();
                        }
                      }}
                      style={{ cursor: toolMode === 'simulate' ? 'pointer' : 'inherit' }}
                    >
                      <rect
                        x="-58"
                        y="-48"
                        width="86"
                        height="96"
                        rx="8"
                        fill={dark ? '#1e293b' : '#f1f5f9'}
                        stroke={circuitState.powerOn ? '#10b981' : '#94a3b8'}
                        strokeWidth="2"
                      />
                      <text
                        x="-15"
                        y="-22"
                        textAnchor="middle"
                        fontSize="11"
                        fontFamily="JetBrains Mono, monospace"
                        fill={muted}
                      >
                        220V~
                      </text>
                      <rect
                        x="-32"
                        y={circuitState.powerOn ? '-10' : '4'}
                        width="34"
                        height="20"
                        rx="4"
                        fill={circuitState.powerOn ? '#dc2626' : '#64748b'}
                      />
                      <text
                        x="-15"
                        y="38"
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="600"
                        fill={circuitState.powerOn ? '#059669' : muted}
                      >
                        {circuitState.powerOn ? 'روشن' : 'قطع'}
                      </text>
                      <path
                        d="M 28 -26 L 46 -26 L 46 -68 L 68 -68"
                        fill="none"
                        stroke="#dc2626"
                        strokeWidth="2.5"
                      />
                      <path
                        d="M 28 26 L 46 26 L 46 68 L 68 68"
                        fill="none"
                        stroke="#2563eb"
                        strokeWidth="2.5"
                      />
                    </g>
                  )}

                  {/* SINGLE-POLE SWITCH */}
                  {compId === 'singleSwitch' && (
                    <g
                      onClick={(e) => {
                        if (toolMode === 'simulate') {
                          e.stopPropagation();
                          onToggleSwitch('single');
                        }
                      }}
                      style={{ cursor: toolMode === 'simulate' ? 'pointer' : 'inherit' }}
                    >
                      <rect x="-74" y="-76" width="148" height="148" fill="transparent" />
                      <line x1="-74" y1="0" x2="-34" y2="0" stroke={ink} strokeWidth="3" />
                      <line x1="34" y1="0" x2="74" y2="0" stroke="#ca8a04" strokeWidth="3" />
                      <circle cx="-34" cy="0" r="6" fill={ink} />
                      <circle cx="34" cy="0" r="6" fill="#ca8a04" />
                      <line
                        x1="-34"
                        y1="0"
                        x2="32"
                        y2={circuitState.singleOn ? '0' : '-34'}
                        stroke="#dc2626"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                      />
                      <text
                        x="0"
                        y="-58"
                        textAnchor="middle"
                        fontSize="11.5"
                        fontWeight="600"
                        fill={circuitState.singleOn ? '#059669' : muted}
                      >
                        {circuitState.singleOn ? 'وصل' : 'قطع'}
                      </text>
                    </g>
                  )}

                  {/* DOUBLE-GANG SWITCH */}
                  {compId === 'doubleSwitch' && (
                    <g>
                      {/* Shared Phase L busbar */}
                      <line x1="-74" y1="0" x2="-46" y2="0" stroke="#dc2626" strokeWidth="3" />
                      <line x1="-46" y1="-56" x2="-46" y2="56" stroke="#dc2626" strokeWidth="3" />
                      {/* Pole 1 clickable region */}
                      <g
                        onClick={(e) => {
                          if (toolMode === 'simulate') {
                            e.stopPropagation();
                            onToggleSwitch('dp1');
                          }
                        }}
                        style={{ cursor: toolMode === 'simulate' ? 'pointer' : 'inherit' }}
                      >
                        <rect x="-46" y="-82" width="120" height="68" fill="transparent" />
                        <line x1="34" y1="-56" x2="74" y2="-56" stroke="#d97706" strokeWidth="3" />
                        <circle cx="-46" cy="-56" r="5.5" fill="#dc2626" />
                        <circle cx="34" cy="-56" r="5.5" fill="#d97706" />
                        <line
                          x1="-46"
                          y1="-56"
                          x2="32"
                          y2={circuitState.dp1On ? '-56' : '-82'}
                          stroke="#d97706"
                          strokeWidth="4.5"
                          strokeLinecap="round"
                        />
                        <text x="0" y="-76" textAnchor="middle" fontSize="10.5" fontWeight="600" fill={muted}>
                          پل ۱: {circuitState.dp1On ? 'وصل' : 'قطع'}
                        </text>
                      </g>
                      {/* Pole 2 clickable region */}
                      <g
                        onClick={(e) => {
                          if (toolMode === 'simulate') {
                            e.stopPropagation();
                            onToggleSwitch('dp2');
                          }
                        }}
                        style={{ cursor: toolMode === 'simulate' ? 'pointer' : 'inherit' }}
                      >
                        <rect x="-46" y="14" width="120" height="68" fill="transparent" />
                        <line x1="34" y1="56" x2="74" y2="56" stroke="#7c3aed" strokeWidth="3" />
                        <circle cx="-46" cy="56" r="5.5" fill="#dc2626" />
                        <circle cx="34" cy="56" r="5.5" fill="#7c3aed" />
                        <line
                          x1="-46"
                          y1="56"
                          x2="32"
                          y2={circuitState.dp2On ? '56' : '30'}
                          stroke="#7c3aed"
                          strokeWidth="4.5"
                          strokeLinecap="round"
                        />
                        <text x="0" y="24" textAnchor="middle" fontSize="10.5" fontWeight="600" fill={muted}>
                          پل ۲: {circuitState.dp2On ? 'وصل' : 'قطع'}
                        </text>
                      </g>
                    </g>
                  )}

                  {/* SPDT SWITCH 1 */}
                  {compId === 'switch1' && (
                    <g
                      onClick={(e) => {
                        if (toolMode === 'simulate') {
                          e.stopPropagation();
                          onToggleSwitch('switch1');
                        }
                      }}
                      style={{ cursor: toolMode === 'simulate' ? 'pointer' : 'inherit' }}
                    >
                      <rect x="-74" y="-76" width="148" height="148" fill="transparent" />
                      <line x1="-74" y1="0" x2="-36" y2="0" stroke={ink} strokeWidth="3" />
                      <line x1="36" y1="-56" x2="74" y2="-56" stroke="#d97706" strokeWidth="3" />
                      <line x1="36" y1="56" x2="74" y2="56" stroke="#7c3aed" strokeWidth="3" />
                      <circle cx="-36" cy="0" r="6" fill={ink} />
                      <circle cx="36" cy="-56" r="6" fill="#d97706" />
                      <circle cx="36" cy="56" r="6" fill="#7c3aed" />
                      <line
                        x1="-36"
                        y1="0"
                        x2="34"
                        y2={circuitState.switch1Pos === 'L1' ? '-52' : '52'}
                        stroke="#d97706"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                      />
                      <text x="0" y="-76" textAnchor="middle" fontSize="11" fontWeight="600" fill={muted}>
                        وضعیت: {circuitState.switch1Pos}
                      </text>
                    </g>
                  )}

                  {/* SPDT SWITCH 2 */}
                  {compId === 'switch2' && (
                    <g
                      onClick={(e) => {
                        if (toolMode === 'simulate') {
                          e.stopPropagation();
                          onToggleSwitch('switch2');
                        }
                      }}
                      style={{ cursor: toolMode === 'simulate' ? 'pointer' : 'inherit' }}
                    >
                      <rect x="-74" y="-76" width="148" height="148" fill="transparent" />
                      <line x1="74" y1="0" x2="36" y2="0" stroke={ink} strokeWidth="3" />
                      <line x1="-36" y1="-56" x2="-74" y2="-56" stroke="#d97706" strokeWidth="3" />
                      <line x1="-36" y1="56" x2="-74" y2="56" stroke="#7c3aed" strokeWidth="3" />
                      <circle cx="36" cy="0" r="6" fill={ink} />
                      <circle cx="-36" cy="-56" r="6" fill="#d97706" />
                      <circle cx="-36" cy="56" r="6" fill="#7c3aed" />
                      <line
                        x1="36"
                        y1="0"
                        x2="-34"
                        y2={circuitState.switch2Pos === 'L1' ? '-52' : '52'}
                        stroke="#d97706"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                      />
                      <text x="0" y="-76" textAnchor="middle" fontSize="11" fontWeight="600" fill={muted}>
                        وضعیت: {circuitState.switch2Pos}
                      </text>
                    </g>
                  )}

                  {/* LAMPS (1 & 2) */}
                  {(compId === 'lamp' || compId === 'lamp2') && (() => {
                    const isLit = compId === 'lamp' ? solverResult.lamp1Lit : solverResult.lamp2Lit;
                    const feedColor = compId === 'lamp' ? '#ca8a04' : '#7c3aed';
                    return (
                      <g>
                        {isLit && <circle cx="18" cy="0" r="68" fill="url(#lamp-glow-2d)" />}
                        <path d="M -72 -32 L -20 -32 L -6 -16" fill="none" stroke={feedColor} strokeWidth="2.8" />
                        <path d="M -72 32 L -20 32 L -6 16" fill="none" stroke="#2563eb" strokeWidth="2.8" />
                        <circle
                          cx="18"
                          cy="0"
                          r="36"
                          fill={isLit ? '#fef08a' : dark ? '#1e293b' : '#f8fafc'}
                          stroke={isLit ? '#d97706' : ink}
                          strokeWidth="2.5"
                        />
                        <path
                          d="M -6 -24 L 42 24 M 42 -24 L -6 24"
                          stroke={isLit ? '#b45309' : muted}
                          strokeWidth="2"
                        />
                        <text
                          x="18"
                          y="-48"
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight="600"
                          fill={isLit ? '#b45309' : muted}
                        >
                          {isLit ? 'روشن' : 'خاموش'}
                        </text>
                      </g>
                    );
                  })()}

                  {/* Interactive terminal pins */}
                  {COMPONENT_META[compId].terminals.map((tid) => {
                    const spec = TERMINAL_SPECS[tid];
                    const [lx, ly] = LOCAL_TERM_2D[tid];
                    const isPending = pendingTerminal === tid;
                    const labelOnRight = lx < 0;
                    return (
                      <g
                        key={tid}
                        transform={`translate(${lx}, ${ly})`}
                        onClick={(e) => {
                          if (toolMode === 'wire') {
                            e.stopPropagation();
                            onTerminalClick(tid);
                          }
                        }}
                        style={{ cursor: toolMode === 'wire' ? 'crosshair' : 'default' }}
                      >
                        {toolMode === 'wire' && (
                          <circle
                            r={isPending ? 15 : 12}
                            fill="transparent"
                            stroke={isPending ? '#f59e0b' : '#38bdf8'}
                            strokeWidth={isPending ? '2.5' : '1.2'}
                            opacity={isPending ? 1 : 0.65}
                          />
                        )}
                        <circle
                          r="7"
                          fill={spec.accentHex}
                          stroke={dark ? '#0f172a' : '#ffffff'}
                          strokeWidth="2"
                        />
                        <text
                          x={labelOnRight ? 13 : -13}
                          y="4"
                          textAnchor={labelOnRight ? 'start' : 'end'}
                          fontSize="10.5"
                          fontWeight="600"
                          fontFamily="JetBrains Mono, monospace"
                          fill={ink}
                        >
                          {spec.shortLabel}
                        </text>
                      </g>
                    );
                  })}
                </>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
