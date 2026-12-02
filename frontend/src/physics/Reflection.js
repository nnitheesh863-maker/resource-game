/**
 * 2D vector reflection and surface collision response helpers.
 */
export function reflectVelocity(vx, vy, nx, ny, restitution = 0.86, friction = 0.02, maxSpeed = 640) {
  const vn = vx * nx + vy * ny;
  if (vn >= 0) {
    return { vx, vy, bounced: false };
  }

  // Tangent unit vector perpendicular to normal
  const tx = -ny;
  const ty = nx;
  const vt = vx * tx + vy * ty;

  // Normal component reflects with restitution: v' = v - (1 + e)(v · n)n
  const reflectedVn = -vn * restitution;
  const dampedVt = vt * (1 - Math.max(0, Math.min(0.5, friction)));

  let outVx = tx * dampedVt + nx * reflectedVn;
  let outVy = ty * dampedVt + ny * reflectedVn;

  const speed = Math.hypot(outVx, outVy);
  if (speed > maxSpeed && speed > 0) {
    const scale = maxSpeed / speed;
    outVx *= scale;
    outVy *= scale;
  }

  return { vx: outVx, vy: outVy, bounced: true, impactSpeed: Math.abs(vn) };
}

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

export function radToDeg(rad) {
  return (rad * 180) / Math.PI;
}
