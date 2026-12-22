import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {getDiagramForType, SCIENTIFIC_DIAGRAMS} from '../data/diagrams';
import {ALL_TYPES} from '../data/index';
import {
  createInitialSelfTestState,
  getMinPinDistance,
  getUniqueDiagramPaths,
  isPinLabelVisible,
  toggleHideLabelsMode,
  toggleRevealPin,
} from './diagramHelper';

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

test('every diagram has non-overlapping, in-bounds callout pins and Bengali copy', () => {
  for (const diagram of SCIENTIFIC_DIAGRAMS) {
    for (const pin of diagram.pins) {
      assert.ok(pin.x >= 8 && pin.x <= 92, `${diagram.id} pin ${pin.code} x out of bounds: ${pin.x}`);
      assert.ok(pin.y >= 8 && pin.y <= 92, `${diagram.id} pin ${pin.code} y out of bounds: ${pin.y}`);
      assert.ok(pin.label.trim().length > 0, `${diagram.id} pin ${pin.code} missing label`);
      assert.ok(pin.detail.trim().length > 10, `${diagram.id} pin ${pin.code} missing detail`);
    }
    const minDist = getMinPinDistance(diagram.pins);
    assert.ok(
      minDist >= 12,
      `${diagram.id} has overlapping pins (min distance ${minDist.toFixed(1)}%)`
    );
  }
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
