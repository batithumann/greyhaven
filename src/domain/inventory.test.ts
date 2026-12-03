import { addItem, inventoryToList, removeItem } from './inventory';

describe('inventory', () => {
  it('adds an item without mutating the previous inventory', () => {
    const initial = { notes: 1 };
    const next = addItem(initial, 'token');
    expect(next).toEqual({ notes: 1, token: 1 });
    expect(initial).toEqual({ notes: 1 });
  });

  it('increments an existing item', () => {
    expect(addItem({ token: 1 }, 'token')).toEqual({ token: 2 });
  });

  it('creates readable labels', () => {
    expect(inventoryToList({ notes: 2 }, { notes: 'Field notes' })).toEqual(['Field notes ×2']);
  });

  it('removes one copy of an item without mutating the previous inventory', () => {
    const initial = { notes: 1, token: 2 };
    expect(removeItem(initial, 'token')).toEqual({ notes: 1, token: 1 });
    expect(removeItem(initial, 'notes')).toEqual({ token: 2 });
    expect(removeItem(initial, 'missing')).toBe(initial);
    expect(initial).toEqual({ notes: 1, token: 2 });
  });
});
