export const level01 = {
  id: 'level-01',
  number: 1,
  name: 'The First Drop',
  subtitle: 'Awaken the spring and master your first rebound.',
  difficulty: 'Easy',
  resources: {
    energy: 110,
    pruningCharges: 0,
    timeLimit: 0,
    maxOverflow: 99
  },
  scoring: {
    basePoints: 1000,
    parTime: 35,
    starThresholds: [1000, 1750, 2150]
  },
  objectives: [
    'Select and rotate the screw-pump toward the upper bumper.',
    'Start the pump to lift water parcels from the stone pool.',
    'Angle the terracotta bumper so water rebounds into the cistern.'
  ],
  tutorialSteps: [
    'Tap the terracotta Screw-Pump, aim near -64°, and press Start.',
    'Watch droplets arc upward toward the angled Bumper Wall.',
    'Select the Bumper Wall and tilt it near -12° so water rebounds into the Cistern.',
    'Lovely! Keep the stream flowing until the stone cistern blooms.'
  ],
  reservoirs: [
    {
      id: 'res-1',
      label: 'Lower Spring',
      x: 120,
      y: 830,
      width: 150,
      height: 58,
      maxWater: 30,
      initialWater: 30,
      acceptsReturn: false
    }
  ],
  pumps: [
    {
      id: 'pump-1',
      label: 'Cedar Screw-Pump',
      x: 136,
      y: 742,
      length: 146,
      radius: 16,
      angle: -82,
      minAngle: -115,
      maxAngle: -35,
      speed: 1.0,
      active: false,
      capacity: 4,
      intakeRate: 2.3,
      liftRate: 0.72,
      baseExitSpeed: 485,
      energyPerSec: 1.8,
      reservoirId: 'res-1'
    }
  ],
  bumpers: [
    {
      id: 'bumper-1',
      label: 'Terracotta Bumper',
      x: 260,
      y: 485,
      width: 124,
      height: 16,
      angle: 28,
      minAngle: -75,
      maxAngle: 75,
      restitution: 0.85,
      friction: 0.02
    }
  ],
  branches: [
    {
      id: 'branch-1',
      label: 'Canopy Limb',
      variant: 'static',
      x: 18,
      y: 310,
      angle: 14,
      initialLength: 92,
      thickness: 14,
      prunable: false
    }
  ],
  cisterns: [
    {
      id: 'cistern-1',
      label: 'Moss Shrine Cistern',
      x: 425,
      y: 590,
      width: 96,
      height: 64,
      requiredWater: 10,
      maxCapacity: 24
    }
  ],
  terraces: [
    { id: 't-base', x: 120, y: 874, width: 220, height: 28, angle: 0, restitution: 0.25 },
    { id: 't-upper', x: 425, y: 638, width: 144, height: 26, angle: 0, restitution: 0.3 }
  ],
  decorations: [
    { type: 'bonsai', x: 86, y: 268, scale: 1.05, flip: false },
    { type: 'lantern', x: 472, y: 592, scale: 0.9 },
    { type: 'bridge', x: 260, y: 866, width: 120 }
  ],
  hintSolution: {
    pumps: { 'pump-1': -64 },
    bumpers: { 'bumper-1': -12 },
    pruneBranches: []
  }
};
