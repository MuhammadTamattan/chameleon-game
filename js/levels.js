(() => {
  const App = (window.ChameleonApp = window.ChameleonApp || {});

  /**
   * Level definitions for Level 1 (The Gentle Chromatic Jungle) and Level 2 (The Twin Cistern Challenge).
   */
  const LEVELS = [
    {
      id: 0,
      code: 'L1',
      name: '1 — The Gentle Chromatic Jungle',
      shortName: 'Gentle Jungle',
      subtitle: 'Learn pigment shifting and connected Archimedes vine wheels.',
      hasPit: false,
      spawn: { x: 105, y: 585 },
      theme: {
        skyTop: '#06201c',
        skyMid: '#0c3b32',
        skyBottom: '#134e41',
        mistColor: 'rgba(65, 225, 195, 0.08)',
        canopyTint: '#0b2d24',
      },
      predator: {
        aggressive: false,
        passiveRate: 0,
        maxThreat: 25,
        eyes: [
          { x: 160, y: 120, scale: 0.9, color: '#6fffa8', baseVisibility: 0.25 },
          { x: 730, y: 105, scale: 0.85, color: '#5ce8ff', baseVisibility: 0.25 },
          { x: 1135, y: 135, scale: 0.95, color: '#9dff6e', baseVisibility: 0.25 },
        ],
      },
      platforms: [
        { id: 'l1_ground', x: 0, y: 640, w: 1280, h: 80, kind: 'moss-stone' },
        { id: 'l1_step1', x: 345, y: 555, w: 170, h: 24, kind: 'vine-wood', oneWay: true },
        { id: 'l1_mid', x: 535, y: 470, w: 245, h: 28, kind: 'moss-stone', oneWay: true },
        { id: 'l1_step2', x: 800, y: 390, w: 155, h: 24, kind: 'vine-wood', oneWay: true },
        { id: 'l1_upper', x: 965, y: 310, w: 265, h: 28, kind: 'moss-stone' },
      ],
      mechanisms: [
        {
          id: 'M1',
          label: 'Sun-Root Wheel',
          x: 245,
          y: 576,
          radius: 40,
          pigment: 'cyan',
          availablePigments: ['cyan', 'yellow'],
          drivenOnly: false,
          links: [{ targetId: 'M2', pigment: 'cyan', ratio: 1.0 }],
        },
        {
          id: 'M2',
          label: 'Canopy Relay',
          x: 650,
          y: 422,
          radius: 40,
          pigment: 'yellow',
          availablePigments: ['yellow', 'magenta'],
          drivenOnly: false,
          links: [{ targetId: 'M3', pigment: 'magenta', ratio: 1.15 }],
        },
        {
          id: 'M3',
          label: 'Cistern Screw',
          x: 910,
          y: 266,
          radius: 36,
          pigment: 'magenta',
          availablePigments: ['magenta'],
          drivenOnly: true,
          links: [],
        },
      ],
      parcels: [
        {
          id: 'L1-P1',
          name: 'Azure Spring',
          tint: '#48e8ff',
          glow: 'rgba(72, 232, 255, 0.72)',
          pool: { x: 425, y: 622, w: 150, h: 22 },
          cistern: { x: 1055, y: 244, w: 120, h: 66, label: 'Sunlit Cistern' },
          path: [
            { x: 500, y: 616 },
            { x: 565, y: 525 },
            { x: 650, y: 448 },
            { x: 785, y: 356 },
            { x: 910, y: 274 },
            { x: 1115, y: 274 },
          ],
          stages: [
            { minProgress: 0.0, maxProgress: 0.48, driverMechId: 'M2', requiredSign: 1, speedPerRad: 0.085 },
            { minProgress: 0.48, maxProgress: 1.0, driverMechId: 'M3', requiredSign: 1, speedPerRad: 0.085 },
          ],
        },
      ],
      getHint(state) {
        const p = state.water.parcels[0];
        const m1 = state.mechanisms.getMechanism('M1');
        const m2 = state.mechanisms.getMechanism('M2');
        if (!p || p.delivered) return 'Cistern restored! Great work.';
        if (p.progress < 0.47) {
          if (m1.pigment !== 'cyan') {
            return 'Stand near Sun-Root Wheel (bottom left) and press [Q] to shift it to CYAN.';
          }
          return 'Hold [E] or click & hold the Sun-Root Wheel to spin Cyan power up to Canopy Relay!';
        }
        if (m2.pigment !== 'magenta') {
          return 'Jump up to Canopy Relay (center), press [Q] to shift it to MAGENTA, lighting the upper vine.';
        }
        return 'Hold [E] or click Canopy Relay to spin the Cistern Screw and deliver the water parcel!';
      },
    },

    {
      id: 1,
      code: 'L2',
      name: '2 — The Twin Cistern Challenge',
      shortName: 'Twin Cisterns',
      subtitle: 'Master split lanes, 2-second unstable tiles, dual pigments, and watchful predators.',
      hasPit: true,
      spawn: { x: 78, y: 575 },
      theme: {
        skyTop: '#0d0c24',
        skyMid: '#1c183c',
        skyBottom: '#103737',
        mistColor: 'rgba(169, 107, 255, 0.1)',
        canopyTint: '#14172f',
      },
      predator: {
        aggressive: true,
        passiveRate: 1.05,
        maxThreat: 100,
        eyes: [
          { x: 120, y: 120, scale: 1.0, color: '#ffd94a', baseVisibility: 0.35 },
          { x: 470, y: 165, scale: 0.9, color: '#ff7ae6', baseVisibility: 0.35 },
          { x: 640, y: 95, scale: 1.15, color: '#ff5268', baseVisibility: 0.42 },
          { x: 820, y: 165, scale: 0.9, color: '#ff7ae6', baseVisibility: 0.35 },
          { x: 1165, y: 120, scale: 1.0, color: '#ffd94a', baseVisibility: 0.35 },
          { x: 640, y: 670, scale: 0.95, color: '#6eff9d', baseVisibility: 0.3 },
        ],
      },
      platforms: [
        { id: 'l2_base_left', x: 25, y: 635, w: 335, h: 85, kind: 'moss-stone' },
        { id: 'l2_unst_low_1', x: 408, y: 610, w: 96, h: 24, kind: 'crumble', unstable: true, crumbleDuration: 2.0, regrowDelay: 5.0 },
        { id: 'l2_mid_low', x: 552, y: 585, w: 176, h: 30, kind: 'moss-stone' },
        { id: 'l2_unst_low_2', x: 776, y: 610, w: 96, h: 24, kind: 'crumble', unstable: true, crumbleDuration: 2.0, regrowDelay: 5.0 },
        { id: 'l2_base_right', x: 920, y: 635, w: 335, h: 85, kind: 'moss-stone' },

        { id: 'l2_left_step', x: 55, y: 540, w: 125, h: 22, kind: 'vine-wood', oneWay: true },
        { id: 'l2_left_canopy', x: 205, y: 455, w: 165, h: 24, kind: 'moss-stone', oneWay: true },
        { id: 'l2_right_step', x: 1100, y: 540, w: 125, h: 22, kind: 'vine-wood', oneWay: true },
        { id: 'l2_right_canopy', x: 910, y: 455, w: 165, h: 24, kind: 'moss-stone', oneWay: true },

        { id: 'l2_center_step', x: 575, y: 495, w: 130, h: 22, kind: 'vine-wood', oneWay: true },
        { id: 'l2_unst_hub_l', x: 420, y: 432, w: 95, h: 24, kind: 'crumble', unstable: true, crumbleDuration: 2.0, regrowDelay: 5.0 },
        { id: 'l2_center_hub', x: 550, y: 408, w: 180, h: 28, kind: 'moss-stone', oneWay: true },
        { id: 'l2_unst_hub_r', x: 765, y: 432, w: 95, h: 24, kind: 'crumble', unstable: true, crumbleDuration: 2.0, regrowDelay: 5.0 },

        { id: 'l2_cistern_l', x: 45, y: 245, w: 225, h: 26, kind: 'moss-stone' },
        { id: 'l2_cistern_r', x: 1010, y: 245, w: 225, h: 26, kind: 'moss-stone' },
      ],
      mechanisms: [
        {
          id: 'M1',
          label: 'West Drive Wheel',
          x: 135,
          y: 576,
          radius: 39,
          pigment: 'yellow',
          availablePigments: ['yellow', 'cyan'],
          drivenOnly: false,
          links: [
            { targetId: 'M3', pigment: 'cyan', ratio: 1.0 },
            { targetId: 'M2', pigment: 'yellow', ratio: 0.95 },
          ],
        },
        {
          id: 'M2',
          label: 'Center Canopy Hub',
          x: 640,
          y: 360,
          radius: 42,
          pigment: 'cyan',
          availablePigments: ['cyan', 'magenta', 'violet'],
          drivenOnly: false,
          links: [
            { targetId: 'M6', pigment: 'magenta', ratio: 1.1 },
            { targetId: 'M7', pigment: 'violet', ratio: 1.1 },
          ],
        },
        {
          id: 'M3',
          label: 'West Lower Screw',
          x: 285,
          y: 385,
          radius: 33,
          pigment: 'cyan',
          availablePigments: ['cyan'],
          drivenOnly: true,
          links: [],
        },
        {
          id: 'M4',
          label: 'East Drive Wheel',
          x: 1145,
          y: 576,
          radius: 39,
          pigment: 'cyan',
          availablePigments: ['cyan', 'violet'],
          drivenOnly: false,
          links: [
            { targetId: 'M5', pigment: 'violet', ratio: 1.0 },
            { targetId: 'M2', pigment: 'cyan', ratio: 0.95 },
          ],
        },
        {
          id: 'M5',
          label: 'East Lower Screw',
          x: 995,
          y: 385,
          radius: 33,
          pigment: 'violet',
          availablePigments: ['violet'],
          drivenOnly: true,
          links: [],
        },
        {
          id: 'M6',
          label: 'Moon Cistern Screw',
          x: 345,
          y: 225,
          radius: 34,
          pigment: 'magenta',
          availablePigments: ['magenta'],
          drivenOnly: true,
          links: [],
        },
        {
          id: 'M7',
          label: 'Solar Cistern Screw',
          x: 935,
          y: 225,
          radius: 34,
          pigment: 'violet',
          availablePigments: ['violet'],
          drivenOnly: true,
          links: [],
        },
      ],
      parcels: [
        {
          id: 'L2-West',
          name: 'Moon Spring',
          tint: '#46ecff',
          glow: 'rgba(70, 236, 255, 0.78)',
          pool: { x: 205, y: 617, w: 135, h: 22 },
          cistern: { x: 60, y: 179, w: 120, h: 66, label: 'Moon Cistern' },
          path: [
            { x: 272, y: 612 },
            { x: 280, y: 495 },
            { x: 285, y: 392 },
            { x: 345, y: 235 },
            { x: 215, y: 212 },
            { x: 120, y: 212 },
          ],
          stages: [
            { minProgress: 0.0, maxProgress: 0.52, driverMechId: 'M3', requiredSign: 1, speedPerRad: 0.088 },
            { minProgress: 0.52, maxProgress: 1.0, driverMechId: 'M6', requiredSign: 1, speedPerRad: 0.088 },
          ],
        },
        {
          id: 'L2-East',
          name: 'Solar Spring',
          tint: '#d97dff',
          glow: 'rgba(217, 125, 255, 0.78)',
          pool: { x: 940, y: 617, w: 135, h: 22 },
          cistern: { x: 1100, y: 179, w: 120, h: 66, label: 'Solar Cistern' },
          path: [
            { x: 1007, y: 612 },
            { x: 1000, y: 495 },
            { x: 995, y: 392 },
            { x: 935, y: 235 },
            { x: 1065, y: 212 },
            { x: 1160, y: 212 },
          ],
          stages: [
            { minProgress: 0.0, maxProgress: 0.52, driverMechId: 'M5', requiredSign: 1, speedPerRad: 0.088 },
            { minProgress: 0.52, maxProgress: 1.0, driverMechId: 'M7', requiredSign: 1, speedPerRad: 0.088 },
          ],
        },
      ],
      getHint(state) {
        const [west, east] = state.water.parcels;
        const m1 = state.mechanisms.getMechanism('M1');
        const m2 = state.mechanisms.getMechanism('M2');
        const m4 = state.mechanisms.getMechanism('M4');
        if (west.delivered && east.delivered) return 'Both cisterns restored!';
        if (west.progress < 0.519) {
          return m1.pigment !== 'cyan'
            ? 'Shift West Drive Wheel to CYAN [Q] and spin it to raise Moon Spring halfway.'
            : 'Keep spinning West Drive Wheel [E] to lift Moon Spring to the mid-screw!';
        }
        if (!west.delivered) {
          return m2.pigment !== 'magenta'
            ? 'Cross the 2s unstable bridges to Center Hub and shift it to MAGENTA [Q]!'
            : 'Spin Center Hub [E] to send Moon Spring into the Moon Cistern!';
        }
        if (east.progress < 0.519) {
          return m4.pigment !== 'violet'
            ? 'Cross right to East Drive Wheel and shift it to VIOLET [Q]!'
            : 'Spin East Drive Wheel [E] to lift Solar Spring halfway!';
        }
        return m2.pigment !== 'violet'
          ? 'Return to Center Hub and shift it to VIOLET [Q] to power Solar Cistern Screw!'
          : 'Spin Center Hub [E] (or East Drive as Cyan) to deliver Solar Spring!';
      },
    },
  ];

  App.LEVELS = LEVELS;
})();
