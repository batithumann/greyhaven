import { railwayMapNetwork, railwayRoutes } from './railway';

describe('railway map network', () => {
  it('includes every connected town and each physical track once', () => {
    const { towns, connections } = railwayMapNetwork();
    expect(towns.map(town => town.name)).toEqual([
      'Greyhaven', 'Northbridge', 'Eastwick', 'Brackwater', 'Black Reef',
    ]);
    expect(connections).toEqual([
      { from: 'greyhaven', to: 'northbridge' },
      { from: 'northbridge', to: 'eastwick' },
      { from: 'eastwick', to: 'brackwater' },
      { from: 'brackwater', to: 'black-reef' },
    ]);
  });

  it('includes a one-way connection and deduplicates its reverse', () => {
    const [outbound, inbound] = railwayRoutes;
    expect(railwayMapNetwork([outbound]).connections).toHaveLength(1);
    expect(railwayMapNetwork([outbound, inbound]).connections).toHaveLength(1);
  });
});
