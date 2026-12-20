import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Box, CheckCircle2, GitBranch, HelpCircle } from 'lucide-react';
import { circuitAudio } from './circuit/audio';
import { CircuitScene } from './circuit/CircuitScene';
import {
  ALL_COMPONENT_IDS,
  CIRCUIT_TYPE_SPECS,
  COMPONENT_META,
  createCircuitPreset,
  makeWireColor,
  solveCircuit,
  TERMINAL_SPECS,
  wireMatchesPair,
} from './circuit/solver';
import {
  BayIndex,
  CameraPreset,
  CircuitState,
  CircuitType,
  ComponentId,
  LightingPreset,
  TerminalId,
  ToolMode,
  ViewMode,
} from './circuit/types';
import { ControlDock } from './components/ControlDock';
import { HelpModal } from './components/HelpModal';
import { Schematic2D } from './components/Schematic2D';

const STORAGE_KEY = 'lighting-switch-lab-v2';

type SavedCircuitsMap = Record<CircuitType, CircuitState>;

function createDefaultMap(): SavedCircuitsMap {
  return {
    single: createCircuitPreset('single', 'full'),
    double: createCircuitPreset('double', 'full'),
    twoway: createCircuitPreset('twoway', 'full'),
  };
}

function loadSavedBundle(): { active: CircuitType; map: SavedCircuitsMap } {
  const defaults = createDefaultMap();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { active: 'twoway', map: defaults };
    const parsed = JSON.parse(raw) as { active?: CircuitType; map?: Partial<SavedCircuitsMap> };
    const active: CircuitType =
      parsed.active === 'single' || parsed.active === 'double' || parsed.active === 'twoway'
        ? parsed.active
        : 'twoway';
    return {
      active,
      map: {
        single: parsed.map?.single?.placements ? parsed.map.single : defaults.single,
        double: parsed.map?.double?.placements ? parsed.map.double : defaults.double,
        twoway: parsed.map?.twoway?.placements ? parsed.map.twoway : defaults.twoway,
      },
    };
  } catch {
    return { active: 'twoway', map: defaults };
  }
}

export default function App() {
  const initial = useMemo(() => loadSavedBundle(), []);
  const [activeType, setActiveType] = useState<CircuitType>(initial.active);
  const [circuitsMap, setCircuitsMap] = useState<SavedCircuitsMap>(initial.map);

  const circuitState = circuitsMap[activeType];

  const [toolMode, setToolMode] = useState<ToolMode>('simulate');
  const [viewMode, setViewMode] = useState<ViewMode>('3d');
  const [selectedComponentToPlace, setSelectedComponentToPlace] = useState<ComponentId | null>(null);
  const [pendingTerminal, setPendingTerminal] = useState<TerminalId | null>(null);
  const [exploded, setExploded] = useState(0);
  const [lightingPreset, setLightingPreset] = useState<LightingPreset>('studio');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [cameraPresetRequest, setCameraPresetRequest] = useState<{
    preset: CameraPreset;
    seq: number;
  }>({ preset: 'isometric', seq: 0 });
  const [notice, setNotice] = useState<string | null>(null);

  const solverResult = useMemo(() => solveCircuit(circuitState), [circuitState]);

  const updateCurrentCircuit = useCallback(
    (updater: (prev: CircuitState) => CircuitState) => {
      setCircuitsMap((prevMap) => ({
        ...prevMap,
        [activeType]: updater(prevMap[activeType]),
      }));
    },
    [activeType],
  );

  // Persist all 3 circuits independently in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ active: activeType, map: circuitsMap }));
    } catch {
      // ignore storage errors
    }
  }, [activeType, circuitsMap]);

  useEffect(() => {
    circuitAudio.enabled = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 2800);
    return () => window.clearTimeout(t);
  }, [notice]);

  useEffect(() => {
    if (solverResult.shortCircuit) {
      circuitAudio.playShortCircuit();
    }
  }, [solverResult.shortCircuit]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'F1') {
        e.preventDefault();
        setHelpOpen((prev) => !prev);
      } else if (e.key === 'h' || e.key === 'H' || e.key === 'ا') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'Escape') {
        setHelpOpen(false);
        setPendingTerminal(null);
        setSelectedComponentToPlace(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelectCircuitType = useCallback((nextType: CircuitType) => {
    setActiveType(nextType);
    setPendingTerminal(null);
    setSelectedComponentToPlace(null);
    circuitAudio.playPlace(true);
    setNotice(`${CIRCUIT_TYPE_SPECS[nextType].fullTitle} باز شد.`);
  }, []);

  const handleSetToolMode = useCallback((mode: ToolMode) => {
    setToolMode(mode);
    setPendingTerminal(null);
    if (mode !== 'place') setSelectedComponentToPlace(null);
  }, []);

  const handleTogglePower = useCallback(() => {
    updateCurrentCircuit((prev) => {
      const nextOn = !prev.powerOn;
      circuitAudio.playBreakerToggle(nextOn);
      return { ...prev, powerOn: nextOn };
    });
  }, [updateCurrentCircuit]);

  const handleToggleSwitch = useCallback(
    (id: 'switch1' | 'switch2' | 'single' | 'dp1' | 'dp2') => {
      updateCurrentCircuit((prev) => {
        if (id === 'single') {
          const next = !prev.singleOn;
          circuitAudio.playSwitchClick(next);
          return { ...prev, singleOn: next };
        }
        if (id === 'dp1') {
          const next = !prev.dp1On;
          circuitAudio.playSwitchClick(next);
          return { ...prev, dp1On: next };
        }
        if (id === 'dp2') {
          const next = !prev.dp2On;
          circuitAudio.playSwitchClick(next);
          return { ...prev, dp2On: next };
        }
        const key = id === 'switch1' ? 'switch1Pos' : 'switch2Pos';
        const nextPos = prev[key] === 'L1' ? 'L2' : 'L1';
        circuitAudio.playSwitchClick(nextPos === 'L1');
        return { ...prev, [key]: nextPos };
      });
    },
    [updateCurrentCircuit],
  );

  const handleBayClick = useCallback(
    (bayIndex: BayIndex) => {
      updateCurrentCircuit((prev) => {
        const occupant = ALL_COMPONENT_IDS.find((cid) => prev.placements[cid] === bayIndex) ?? null;

        if (!selectedComponentToPlace) {
          if (occupant) {
            setSelectedComponentToPlace(occupant);
            setNotice(`«${COMPONENT_META[occupant].shortName}» انتخاب شد؛ جایگاه مقصد را انتخاب کنید.`);
          } else {
            setNotice('ابتدا یکی از قطعات پایین را انتخاب کنید.');
          }
          return prev;
        }

        const prevBay = prev.placements[selectedComponentToPlace];
        if (prevBay === bayIndex) {
          setSelectedComponentToPlace(null);
          return prev;
        }

        const nextPlacements = { ...prev.placements };
        nextPlacements[selectedComponentToPlace] = bayIndex;
        if (occupant && occupant !== selectedComponentToPlace) {
          nextPlacements[occupant] = prevBay;
        }
        circuitAudio.playPlace(true);
        setNotice(`«${COMPONENT_META[selectedComponentToPlace].shortName}» روی برد نصب شد.`);
        setSelectedComponentToPlace(null);
        return { ...prev, placements: nextPlacements };
      });
    },
    [selectedComponentToPlace, updateCurrentCircuit],
  );

  const handleRemoveComponent = useCallback(
    (id: ComponentId) => {
      updateCurrentCircuit((prev) => {
        circuitAudio.playPlace(false);
        return {
          ...prev,
          placements: { ...prev.placements, [id]: null },
          wires: prev.wires.filter(
            (w) =>
              TERMINAL_SPECS[w.from].componentId !== id &&
              TERMINAL_SPECS[w.to].componentId !== id,
          ),
        };
      });
      setNotice(`«${COMPONENT_META[id].shortName}» از برد برداشته شد.`);
    },
    [updateCurrentCircuit],
  );

  const handleLoadPresetLayout = useCallback(
    (kind: 'full' | 'unwired' | 'empty') => {
      circuitAudio.playPlace(kind !== 'empty');
      setPendingTerminal(null);
      setSelectedComponentToPlace(null);
      updateCurrentCircuit(() => createCircuitPreset(activeType, kind));
      if (kind === 'full') {
        setToolMode('simulate');
        setNotice(`مدار کامل ${CIRCUIT_TYPE_SPECS[activeType].label} بارگذاری شد.`);
      } else if (kind === 'unwired') {
        setToolMode('wire');
        setNotice('قطعات چیده شدند؛ حالا سیم‌ها را متصل کنید.');
      } else {
        setToolMode('place');
        setNotice('برد خالی آماده چیدمان قطعات است.');
      }
    },
    [activeType, updateCurrentCircuit],
  );

  const handleTerminalClick = useCallback(
    (terminalId: TerminalId) => {
      if (!pendingTerminal) {
        setPendingTerminal(terminalId);
        return;
      }
      if (pendingTerminal === terminalId) {
        setPendingTerminal(null);
        return;
      }
      updateCurrentCircuit((prev) => {
        const existsIdx = prev.wires.findIndex((w) =>
          wireMatchesPair(w, pendingTerminal, terminalId),
        );
        if (existsIdx >= 0) {
          circuitAudio.playWireSnap(false);
          const next = [...prev.wires];
          next.splice(existsIdx, 1);
          setNotice('سیم انتخاب‌شده قطع شد.');
          return { ...prev, wires: next };
        }
        const style = makeWireColor(pendingTerminal, terminalId, prev.circuitType);
        circuitAudio.playWireSnap(true);
        const newWire = {
          id: `w-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          from: pendingTerminal,
          to: terminalId,
          ...style,
        };
        setNotice(`سیم متصل شد: ${style.label}`);
        return { ...prev, wires: [...prev.wires, newWire] };
      });
      setPendingTerminal(null);
    },
    [pendingTerminal, updateCurrentCircuit],
  );

  const handleWireClick = useCallback(
    (wireId: string) => {
      updateCurrentCircuit((prev) => {
        const target = prev.wires.find((w) => w.id === wireId);
        if (!target) return prev;
        circuitAudio.playWireSnap(false);
        setNotice(`سیم «${target.label}» قطع شد.`);
        return { ...prev, wires: prev.wires.filter((w) => w.id !== wireId) };
      });
    },
    [updateCurrentCircuit],
  );

  const handleToggleStandardWire = useCallback(
    (from: TerminalId, to: TerminalId) => {
      updateCurrentCircuit((prev) => {
        const compA = TERMINAL_SPECS[from].componentId;
        const compB = TERMINAL_SPECS[to].componentId;
        if (prev.placements[compA] === null || prev.placements[compB] === null) {
          setNotice('ابتدا هر دو قطعه مربوط به این سیم را روی برد نصب کنید.');
          return prev;
        }
        const existing = prev.wires.find((w) => wireMatchesPair(w, from, to));
        if (existing) {
          circuitAudio.playWireSnap(false);
          return { ...prev, wires: prev.wires.filter((w) => w.id !== existing.id) };
        }
        const tpl = CIRCUIT_TYPE_SPECS[prev.circuitType].standardWires.find(
          (s) => s.from === from && s.to === to,
        );
        const style = tpl ?? {
          id: `w-${Date.now()}`,
          from,
          to,
          ...makeWireColor(from, to, prev.circuitType),
        };
        circuitAudio.playWireSnap(true);
        return { ...prev, wires: [...prev.wires, { ...style, id: `${style.id}-${Date.now()}` }] };
      });
    },
    [updateCurrentCircuit],
  );

  const handleAutoWire = useCallback(() => {
    updateCurrentCircuit((prev) => {
      const spec = CIRCUIT_TYPE_SPECS[prev.circuitType];
      const allPlaced = spec.requiredComponents.every((cid) => prev.placements[cid] !== null);
      if (!allPlaced) {
        setNotice(`ابتدا همه ${spec.requiredComponents.length} قطعه را روی برد قرار دهید.`);
        return prev;
      }
      circuitAudio.playWireSnap(true);
      return {
        ...prev,
        wires: spec.standardWires.map((w) => ({ ...w })),
      };
    });
    setPendingTerminal(null);
  }, [updateCurrentCircuit]);

  const handleClearWires = useCallback(() => {
    circuitAudio.playWireSnap(false);
    setPendingTerminal(null);
    updateCurrentCircuit((prev) => ({ ...prev, wires: [] }));
  }, [updateCurrentCircuit]);

  const handleCameraPreset = useCallback((preset: CameraPreset) => {
    setCameraPresetRequest((prev) => ({ preset, seq: prev.seq + 1 }));
  }, []);

  const dark = lightingPreset === 'evening';
  const activeSpec = CIRCUIT_TYPE_SPECS[activeType];

  return (
    <div
      className={`relative w-screen h-screen overflow-hidden ${dark ? 'bg-[#0f1722] text-slate-100' : 'bg-[#e3e8ee] text-slate-900'}`}
    >
      {/* Clean single-row top bar */}
      <header
        className={`fixed top-0 inset-x-0 z-20 flex items-center justify-between gap-4 px-5 py-3 border-b ${
          dark
            ? 'bg-[#0f1722]/90 border-slate-800 text-slate-100'
            : 'bg-[#f4f6f9]/92 border-slate-300/80 text-slate-900'
        }`}
      >
        <h1 className="text-base sm:text-lg font-bold tracking-tight whitespace-nowrap shrink-0">
          {activeSpec.fullTitle}
        </h1>

        <div className="hidden md:flex items-center gap-2.5 text-xs font-medium min-w-0 truncate">
          <span
            className={`inline-flex items-center gap-1.5 font-semibold whitespace-nowrap ${
              solverResult.shortCircuit
                ? 'text-rose-600'
                : solverResult.lampLit
                  ? dark
                    ? 'text-amber-300'
                    : 'text-amber-700'
                  : dark
                    ? 'text-slate-300'
                    : 'text-slate-600'
            }`}
          >
            {solverResult.shortCircuit ? (
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            ) : solverResult.lampLit ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            ) : null}
            {solverResult.statusTitle}
          </span>
          <span aria-hidden="true" className={dark ? 'text-slate-600' : 'text-slate-400'}>
            ·
          </span>
          <span className={`truncate ${dark ? 'text-slate-400' : 'text-slate-600'}`}>
            {solverResult.statusDetail}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div
            className={`flex items-center gap-1 p-1 rounded-lg ${dark ? 'bg-slate-800' : 'bg-slate-200/80'}`}
          >
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === '3d'
                  ? dark
                    ? 'bg-slate-700 text-white shadow-sm'
                    : 'bg-white text-slate-900 shadow-sm'
                  : dark
                    ? 'text-slate-300 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>مدل ۳ بعدی</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('2d')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === '2d'
                  ? dark
                    ? 'bg-slate-700 text-white shadow-sm'
                    : 'bg-white text-slate-900 shadow-sm'
                  : dark
                    ? 'text-slate-300 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>نقشه ۲ بعدی</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            title="راهنمای برنامه و نسخه ویندوز (F1)"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
              dark
                ? 'bg-slate-800 border-slate-700 text-slate-100 hover:border-amber-500'
                : 'bg-white border-slate-300 text-slate-800 hover:border-amber-600'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>راهنما</span>
          </button>
        </div>
      </header>

      {notice && (
        <div
          className={`fixed top-16 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-lg border text-xs font-medium shadow-md pointer-events-none ${
            dark
              ? 'bg-slate-900/95 border-slate-700 text-slate-100'
              : 'bg-white/96 border-slate-300 text-slate-800'
          }`}
        >
          {notice}
        </div>
      )}

      {/* Persistent instructor credit shown in corner across all views */}
      <div
        className={`fixed top-[62px] right-5 z-20 pointer-events-none select-none text-xs font-semibold tracking-tight ${
          dark ? 'text-slate-200/90' : 'text-slate-800/90'
        }`}
      >
        مدرس امیر حسینی زاد
      </div>

      <main className="w-full h-full">
        {viewMode === '3d' ? (
          <CircuitScene
            circuitState={circuitState}
            solverResult={solverResult}
            toolMode={toolMode}
            selectedComponentToPlace={selectedComponentToPlace}
            pendingTerminal={pendingTerminal}
            exploded={exploded}
            lightingPreset={lightingPreset}
            cameraPresetRequest={cameraPresetRequest}
            onTogglePower={handleTogglePower}
            onToggleSwitch={handleToggleSwitch}
            onBayClick={handleBayClick}
            onTerminalClick={handleTerminalClick}
            onWireClick={handleWireClick}
          />
        ) : (
          <Schematic2D
            circuitState={circuitState}
            solverResult={solverResult}
            toolMode={toolMode}
            pendingTerminal={pendingTerminal}
            lightingPreset={lightingPreset}
            onTogglePower={handleTogglePower}
            onToggleSwitch={handleToggleSwitch}
            onBayClick={handleBayClick}
            onTerminalClick={handleTerminalClick}
            onWireClick={handleWireClick}
          />
        )}
      </main>

      <ControlDock
        circuitState={circuitState}
        solverResult={solverResult}
        toolMode={toolMode}
        viewMode={viewMode}
        selectedComponentToPlace={selectedComponentToPlace}
        pendingTerminal={pendingTerminal}
        exploded={exploded}
        lightingPreset={lightingPreset}
        soundEnabled={soundEnabled}
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((prev) => !prev)}
        onSelectCircuitType={handleSelectCircuitType}
        onSetToolMode={handleSetToolMode}
        onSelectComponentToPlace={setSelectedComponentToPlace}
        onRemoveComponent={handleRemoveComponent}
        onLoadPresetLayout={handleLoadPresetLayout}
        onTogglePower={handleTogglePower}
        onToggleSwitch={handleToggleSwitch}
        onToggleStandardWire={handleToggleStandardWire}
        onAutoWire={handleAutoWire}
        onClearWires={handleClearWires}
        onSetExploded={setExploded}
        onCameraPreset={handleCameraPreset}
        onToggleLighting={() =>
          setLightingPreset((prev) => (prev === 'studio' ? 'evening' : 'studio'))
        }
        onToggleSound={() => setSoundEnabled((prev) => !prev)}
      />

      <HelpModal
        open={helpOpen}
        lightingPreset={lightingPreset}
        onClose={() => setHelpOpen(false)}
      />
    </div>
  );
}
