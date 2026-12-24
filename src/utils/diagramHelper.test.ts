import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {getDiagramForType, SCIENTIFIC_DIAGRAMS} from '../data/diagrams';
import {ALL_TYPES} from '../data/index';
import {
  createInitialSelfTestState,
  DIAGRAM_VIEWBOX_HEIGHT,
  getLeaderLinePoints,
  getMinBadgeDistance,
  getMinPinDistance,
  getUniqueDiagramPaths,
  isPinLabelVisible,
  resolvePinBadgePositions,
  toggleHideLabelsMode,
  toggleRevealPin,
} from './diagramHelper';
import {DiagramPin} from '../types/study';

const EXPECTED_FILES = [
  'ch1_chloroplast.png',
  'ch1_fluid_mosaic.png',
  'ch1_chromosome_dna.png',
  'ch3_digestive_organs.png',
  'ch3_villus.png',
  'ch4_rohu_heart_gills.png',
  'ch4_ommatidium.png',
  'ch4_nematocyst.png',
  'ch5_mitosis_anaphase.png',
  'ch5_crossing_over.png',
];

const EXPECTED_TYPE_MAPPINGS = [
  'ch1_t1',
  'ch1_t2',
  'ch1_t3',
  'ch3_t1',
  'ch3_t2',
  'ch3_t4',
  'ch4_t1',
  'ch4_t2',
  'ch4_t4',
  'ch4_t5',
  'ch5_t1',
  'ch5_t3',
];

test('all 10 static scientific diagram files exist in public/diagrams and are non-empty PNGs', () => {
  const uniquePaths = getUniqueDiagramPaths(SCIENTIFIC_DIAGRAMS);
  assert.equal(uniquePaths.length, 10);

  for (const filename of EXPECTED_FILES) {
    const absPath = path.resolve(process.cwd(), 'public', 'diagrams', filename);
    assert.equal(fs.existsSync(absPath), true, `Missing diagram file: ${filename}`);
    const stat = fs.statSync(absPath);
    assert.ok(stat.size > 10_000, `Diagram file too small: ${filename}`);
    // Verify PNG magic header
    const header = fs.readFileSync(absPath).subarray(0, 8);
    assert.deepEqual(
      Array.from(header),
      [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
      `Not a valid PNG: ${filename}`
    );
  }
});

test('all 12 expected Master Types map to valid diagrams and match existing ALL_TYPES IDs', () => {
  const validTypeIds = new Set(ALL_TYPES.map((t) => t.id));
  for (const typeId of EXPECTED_TYPE_MAPPINGS) {
    assert.equal(validTypeIds.has(typeId), true, `Unknown MasterType ID: ${typeId}`);
    const diagram = getDiagramForType(typeId);
    assert.ok(diagram, `Missing diagram mapping for ${typeId}`);
    assert.equal(diagram.pins.length, 4);
    assert.deepEqual(
      diagram.pins.map((p) => p.code),
      ['A', 'B', 'C', 'D']
    );
  }
});

test('every diagram has valid anchors, offset non-overlapping side badges, highlights, and Bengali copy', () => {
  for (const diagram of SCIENTIFIC_DIAGRAMS) {
    for (const pin of diagram.pins) {
      assert.ok(pin.x >= 8 && pin.x <= 92, `${diagram.id} pin ${pin.code} x out of bounds: ${pin.x}`);
      assert.ok(pin.y >= 8 && pin.y <= 92, `${diagram.id} pin ${pin.code} y out of bounds: ${pin.y}`);
      assert.equal(typeof pin.labelX, 'number', `${diagram.id} pin ${pin.code} missing labelX`);
      assert.equal(typeof pin.labelY, 'number', `${diagram.id} pin ${pin.code} missing labelY`);
      assert.ok(
        (pin.labelX as number) >= 5 && (pin.labelX as number) <= 95,
        `${diagram.id} pin ${pin.code} labelX out of bounds: ${pin.labelX}`
      );
      assert.ok(
        (pin.labelY as number) >= 10 && (pin.labelY as number) <= 92,
        `${diagram.id} pin ${pin.code} labelY out of bounds: ${pin.labelY}`
      );
      // Side badge must be offset away from its anatomical anchor so it never sits on top of the structure
      const offsetDist = Math.hypot((pin.labelX as number) - pin.x, (pin.labelY as number) - pin.y);
      assert.ok(
        offsetDist >= 10,
        `${diagram.id} pin ${pin.code} side badge sits too close to target (${offsetDist.toFixed(1)}%)`
      );
      assert.ok(pin.highlight, `${diagram.id} pin ${pin.code} missing highlight ellipse`);
      assert.ok(
        pin.highlight.rx >= 3 && pin.highlight.rx <= 22,
        `${diagram.id} pin ${pin.code} highlight rx out of bounds: ${pin.highlight.rx}`
      );
      assert.ok(
        pin.highlight.ry >= 3 && pin.highlight.ry <= 22,
        `${diagram.id} pin ${pin.code} highlight ry out of bounds: ${pin.highlight.ry}`
      );
      assert.ok(pin.label.trim().length > 0, `${diagram.id} pin ${pin.code} missing label`);
      assert.ok(pin.detail.trim().length > 10, `${diagram.id} pin ${pin.code} missing detail`);
    }
    const minAnchorDist = getMinPinDistance(diagram.pins);
    assert.ok(
      minAnchorDist >= 12,
      `${diagram.id} has overlapping anchors (min distance ${minAnchorDist.toFixed(1)}%)`
    );
    const resolved = resolvePinBadgePositions(diagram.pins);
    const minBadgeDist = getMinBadgeDistance(resolved);
    assert.ok(
      minBadgeDist >= 14,
      `${diagram.id} has overlapping side badges (min distance ${minBadgeDist.toFixed(1)}%)`
    );
  }
});

test('diag_ch1_chromosome_dna uses exact requested coordinates and updated Sister Chromatid detail', () => {
  const diagram = getDiagramForType('ch1_t3');
  assert.ok(diagram);
  const [pinA, pinB, pinC, pinD] = diagram.pins;

  assert.equal(pinA.x, 18);
  assert.equal(pinA.y, 70);
  assert.equal(pinA.labelX, 6);
  assert.equal(pinA.labelY, 74);
  assert.deepEqual(pinA.highlight, {rx: 5.5, ry: 14, rotation: 14});
  assert.ok(pinA.detail.includes('একটি দ্বিগুণিত ক্রোমোজোমের দুটি অভিন্ন বাহুর প্রতিটিকে সিস্টার ক্রোমাটিড বলে'));

  assert.equal(pinB.labelX, 8);
  assert.equal(pinB.labelY, 48);
  assert.equal(pinC.labelX, 45);
  assert.equal(pinC.labelY, 14);
  assert.equal(pinD.labelX, 93);
  assert.equal(pinD.labelY, 46);
});

test('automatic side-margin fallback separates crowded pins without explicit labelX/labelY', () => {
  const fallbackPins: DiagramPin[] = [
    {code: 'A', x: 30, y: 40, label: 'ক', detail: 'বিস্তারিত ক'},
    {code: 'B', x: 32, y: 44, label: 'খ', detail: 'বিস্তারিত খ'},
    {code: 'C', x: 70, y: 86, label: 'গ', detail: 'বিস্তারিত গ'},
    {code: 'D', x: 72, y: 88, label: 'ঘ', detail: 'বিস্তারিত ঘ'},
  ];

  const resolved = resolvePinBadgePositions(fallbackPins);
  // Left-side targets move to x=7, right-side targets move to x=93
  assert.equal(resolved[0].badgeX, 7);
  assert.equal(resolved[1].badgeX, 7);
  assert.equal(resolved[2].badgeX, 93);
  assert.equal(resolved[3].badgeX, 93);

  // Same-side crowded badges are pushed apart vertically to prevent overlap
  assert.ok(Math.abs(resolved[1].badgeY - resolved[0].badgeY) >= 16);
  assert.ok(Math.abs(resolved[3].badgeY - resolved[2].badgeY) >= 16);
  assert.ok(getMinBadgeDistance(resolved) >= 16);

  // SVG Y coordinates scale cleanly into 0–75 viewBox space
  assert.equal(resolved[0].targetSvgY, (40 / 100) * DIAGRAM_VIEWBOX_HEIGHT);
  // Leader line returns valid polyline points
  const straight = getLeaderLinePoints(8, 36, 25, 36);
  assert.equal(straight.split(' ').length, 2);
  const elbow = getLeaderLinePoints(8, 16, 24, 24);
  assert.equal(elbow.split(' ').length, 3);
});

test('self-test label hiding and individual pin reveal state transitions work cleanly', () => {
  let state = createInitialSelfTestState();
  assert.equal(isPinLabelVisible(state, 'A'), true);
  assert.equal(isPinLabelVisible(state, 'B'), true);

  // Enable hideLabels self-test mode
  state = toggleHideLabelsMode(state);
  assert.equal(state.hideLabels, true);
  assert.equal(isPinLabelVisible(state, 'A'), false);
  assert.equal(isPinLabelVisible(state, 'B'), false);

  // Reveal only pin B
  state = toggleRevealPin(state, 'B');
  assert.equal(isPinLabelVisible(state, 'A'), false);
  assert.equal(isPinLabelVisible(state, 'B'), true);

  // Toggle pin B back to hidden
  state = toggleRevealPin(state, 'B');
  assert.equal(isPinLabelVisible(state, 'B'), false);

  // Disable hideLabels restores all labels
  state = toggleHideLabelsMode(state);
  assert.equal(state.hideLabels, false);
  assert.equal(isPinLabelVisible(state, 'A'), true);
  assert.equal(isPinLabelVisible(state, 'D'), true);
});
