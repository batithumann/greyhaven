import { findFacingTarget } from './interaction';

const origin = { x: 0, y: 0 };
const ahead = { x: 10, y: 4, radius: 15 };

describe('findFacingTarget', () => {
  it('ignores closer targets behind or to the side', () => {
    const behind = { x: -3, y: 0, radius: 15 };
    const beside = { x: 2, y: 4, radius: 15 };
    expect(findFacingTarget(origin, 'right', [behind, beside, ahead])).toBe(ahead);
  });

  it('selects the nearest eligible target and respects each interaction radius', () => {
    const outOfReach = { x: 4, y: 0, radius: 3 };
    const farther = { x: 12, y: 0, radius: 15 };
    expect(findFacingTarget(origin, 'right', [farther, outOfReach, ahead])).toBe(ahead);
    expect(findFacingTarget(origin, 'right', [outOfReach])).toBeUndefined();
  });

  it('uses the current facing direction', () => {
    const above = { x: 0, y: -10, radius: 10 };
    expect(findFacingTarget(origin, 'up', [above, ahead])).toBe(above);
    expect(findFacingTarget(origin, 'down', [above, ahead])).toBeUndefined();
  });
});
