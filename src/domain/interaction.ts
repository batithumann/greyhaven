type Point = { x: number; y: number };
type Target = Point & { radius: number };

export type Facing = 'up' | 'down' | 'left' | 'right';

const directions: Record<Facing, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export function findFacingTarget<T extends Target>(
  origin: Point,
  facing: Facing,
  targets: readonly T[],
): T | undefined {
  const direction = directions[facing];
  let nearest: T | undefined;
  let nearestDistance = Infinity;

  for (const target of targets) {
    const x = target.x - origin.x;
    const y = target.y - origin.y;
    const forward = x * direction.x + y * direction.y;
    const sideways = Math.abs(x * direction.y - y * direction.x);
    const distance = Math.hypot(x, y);

    if (forward > sideways && distance <= target.radius && distance < nearestDistance) {
      nearest = target;
      nearestDistance = distance;
    }
  }

  return nearest;
}
