import {DiagramPin, DiagramPinCode, ScientificDiagram} from '../types/study';

export const PIN_CODES: DiagramPinCode[] = ['A', 'B', 'C', 'D'];

export interface SelfTestState {
  hideLabels: boolean;
  revealedCodes: DiagramPinCode[];
}

export function createInitialSelfTestState(): SelfTestState {
  return {
    hideLabels: false,
    revealedCodes: [],
  };
}

export function toggleHideLabelsMode(state: SelfTestState): SelfTestState {
  return {
    hideLabels: !state.hideLabels,
    revealedCodes: [],
  };
}

export function toggleRevealPin(state: SelfTestState, code: DiagramPinCode): SelfTestState {
  if (!state.hideLabels) return state;
  const exists = state.revealedCodes.includes(code);
  return {
    ...state,
    revealedCodes: exists
      ? state.revealedCodes.filter((c) => c !== code)
      : [...state.revealedCodes, code],
  };
}

export function isPinLabelVisible(state: SelfTestState, code: DiagramPinCode): boolean {
  if (!state.hideLabels) return true;
  return state.revealedCodes.includes(code);
}

/**
 * Returns the minimum Euclidean distance (in percentage units) between any two pins
 * in a diagram, used to verify non-overlapping callout placement.
 */
export function getMinPinDistance(pins: readonly DiagramPin[]): number {
  let min = Infinity;
  for (let i = 0; i < pins.length; i++) {
    for (let j = i + 1; j < pins.length; j++) {
      const dx = pins[i].x - pins[j].x;
      const dy = pins[i].y - pins[j].y;
      const dist = Math.hypot(dx, dy);
      if (dist < min) min = dist;
    }
  }
  return min;
}

/**
 * Collects unique static image filenames referenced by diagrams.
 */
export function getUniqueDiagramPaths(diagrams: readonly ScientificDiagram[]): string[] {
  return Array.from(new Set(diagrams.map((d) => d.imagePath)));
}
