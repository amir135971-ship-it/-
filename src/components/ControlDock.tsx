import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Layers,
  Lightbulb,
  Moon,
  Power,
  RotateCcw,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  BAY_LABELS,
  CIRCUIT_TYPE_SPECS,
  COMPONENT_META,
  wireExists,
} from '../circuit/solver';
import {
  CameraPreset,
  CircuitState,
  CircuitType,
  ComponentId,
  LightingPreset,
  SolverResult,
  TerminalId,
  ToolMode,
  ViewMode,
} from '../circuit/types';

type DockTab = 'build' | 'wire' | 'learn';

interface ControlDockProps {
  circuitState: CircuitState;
  solverResult: SolverResult;
  toolMode: ToolMode;
  viewMode: ViewMode;
  selectedComponentToPlace: ComponentId | null;
  pendingTerminal: TerminalId | null;
  exploded: number;
  lightingPreset: LightingPreset;
  soundEnabled: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onSelectCircuitType: (type: CircuitType) => void;
  onSetToolMode: (mode: ToolMode) => void;
  onSelectComponentToPlace: (id: ComponentId | null) => void;
  onRemoveComponent: (id: ComponentId) => void;
  onLoadPresetLayout: (kind: 'full' | 'unwired' | 'empty') => void;
  onTogglePower: () => void;
  onToggleSwitch: (id: 'switch1' | 'switch2' | 'single' | 'dp1' | 'dp2') => void;
  onToggleStandardWire: (from: TerminalId, to: TerminalId) => void;
  onAutoWire: () => void;
  onClearWires: () => void;
  onSetExploded: (val: number) => void;
  onCameraPreset: (preset: CameraPreset) => void;
  onToggleLighting: () => void;
  onToggleSound: () => void;
}

export function ControlDock({
  circuitState,
  solverResult,
  toolMode,
  viewMode,
  selectedComponentToPlace,
  pendingTerminal,
  exploded,
  lightingPreset,
  soundEnabled,
  collapsed,
  onToggleCollapse,
  onSelectCircuitType,
  onSetToolMode,
  onSelectComponentToPlace,
  onRemoveComponent,
  onLoadPresetLayout,
  onTogglePower,
  onToggleSwitch,
  onToggleStandardWire,
  onAutoWire,
  onClearWires,
  onSetExploded,
  onCameraPreset,
  onToggleLighting,
  onToggleSound,
}: ControlDockProps) {
  const [tab, setTab] = useState<DockTab>('build');
  const dark = lightingPreset === 'evening';
  const spec = CIRCUIT_TYPE_SPECS[circuitState.circuitType];

  const surfaceCls = dark
    ? 'bg-[#111827]/94 border-slate-700/80 text-slate-100'
    : 'bg-[#ffffff]/95 border-slate-300/85 text-slate-900';
  const mutedText = dark ? 'text-slate-400' : 'text-slate-500';
  const segBg = dark ? 'bg-slate-800/90' : 'bg-slate-100';
  const btnInactive = dark
    ? 'text-slate-300 hover:text-white hover:bg-slate-700/70'
    : 'text-slate-700 hover:text-slate-950 hover:bg-slate-200/70';
  const btnActive = dark
    ? 'bg-slate-700 text-amber-300 shadow-sm'
    : 'bg-white text-amber-800 shadow-sm';
  const hairline = dark ? 'border-slate-700/70' : 'border-slate-200';

  const switchTab = (next: DockTab) => {
    setTab(next);
    if (next === 'wire') onSetToolMode('wire');
    else if (next === 'build' && toolMode === 'wire') onSetToolMode('simulate');
  };

  // Dynamic truth table per circuit type
  const truthEntries =
    circuitState.circuitType === 'single'
      ? [
          {
            key: 'sp-off',
            top: 'قطع (OFF)',
            bottom: 'خاموش',
            active: !circuitState.singleOn,
          },
          {
            key: 'sp-on',
            top: 'وصل (ON)',
            bottom: 'لامپ روشن',
            active: circuitState.singleOn,
          },
        ]
      : circuitState.circuitType === 'double'
        ? [
            {
              key: 'dp-00',
              top: 'قطع / قطع',
              bottom: 'هر دو خاموش',
              active: !circuitState.dp1On && !circuitState.dp2On,
            },
            {
              key: 'dp-10',
              top: 'وصل / قطع',
              bottom: 'لامپ ۱ روشن',
              active: circuitState.dp1On && !circuitState.dp2On,
            },
            {
              key: 'dp-01',
              top: 'قطع / وصل',
              bottom: 'لامپ ۲ روشن',
              active: !circuitState.dp1On && circuitState.dp2On,
            },
            {
              key: 'dp-11',
              top: 'وصل / وصل',
              bottom: 'هر دو روشن',
              active: circuitState.dp1On && circuitState.dp2On,
            },
          ]
        : [
            {
              key: 'tw-11',
              top: 'L1 / L1',
              bottom: 'روشن (L1)',
              active: circuitState.switch1Pos === 'L1' && circuitState.switch2Pos === 'L1',
            },
            {
              key: 'tw-12',
              top: 'L1 / L2',
              bottom: 'خاموش',
              active: circuitState.switch1Pos === 'L1' && circuitState.switch2Pos === 'L2',
            },
            {
              key: 'tw-21',
              top: 'L2 / L1',
              bottom: 'خاموش',
              active: circuitState.switch1Pos === 'L2' && circuitState.switch2Pos === 'L1',
            },
            {
              key: 'tw-22',
              top: 'L2 / L2',
              bottom: 'روشن (L2)',
              active: circuitState.switch1Pos === 'L2' && circuitState.switch2Pos === 'L2',
            },
          ];

  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center pointer-events-none"
      style={{ width: 'min(980px, 96vw)' }}
    >
      {/* Collapse / Expand toggle */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className={`pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 px-3.5 py-1 text-xs font-medium rounded-t-lg rounded-b-md border shadow-sm transition-colors cursor-pointer whitespace-nowrap ${surfaceCls}`}
        aria-expanded={!collapsed}
        title="میانبر صفحه‌کلید: H"
      >
        {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        <span>{collapsed ? 'نمایش ابزارها' : 'بستن ابزارها'}</span>
      </button>

      {!collapsed && (
        <div className={`pointer-events-auto w-full rounded-xl border shadow-lg ${surfaceCls}`}>
          {/* Top row: Circuit Type switcher | Tabs | Interaction mode */}
          <div className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b ${hairline}`}>
            {/* Circuit Type Selector (یک پل / دوپل / تبدیل) */}
            <div className={`flex items-center gap-1 p-1 rounded-lg ${segBg}`}>
              {(['single', 'double', 'twoway'] as CircuitType[]).map((ct) => (
                <button
                  key={ct}
                  type="button"
                  onClick={() => onSelectCircuitType(ct)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    circuitState.circuitType === ct ? btnActive : btnInactive
                  }`}
                >
                  {CIRCUIT_TYPE_SPECS[ct].label}
                </button>
              ))}
            </div>

            {/* Workflow Tabs */}
            <div className={`flex items-center gap-1 p-1 rounded-lg ${segBg}`}>
              <button
                type="button"
                onClick={() => switchTab('build')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${tab === 'build' ? btnActive : btnInactive}`}
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>ساخت و کنترل</span>
              </button>
              <button
                type="button"
                onClick={() => switchTab('wire')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${tab === 'wire' ? btnActive : btnInactive}`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>
                  سیم‌کشی ({solverResult.wiredCount}/{solverResult.standardWireCount})
                </span>
              </button>
              <button
                type="button"
                onClick={() => switchTab('learn')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${tab === 'learn' ? btnActive : btnInactive}`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>جدول و نما</span>
              </button>
            </div>

            {/* Active Tool Mode */}
            <div className={`flex items-center gap-1 p-1 rounded-lg ${segBg}`}>
              {(
                [
                  { id: 'simulate', label: 'کلیدزنی' },
                  { id: 'place', label: 'چیدمان' },
                  { id: 'wire', label: 'سیم‌کشی دستی' },
                ] as { id: ToolMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSetToolMode(m.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    toolMode === m.id
                      ? dark
                        ? 'bg-amber-600 text-white'
                        : 'bg-amber-700 text-white'
                      : btnInactive
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Tab Body */}
          <div className="px-3.5 py-2.5">
            {tab === 'build' && (
              <div className="flex flex-col gap-2">
                {toolMode === 'place' ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`text-xs ${mutedText} ml-1`}>قطعات {spec.label}:</span>
                      {spec.requiredComponents.map((cid) => {
                        const bay = circuitState.placements[cid];
                        const isSelected = selectedComponentToPlace === cid;
                        return (
                          <div key={cid} className="inline-flex items-center">
                            <button
                              type="button"
                              onClick={() => onSelectComponentToPlace(isSelected ? null : cid)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                                isSelected
                                  ? 'bg-amber-700 text-white border-amber-700'
                                  : dark
                                    ? 'bg-slate-800 border-slate-600 text-slate-100 hover:border-amber-500'
                                    : 'bg-slate-50 border-slate-300 text-slate-800 hover:border-amber-600'
                              }`}
                            >
                              <span>{COMPONENT_META[cid].shortName}</span>
                              <span
                                className={`text-[11px] font-mono-tech ${isSelected ? 'text-amber-100' : mutedText}`}
                              >
                                {bay !== null ? `[${BAY_LABELS[bay]}]` : 'خارج'}
                              </span>
                            </button>
                            {bay !== null && (
                              <button
                                type="button"
                                onClick={() => onRemoveComponent(cid)}
                                title={`برداشتن ${COMPONENT_META[cid].shortName}`}
                                className={`mr-0.5 p-1.5 rounded-md transition-colors cursor-pointer ${dark ? 'text-slate-400 hover:text-rose-400 hover:bg-slate-800' : 'text-slate-400 hover:text-rose-600 hover:bg-slate-100'}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onLoadPresetLayout('empty')}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${dark ? 'border-slate-600 text-slate-300 hover:bg-slate-800' : 'border-slate-300 text-slate-700 hover:bg-slate-100'}`}
                      >
                        برد خالی
                      </button>
                      <button
                        type="button"
                        onClick={() => onLoadPresetLayout('unwired')}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${dark ? 'border-slate-600 text-slate-300 hover:bg-slate-800' : 'border-slate-300 text-slate-700 hover:bg-slate-100'}`}
                      >
                        بدون سیم
                      </button>
                      <button
                        type="button"
                        onClick={() => onLoadPresetLayout('full')}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${dark ? 'bg-slate-700 text-white hover:bg-slate-600' : 'bg-slate-900 text-white hover:bg-slate-800'}`}
                      >
                        مدار کامل
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={circuitState.placements.power === null}
                        onClick={onTogglePower}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                          circuitState.powerOn
                            ? dark
                              ? 'bg-emerald-950/70 border-emerald-700 text-emerald-300'
                              : 'bg-emerald-50 border-emerald-600/40 text-emerald-800'
                            : dark
                              ? 'bg-slate-800 border-slate-600 text-slate-300'
                              : 'bg-slate-100 border-slate-300 text-slate-600'
                        }`}
                      >
                        <Power className="w-3.5 h-3.5" />
                        <span>برق: {circuitState.powerOn ? 'روشن' : 'قطع'}</span>
                      </button>

                      {circuitState.circuitType === 'single' && (
                        <button
                          type="button"
                          disabled={circuitState.placements.singleSwitch === null}
                          onClick={() => onToggleSwitch('single')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40 ${
                            dark
                              ? 'bg-slate-800 border-slate-600 text-slate-100 hover:border-amber-500'
                              : 'bg-white border-slate-300 text-slate-900 hover:border-amber-600'
                          }`}
                        >
                          <span>کلید یک پل:</span>
                          <span className={circuitState.singleOn ? 'text-emerald-600' : mutedText}>
                            {circuitState.singleOn ? 'وصل' : 'قطع'}
                          </span>
                        </button>
                      )}

                      {circuitState.circuitType === 'double' && (
                        <>
                          <button
                            type="button"
                            disabled={circuitState.placements.doubleSwitch === null}
                            onClick={() => onToggleSwitch('dp1')}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40 ${
                              dark
                                ? 'bg-slate-800 border-slate-600 text-slate-100 hover:border-amber-500'
                                : 'bg-white border-slate-300 text-slate-900 hover:border-amber-600'
                            }`}
                          >
                            <span>پل ۱ (لامپ ۱):</span>
                            <span className={circuitState.dp1On ? 'text-amber-600' : mutedText}>
                              {circuitState.dp1On ? 'وصل' : 'قطع'}
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={circuitState.placements.doubleSwitch === null}
                            onClick={() => onToggleSwitch('dp2')}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40 ${
                              dark
                                ? 'bg-slate-800 border-slate-600 text-slate-100 hover:border-violet-500'
                                : 'bg-white border-slate-300 text-slate-900 hover:border-violet-600'
                            }`}
                          >
                            <span>پل ۲ (لامپ ۲):</span>
                            <span className={circuitState.dp2On ? 'text-violet-600' : mutedText}>
                              {circuitState.dp2On ? 'وصل' : 'قطع'}
                            </span>
                          </button>
                        </>
                      )}

                      {circuitState.circuitType === 'twoway' && (
                        <>
                          <button
                            type="button"
                            disabled={circuitState.placements.switch1 === null}
                            onClick={() => onToggleSwitch('switch1')}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40 ${
                              dark
                                ? 'bg-slate-800 border-slate-600 text-slate-100 hover:border-amber-500'
                                : 'bg-white border-slate-300 text-slate-900 hover:border-amber-600'
                            }`}
                          >
                            <span>کلید ۱:</span>
                            <span className="font-mono-tech text-amber-600">
                              {circuitState.switch1Pos}
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={circuitState.placements.switch2 === null}
                            onClick={() => onToggleSwitch('switch2')}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40 ${
                              dark
                                ? 'bg-slate-800 border-slate-600 text-slate-100 hover:border-amber-500'
                                : 'bg-white border-slate-300 text-slate-900 hover:border-amber-600'
                            }`}
                          >
                            <span>کلید ۲:</span>
                            <span className="font-mono-tech text-amber-600">
                              {circuitState.switch2Pos}
                            </span>
                          </button>
                        </>
                      )}
                    </div>

                    {viewMode === '3d' && (
                      <div className="flex items-center gap-2.5 min-w-[205px]">
                        <label
                          htmlFor="exploded-slider"
                          className={`text-xs font-medium whitespace-nowrap ${mutedText}`}
                        >
                          نمای برش داخلی
                        </label>
                        <input
                          id="exploded-slider"
                          type="range"
                          min={0}
                          max={100}
                          value={Math.round(exploded * 100)}
                          onChange={(e) => onSetExploded(Number(e.target.value) / 100)}
                          className={`studio-range w-24 ${dark ? 'studio-range-dark' : ''}`}
                        />
                        <span className={`text-xs font-mono-tech w-9 text-left ${mutedText}`}>
                          {Math.round(exploded * 100)}%
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={onToggleLighting}
                        className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${dark ? 'border-slate-600 text-amber-300 hover:bg-slate-800' : 'border-slate-300 text-slate-700 hover:bg-slate-100'}`}
                        title={dark ? 'نور کارگاه روز' : 'نور شب برای درخشش لامپ'}
                      >
                        {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={onToggleSound}
                        className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${dark ? 'border-slate-600 text-slate-300 hover:bg-slate-800' : 'border-slate-300 text-slate-700 hover:bg-slate-100'}`}
                        title={soundEnabled ? 'قطع صدا' : 'روشن کردن صدا'}
                      >
                        {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}

                {toolMode === 'place' && (
                  <p className={`text-xs ${mutedText}`}>
                    {selectedComponentToPlace
                      ? `روی یکی از جایگاه‌های A تا D کلیک کنید تا «${COMPONENT_META[selectedComponentToPlace].shortName}» نصب یا جابه‌جا شود.`
                      : 'ابتدا یک قطعه را انتخاب کنید، سپس روی جایگاه دلخواه روی برد کلیک کنید تا در مدار قرار گیرد.'}
                  </p>
                )}
              </div>
            )}

            {tab === 'wire' && (
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {spec.standardWires.map((tpl) => {
                      const connected = wireExists(circuitState.wires, tpl.from, tpl.to);
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => onToggleStandardWire(tpl.from, tpl.to)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                            connected
                              ? dark
                                ? 'bg-slate-800 border-slate-500 text-white'
                                : 'bg-slate-900 border-slate-900 text-white'
                              : dark
                                ? 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                                : 'bg-slate-50 border-slate-300 text-slate-700 hover:border-slate-500'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-sm shrink-0"
                            style={{ backgroundColor: tpl.color }}
                          />
                          <span>{tpl.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onClearWires}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${dark ? 'border-slate-600 text-slate-300 hover:bg-slate-800' : 'border-slate-300 text-slate-700 hover:bg-slate-100'}`}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>پاک کردن</span>
                    </button>
                    <button
                      type="button"
                      onClick={onAutoWire}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-700 text-white hover:bg-amber-800 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>سیم‌کشی کامل</span>
                    </button>
                  </div>
                </div>
                <p className={`text-xs ${mutedText}`}>
                  {pendingTerminal
                    ? `ترمینال مبدأ انتخاب شد (${pendingTerminal}). حالا ترمینال مقصد را روی مدار کلیک کنید.`
                    : 'برای سیم‌کشی دستی روی دو ترمینال برنجی کلیک کنید؛ برای قطع کردن سیم نیز می‌توانید روی خود سیم کلیک کنید.'}
                </p>
              </div>
            )}

            {tab === 'learn' && (
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex items-center gap-2 overflow-x-auto">
                  {truthEntries.map((row) => (
                    <div
                      key={row.key}
                      className={`flex flex-col items-center px-3 py-1.5 rounded-lg border text-xs shrink-0 ${
                        row.active
                          ? dark
                            ? 'border-amber-500 bg-amber-950/50 text-amber-200'
                            : 'border-amber-600 bg-amber-50 text-amber-950'
                          : dark
                            ? 'border-slate-700 bg-slate-800/50 text-slate-300'
                            : 'border-slate-200 bg-slate-50 text-slate-600'
                      }`}
                    >
                      <div className="font-mono-tech text-[11px]">{row.top}</div>
                      <div className="inline-flex items-center gap-1 mt-0.5 font-semibold">
                        <Lightbulb className="w-3 h-3" />
                        <span>{row.bottom}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {viewMode === '3d' && (
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {(
                      [
                        { id: 'isometric', label: 'نمای کلی' },
                        { id: 'top', label: 'از بالا' },
                        { id: 'switches', label: 'کلیدها' },
                        { id: 'lamp', label: 'لامپ' },
                      ] as { id: CameraPreset; label: string }[]
                    ).map((cam) => (
                      <button
                        key={cam.id}
                        type="button"
                        onClick={() => onCameraPreset(cam.id)}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${dark ? 'border-slate-600 text-slate-200 hover:bg-slate-800' : 'border-slate-300 text-slate-700 hover:bg-slate-100'}`}
                      >
                        {cam.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
