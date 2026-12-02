import { radToDeg } from '../physics/Reflection.js';

/**
 * Touch & pointer-capture rotation gesture math for mobile-first controls.
 */
export class TouchControls {
  constructor() {
    this.activePointerId = null;
    this.dragMode = null; // 'rotate' | null
    this.dragTargetId = null;
    this.startWorld = null;
    this.lastAngle = null;
  }

  beginHandleDrag(pointerId, entity, worldPos) {
    this.activePointerId = pointerId;
    this.dragMode = 'rotate';
    this.dragTargetId = entity.id;
    this.startWorld = worldPos;
    this.lastAngle = radToDeg(Math.atan2(worldPos.y - entity.y, worldPos.x - entity.x));
  }

  updateDrag(pointerId, entity, worldPos) {
    if (this.activePointerId !== pointerId || this.dragMode !== 'rotate' || !entity) {
      return null;
    }
    const currentPointerAngle = radToDeg(Math.atan2(worldPos.y - entity.y, worldPos.x - entity.x));
    let delta = currentPointerAngle - this.lastAngle;

    // Normalize wrap-around across +/-180 deg
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;

    this.lastAngle = currentPointerAngle;
    return entity.rotateBy(delta);
  }

  endDrag(pointerId) {
    if (this.activePointerId === pointerId) {
      this.activePointerId = null;
      this.dragMode = null;
      this.dragTargetId = null;
      this.startWorld = null;
      this.lastAngle = null;
      return true;
    }
    return false;
  }
}
