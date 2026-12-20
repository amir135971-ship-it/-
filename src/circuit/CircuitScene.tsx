import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  ALL_COMPONENT_IDS,
  BAY_POSITIONS,
  getTerminalWorldPosition,
  TERMINAL_SPECS,
} from './solver';
import { buildAllComponents, buildTrainerBoard, createSharedMaterials } from './models';
import { createBenchSurfaceTexture } from './textures';
import {
  BayIndex,
  CameraPreset,
  CircuitState,
  ComponentId,
  LightingPreset,
  SolverResult,
  TerminalId,
  ToolMode,
  WireEdge,
} from './types';

export interface CircuitSceneProps {
  circuitState: CircuitState;
  solverResult: SolverResult;
  toolMode: ToolMode;
  selectedComponentToPlace: ComponentId | null;
  pendingTerminal: TerminalId | null;
  exploded: number; // 0..1
  lightingPreset: LightingPreset;
  cameraPresetRequest: { preset: CameraPreset; seq: number };
  onTogglePower: () => void;
  onToggleSwitch: (id: 'switch1' | 'switch2' | 'single' | 'dp1' | 'dp2') => void;
  onBayClick: (bayIndex: BayIndex) => void;
  onTerminalClick: (terminalId: TerminalId) => void;
  onWireClick: (wireId: string) => void;
}

const MAX_PULSES = 64;

// Pre-allocated math helpers (zero GC in render loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);
const _bgStudio = new THREE.Color(0xe3e8ee);
const _bgEvening = new THREE.Color(0x0f1722);
const _colLive = new THREE.Color(0xfff1a8);
const _colNeutral = new THREE.Color(0x7dd3fc);
const _colShort = new THREE.Color(0xff4d4d);

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  isometric: { pos: [0.4, 8.6, 12.2], target: [0, 0.3, 0.1] },
  top: { pos: [0, 14.2, 0.85], target: [0, 0, 0.15] },
  switches: { pos: [0.0, 4.9, 5.2], target: [0, 0.35, 0.15] },
  lamp: { pos: [6.8, 4.4, 5.4], target: [4.65, 1.35, 0.15] },
};

function buildWireCurve(
  pA: [number, number, number],
  pB: [number, number, number],
  wire: WireEdge,
): THREE.CatmullRomCurve3 {
  const start = new THREE.Vector3(pA[0], pA[1], pA[2]);
  const end = new THREE.Vector3(pB[0], pB[1], pB[2]);
  const liftA = new THREE.Vector3(pA[0], pA[1] + 0.19, pA[2]);
  const liftB = new THREE.Vector3(pB[0], pB[1] + 0.19, pB[2]);

  const dx = Math.abs(pA[0] - pB[0]);
  const laneY = wire.laneY ?? 0.52;
  const preferredZ = wire.laneZ ?? (pA[2] + pB[2]) * 0.5;

  // Special clean front-channel route for long neutral wire spanning the whole board
  const isNeutralSpan =
    (wire.from.endsWith('.N') && wire.to === 'power.N') ||
    (wire.from === 'power.N' && wire.to.endsWith('.N'));
  if (isNeutralSpan && dx > 2.4) {
    const channelZ = 2.18;
    const midY = 0.24;
    return new THREE.CatmullRomCurve3(
      [
        start,
        liftA,
        new THREE.Vector3(pA[0], midY + 0.12, Math.max(pA[2], channelZ - 0.3)),
        new THREE.Vector3(pA[0] + (pB[0] > pA[0] ? 0.5 : -0.5), midY, channelZ),
        new THREE.Vector3((pA[0] + pB[0]) * 0.5, midY, channelZ),
        new THREE.Vector3(pB[0] + (pA[0] > pB[0] ? 0.5 : -0.5), midY, channelZ),
        new THREE.Vector3(pB[0], midY + 0.12, Math.max(pB[2], channelZ - 0.3)),
        liftB,
        end,
      ],
      false,
      'centripetal',
      0.35,
    );
  }

  // If crossing multiple bays, route cleanly through upper/lower wire channel so it never clips housings
  if (dx > 3.3) {
    const routeZ = preferredZ > 0 ? Math.max(1.58, preferredZ) : Math.min(-1.58, preferredZ);
    const channelY = 0.26;
    return new THREE.CatmullRomCurve3(
      [
        start,
        liftA,
        new THREE.Vector3(pA[0], channelY + 0.16, routeZ),
        new THREE.Vector3((pA[0] + pB[0]) * 0.5, channelY, routeZ),
        new THREE.Vector3(pB[0], channelY + 0.16, routeZ),
        liftB,
        end,
      ],
      false,
      'centripetal',
      0.4,
    );
  }

  // Adjacent bay graceful arc staying neatly above the board surface
  const midX = (pA[0] + pB[0]) * 0.5;
  const midZ = THREE.MathUtils.lerp((pA[2] + pB[2]) * 0.5, preferredZ, 0.45);
  const archY = Math.max(laneY, Math.max(pA[1], pB[1]) + 0.16);
  return new THREE.CatmullRomCurve3(
    [
      start,
      liftA,
      new THREE.Vector3(THREE.MathUtils.lerp(pA[0], midX, 0.45), archY, THREE.MathUtils.lerp(pA[2], midZ, 0.7)),
      new THREE.Vector3(midX, archY + 0.04, midZ),
      new THREE.Vector3(THREE.MathUtils.lerp(pB[0], midX, 0.45), archY, THREE.MathUtils.lerp(pB[2], midZ, 0.7)),
      liftB,
      end,
    ],
    false,
    'centripetal',
    0.45,
  );
}

interface WireMeshEntry {
  wireId: string;
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  curve: THREE.CatmullRomCurve3;
  lugA: THREE.Mesh;
  lugB: THREE.Mesh;
}

export function CircuitScene(props: CircuitSceneProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [contextLost, setContextLost] = useState(false);

  // Store latest props & callbacks in ref so the WebGL scene mounts once and never tears down
  const propsRef = useRef(props);
  propsRef.current = props;

  // Imperative sync signals read inside the Three.js tick loop
  const syncVersionRef = useRef({
    layoutKey: '',
    wiresKey: '',
    cameraSeq: props.cameraPresetRequest.seq,
    camGoalPos: new THREE.Vector3(...CAMERA_PRESETS.isometric.pos),
    camGoalTarget: new THREE.Vector3(...CAMERA_PRESETS.isometric.target),
    camAnimating: false,
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

    const scene = new THREE.Scene();
    scene.background = _bgStudio.clone();
    scene.fog = new THREE.Fog(0xe3e8ee, 22, 46);

    // Studio environment reflections (PMREM RoomEnvironment on all devices)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      36,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      90,
    );
    camera.position.set(...CAMERA_PRESETS.isometric.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.isometric.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4.2;
    controls.maxDistance = 24;
    controls.maxPolarAngle = Math.PI / 2 - 0.06;
    controls.update();

    controls.addEventListener('start', () => {
      syncVersionRef.current.camAnimating = false;
    });

    // Balanced 3-point warm/cool studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0xf1f5f9, 0x94a3b8, 1.05);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.85);
    keyLight.position.set(7.5, 13.5, 8.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 34;
    const d = 9.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xc8dcf8, 0.72);
    rimLight.position.set(-8, 6.5, -9);
    scene.add(rimLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight(0xffffff, 1.8, 10, 4);
      softbox.position.set(-3, 7.5, 4);
      softbox.lookAt(0, 0, 0);
      scene.add(softbox);
    }

    // Expansive studio workbench surface sitting flush below board feet (y = -0.52)
    const benchGeo = new THREE.PlaneGeometry(76, 76);
    const benchTex = createBenchSurfaceTexture(maxAnisotropy);
    const benchMat = new THREE.MeshStandardMaterial({
      map: benchTex,
      roughness: 0.82,
      metalness: 0.04,
    });
    const benchMesh = new THREE.Mesh(benchGeo, benchMat);
    benchMesh.rotation.x = -Math.PI / 2;
    benchMesh.position.y = -0.52;
    benchMesh.receiveShadow = true;
    scene.add(benchMesh);

    // Shared PBR materials
    const mats = createSharedMaterials(isSoftwareGl);

    // Build trainer board and 4 component groups
    const board = buildTrainerBoard(mats, maxAnisotropy);
    scene.add(board.group);

    const components = buildAllComponents(mats, maxAnisotropy);
    for (const id of ALL_COMPONENT_IDS) {
      scene.add(components.groups[id]);
    }

    // Dynamic wires container
    const wiresGroup = new THREE.Group();
    scene.add(wiresGroup);
    let wireEntries: WireMeshEntry[] = [];
    const lugGeo = new THREE.TorusGeometry(0.115, 0.026, 8, 18);
    lugGeo.rotateX(Math.PI / 2);

    // Current-flow animated pulse InstancedMesh
    const pulseGeo = new THREE.SphereGeometry(0.068, 12, 12);
    const pulseMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.96,
    });
    const pulseMesh = new THREE.InstancedMesh(pulseGeo, pulseMat, MAX_PULSES);
    pulseMesh.frustumCulled = false;
    pulseMesh.count = 0;
    scene.add(pulseMesh);

    // Wire lookup map by id for fast pulse sampling
    const wireCurveById = new Map<string, THREE.CatmullRomCurve3>();

    function rebuildWires(state: CircuitState) {
      // Dispose previous wire meshes cleanly
      for (const entry of wireEntries) {
        wiresGroup.remove(entry.mesh);
        wiresGroup.remove(entry.lugA);
        wiresGroup.remove(entry.lugB);
        entry.mesh.geometry.dispose();
        entry.material.dispose();
      }
      wireEntries = [];
      wireCurveById.clear();

      for (const w of state.wires) {
        const pA = getTerminalWorldPosition(w.from, state.placements);
        const pB = getTerminalWorldPosition(w.to, state.placements);
        if (!pA || !pB) continue;

        const curve = buildWireCurve(pA, pB, w);
        wireCurveById.set(w.id, curve);

        const tubeGeo = new THREE.TubeGeometry(curve, 36, 0.046, 10, false);
        const tubeMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(w.color),
          roughness: 0.42,
          metalness: 0.06,
          emissive: new THREE.Color(w.color),
          emissiveIntensity: 0,
        });
        const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
        tubeMesh.castShadow = true;
        tubeMesh.receiveShadow = true;
        tubeMesh.userData = { kind: 'wire', wireId: w.id };
        wiresGroup.add(tubeMesh);

        const lugA = new THREE.Mesh(lugGeo, mats.brass);
        lugA.position.set(pA[0], pA[1] + 0.02, pA[2]);
        wiresGroup.add(lugA);

        const lugB = new THREE.Mesh(lugGeo, mats.brass);
        lugB.position.set(pB[0], pB[1] + 0.02, pB[2]);
        wiresGroup.add(lugB);

        wireEntries.push({ wireId: w.id, mesh: tubeMesh, material: tubeMat, curve, lugA, lugB });
      }
    }

    // Raycasting setup
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let hoveredBay: BayIndex | null = null;
    let hoveredTerminal: TerminalId | null = null;
    let lastHoverTime = 0;

    function updatePointerNDC(e: PointerEvent) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    }

    function onPointerDown(e: PointerEvent) {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    }

    function onPointerMove(e: PointerEvent) {
      const now = performance.now();
      if (now - lastHoverTime < 40) return;
      lastHoverTime = now;

      updatePointerNDC(e);
      raycaster.setFromCamera(pointer, camera);
      const { toolMode } = propsRef.current;

      hoveredBay = null;
      hoveredTerminal = null;

      if (toolMode === 'place') {
        const hits = raycaster.intersectObjects(board.bayHitPlanes, false);
        if (hits.length > 0) {
          hoveredBay = hits[0].object.userData.bayIndex as BayIndex;
          renderer.domElement.style.cursor = 'pointer';
        } else {
          renderer.domElement.style.cursor = 'grab';
        }
      } else if (toolMode === 'wire') {
        const tHits = raycaster.intersectObjects(components.terminalHitProxies, false);
        if (tHits.length > 0) {
          const tid = tHits[0].object.userData.terminalId as TerminalId;
          const comp = TERMINAL_SPECS[tid].componentId;
          if (propsRef.current.circuitState.placements[comp] !== null) {
            hoveredTerminal = tid;
            renderer.domElement.style.cursor = 'crosshair';
            return;
          }
        }
        const wHits = raycaster.intersectObjects(wireEntries.map((we) => we.mesh), false);
        renderer.domElement.style.cursor = wHits.length > 0 ? 'pointer' : 'grab';
      } else {
        const aHits = raycaster.intersectObjects(components.componentActionProxies, false);
        const visibleHit = aHits.find((h) => {
          const cid = h.object.userData.componentId as ComponentId;
          return propsRef.current.circuitState.placements[cid] !== null;
        });
        renderer.domElement.style.cursor = visibleHit ? 'pointer' : 'grab';
      }
    }

    function onPointerUp(e: PointerEvent) {
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (Math.hypot(dx, dy) > 6) return; // ignore camera orbit drags

      updatePointerNDC(e);
      raycaster.setFromCamera(pointer, camera);
      const { toolMode, circuitState } = propsRef.current;

      if (toolMode === 'place') {
        const hits = raycaster.intersectObjects(board.bayHitPlanes, false);
        if (hits.length > 0) {
          propsRef.current.onBayClick(hits[0].object.userData.bayIndex as BayIndex);
        }
        return;
      }

      if (toolMode === 'wire') {
        const tHits = raycaster.intersectObjects(components.terminalHitProxies, false);
        for (const h of tHits) {
          const tid = h.object.userData.terminalId as TerminalId;
          if (circuitState.placements[TERMINAL_SPECS[tid].componentId] !== null) {
            propsRef.current.onTerminalClick(tid);
            return;
          }
        }
        const wHits = raycaster.intersectObjects(wireEntries.map((we) => we.mesh), false);
        if (wHits.length > 0) {
          propsRef.current.onWireClick(wHits[0].object.userData.wireId as string);
        }
        return;
      }

      // Simulate mode: click MCB or either SPDT switch directly in 3D
      const aHits = raycaster.intersectObjects(components.componentActionProxies, false);
      for (const h of aHits) {
        const cid = h.object.userData.componentId as ComponentId;
        if (circuitState.placements[cid] === null) continue;
        const action = h.object.userData.action as string;
        if (action === 'toggle-power') propsRef.current.onTogglePower();
        if (action === 'toggle-single') propsRef.current.onToggleSwitch('single');
        if (action === 'toggle-dp1') propsRef.current.onToggleSwitch('dp1');
        if (action === 'toggle-dp2') propsRef.current.onToggleSwitch('dp2');
        if (action === 'toggle-switch1') propsRef.current.onToggleSwitch('switch1');
        if (action === 'toggle-switch2') propsRef.current.onToggleSwitch('switch2');
        return;
      }
    }

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Resize observer
    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Smooth animation state
    let powerAngle = propsRef.current.circuitState.powerOn ? -0.52 : 0.52;
    let spAngle = propsRef.current.circuitState.singleOn ? -0.24 : 0.24;
    let spBladeAngle = propsRef.current.circuitState.singleOn ? 0 : 0.56;
    let dp1Angle = propsRef.current.circuitState.dp1On ? -0.24 : 0.24;
    let dp2Angle = propsRef.current.circuitState.dp2On ? -0.24 : 0.24;
    let dp1BladeAngle = propsRef.current.circuitState.dp1On ? 0 : 0.56;
    let dp2BladeAngle = propsRef.current.circuitState.dp2On ? 0 : 0.56;
    let sw1Angle = propsRef.current.circuitState.switch1Pos === 'L1' ? -0.22 : 0.22;
    let sw2Angle = propsRef.current.circuitState.switch2Pos === 'L1' ? -0.22 : 0.22;
    let blade1Angle = propsRef.current.circuitState.switch1Pos === 'L1' ? 0.52 : -0.52;
    let blade2Angle = propsRef.current.circuitState.switch2Pos === 'L1' ? -0.52 : 0.52;
    let explodedCurr = propsRef.current.exploded;
    let glow1Curr = propsRef.current.solverResult.lamp1Lit ? 1 : 0;
    let glow2Curr = propsRef.current.solverResult.lamp2Lit ? 1 : 0;
    let nightMix = propsRef.current.lightingPreset === 'evening' ? 1 : 0;
    let pulsePhase = 0;

    let frameId = 0;
    let disposed = false;
    let prevTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 6);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 6);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - prevTime) / 1000, 0.08);
      prevTime = now;

      const p = propsRef.current;
      const cs = p.circuitState;
      const sr = p.solverResult;

      // Sync component placement positions
      const layoutKey = ALL_COMPONENT_IDS.map((id) => cs.placements[id] ?? 'x').join('-');
      if (syncVersionRef.current.layoutKey !== layoutKey) {
        syncVersionRef.current.layoutKey = layoutKey;
        for (const id of ALL_COMPONENT_IDS) {
          const bay = cs.placements[id];
          const grp = components.groups[id];
          if (bay === null) {
            grp.visible = false;
          } else {
            grp.visible = true;
            const [bx, by, bz] = BAY_POSITIONS[bay];
            grp.position.set(bx, by, bz);
          }
        }
        rebuildWires(cs);
      }

      // Sync wires whenever wire list changes
      const wiresKey = cs.wires.map((w) => `${w.id}:${w.from}-${w.to}`).join('|');
      if (syncVersionRef.current.wiresKey !== wiresKey) {
        syncVersionRef.current.wiresKey = wiresKey;
        rebuildWires(cs);
      }

      // Camera preset smooth glide
      if (p.cameraPresetRequest.seq !== syncVersionRef.current.cameraSeq) {
        syncVersionRef.current.cameraSeq = p.cameraPresetRequest.seq;
        const preset = CAMERA_PRESETS[p.cameraPresetRequest.preset];
        syncVersionRef.current.camGoalPos.set(...preset.pos);
        syncVersionRef.current.camGoalTarget.set(...preset.target);
        syncVersionRef.current.camAnimating = true;
      }
      if (syncVersionRef.current.camAnimating) {
        const k = 7;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, syncVersionRef.current.camGoalPos.x, k, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, syncVersionRef.current.camGoalPos.y, k, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, syncVersionRef.current.camGoalPos.z, k, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, syncVersionRef.current.camGoalTarget.x, k, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, syncVersionRef.current.camGoalTarget.y, k, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, syncVersionRef.current.camGoalTarget.z, k, dt);
        if (
          camera.position.distanceTo(syncVersionRef.current.camGoalPos) < 0.04 &&
          controls.target.distanceTo(syncVersionRef.current.camGoalTarget) < 0.04
        ) {
          syncVersionRef.current.camAnimating = false;
        }
      }
      controls.update();

      // Smooth exponential damping for switches, MCB breaker, blades, exploded cutaway
      const dampRate = 14;
      powerAngle = THREE.MathUtils.damp(powerAngle, cs.powerOn ? -0.52 : 0.52, dampRate, dt);
      spAngle = THREE.MathUtils.damp(spAngle, cs.singleOn ? -0.24 : 0.24, dampRate, dt);
      spBladeAngle = THREE.MathUtils.damp(spBladeAngle, cs.singleOn ? 0 : 0.56, dampRate, dt);
      dp1Angle = THREE.MathUtils.damp(dp1Angle, cs.dp1On ? -0.24 : 0.24, dampRate, dt);
      dp2Angle = THREE.MathUtils.damp(dp2Angle, cs.dp2On ? -0.24 : 0.24, dampRate, dt);
      dp1BladeAngle = THREE.MathUtils.damp(dp1BladeAngle, cs.dp1On ? 0 : 0.56, dampRate, dt);
      dp2BladeAngle = THREE.MathUtils.damp(dp2BladeAngle, cs.dp2On ? 0 : 0.56, dampRate, dt);
      sw1Angle = THREE.MathUtils.damp(sw1Angle, cs.switch1Pos === 'L1' ? -0.24 : 0.24, dampRate, dt);
      sw2Angle = THREE.MathUtils.damp(sw2Angle, cs.switch2Pos === 'L1' ? -0.24 : 0.24, dampRate, dt);
      blade1Angle = THREE.MathUtils.damp(blade1Angle, cs.switch1Pos === 'L1' ? 0.52 : -0.52, dampRate, dt);
      blade2Angle = THREE.MathUtils.damp(blade2Angle, cs.switch2Pos === 'L1' ? -0.52 : 0.52, dampRate, dt);
      explodedCurr = THREE.MathUtils.damp(explodedCurr, p.exploded, 8, dt);

      components.powerLeverPivot.rotation.x = powerAngle;
      components.singleRockerPivot.rotation.x = spAngle;
      components.singleBladePivot.rotation.z = spBladeAngle;
      components.dp1RockerPivot.rotation.x = dp1Angle;
      components.dp2RockerPivot.rotation.x = dp2Angle;
      components.dp1BladePivot.rotation.z = dp1BladeAngle;
      components.dp2BladePivot.rotation.z = dp2BladeAngle;
      components.switch1RockerPivot.rotation.x = sw1Angle;
      components.switch2RockerPivot.rotation.x = sw2Angle;
      components.switch1BladePivot.rotation.y = blade1Angle;
      components.switch2BladePivot.rotation.y = blade2Angle;

      // Exploded cutaway separation
      components.singleCoverGroup.position.y = explodedCurr * 1.48;
      components.dpCoverGroup.position.y = explodedCurr * 1.48;
      components.switch1CoverGroup.position.y = explodedCurr * 1.48;
      components.switch2CoverGroup.position.y = explodedCurr * 1.48;
      components.lampGlassGroup.position.y = explodedCurr * 0.92;
      components.lamp2GlassGroup.position.y = explodedCurr * 0.92;
      components.powerCoverPivot.position.y = explodedCurr * 0.55;
      components.powerCoverPivot.children[0].visible = explodedCurr > 0.05;

      // Power LED color/intensity
      if (cs.placements.power !== null && cs.powerOn) {
        if (sr.shortCircuit) {
          mats.powerLed.emissive.setHex(0xef4444);
          mats.powerLed.emissiveIntensity = 1.9;
        } else {
          mats.powerLed.emissive.setHex(0x10b981);
          mats.powerLed.emissiveIntensity = 1.4;
        }
      } else {
        mats.powerLed.emissiveIntensity = 0;
      }

      // Independent tungsten filament incandescence thermal inertia for Lamp 1 & Lamp 2
      glow1Curr = THREE.MathUtils.damp(glow1Curr, sr.lamp1Lit ? 1 : 0, sr.lamp1Lit ? 9 : 6, dt);
      mats.filament1.emissiveIntensity = glow1Curr * 8.5;
      const halo1Mat = components.lampHaloSprite.material as THREE.SpriteMaterial;
      halo1Mat.opacity = glow1Curr * (0.58 + nightMix * 0.34);
      const halo1Scale = 2.1 + glow1Curr * (1.2 + nightMix * 1.1);
      components.lampHaloSprite.scale.set(halo1Scale, halo1Scale, 1);
      components.lampPointLight.intensity = glow1Curr * (14 + nightMix * 24);

      glow2Curr = THREE.MathUtils.damp(glow2Curr, sr.lamp2Lit ? 1 : 0, sr.lamp2Lit ? 9 : 6, dt);
      mats.filament2.emissiveIntensity = glow2Curr * 8.5;
      const halo2Mat = components.lamp2HaloSprite.material as THREE.SpriteMaterial;
      halo2Mat.opacity = glow2Curr * (0.58 + nightMix * 0.34);
      const halo2Scale = 2.1 + glow2Curr * (1.2 + nightMix * 1.1);
      components.lamp2HaloSprite.scale.set(halo2Scale, halo2Scale, 1);
      components.lamp2PointLight.intensity = glow2Curr * (14 + nightMix * 24);

      // Studio vs Evening lighting interpolation
      const targetNight = p.lightingPreset === 'evening' ? 1 : 0;
      nightMix = THREE.MathUtils.damp(nightMix, targetNight, 5, dt);
      (scene.background as THREE.Color).lerpColors(_bgStudio, _bgEvening, nightMix);
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.copy(scene.background as THREE.Color);
      }
      hemiLight.intensity = THREE.MathUtils.lerp(1.05, 0.24, nightMix);
      keyLight.intensity = THREE.MathUtils.lerp(1.85, 0.42, nightMix);
      rimLight.intensity = THREE.MathUtils.lerp(0.72, 0.35, nightMix);
      renderer.toneMappingExposure = THREE.MathUtils.lerp(1.08, 0.96, nightMix);
      benchMat.color.setRGB(
        THREE.MathUtils.lerp(1.0, 0.16, nightMix),
        THREE.MathUtils.lerp(1.0, 0.19, nightMix),
        THREE.MathUtils.lerp(1.0, 0.24, nightMix),
      );

      // Bay highlights in Place mode
      for (let idx = 0; idx < 4; idx++) {
        const bIdx = idx as BayIndex;
        const m = board.bayHighlights[bIdx].material as THREE.MeshBasicMaterial;
        const occupied = ALL_COMPONENT_IDS.some((cid) => cs.placements[cid] === bIdx);
        if (p.toolMode === 'place') {
          if (hoveredBay === bIdx) {
            m.color.setHex(0x38bdf8);
            m.opacity = 0.85;
          } else if (!occupied) {
            m.color.setHex(0xf59e0b);
            m.opacity = 0.55;
          } else {
            m.color.setHex(0x94a3b8);
            m.opacity = 0.22;
          }
        } else {
          m.opacity = 0;
        }
      }

      // Terminal rings in Wire mode
      (Object.keys(components.terminalRings) as TerminalId[]).forEach((tid) => {
        const ringMat = components.terminalRings[tid].material as THREE.MeshBasicMaterial;
        const compPlaced = cs.placements[TERMINAL_SPECS[tid].componentId] !== null;
        if (!compPlaced || p.toolMode !== 'wire') {
          ringMat.opacity = 0;
          return;
        }
        if (p.pendingTerminal === tid) {
          ringMat.color.setHex(0xf59e0b);
          ringMat.opacity = 0.95;
          components.terminalRings[tid].scale.setScalar(1.22);
        } else if (hoveredTerminal === tid) {
          ringMat.color.setHex(0x38bdf8);
          ringMat.opacity = 0.9;
          components.terminalRings[tid].scale.setScalar(1.15);
        } else {
          ringMat.color.setHex(0x94a3b8);
          ringMat.opacity = 0.35;
          components.terminalRings[tid].scale.setScalar(1.0);
        }
      });

      // Subtle emissive highlight on energized wires
      for (const we of wireEntries) {
        if (sr.shortCircuit && sr.energizedWireIds.has(we.wireId)) {
          we.material.emissive.setHex(0xff3333);
          we.material.emissiveIntensity = 0.65;
        } else if (sr.lampLit && sr.energizedWireIds.has(we.wireId)) {
          we.material.emissiveIntensity = 0.22 + nightMix * 0.18;
        } else {
          we.material.emissiveIntensity = 0;
        }
      }

      // Animated current flow pulses along exact ordered energized segments
      if (sr.flowSegments.length > 0 && (sr.lampLit || sr.shortCircuit)) {
        pulsePhase = (pulsePhase + dt * (sr.shortCircuit ? 2.4 : 0.72)) % 1;
        let idx = 0;
        const pulsesPerSeg = Math.max(2, Math.floor(Math.min(MAX_PULSES, 28) / sr.flowSegments.length));
        for (const seg of sr.flowSegments) {
          const curve = wireCurveById.get(seg.wireId);
          if (!curve) continue;
          const wireObj = cs.wires.find((w) => w.id === seg.wireId);
          const forward = !wireObj || wireObj.from === seg.from;
          const col = sr.shortCircuit
            ? _colShort
            : seg.role === 'neutral'
              ? _colNeutral
              : _colLive;

          for (let k = 0; k < pulsesPerSeg && idx < MAX_PULSES; k++) {
            const rawU = (pulsePhase + k / pulsesPerSeg) % 1;
            const u = forward ? rawU : 1 - rawU;
            curve.getPointAt(u, _v1);
            _mat4.compose(_v1, _quat, _scale);
            pulseMesh.setMatrixAt(idx, _mat4);
            pulseMesh.setColorAt(idx, col);
            idx++;
          }
        }
        pulseMesh.count = idx;
        pulseMesh.instanceMatrix.needsUpdate = true;
        if (pulseMesh.instanceColor) pulseMesh.instanceColor.needsUpdate = true;
      } else {
        pulseMesh.count = 0;
      }

      // Suppress unused warning
      void _v2;

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      // Dispose scene resources
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      envTex.dispose();
      benchTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full">
      {/* Isolated WebGL mount container */}
      <div ref={mountRef} className="w-full h-full touch-none" />

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#1e252d] text-slate-100 p-6 text-center">
          <div className="max-w-sm space-y-2">
            <h2 className="text-lg font-semibold">در حال بازیابی نمایش سه‌بعدی</h2>
            <p className="text-sm text-slate-300">
              ارتباط گرافیکی موقتاً قطع شد. لطفاً چند لحظه صبر کنید یا صفحه را تازه‌سازی کنید.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
