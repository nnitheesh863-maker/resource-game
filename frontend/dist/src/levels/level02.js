export const level02 = {
  id: 'level-02',
  number: 2,
  name: 'Twin Terraces',
  subtitle: 'Relay water across two elevations without wasting drops.',
  difficulty: 'Easy',
  resources: {
    energy: 115,
    pruningCharges: 0,
    timeLimit: 0,
    maxOverflow: 99
  },
  scoring: {
    basePoints: 1200,
    parTime: 55,
    starThresholds: [1200, 1950, 2350]
  },
  objectives: [
    'Aim Pump 1 (-64°) and East Bumper (-12°) to fill the Mid Terrace Cistern.',
    'Tilt East Bumper (+14°) to redirect water into the Terrace Catch-Basin.',
    'Pause Pump 1, then run Terrace Pump (-110°) off West Bumper (+14°) to fill Crown Cistern.'
  ],
  tutorialSteps: [
    'Aim Pump 1 (-64°) & East Bumper (-12°) to fill the Mid Terrace Cistern first.',
    'Once Mid Cistern blooms, tilt East Bumper to +14° to fill the Catch-Basin.',
    'Pause Pump 1 to save energy, then lift from Catch-Basin with Pump 2 (-110°) off West Bumper (+14°)!'
  ],
  reservoirs: [
    {
      id: 'res-1',
      label: 'Lower Spring',
      x: 105,
      y: 838,
      width: 140,
      height: 56,
      maxWater: 40,
      initialWater: 40,
      acceptsReturn: false
    },
    {
      id: 'res-2',
      label: 'Terrace Catch-Basin',
      x: 340,
      y: 665,
      width: 136,
      height: 46,
      maxWater: 24,
      initialWater: 0,
      acceptsReturn: true
    }
  ],
  pumps: [
    {
      id: 'pump-1',
      label: 'Lower Screw-Pump',
      x: 120,
      y: 750,
      length: 144,
      radius: 15,
      angle: -78,
      minAngle: -110,
      maxAngle: -35,
      speed: 1.0,
      active: false,
      capacity: 4,
      intakeRate: 2.3,
      liftRate: 0.72,
      baseExitSpeed: 490,
      energyPerSec: 1.9,
      reservoirId: 'res-1'
    },
    {
      id: 'pump-2',
      label: 'Terrace Screw-Pump',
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
      intakeRate: 2.2,
      liftRate: 0.72,
      baseExitSpeed: 485,
      energyPerSec: 1.9,
      reservoirId: 'res-2'
    }
  ],
  bumpers: [
    {
      id: 'bumper-1',
      label: 'East Bumper',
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
      restitution: 0.85,
      friction: 0.02
    }
  ],
  branches: [
    {
      id: 'branch-1',
      label: 'Terrace Bough',
      variant: 'static',
      x: 498,
      y: 350,
      angle: 165,
      initialLength: 75,
      thickness: 14,
      prunable: false
    }
  ],
  cisterns: [
    {
      id: 'cistern-1',
      label: 'Mid Terrace Cistern',
      x: 432,
      y: 585,
      width: 90,
      height: 60,
      requiredWater: 8,
      maxCapacity: 20
    },
    {
      id: 'cistern-2',
      label: 'Crown Cistern',
      x: 92,
      y: 425,
      width: 90,
      height: 60,
      requiredWater: 8,
      maxCapacity: 20
    }
  ],
  terraces: [
    { id: 't-1', x: 105, y: 882, width: 190, height: 28, angle: 0, restitution: 0.25 },
    { id: 't-2', x: 375, y: 702, width: 250, height: 24, angle: 0, restitution: 0.25 },
    { id: 't-3', x: 92, y: 470, width: 132, height: 24, angle: 0, restitution: 0.25 }
  ],
  decorations: [
    { type: 'bonsai', x: 465, y: 295, scale: 0.9, flip: true },
    { type: 'lantern', x: 468, y: 660, scale: 0.85 },
    { type: 'bridge', x: 222, y: 874, width: 96 }
  ],
  hintSolution: {
    pumps: { 'pump-1': -64, 'pump-2': -110 },
    bumpers: { 'bumper-1': -12, 'bumper-2': 14 },
    pruneBranches: []
  }
};
