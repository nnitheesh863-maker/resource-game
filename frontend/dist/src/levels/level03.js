export const level03 = {
  id: 'level-03',
  number: 3,
  name: 'The Branch Maze',
  subtitle: 'Carve a clean rebound corridor through living bonsai limbs.',
  difficulty: 'Medium',
  resources: {
    energy: 95,
    pruningCharges: 2,
    timeLimit: 110,
    maxOverflow: 99
  },
  scoring: {
    basePoints: 1450,
    parTime: 50,
    starThresholds: [1450, 2150, 2600]
  },
  objectives: [
    'Prune obstructing branch knots using your 2 pruning charges.',
    'Chain rebounds across all 3 bumpers around static canopy limbs.',
    'Fill the Sanctuary Cistern before the timer expires.'
  ],
  tutorialSteps: [
    'Tap a glowing branch knot to prune it before it blocks your stream!',
    'Bounce water off Bumper 1 (-24°) -> Bumper 2 (-60°) -> Bumper 3 (+5°).'
  ],
  reservoirs: [
    {
      id: 'res-1',
      label: 'Moss Basin',
      x: 100,
      y: 840,
      width: 142,
      height: 54,
      maxWater: 36,
      initialWater: 36,
      acceptsReturn: false
    }
  ],
  pumps: [
    {
      id: 'pump-1',
      label: 'Bamboo Screw-Pump',
      x: 116,
      y: 752,
      length: 144,
      radius: 15,
      angle: -84,
      minAngle: -112,
      maxAngle: -38,
      speed: 1.0,
      active: false,
      capacity: 4,
      intakeRate: 2.3,
      liftRate: 0.74,
      baseExitSpeed: 490,
      energyPerSec: 2.0,
      reservoirId: 'res-1'
    }
  ],
  bumpers: [
    {
      id: 'bumper-1',
      label: 'Upper Left Bumper',
      x: 246,
      y: 475,
      width: 112,
      height: 16,
      angle: 14,
      minAngle: -75,
      maxAngle: 75,
      restitution: 0.88,
      friction: 0.02
    },
    {
      id: 'bumper-2',
      label: 'Right Deflector',
      x: 425,
      y: 430,
      width: 108,
      height: 16,
      angle: -20,
      minAngle: -80,
      maxAngle: 80,
      restitution: 0.88,
      friction: 0.02
    },
    {
      id: 'bumper-3',
      label: 'Center Step Bumper',
      x: 295,
      y: 605,
      width: 112,
      height: 16,
      angle: -22,
      minAngle: -75,
      maxAngle: 75,
      restitution: 0.86,
      friction: 0.02
    }
  ],
  branches: [
    {
      id: 'branch-static-1',
      label: 'Ancient Trunk',
      variant: 'static',
      x: 24,
      y: 530,
      angle: -18,
      initialLength: 110,
      thickness: 16,
      prunable: false
    },
    {
      id: 'branch-static-2',
      label: 'Stone Canopy',
      variant: 'static',
      x: 516,
      y: 260,
      angle: 152,
      initialLength: 105,
      thickness: 16,
      prunable: false
    },
    {
      id: 'branch-knot-1',
      label: 'Snagging Knot',
      variant: 'knot',
      x: 345,
      y: 395,
      angle: 82,
      initialLength: 92,
      prunedLength: 18,
      thickness: 15,
      prunable: true
    },
    {
      id: 'branch-grow-1',
      label: 'Sprouting Bough',
      variant: 'growing',
      x: 392,
      y: 530,
      angle: 165,
      initialLength: 32,
      targetLength: 115,
      prunedLength: 16,
      thickness: 14,
      growStartTime: 8.5,
      warningDuration: 3.5,
      growRate: 26,
      prunable: true
    }
  ],
  cisterns: [
    {
      id: 'cistern-1',
      label: 'Sanctuary Cistern',
      x: 426,
      y: 745,
      width: 96,
      height: 62,
      requiredWater: 10,
      maxCapacity: 24
    }
  ],
  terraces: [
    { id: 't-1', x: 100, y: 884, width: 185, height: 28, angle: 0, restitution: 0.25 },
    { id: 't-2', x: 426, y: 792, width: 140, height: 26, angle: 0, restitution: 0.28 }
  ],
  decorations: [
    { type: 'bonsai', x: 475, y: 210, scale: 0.95, flip: true },
    { type: 'lantern', x: 474, y: 742, scale: 0.9 }
  ],
  hintSolution: {
    pumps: { 'pump-1': -64 },
    bumpers: { 'bumper-1': -24, 'bumper-2': -60, 'bumper-3': 5 },
    pruneBranches: ['branch-knot-1', 'branch-grow-1']
  }
};
