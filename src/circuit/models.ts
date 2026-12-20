import * as THREE from 'three';
import { BAY_POSITIONS, TERMINAL_SPECS } from './solver';
import {
  createContactShadowTexture,
  createGlowSpriteTexture,
  createLabelBadgeTexture,
  createTrainerBoardTexture,
} from './textures';
import { BayIndex, ComponentId, TerminalId } from './types';

export interface SharedMaterials {
  brass: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  ivoryMatte: THREE.MeshStandardMaterial;
  darkSlate: THREE.MeshStandardMaterial;
  phenolic: THREE.MeshStandardMaterial;
  ceramic: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  glassBulb: THREE.MeshPhysicalMaterial;
  filament1: THREE.MeshStandardMaterial;
  filament2: THREE.MeshStandardMaterial;
  powerLed: THREE.MeshStandardMaterial;
}

export function createSharedMaterials(isSoftwareGl: boolean): SharedMaterials {
  return {
    brass: new THREE.MeshStandardMaterial({
      color: 0xd4a64a,
      metalness: 0.92,
      roughness: 0.24,
    }),
    copper: new THREE.MeshStandardMaterial({
      color: 0xd97343,
      metalness: 0.9,
      roughness: 0.26,
    }),
    chrome: new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.94,
      roughness: 0.18,
    }),
    ivoryMatte: new THREE.MeshStandardMaterial({
      color: 0xf1f0ea,
      metalness: 0.02,
      roughness: 0.42,
    }),
    darkSlate: new THREE.MeshStandardMaterial({
      color: 0x252e38,
      metalness: 0.15,
      roughness: 0.58,
    }),
    phenolic: new THREE.MeshStandardMaterial({
      color: 0x1a2026,
      metalness: 0.08,
      roughness: 0.68,
    }),
    ceramic: new THREE.MeshStandardMaterial({
      color: 0xe8e5dc,
      metalness: 0.02,
      roughness: 0.26,
    }),
    rubber: new THREE.MeshStandardMaterial({
      color: 0x16191d,
      metalness: 0.0,
      roughness: 0.92,
    }),
    glassBulb: new THREE.MeshPhysicalMaterial({
      color: 0xf8fbff,
      metalness: 0.0,
      roughness: 0.06,
      transmission: isSoftwareGl ? 0 : 0.92,
      thickness: 0.18,
      ior: 1.52,
      transparent: true,
      opacity: isSoftwareGl ? 0.34 : 0.96,
      depthWrite: false,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    }),
    filament1: new THREE.MeshStandardMaterial({
      color: 0x52525b,
      metalness: 0.85,
      roughness: 0.35,
      emissive: new THREE.Color(0xffb444),
      emissiveIntensity: 0,
    }),
    filament2: new THREE.MeshStandardMaterial({
      color: 0x52525b,
      metalness: 0.85,
      roughness: 0.35,
      emissive: new THREE.Color(0xffb444),
      emissiveIntensity: 0,
    }),
    powerLed: new THREE.MeshStandardMaterial({
      color: 0x1f2937,
      metalness: 0.1,
      roughness: 0.25,
      emissive: new THREE.Color(0x10b981),
      emissiveIntensity: 1.4,
    }),
  };
}

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  s.moveTo(x + radius, y);
  s.lineTo(x + width - radius, y);
  s.quadraticCurveTo(x + width, y, x + width, y + radius);
  s.lineTo(x + width, y + height - radius);
  s.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  s.lineTo(x + radius, y + height);
  ctxQuad(s, x, y + height, x, y + height - radius);
  s.lineTo(x, y + radius);
  ctxQuad(s, x, y, x + radius, y);
  return s;
}

function ctxQuad(s: THREE.Shape, cx: number, cy: number, x: number, y: number) {
  s.quadraticCurveTo(cx, cy, x, y);
}

export interface TrainerBoardBundle {
  group: THREE.Group;
  bayHighlights: Record<BayIndex, THREE.Mesh>;
  bayHitPlanes: THREE.Mesh[];
}

export function buildTrainerBoard(
  mats: SharedMaterials,
  maxAnisotropy: number,
): TrainerBoardBundle {
  const group = new THREE.Group();

  // Contact shadow right above workbench top (y = -0.515)
  const shadowGeo = new THREE.PlaneGeometry(16.8, 8.6);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: createContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.62,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = -0.51;
  group.add(shadowMesh);

  // Main beveled anodized board slab
  const boardShape = createRoundedRectShape(13.8, 6.4, 0.32);
  const slabGeo = new THREE.ExtrudeGeometry(boardShape, {
    depth: 0.3,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 3,
  });
  slabGeo.rotateX(Math.PI / 2);
  const slabMat = new THREE.MeshStandardMaterial({
    color: 0x202730,
    metalness: 0.25,
    roughness: 0.56,
  });
  const slab = new THREE.Mesh(slabGeo, slabMat);
  slab.position.y = -0.04;
  slab.castShadow = true;
  slab.receiveShadow = true;
  group.add(slab);

  // Silkscreened top face plate (slight offset avoids Z-fighting)
  const topGeo = new THREE.PlaneGeometry(13.6, 6.2);
  const topTex = createTrainerBoardTexture(maxAnisotropy);
  const topMat = new THREE.MeshStandardMaterial({
    map: topTex,
    roughness: 0.48,
    metalness: 0.14,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const topPlane = new THREE.Mesh(topGeo, topMat);
  topPlane.rotation.x = -Math.PI / 2;
  topPlane.position.y = 0.002;
  topPlane.receiveShadow = true;
  group.add(topPlane);

  // Aluminum trim rail on front and back edges
  const railGeo = new THREE.BoxGeometry(13.4, 0.08, 0.09);
  const frontRail = new THREE.Mesh(railGeo, mats.chrome);
  frontRail.position.set(0, -0.19, 3.24);
  group.add(frontRail);
  const backRail = new THREE.Mesh(railGeo, mats.chrome);
  backRail.position.set(0, -0.19, -3.24);
  group.add(backRail);

  // 4 rubber feet sitting flush on workbench (y = -0.52)
  const footGeo = new THREE.CylinderGeometry(0.28, 0.34, 0.14, 20);
  const footCoords: [number, number][] = [
    [-6.1, -2.5],
    [6.1, -2.5],
    [-6.1, 2.5],
    [6.1, 2.5],
  ];
  for (const [fx, fz] of footCoords) {
    const foot = new THREE.Mesh(footGeo, mats.rubber);
    foot.position.set(fx, -0.45, fz);
    foot.castShadow = true;
    foot.receiveShadow = true;
    group.add(foot);
  }

  // 4 corner hex mounting screws on top of board
  const boltGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.05, 6);
  const boltCoords: [number, number][] = [
    [-6.42, -2.72],
    [6.42, -2.72],
    [-6.42, 2.72],
    [6.42, 2.72],
  ];
  for (const [bx, bz] of boltCoords) {
    const bolt = new THREE.Mesh(boltGeo, mats.brass);
    bolt.position.set(bx, 0.025, bz);
    bolt.castShadow = true;
    group.add(bolt);
  }

  // Bay target highlight overlays & raycast hit planes
  const bayHighlights = {} as Record<BayIndex, THREE.Mesh>;
  const bayHitPlanes: THREE.Mesh[] = [];

  (Object.keys(BAY_POSITIONS) as unknown as BayIndex[]).forEach((rawIdx) => {
    const idx = Number(rawIdx) as BayIndex;
    const [bx, , bz] = BAY_POSITIONS[idx];

    // Glowing border ring visible in Place mode / hover
    const outlineGeo = new THREE.RingGeometry(1.12, 1.24, 4);
    outlineGeo.rotateZ(Math.PI / 4);
    const frameGeo = createHollowFrameGeo(2.34, 2.52, 0.09);
    const frameMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const highlightMesh = new THREE.Mesh(frameGeo, frameMat);
    highlightMesh.rotation.x = -Math.PI / 2;
    highlightMesh.position.set(bx, 0.015, bz);
    outlineGeo.dispose();
    group.add(highlightMesh);
    bayHighlights[idx] = highlightMesh;

    // Invisible raycast bay hit target
    const hitGeo = new THREE.BoxGeometry(2.35, 0.16, 2.55);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.position.set(bx, 0.08, bz);
    hitMesh.userData = { kind: 'bay', bayIndex: idx };
    group.add(hitMesh);
    bayHitPlanes.push(hitMesh);
  });

  return { group, bayHighlights, bayHitPlanes };
}

function createHollowFrameGeo(w: number, h: number, thickness: number): THREE.ShapeGeometry {
  const shape = createRoundedRectShape(w, h, 0.14);
  const hole = createRoundedRectShape(w - thickness * 2, h - thickness * 2, 0.09);
  shape.holes.push(hole);
  return new THREE.ShapeGeometry(shape);
}

/** Build a precision brass screw terminal block at the given local coordinates */
function addBrassTerminal(
  parent: THREE.Group,
  terminalId: TerminalId,
  mats: SharedMaterials,
  terminalMeshes: Record<TerminalId, THREE.Mesh>,
  terminalRings: Record<TerminalId, THREE.Mesh>,
  maxAnisotropy: number,
  labelOffset: [number, number, number] = [0, 0.02, 0.24],
) {
  const spec = TERMINAL_SPECS[terminalId];
  const [tx, ty, tz] = spec.localPos;

  const tGroup = new THREE.Group();
  tGroup.position.set(tx, ty - 0.12, tz);

  // Colored insulating collar ring
  const collarMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(spec.accentHex),
    roughness: 0.45,
    metalness: 0.05,
  });
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.12, 20), collarMat);
  collar.position.y = 0.02;
  collar.castShadow = true;
  tGroup.add(collar);

  // Brass saddle block
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.24), mats.brass);
  saddle.position.y = 0.06;
  saddle.castShadow = true;
  tGroup.add(saddle);

  // Slotted brass screw head
  const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.06, 18), mats.chrome);
  screw.position.y = 0.15;
  screw.castShadow = true;
  tGroup.add(screw);

  // Slot groove visual
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.028), mats.phenolic);
  slot.position.y = 0.175;
  tGroup.add(slot);

  // Selection highlight torus ring (visible when hovered or selected in Wire mode)
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.032, 10, 28), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.12;
  tGroup.add(ring);
  terminalRings[terminalId] = ring;

  // Generous invisible raycast proxy for effortless clicking
  const hitProxy = new THREE.Mesh(
    new THREE.SphereGeometry(0.29, 12, 12),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.y = 0.1;
  hitProxy.userData = { kind: 'terminal', terminalId };
  tGroup.add(hitProxy);
  terminalMeshes[terminalId] = hitProxy;

  // Tiny crisp terminal label badge flush on module top
  const labelTex = createLabelBadgeTexture(
    spec.shortLabel,
    '#0f172a',
    '#f8fafc',
    spec.accentHex,
    maxAnisotropy,
  );
  const labelMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.38, 0.15),
    new THREE.MeshBasicMaterial({ map: labelTex, transparent: true }),
  );
  labelMesh.rotation.x = -Math.PI / 2;
  labelMesh.position.set(labelOffset[0], 0.015 + labelOffset[1], labelOffset[2]);
  tGroup.add(labelMesh);

  parent.add(tGroup);
}

export interface CircuitComponentHandles {
  groups: Record<ComponentId, THREE.Group>;
  powerLeverPivot: THREE.Group;
  powerCoverPivot: THREE.Group;
  singleRockerPivot: THREE.Group;
  singleBladePivot: THREE.Group;
  singleCoverGroup: THREE.Group;
  dp1RockerPivot: THREE.Group;
  dp2RockerPivot: THREE.Group;
  dp1BladePivot: THREE.Group;
  dp2BladePivot: THREE.Group;
  dpCoverGroup: THREE.Group;
  switch1RockerPivot: THREE.Group;
  switch1BladePivot: THREE.Group;
  switch1CoverGroup: THREE.Group;
  switch2RockerPivot: THREE.Group;
  switch2BladePivot: THREE.Group;
  switch2CoverGroup: THREE.Group;
  lampGlassGroup: THREE.Group;
  lampHaloSprite: THREE.Sprite;
  lampPointLight: THREE.PointLight;
  lamp2GlassGroup: THREE.Group;
  lamp2HaloSprite: THREE.Sprite;
  lamp2PointLight: THREE.PointLight;
  terminalHitProxies: THREE.Mesh[];
  terminalRings: Record<TerminalId, THREE.Mesh>;
  componentActionProxies: THREE.Mesh[];
}

export function buildAllComponents(
  mats: SharedMaterials,
  maxAnisotropy: number,
): CircuitComponentHandles {
  const terminalMeshes = {} as Record<TerminalId, THREE.Mesh>;
  const terminalRings = {} as Record<TerminalId, THREE.Mesh>;
  const componentActionProxies: THREE.Mesh[] = [];

  // ─────────────────────────────────────────────
  // 1. POWER SUPPLY & MCB BREAKER BOX (power)
  // ─────────────────────────────────────────────
  const powerGroup = new THREE.Group();
  powerGroup.userData = { componentId: 'power' };

  // Base chassis
  const pBaseShape = createRoundedRectShape(2.12, 2.24, 0.12);
  const pBaseGeo = new THREE.ExtrudeGeometry(pBaseShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  pBaseGeo.rotateX(Math.PI / 2);
  const pBase = new THREE.Mesh(pBaseGeo, mats.darkSlate);
  pBase.position.y = 0.27;
  pBase.castShadow = true;
  pBase.receiveShadow = true;
  powerGroup.add(pBase);

  // DIN Rail steel bar mounted inside
  const dinRail = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.09, 0.42), mats.chrome);
  dinRail.position.set(-0.22, 0.31, 0);
  dinRail.castShadow = true;
  powerGroup.add(dinRail);

  // MCB breaker body cartridge
  const mcbShape = createRoundedRectShape(0.92, 1.56, 0.07);
  const mcbGeo = new THREE.ExtrudeGeometry(mcbShape, {
    depth: 0.48,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  mcbGeo.rotateX(Math.PI / 2);
  const mcbBody = new THREE.Mesh(mcbGeo, mats.ivoryMatte);
  mcbBody.position.set(-0.24, 0.8, 0);
  mcbBody.castShadow = true;
  mcbBody.receiveShadow = true;
  powerGroup.add(mcbBody);

  // MCB central raised bridge
  const mcbRidge = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.62), mats.ivoryMatte);
  mcbRidge.position.set(-0.24, 0.92, 0);
  mcbRidge.castShadow = true;
  powerGroup.add(mcbRidge);

  // Label badge "220V AC" on MCB top
  const voltBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.23),
    new THREE.MeshBasicMaterial({
      map: createLabelBadgeTexture('220V AC', '#1e293b', '#f8fafc', '#dc2626', maxAnisotropy),
      transparent: true,
    }),
  );
  voltBadge.rotation.x = -Math.PI / 2;
  voltBadge.position.set(-0.24, 0.835, -0.52);
  powerGroup.add(voltBadge);

  // Power status lens on MCB face
  const ledMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 16), mats.powerLed);
  ledMesh.position.set(-0.24, 0.84, 0.56);
  powerGroup.add(ledMesh);

  // MCB pivoting breaker toggle lever (red handle)
  const powerLeverPivot = new THREE.Group();
  powerLeverPivot.position.set(-0.24, 0.96, 0);
  const leverArm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.34, 0.14), new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.38,
    metalness: 0.05,
  }));
  leverArm.position.y = 0.17;
  leverArm.castShadow = true;
  powerLeverPivot.add(leverArm);
  const leverGrip = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.1, 0.22), new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.42,
    metalness: 0.05,
  }));
  leverGrip.position.y = 0.34;
  leverGrip.castShadow = true;
  powerLeverPivot.add(leverGrip);
  powerGroup.add(powerLeverPivot);

  // Explodable translucent dust hood over breaker box
  const powerCoverPivot = new THREE.Group();
  const coverFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.04, 0.12, 1.66),
    new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.22,
      roughness: 0.12,
      metalness: 0.0,
      depthWrite: false,
    }),
  );
  coverFrame.position.set(-0.24, 1.38, 0);
  coverFrame.visible = false; // subtle exploded guide shown when exploded > 0
  powerCoverPivot.add(coverFrame);
  powerGroup.add(powerCoverPivot);

  // Terminals: L and N
  addBrassTerminal(powerGroup, 'power.L', mats, terminalMeshes, terminalRings, maxAnisotropy, [-0.42, 0.04, 0]);
  addBrassTerminal(powerGroup, 'power.N', mats, terminalMeshes, terminalRings, maxAnisotropy, [-0.42, 0.04, 0]);

  // Action proxy for clicking MCB toggle
  const powerHit = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 0.95, 1.65),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  powerHit.position.set(-0.24, 0.72, 0);
  powerHit.userData = { kind: 'action', action: 'toggle-power', componentId: 'power' };
  powerGroup.add(powerHit);
  componentActionProxies.push(powerHit);

  // ─────────────────────────────────────────────
  // 2 & 3. SPDT TWO-WAY SWITCHES (switch1 & switch2)
  // ─────────────────────────────────────────────
  function buildSpdtSwitch(id: 'switch1' | 'switch2', labelText: string, comOnLeft: boolean) {
    const group = new THREE.Group();
    group.userData = { componentId: id };

    // Phenolic base housing
    const baseShape = createRoundedRectShape(2.12, 2.18, 0.14);
    const baseGeo = new THREE.ExtrudeGeometry(baseShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2,
    });
    baseGeo.rotateX(Math.PI / 2);
    const base = new THREE.Mesh(baseGeo, mats.phenolic);
    base.position.y = 0.25;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    // Internal ceramic switch body (visible in cutaway / exploded view!)
    const core = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.28, 1.48), mats.ceramic);
    core.position.y = 0.38;
    core.castShadow = true;
    core.receiveShadow = true;
    group.add(core);

    // Internal copper bus traces inside core linking screws to internal contact pads
    const dir = comOnLeft ? 1 : -1;
    // COM fulcrum brass post
    const comPost = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.24, 18), mats.brass);
    comPost.position.set(-0.36 * dir, 0.56, 0);
    comPost.castShadow = true;
    group.add(comPost);

    // Fixed contact trace COM -> COM terminal
    const comTrace = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.12), mats.copper);
    comTrace.position.set(-0.62 * dir, 0.42, 0);
    group.add(comTrace);

    // L1 fixed brass contact button & trace
    const l1Pad = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 18), mats.brass);
    l1Pad.position.set(0.36 * dir, 0.53, -0.42);
    group.add(l1Pad);
    const l1Trace = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.05, 0.12), mats.copper);
    l1Trace.position.set(0.62 * dir, 0.42, -0.55);
    l1Trace.rotation.y = dir * 0.42;
    group.add(l1Trace);

    // L2 fixed brass contact button & trace
    const l2Pad = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 18), mats.brass);
    l2Pad.position.set(0.36 * dir, 0.53, 0.42);
    group.add(l2Pad);
    const l2Trace = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.05, 0.12), mats.copper);
    l2Trace.position.set(0.62 * dir, 0.42, 0.55);
    l2Trace.rotation.y = -dir * 0.42;
    group.add(l2Trace);

    // Animated pivoting internal copper SPDT blade!
    const bladePivot = new THREE.Group();
    bladePivot.position.set(-0.36 * dir, 0.62, 0);
    const bladeBar = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.06, 0.14), mats.copper);
    bladeBar.position.set(0.38 * dir, 0, 0);
    bladeBar.castShadow = true;
    bladePivot.add(bladeBar);
    const bladeTip = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), mats.chrome);
    bladeTip.position.set(0.75 * dir, -0.04, 0);
    bladePivot.add(bladeTip);
    group.add(bladePivot);

    // Liftable outer faceplate + rocker button (lifts smoothly in Exploded View)
    const coverGroup = new THREE.Group();

    const plateShape = createRoundedRectShape(1.48, 1.82, 0.14);
    const hole = createRoundedRectShape(0.86, 1.06, 0.05);
    plateShape.holes.push(hole);
    const plateGeo = new THREE.ExtrudeGeometry(plateShape, {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 3,
    });
    plateGeo.rotateX(Math.PI / 2);
    const plate = new THREE.Mesh(plateGeo, mats.ivoryMatte);
    plate.position.y = 0.72;
    plate.castShadow = true;
    plate.receiveShadow = true;
    coverGroup.add(plate);

    // Engraved nameplate on lower rim of faceplate
    const badgeMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.24),
      new THREE.MeshBasicMaterial({
        map: createLabelBadgeTexture(labelText, '#1e293b', '#f8fafc', '#d97706', maxAnisotropy),
        transparent: true,
      }),
    );
    badgeMesh.rotation.x = -Math.PI / 2;
    badgeMesh.position.set(0, 0.765, 0.71);
    coverGroup.add(badgeMesh);

    // Rocker button pivot inside faceplate opening
    const rockerPivot = new THREE.Group();
    rockerPivot.position.y = 0.69;
    const rockerShape = createRoundedRectShape(0.78, 0.96, 0.06);
    const rockerGeo = new THREE.ExtrudeGeometry(rockerShape, {
      depth: 0.2,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 3,
    });
    rockerGeo.rotateX(Math.PI / 2);
    const rockerMat = new THREE.MeshStandardMaterial({
      color: 0xf8f7f2,
      roughness: 0.34,
      metalness: 0.02,
    });
    const rocker = new THREE.Mesh(rockerGeo, rockerMat);
    rocker.position.y = 0.12;
    rocker.castShadow = true;
    rocker.receiveShadow = true;
    rockerPivot.add(rocker);

    // Tactile top/bottom indicator stripes on rocker
    const topDot = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.02, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4 }),
    );
    topDot.position.set(0, 0.155, -0.28);
    rockerPivot.add(topDot);
    const botDot = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.02, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.4 }),
    );
    botDot.position.set(0, 0.155, 0.28);
    rockerPivot.add(botDot);

    coverGroup.add(rockerPivot);
    group.add(coverGroup);

    // Wire terminals at exact shared coordinates
    const comId = `${id}.COM` as TerminalId;
    const l1Id = `${id}.L1` as TerminalId;
    const l2Id = `${id}.L2` as TerminalId;
    addBrassTerminal(group, comId, mats, terminalMeshes, terminalRings, maxAnisotropy, [0, 0.02, 0.32]);
    addBrassTerminal(group, l1Id, mats, terminalMeshes, terminalRings, maxAnisotropy, [0, 0.02, -0.26]);
    addBrassTerminal(group, l2Id, mats, terminalMeshes, terminalRings, maxAnisotropy, [0, 0.02, 0.28]);

    // Click proxy for toggling the switch
    const hitProxy = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.85, 1.7),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitProxy.position.y = 0.56;
    hitProxy.userData = {
      kind: 'action',
      action: id === 'switch1' ? 'toggle-switch1' : 'toggle-switch2',
      componentId: id,
    };
    group.add(hitProxy);
    componentActionProxies.push(hitProxy);

    return { group, rockerPivot, bladePivot, coverGroup };
  }

  const sw1 = buildSpdtSwitch('switch1', 'SW 1', true);
  const sw2 = buildSpdtSwitch('switch2', 'SW 2', false);

  // ─────────────────────────────────────────────
  // 2B. SINGLE-POLE SWITCH (singleSwitch / کلید یک پل)
  // ─────────────────────────────────────────────
  const spGroup = new THREE.Group();
  spGroup.userData = { componentId: 'singleSwitch' };

  const spBaseShape = createRoundedRectShape(2.12, 2.18, 0.14);
  const spBaseGeo = new THREE.ExtrudeGeometry(spBaseShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  spBaseGeo.rotateX(Math.PI / 2);
  const spBase = new THREE.Mesh(spBaseGeo, mats.phenolic);
  spBase.position.y = 0.25;
  spBase.castShadow = true;
  spBase.receiveShadow = true;
  spGroup.add(spBase);

  const spCore = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.28, 1.48), mats.ceramic);
  spCore.position.y = 0.38;
  spCore.castShadow = true;
  spGroup.add(spCore);

  // Brass L fulcrum post & output 1 contact pad
  const spComPost = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.24, 18), mats.brass);
  spComPost.position.set(-0.36, 0.56, 0);
  spGroup.add(spComPost);
  const spComTrace = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.12), mats.copper);
  spComTrace.position.set(-0.62, 0.42, 0);
  spGroup.add(spComTrace);

  const spOutPad = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 18), mats.brass);
  spOutPad.position.set(0.36, 0.53, 0);
  spGroup.add(spOutPad);
  const spOutTrace = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.12), mats.copper);
  spOutTrace.position.set(0.62, 0.42, 0);
  spGroup.add(spOutTrace);

  // Animated single-pole copper knife arm (rotates up around Z to open circuit!)
  const singleBladePivot = new THREE.Group();
  singleBladePivot.position.set(-0.36, 0.62, 0);
  const spBladeBar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.14), mats.copper);
  spBladeBar.position.set(0.36, 0, 0);
  spBladeBar.castShadow = true;
  singleBladePivot.add(spBladeBar);
  const spBladeTip = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), mats.chrome);
  spBladeTip.position.set(0.72, -0.04, 0);
  singleBladePivot.add(spBladeTip);
  spGroup.add(singleBladePivot);

  // Liftable faceplate + single rocker
  const singleCoverGroup = new THREE.Group();
  const spPlateShape = createRoundedRectShape(1.48, 1.82, 0.14);
  const spHole = createRoundedRectShape(0.86, 1.06, 0.05);
  spPlateShape.holes.push(spHole);
  const spPlateGeo = new THREE.ExtrudeGeometry(spPlateShape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 3,
  });
  spPlateGeo.rotateX(Math.PI / 2);
  const spPlate = new THREE.Mesh(spPlateGeo, mats.ivoryMatte);
  spPlate.position.y = 0.72;
  spPlate.castShadow = true;
  spPlate.receiveShadow = true;
  singleCoverGroup.add(spPlate);

  const spBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.24),
    new THREE.MeshBasicMaterial({
      map: createLabelBadgeTexture('SP 1', '#1e293b', '#f8fafc', '#dc2626', maxAnisotropy),
      transparent: true,
    }),
  );
  spBadge.rotation.x = -Math.PI / 2;
  spBadge.position.set(0, 0.765, 0.71);
  singleCoverGroup.add(spBadge);

  const singleRockerPivot = new THREE.Group();
  singleRockerPivot.position.y = 0.69;
  const spRockerShape = createRoundedRectShape(0.78, 0.96, 0.06);
  const spRockerGeo = new THREE.ExtrudeGeometry(spRockerShape, {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 3,
  });
  spRockerGeo.rotateX(Math.PI / 2);
  const spRocker = new THREE.Mesh(
    spRockerGeo,
    new THREE.MeshStandardMaterial({ color: 0xf8f7f2, roughness: 0.34, metalness: 0.02 }),
  );
  spRocker.position.y = 0.12;
  spRocker.castShadow = true;
  singleRockerPivot.add(spRocker);
  const spStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.02, 0.045),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }),
  );
  spStripe.position.set(0, 0.155, -0.28);
  singleRockerPivot.add(spStripe);

  singleCoverGroup.add(singleRockerPivot);
  spGroup.add(singleCoverGroup);

  addBrassTerminal(spGroup, 'sp.L', mats, terminalMeshes, terminalRings, maxAnisotropy, [0, 0.02, 0.3]);
  addBrassTerminal(spGroup, 'sp.1', mats, terminalMeshes, terminalRings, maxAnisotropy, [0, 0.02, 0.3]);

  const spHit = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.85, 1.7),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  spHit.position.y = 0.56;
  spHit.userData = { kind: 'action', action: 'toggle-single', componentId: 'singleSwitch' };
  spGroup.add(spHit);
  componentActionProxies.push(spHit);

  // ─────────────────────────────────────────────
  // 2C. DOUBLE-GANG SWITCH (doubleSwitch / کلید دوپل)
  // ─────────────────────────────────────────────
  const dpGroup = new THREE.Group();
  dpGroup.userData = { componentId: 'doubleSwitch' };

  const dpBaseShape = createRoundedRectShape(2.12, 2.24, 0.14);
  const dpBaseGeo = new THREE.ExtrudeGeometry(dpBaseShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  dpBaseGeo.rotateX(Math.PI / 2);
  const dpBase = new THREE.Mesh(dpBaseGeo, mats.phenolic);
  dpBase.position.y = 0.25;
  dpBase.castShadow = true;
  dpBase.receiveShadow = true;
  dpGroup.add(dpBase);

  const dpCore = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.28, 1.62), mats.ceramic);
  dpCore.position.y = 0.38;
  dpCore.castShadow = true;
  dpGroup.add(dpCore);

  // Shared brass input busbar L feeding BOTH poles
  const dpBusTrace = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.14), mats.copper);
  dpBusTrace.position.set(-0.62, 0.42, 0);
  dpGroup.add(dpBusTrace);
  const dpVerticalBus = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 1.02), mats.copper);
  dpVerticalBus.position.set(-0.36, 0.46, 0);
  dpGroup.add(dpVerticalBus);

  // Pole 1 (upper/rear, z = -0.45)
  const dp1Post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.24, 16), mats.brass);
  dp1Post.position.set(-0.36, 0.56, -0.45);
  dpGroup.add(dp1Post);
  const dp1Pad = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 16), mats.brass);
  dp1Pad.position.set(0.36, 0.53, -0.45);
  dpGroup.add(dp1Pad);
  const dp1Trace = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.1), mats.copper);
  dp1Trace.position.set(0.62, 0.42, -0.56);
  dp1Trace.rotation.y = 0.4;
  dpGroup.add(dp1Trace);

  const dp1BladePivot = new THREE.Group();
  dp1BladePivot.position.set(-0.36, 0.62, -0.45);
  const dp1Arm = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.055, 0.12), mats.copper);
  dp1Arm.position.set(0.36, 0, 0);
  dp1Arm.castShadow = true;
  dp1BladePivot.add(dp1Arm);
  const dp1Tip = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), mats.chrome);
  dp1Tip.position.set(0.72, -0.04, 0);
  dp1BladePivot.add(dp1Tip);
  dpGroup.add(dp1BladePivot);

  // Pole 2 (lower/front, z = +0.45)
  const dp2Post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.24, 16), mats.brass);
  dp2Post.position.set(-0.36, 0.56, 0.45);
  dpGroup.add(dp2Post);
  const dp2Pad = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 16), mats.brass);
  dp2Pad.position.set(0.36, 0.53, 0.45);
  dpGroup.add(dp2Pad);
  const dp2Trace = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.1), mats.copper);
  dp2Trace.position.set(0.62, 0.42, 0.56);
  dp2Trace.rotation.y = -0.4;
  dpGroup.add(dp2Trace);

  const dp2BladePivot = new THREE.Group();
  dp2BladePivot.position.set(-0.36, 0.62, 0.45);
  const dp2Arm = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.055, 0.12), mats.copper);
  dp2Arm.position.set(0.36, 0, 0);
  dp2Arm.castShadow = true;
  dp2BladePivot.add(dp2Arm);
  const dp2Tip = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), mats.chrome);
  dp2Tip.position.set(0.72, -0.04, 0);
  dp2BladePivot.add(dp2Tip);
  dpGroup.add(dp2BladePivot);

  // Liftable faceplate with TWO independent side-by-side rockers (arranged front/back along Z to match terminals 1 & 2)
  const dpCoverGroup = new THREE.Group();
  const dpPlateShape = createRoundedRectShape(1.52, 1.9, 0.14);
  const dpHole = createRoundedRectShape(0.94, 1.24, 0.05);
  dpPlateShape.holes.push(dpHole);
  const dpPlateGeo = new THREE.ExtrudeGeometry(dpPlateShape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 3,
  });
  dpPlateGeo.rotateX(Math.PI / 2);
  const dpPlate = new THREE.Mesh(dpPlateGeo, mats.ivoryMatte);
  dpPlate.position.y = 0.72;
  dpPlate.castShadow = true;
  dpPlate.receiveShadow = true;
  dpCoverGroup.add(dpPlate);

  const dpBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 0.23),
    new THREE.MeshBasicMaterial({
      map: createLabelBadgeTexture('DP 1 | 2', '#1e293b', '#f8fafc', '#d97706', maxAnisotropy),
      transparent: true,
    }),
  );
  dpBadge.rotation.x = -Math.PI / 2;
  dpBadge.position.set(0, 0.765, 0.78);
  dpCoverGroup.add(dpBadge);

  const dpRockerShape = createRoundedRectShape(0.84, 0.54, 0.05);
  const dpRockerGeo = new THREE.ExtrudeGeometry(dpRockerShape, {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.02,
    bevelSegments: 3,
  });
  dpRockerGeo.rotateX(Math.PI / 2);
  const dpRockerMat = new THREE.MeshStandardMaterial({
    color: 0xf8f7f2,
    roughness: 0.34,
    metalness: 0.02,
  });

  // Rocker 1 (rear half: z = -0.31)
  const dp1RockerPivot = new THREE.Group();
  dp1RockerPivot.position.set(0, 0.69, -0.31);
  const dp1Rocker = new THREE.Mesh(dpRockerGeo, dpRockerMat);
  dp1Rocker.position.y = 0.12;
  dp1Rocker.castShadow = true;
  dp1RockerPivot.add(dp1Rocker);
  const dp1Stripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.02, 0.045),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4 }),
  );
  dp1Stripe.position.set(0, 0.155, -0.14);
  dp1RockerPivot.add(dp1Stripe);
  dpCoverGroup.add(dp1RockerPivot);

  // Rocker 2 (front half: z = +0.31)
  const dp2RockerPivot = new THREE.Group();
  dp2RockerPivot.position.set(0, 0.69, 0.31);
  const dp2Rocker = new THREE.Mesh(dpRockerGeo, dpRockerMat);
  dp2Rocker.position.y = 0.12;
  dp2Rocker.castShadow = true;
  dp2RockerPivot.add(dp2Rocker);
  const dp2Stripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.02, 0.045),
    new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.4 }),
  );
  dp2Stripe.position.set(0, 0.155, 0.14);
  dp2RockerPivot.add(dp2Stripe);
  dpCoverGroup.add(dp2RockerPivot);

  dpGroup.add(dpCoverGroup);

  addBrassTerminal(dpGroup, 'dp.L', mats, terminalMeshes, terminalRings, maxAnisotropy, [0, 0.02, 0.32]);
  addBrassTerminal(dpGroup, 'dp.1', mats, terminalMeshes, terminalRings, maxAnisotropy, [0, 0.02, -0.26]);
  addBrassTerminal(dpGroup, 'dp.2', mats, terminalMeshes, terminalRings, maxAnisotropy, [0, 0.02, 0.28]);

  // Separate raycast hit proxies for Pole 1 and Pole 2
  const dp1Hit = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.85, 0.72),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  dp1Hit.position.set(0, 0.56, -0.34);
  dp1Hit.userData = { kind: 'action', action: 'toggle-dp1', componentId: 'doubleSwitch' };
  dpGroup.add(dp1Hit);
  componentActionProxies.push(dp1Hit);

  const dp2Hit = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.85, 0.72),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  dp2Hit.position.set(0, 0.56, 0.34);
  dp2Hit.userData = { kind: 'action', action: 'toggle-dp2', componentId: 'doubleSwitch' };
  dpGroup.add(dp2Hit);
  componentActionProxies.push(dp2Hit);

  // ─────────────────────────────────────────────
  // 4. CERAMIC E27 SOCKET & INCANDESCENT BULBS (lamp & lamp2)
  // ─────────────────────────────────────────────
  function buildLampModule(
    id: 'lamp' | 'lamp2',
    badgeLabel: string,
    accentHex: string,
    filamentMat: THREE.MeshStandardMaterial,
  ) {
    const lampGroup = new THREE.Group();
    lampGroup.userData = { componentId: id };

    const lBaseShape = createRoundedRectShape(2.12, 2.18, 0.16);
    const lBaseGeo = new THREE.ExtrudeGeometry(lBaseShape, {
      depth: 0.2,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2,
    });
    lBaseGeo.rotateX(Math.PI / 2);
    const lBase = new THREE.Mesh(lBaseGeo, mats.darkSlate);
    lBase.position.y = 0.23;
    lBase.castShadow = true;
    lBase.receiveShadow = true;
    lampGroup.add(lBase);

    const badgeMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.22),
      new THREE.MeshBasicMaterial({
        map: createLabelBadgeTexture(badgeLabel, '#0f172a', '#f8fafc', accentHex, maxAnisotropy),
        transparent: true,
      }),
    );
    badgeMesh.rotation.x = -Math.PI / 2;
    badgeMesh.position.set(0.24, 0.265, 0.86);
    lampGroup.add(badgeMesh);

    const socketProfile = [
      new THREE.Vector2(0.0, 0.22),
      new THREE.Vector2(0.76, 0.22),
      new THREE.Vector2(0.76, 0.34),
      new THREE.Vector2(0.64, 0.44),
      new THREE.Vector2(0.6, 0.58),
      new THREE.Vector2(0.49, 0.66),
      new THREE.Vector2(0.46, 0.88),
      new THREE.Vector2(0.36, 0.92),
      new THREE.Vector2(0.32, 0.92),
      new THREE.Vector2(0.32, 0.68),
    ];
    const socketGeo = new THREE.LatheGeometry(socketProfile, 36);
    const socketMesh = new THREE.Mesh(socketGeo, mats.ceramic);
    socketMesh.position.set(0.24, 0, 0);
    socketMesh.castShadow = true;
    socketMesh.receiveShadow = true;
    lampGroup.add(socketMesh);

    const brassBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.49, 0.49, 0.09, 32),
      mats.brass,
    );
    brassBand.position.set(0.24, 0.72, 0);
    lampGroup.add(brassBand);

    const glassGroup = new THREE.Group();
    glassGroup.position.set(0.24, 0, 0);

    const edisonPoints = [
      new THREE.Vector2(0.0, 0.78),
      new THREE.Vector2(0.22, 0.78),
      new THREE.Vector2(0.31, 0.86),
      new THREE.Vector2(0.29, 0.91),
      new THREE.Vector2(0.315, 0.96),
      new THREE.Vector2(0.29, 1.01),
      new THREE.Vector2(0.315, 1.06),
      new THREE.Vector2(0.29, 1.11),
      new THREE.Vector2(0.32, 1.16),
      new THREE.Vector2(0.28, 1.2),
    ];
    const edisonGeo = new THREE.LatheGeometry(edisonPoints, 32);
    const edisonMesh = new THREE.Mesh(edisonGeo, mats.brass);
    edisonMesh.castShadow = true;
    glassGroup.add(edisonMesh);

    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.11, 0.62, 16),
      new THREE.MeshPhysicalMaterial({
        color: 0xe2e8f0,
        roughness: 0.15,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      }),
    );
    stem.position.y = 1.48;
    glassGroup.add(stem);

    const leadLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.52, 8), mats.chrome);
    leadLeft.position.set(-0.16, 1.82, 0);
    leadLeft.rotation.z = 0.18;
    glassGroup.add(leadLeft);

    const leadRight = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.52, 8), mats.chrome);
    leadRight.position.set(0.16, 1.82, 0);
    leadRight.rotation.z = -0.18;
    glassGroup.add(leadRight);

    const filPts: THREE.Vector3[] = [];
    const filSamples = 42;
    for (let i = 0; i <= filSamples; i++) {
      const t = i / filSamples;
      const x = THREE.MathUtils.lerp(-0.2, 0.2, t);
      const arch = Math.sin(t * Math.PI) * 0.14;
      const angle = t * Math.PI * 14;
      const y = 1.98 + arch + Math.sin(angle) * 0.032;
      const z = Math.cos(angle) * 0.032;
      filPts.push(new THREE.Vector3(x, y, z));
    }
    const filCurve = new THREE.CatmullRomCurve3(filPts);
    const filGeo = new THREE.TubeGeometry(filCurve, 84, 0.022, 8, false);
    const filMesh = new THREE.Mesh(filGeo, filamentMat);
    glassGroup.add(filMesh);

    const bulbProfile = [
      new THREE.Vector2(0.285, 1.16),
      new THREE.Vector2(0.31, 1.32),
      new THREE.Vector2(0.42, 1.54),
      new THREE.Vector2(0.59, 1.78),
      new THREE.Vector2(0.65, 2.0),
      new THREE.Vector2(0.61, 2.24),
      new THREE.Vector2(0.48, 2.45),
      new THREE.Vector2(0.26, 2.6),
      new THREE.Vector2(0.0, 2.64),
    ];
    const bulbGeo = new THREE.LatheGeometry(bulbProfile, 40);
    const bulbMesh = new THREE.Mesh(bulbGeo, mats.glassBulb);
    bulbMesh.renderOrder = 3;
    glassGroup.add(bulbMesh);

    const haloMat = new THREE.SpriteMaterial({
      map: createGlowSpriteTexture(),
      color: 0xffd166,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const haloSprite = new THREE.Sprite(haloMat);
    haloSprite.position.set(0, 2.02, 0);
    haloSprite.scale.set(2.8, 2.8, 1);
    haloSprite.renderOrder = 4;
    glassGroup.add(haloSprite);

    const pointLight = new THREE.PointLight(0xffb44c, 0, 14, 1.6);
    pointLight.position.set(0, 2.05, 0);
    glassGroup.add(pointLight);

    lampGroup.add(glassGroup);

    const tL = `${id}.L` as TerminalId;
    const tN = `${id}.N` as TerminalId;
    addBrassTerminal(lampGroup, tL, mats, terminalMeshes, terminalRings, maxAnisotropy, [0.02, 0.02, -0.28]);
    addBrassTerminal(lampGroup, tN, mats, terminalMeshes, terminalRings, maxAnisotropy, [0.02, 0.02, 0.28]);

    return { lampGroup, glassGroup, haloSprite, pointLight };
  }

  const lamp1 = buildLampModule('lamp', 'LAMP 1', '#ca8a04', mats.filament1);
  const lamp2 = buildLampModule('lamp2', 'LAMP 2', '#7c3aed', mats.filament2);

  return {
    groups: {
      power: powerGroup,
      singleSwitch: spGroup,
      doubleSwitch: dpGroup,
      switch1: sw1.group,
      switch2: sw2.group,
      lamp: lamp1.lampGroup,
      lamp2: lamp2.lampGroup,
    },
    powerLeverPivot,
    powerCoverPivot,
    singleRockerPivot,
    singleBladePivot,
    singleCoverGroup,
    dp1RockerPivot,
    dp2RockerPivot,
    dp1BladePivot,
    dp2BladePivot,
    dpCoverGroup,
    switch1RockerPivot: sw1.rockerPivot,
    switch1BladePivot: sw1.bladePivot,
    switch1CoverGroup: sw1.coverGroup,
    switch2RockerPivot: sw2.rockerPivot,
    switch2BladePivot: sw2.bladePivot,
    switch2CoverGroup: sw2.coverGroup,
    lampGlassGroup: lamp1.glassGroup,
    lampHaloSprite: lamp1.haloSprite,
    lampPointLight: lamp1.pointLight,
    lamp2GlassGroup: lamp2.glassGroup,
    lamp2HaloSprite: lamp2.haloSprite,
    lamp2PointLight: lamp2.pointLight,
    terminalHitProxies: Object.values(terminalMeshes),
    terminalRings,
    componentActionProxies,
  };
}
