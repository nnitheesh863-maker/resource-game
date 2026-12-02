/**
 * Evaluates win/loss resource thresholds deterministically from GameState.
 */
export class ResourceManager {
  evaluateOutcome(state) {
    if (state.status !== 'PLAYING') return null;

    // 1. Check victory first: all cisterns filled to required threshold
    const allCompleted = state.cisterns.length > 0 && state.cisterns.every((c) => c.completed);
    if (allCompleted) {
      return { status: 'WON', reason: 'All cisterns filled!' };
    }

    // 2. Check overflow failure if level enforces strict overflow guard
    if (Number.isFinite(state.maxOverflow) && state.overflowCount > state.maxOverflow) {
      return {
        status: 'LOST',
        reason: 'Cistern overflow exceeded garden tolerance. Stop pumps when full!'
      };
    }

    // 3. Check timer limit
    if (state.timeLimit > 0 && state.elapsedTime >= state.timeLimit) {
      return {
        status: 'LOST',
        reason: 'Garden timer expired before all cisterns were filled.'
      };
    }

    // 4. Check water conservation mathematical feasibility
    const needed = state.cisterns.reduce(
      (sum, c) => sum + Math.max(0, c.requiredWater - c.currentWater),
      0
    );
    const available = state.getRemainingWaterInSystem();
    if (available < needed) {
      return {
        status: 'LOST',
        reason: 'Too much water was lost outside the cisterns to complete the garden.'
      };
    }

    // 5. Check energy depletion when no parcels are currently flying in mid-air
    if (state.energy <= 0) {
      const flying = state.parcels.some((p) => p.state === 'FREE');
      if (!flying) {
        return {
          status: 'LOST',
          reason: 'Pump energy depleted before delivering enough water.'
        };
      }
    }

    return null;
  }
}
