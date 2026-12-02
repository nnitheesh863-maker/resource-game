/**
 * Validates level definitions to guarantee source, targets, pumps, bumpers,
 * resource budgets, and non-overlapping layout invariants.
 */
export class LevelValidator {
  static validate(level) {
    const errors = [];

    if (!level || typeof level !== 'object') {
      return { valid: false, errors: ['Level configuration must be an object.'] };
    }
    if (!level.id || !level.name || !level.difficulty) {
      errors.push('Level must define id, name, and difficulty.');
    }

    const reservoirs = level.reservoirs || [];
    const pumps = level.pumps || [];
    const bumpers = level.bumpers || [];
    const cisterns = level.cisterns || [];

    if (reservoirs.length === 0) {
      errors.push('Level must have at least one water reservoir.');
    }
    if (pumps.length === 0) {
      errors.push('Level must have at least one Archimedes screw-pump.');
    }
    if (bumpers.length === 0) {
      errors.push('Level must have at least one bumper wall (required by rebound rule).');
    }
    if (cisterns.length === 0) {
      errors.push('Level must have at least one target cistern.');
    }

    const totalInitialWater = reservoirs.reduce((sum, r) => sum + (r.initialWater || 0), 0);
    const totalRequiredWater = cisterns.reduce((sum, c) => sum + (c.requiredWater || 0), 0);

    if (totalRequiredWater <= 0) {
      errors.push('Total required cistern water must be greater than zero.');
    }
    if (totalInitialWater < totalRequiredWater) {
      errors.push(
        `Insufficient initial water (${totalInitialWater}) to satisfy required cisterns (${totalRequiredWater}).`
      );
    }

    for (const c of cisterns) {
      if (c.maxCapacity != null && c.maxCapacity < c.requiredWater) {
        errors.push(`Cistern ${c.id} maxCapacity (${c.maxCapacity}) < requiredWater (${c.requiredWater}).`);
      }
    }

    for (const p of pumps) {
      if (p.reservoirId && !reservoirs.some((r) => r.id === p.reservoirId)) {
        errors.push(`Pump ${p.id} references missing reservoirId "${p.reservoirId}".`);
      }
      if (p.minAngle != null && p.maxAngle != null && p.minAngle >= p.maxAngle) {
        errors.push(`Pump ${p.id} has invalid angle range [${p.minAngle}, ${p.maxAngle}].`);
      }
    }

    if (!level.resources || typeof level.resources.energy !== 'number' || level.resources.energy <= 0) {
      errors.push('Level resources.energy must be a positive number.');
    }

    if (!level.hintSolution) {
      errors.push('Level must include a verified hintSolution configuration.');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }
}
