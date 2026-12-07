/**
 * Chromatic pigment palette and connection activation logic.
 */
export const PIGMENTS = {
  cyan: {
    id: 'cyan',
    name: 'CYAN',
    hex: '#2ef2e2',
    glow: 'rgba(46, 242, 226, 0.72)',
    dark: '#0d5e59',
    rgb: '46, 242, 226',
  },
  magenta: {
    id: 'magenta',
    name: 'MAGENTA',
    hex: '#ff4fd8',
    glow: 'rgba(255, 79, 216, 0.72)',
    dark: '#6c135a',
    rgb: '255, 79, 216',
  },
  yellow: {
    id: 'yellow',
    name: 'YELLOW',
    hex: '#ffd94a',
    glow: 'rgba(255, 217, 74, 0.75)',
    dark: '#6e570c',
    rgb: '255, 217, 74',
  },
  violet: {
    id: 'violet',
    name: 'VIOLET',
    hex: '#a96bff',
    glow: 'rgba(169, 107, 255, 0.72)',
    dark: '#3c1e73',
    rgb: '169, 107, 255',
  },
};

export const PIGMENT_ORDER = ['cyan', 'magenta', 'yellow', 'violet'];

export function getPigmentInfo(id) {
  return PIGMENTS[id] || PIGMENTS.cyan;
}

export function cyclePigment(currentId, available = PIGMENT_ORDER) {
  const list = available && available.length > 0 ? available : PIGMENT_ORDER;
  const idx = list.indexOf(currentId);
  return list[(idx + 1) % list.length];
}

export function isLinkActive(sourceMech, link) {
  if (!sourceMech || !link) return false;
  return sourceMech.pigment === link.pigment;
}

