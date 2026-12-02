export const level04 = {
  id: 'level-04',
  number: 4,
  name: 'The Golden Circuit',
  subtitle: 'Balance energy and prevent overflow across three terraces.',
  difficulty: 'Medium',
  resources: {
    energy: 86,
    pruningCharges: 1,
    timeLimit: 125,
    maxOverflow: 2
  },
  scoring: {
    basePoints: 1650,
    parTime: 65,
    starThresholds: [1650, 2350, 2800]
  },
  objectives: [
    'Use Distributor Bumper (-12°) to fill East Cistern (stop before overflow!).',
    'Tilt Distributor Bumper (+14°) to feed Mid Basin, then pause Pump 1.',
    'Prune the knot and power Summit Pump (-110°) off Upper Bumper (+14°).'
  ],
  tutorialSteps: [
    'Watch cistern caps! Exceeding max capacity causes overflow penalties.',
    'Pause Pump 1 as soon as East Cistern & Mid Basin have enough water.'
  ],
  reservoirs: [
    {
      id: 'res-1',
      label: 'Deep Well',
      x: 102,
      y: 842,
      width: 140,
      height: 54,
      maxWater: 38,
      initialWater: 38,
      acceptsReturn: false
    },
    {
      id: 'res-2',
      label: 'Mid Terrace Basin',
      x: 340,
      y: 665,
      width: 136,
      height: 44,
      maxWater: 24,
      initialWater: 0,
      acceptsReturn: true
    }
  ],
  pumps: [
    {
      id: 'pump-1',
      label: 'Primary Screw-Pump',
      x: 120,
      y: 750,
      length: 144,
      radius: 15,
      angle: -78,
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
      label: 'Summit Screw-Pump',
      x: 360,
      y: 582,
      length: 140,
      radius: 15,
      angle: -98,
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
    }
  ],
  bumpers: [
    {
      id: 'bumper-1',
      label: 'Distributor Bumper',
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
      label: 'Upper Relay Bumper',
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
      label: 'Guard Bumper',
      x: 432,
      y: 345,
      width: 96,
      height: 16,
      angle: -38,
      minAngle: -75,
      maxAngle: 75,
      restitution: 0.84,
      friction: 0.02
    }
  ],
  branches: [
    {
      id: 'branch-1',
      label: 'Overgrown Knot',
      variant: 'knot',
      x: 162,
      y: 322,
      angle: 48,
      initialLength: 74,
      prunedLength: 16,
      thickness: 14,
      prunable: true
    }
  ],
  cisterns: [
    {
      id: 'cistern-1',
      label: 'East Terrace Cistern',
      x: 432,
      y: 585,
      width: 88,
      height: 58,
      requiredWater: 9,
      maxCapacity: 12
    },
    {
      id: 'cistern-2',
      label: 'Summit Cistern',
      x: 92,
      y: 425,
      width: 88,
      height: 58,
      requiredWater: 9,
      maxCapacity: 12
    }
  ],
  terraces: [
    { id: 't-1', x: 102, y: 884, width: 186, height: 28, angle: 0, restitution: 0.25 },
    { id: 't-2', x: 375, y: 702, width: 245, height: 24, angle: 0, restitution: 0.25 },
    { id: 't-3', x: 92, y: 470, width: 132, height: 24, angle: 0, restitution: 0.25 }
  ],
  decorations: [
    { type: 'bonsai', x: 465, y: 185, scale: 0.9, flip: true },
    { type: 'lantern', x: 472, y: 660, scale: 0.85 },
    { type: 'bridge', x: 215, y: 874, width: 92 }
  ],
  hintSolution: {
    pumps: { 'pump-1': -64, 'pump-2': -110 },
    bumpers: { 'bumper-1': -12, 'bumper-2': 14 },
    pruneBranches: ['branch-1']
  }
};
