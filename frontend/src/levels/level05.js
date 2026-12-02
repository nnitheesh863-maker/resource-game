export const level05 = {
  id: 'level-05',
  number: 5,
  name: 'The Master Bonsai',
  subtitle: 'Command all three screws across swaying limbs and triple cisterns.',
  difficulty: 'Hard',
  resources: {
    energy: 145,
    pruningCharges: 2,
    timeLimit: 150,
    maxOverflow: 3
  },
  scoring: {
    basePoints: 2000,
    parTime: 85,
    starThresholds: [2000, 2750, 3250]
  },
  objectives: [
    'Prune obstructing knots while routing past the swaying wind limb.',
    'Relay water through 3 screw-pumps to fill Terrace, West, and East Cisterns.',
    'Respect tight water, energy, overflow, and timer limits.'
  ],
  tutorialSteps: [
    'Master Challenge: fill Terrace Shrine first, then stock Mid Relay Basin (~18 drops).',
    'Power West Ascent (-110°) off West Crown (+14°), then East Ascent (-70°) off East Crown (-17°).'
  ],
  reservoirs: [
    {
      id: 'res-1',
      label: 'Master Spring',
      x: 102,
      y: 840,
      width: 136,
      height: 54,
      maxWater: 46,
      initialWater: 46,
      acceptsReturn: false
    },
    {
      id: 'res-2',
      label: 'Mid Relay Basin',
      x: 340,
      y: 665,
      width: 140,
      height: 44,
      maxWater: 28,
      initialWater: 0,
      acceptsReturn: true
    }
  ],
  pumps: [
    {
      id: 'pump-1',
      label: 'Base Screw-Pump',
      x: 120,
      y: 750,
      length: 144,
      radius: 15,
      angle: -82,
      minAngle: -108,
      maxAngle: -35,
      speed: 1.0,
      active: false,
      capacity: 4,
      intakeRate: 2.4,
      liftRate: 0.74,
      baseExitSpeed: 490,
      energyPerSec: 1.85,
      reservoirId: 'res-1'
    },
    {
      id: 'pump-2',
      label: 'West Ascent Pump',
      x: 360,
      y: 582,
      length: 140,
      radius: 15,
      angle: -96,
      minAngle: -145,
      maxAngle: -75,
      speed: 1.0,
      active: false,
      capacity: 4,
      intakeRate: 2.3,
      liftRate: 0.74,
      baseExitSpeed: 485,
      energyPerSec: 1.85,
      reservoirId: 'res-2'
    },
    {
      id: 'pump-3',
      label: 'East Ascent Pump',
      x: 352,
      y: 582,
      length: 138,
      radius: 14,
      angle: -82,
      minAngle: -98,
      maxAngle: -35,
      speed: 1.0,
      active: false,
      capacity: 4,
      intakeRate: 2.3,
      liftRate: 0.74,
      baseExitSpeed: 485,
      energyPerSec: 1.85,
      reservoirId: 'res-2'
    }
  ],
  bumpers: [
    {
      id: 'bumper-1',
      label: 'Lower Splitter Bumper',
      x: 255,
      y: 480,
      width: 118,
      height: 16,
      angle: 28,
      minAngle: -75,
      maxAngle: 75,
      restitution: 0.85,
      friction: 0.02
    },
    {
      id: 'bumper-2',
      label: 'West Crown Bumper',
      x: 196,
      y: 275,
      width: 118,
      height: 16,
      angle: -20,
      minAngle: -75,
      maxAngle: 75,
      restitution: 0.86,
      friction: 0.02
    },
    {
      id: 'bumper-3',
      label: 'East Crown Bumper',
      x: 415,
      y: 300,
      width: 112,
      height: 16,
      angle: 18,
      minAngle: -75,
      maxAngle: 75,
      restitution: 0.86,
      friction: 0.02
    },
    {
      id: 'bumper-4',
      label: 'Center Guide Bumper',
      x: 315,
      y: 205,
      width: 84,
      height: 14,
      angle: 0,
      minAngle: -75,
      maxAngle: 75,
      restitution: 0.84,
      friction: 0.02
    }
  ],
  branches: [
    {
      id: 'branch-rotate-1',
      label: 'Swaying Wind Limb',
      variant: 'rotating',
      x: 118,
      y: 515,
      angle: -35,
      swingMinAngle: -65,
      swingMaxAngle: -5,
      angularSpeed: 24,
      initialLength: 56,
      thickness: 12,
      prunable: false
    },
    {
      id: 'branch-knot-1',
      label: 'West Crown Knot',
      variant: 'knot',
      x: 162,
      y: 322,
      angle: 48,
      initialLength: 74,
      prunedLength: 16,
      thickness: 14,
      prunable: true
    },
    {
      id: 'branch-grow-1',
      label: 'East Sprouting Bough',
      variant: 'growing',
      x: 505,
      y: 345,
      angle: 148,
      initialLength: 26,
      targetLength: 92,
      prunedLength: 16,
      thickness: 14,
      growStartTime: 14,
      warningDuration: 4.0,
      growRate: 22,
      prunable: true
    }
  ],
  cisterns: [
    {
      id: 'cistern-1',
      label: 'Terrace Shrine',
      x: 432,
      y: 585,
      width: 84,
      height: 56,
      requiredWater: 8,
      maxCapacity: 11
    },
    {
      id: 'cistern-2',
      label: 'West Pavilion',
      x: 92,
      y: 425,
      width: 84,
      height: 56,
      requiredWater: 8,
      maxCapacity: 11
    },
    {
      id: 'cistern-3',
      label: 'East Pavilion',
      x: 482,
      y: 435,
      width: 84,
      height: 56,
      requiredWater: 8,
      maxCapacity: 11
    }
  ],
  terraces: [
    { id: 't-1', x: 102, y: 884, width: 175, height: 28, angle: 0, restitution: 0.25 },
    { id: 't-2', x: 375, y: 702, width: 245, height: 24, angle: 0, restitution: 0.25 },
    { id: 't-3', x: 92, y: 470, width: 120, height: 22, angle: 0, restitution: 0.25 },
    { id: 't-4', x: 482, y: 480, width: 120, height: 22, angle: 0, restitution: 0.25 }
  ],
  decorations: [
    { type: 'bonsai', x: 272, y: 115, scale: 0.82, flip: false },
    { type: 'lantern', x: 495, y: 660, scale: 0.82 },
    { type: 'bridge', x: 208, y: 874, width: 90 }
  ],
  hintSolution: {
    pumps: { 'pump-1': -64, 'pump-2': -110, 'pump-3': -70 },
    bumpers: { 'bumper-1': -12, 'bumper-2': 14, 'bumper-3': -17 },
    pruneBranches: ['branch-knot-1', 'branch-grow-1']
  }
};
