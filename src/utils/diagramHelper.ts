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

export const DIAGRAM_VIEWBOX_WIDTH = 100;
export const DIAGRAM_VIEWBOX_HEIGHT = 75;

export interface ResolvedPinBadge {
  pin: DiagramPin;
  badgeX: number;
  badgeY: number;
  targetSvgX: number;
  targetSvgY: number;
  badgeSvgX: number;
  badgeSvgY: number;
  highlight: {
    rx: number;
    ry: number;
    rotation: number;
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function roundCoord(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Resolves side-margin callout badge positions for every pin so badges never sit on top of anatomy.
 * Honors explicit `labelX`/`labelY` when provided and falls back to clean left/right margins
 * (`x < 50 ? 7 : 93`) with automatic vertical separation so same-side fallback badges never overlap.
 */
export function resolvePinBadgePositions(pins: readonly DiagramPin[]): ResolvedPinBadge[] {
  const working = pins.map((pin, index) => {
    const hasExplicitX = typeof pin.labelX === 'number' && Number.isFinite(pin.labelX);
    const hasExplicitY = typeof pin.labelY === 'number' && Number.isFinite(pin.labelY);
    const badgeX = hasExplicitX ? clamp(pin.labelX as number, 4, 96) : pin.x < 50 ? 7 : 93;
    const badgeY = hasExplicitY ? clamp(pin.labelY as number, 8, 92) : clamp(pin.y, 12, 88);
    return {
      index,
      pin,
      badgeX,
      badgeY,
      autoPlacedY: !hasExplicitY,
      side: badgeX < 50 ? ('left' as const) : ('right' as const),
    };
  });

  // Prevent vertical overlap among auto-placed badges on the same side
  const MIN_VERTICAL_GAP = 16;
  const MIN_Y = 10;
  const MAX_Y = 90;

  for (const side of ['left', 'right'] as const) {
    const sideItems = working
      .filter((item) => item.side === side && item.autoPlacedY)
      .sort((a, b) => a.badgeY - b.badgeY);

    if (sideItems.length < 2) continue;

    // Forward pass: push overlapping lower badges downward
    for (let i = 1; i < sideItems.length; i++) {
      if (sideItems[i].badgeY - sideItems[i - 1].badgeY < MIN_VERTICAL_GAP) {
        sideItems[i].badgeY = sideItems[i - 1].badgeY + MIN_VERTICAL_GAP;
      }
    }

    // Clamp bottom overflow and relax upward
    const last = sideItems[sideItems.length - 1];
    if (last.badgeY > MAX_Y) {
      last.badgeY = MAX_Y;
      for (let i = sideItems.length - 2; i >= 0; i--) {
        if (sideItems[i + 1].badgeY - sideItems[i].badgeY < MIN_VERTICAL_GAP) {
          sideItems[i].badgeY = Math.max(MIN_Y, sideItems[i + 1].badgeY - MIN_VERTICAL_GAP);
        }
      }
    }

    for (const item of sideItems) {
      item.badgeY = clamp(item.badgeY, MIN_Y, MAX_Y);
    }
  }

  return working.map((item) => {
    const badgeX = roundCoord(item.badgeX);
    const badgeY = roundCoord(item.badgeY);
    const targetSvgX = roundCoord(item.pin.x);
    const targetSvgY = roundCoord((item.pin.y / 100) * DIAGRAM_VIEWBOX_HEIGHT);
    const badgeSvgX = badgeX;
    const badgeSvgY = roundCoord((badgeY / 100) * DIAGRAM_VIEWBOX_HEIGHT);

    return {
      pin: item.pin,
      badgeX,
      badgeY,
      targetSvgX,
      targetSvgY,
      badgeSvgX,
      badgeSvgY,
      highlight: {
        rx: item.pin.highlight?.rx ?? 7,
        ry: item.pin.highlight?.ry ?? 6,
        rotation: item.pin.highlight?.rotation ?? 0,
      },
    };
  });
}

/**
 * Generates clean textbook-style SVG polyline coordinates connecting a side callout badge
 * to its anatomical target anchor in the 0–100 × 0–75 SVG viewBox.
 */
export function getLeaderLinePoints(
  badgeSvgX: number,
  badgeSvgY: number,
  targetSvgX: number,
  targetSvgY: number
): string {
  const dx = targetSvgX - badgeSvgX;
  const dy = targetSvgY - badgeSvgY;

  // Use a clean straight leader line when nearly horizontal or nearly vertical
  if (Math.abs(dy) < 4 || Math.abs(dx) < 5) {
    return `${roundCoord(badgeSvgX)},${roundCoord(badgeSvgY)} ${roundCoord(targetSvgX)},${roundCoord(targetSvgY)}`;
  }

  // Subtle textbook 2-segment elbow: brief horizontal shoulder from the badge, then angled to target
  const elbowX = roundCoord(badgeSvgX + dx * 0.3);
  return `${roundCoord(badgeSvgX)},${roundCoord(badgeSvgY)} ${elbowX},${roundCoord(badgeSvgY)} ${roundCoord(targetSvgX)},${roundCoord(targetSvgY)}`;
}

/**
 * Returns the minimum Euclidean distance (in percentage units) between any two anatomical anchors
 * in a diagram.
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
 * Returns the minimum Euclidean distance (in percentage units) between any two resolved
 * side callout badges, used to verify non-overlapping badge placement.
 */
export function getMinBadgeDistance(resolved: readonly ResolvedPinBadge[]): number {
  let min = Infinity;
  for (let i = 0; i < resolved.length; i++) {
    for (let j = i + 1; j < resolved.length; j++) {
      const dx = resolved[i].badgeX - resolved[j].badgeX;
      const dy = resolved[i].badgeY - resolved[j].badgeY;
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
