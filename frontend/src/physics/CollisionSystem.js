import { clamp, degToRad, reflectVelocity } from './Reflection.js';

/**
 * Resolves 2D circle vs OBB (bumper walls, terrace platforms) and circle vs segment (branches).
 */
export class CollisionSystem {
  constructor(maxSpeed = 640) {
    this.maxSpeed = maxSpeed;
  }

  /**
   * Test and resolve circle vs oriented bounding box.
   */
  resolveCircleOBB(parcel, box, options = {}) {
    const rad = degToRad(box.angle || 0);
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    // Transform parcel center into box-local coordinates
    const dx = parcel.x - box.x;
    const dy = parcel.y - box.y;
    const localX = dx * cos + dy * sin;
    const localY = -dx * sin + dy * cos;

    const halfW = box.width * 0.5;
    const halfH = box.height * 0.5;

    const closestX = clamp(localX, -halfW, halfW);
    const closestY = clamp(localY, -halfH, halfH);

    const distX = localX - closestX;
    const distY = localY - closestY;
    const distSq = distX * distX + distY * distY;
    const r = parcel.radius;

    if (distSq > r * r) {
      return { hit: false };
    }

    let localNx = 0;
    let localNy = 0;
    let penetration = 0;

    if (distSq > 1e-6) {
      const dist = Math.sqrt(distSq);
      localNx = distX / dist;
      localNy = distY / dist;
      penetration = r - dist;
    } else {
      // Parcel center inside OBB: push out along nearest face
      const overlapX = halfW - Math.abs(localX);
      const overlapY = halfH - Math.abs(localY);
      if (overlapX < overlapY) {
        localNx = localX >= 0 ? 1 : -1;
        localNy = 0;
        penetration = overlapX + r;
      } else {
        localNx = 0;
        localNy = localY >= 0 ? 1 : -1;
        penetration = overlapY + r;
      }
    }

    // Convert local normal back to world coordinates
    const nx = localNx * cos - localNy * sin;
    const ny = localNx * sin + localNy * cos;

    // Separate parcel out of box with small epsilon to prevent sticking
    parcel.x += nx * (penetration + 0.25);
    parcel.y += ny * (penetration + 0.25);

    const restitution = options.restitution ?? box.restitution ?? 0.85;
    const friction = options.friction ?? box.friction ?? 0.02;

    const res = reflectVelocity(
      parcel.vx,
      parcel.vy,
      nx,
      ny,
      restitution,
      friction,
      this.maxSpeed
    );

    if (res.bounced) {
      parcel.vx = res.vx;
      parcel.vy = res.vy;
    }

    return {
      hit: true,
      bounced: res.bounced,
      nx,
      ny,
      impactSpeed: res.impactSpeed || 0,
      contactX: parcel.x - nx * r,
      contactY: parcel.y - ny * r
    };
  }

  /**
   * Test and resolve circle vs capsule/segment (used for branches and knots).
   */
  resolveCircleSegment(parcel, x1, y1, x2, y2, thickness, restitution = 0.5, friction = 0.08) {
    const abx = x2 - x1;
    const aby = y2 - y1;
    const lenSq = abx * abx + aby * aby;
    let t = 0;
    if (lenSq > 1e-6) {
      t = clamp(((parcel.x - x1) * abx + (parcel.y - y1) * aby) / lenSq, 0, 1);
    }

    const closestX = x1 + abx * t;
    const closestY = y1 + aby * t;
    const dx = parcel.x - closestX;
    const dy = parcel.y - closestY;
    const minDist = parcel.radius + thickness * 0.5;
    const distSq = dx * dx + dy * dy;

    if (distSq > minDist * minDist) {
      return { hit: false };
    }

    const dist = Math.sqrt(distSq);
    const nx = dist > 1e-5 ? dx / dist : 0;
    const ny = dist > 1e-5 ? dy / dist : -1;
    const penetration = minDist - dist;

    parcel.x += nx * (penetration + 0.25);
    parcel.y += ny * (penetration + 0.25);

    const res = reflectVelocity(
      parcel.vx,
      parcel.vy,
      nx,
      ny,
      restitution,
      friction,
      this.maxSpeed
    );

    if (res.bounced) {
      parcel.vx = res.vx;
      parcel.vy = res.vy;
    }

    return {
      hit: true,
      bounced: res.bounced,
      nx,
      ny,
      impactSpeed: res.impactSpeed || 0,
      contactX: closestX,
      contactY: closestY
    };
  }
}
