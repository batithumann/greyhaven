import { railwayMapNetwork } from '../domain/railway';

type Props = { page: 'menu' | 'map'; townId: string };

const network = railwayMapNetwork();
const columns = 3;
const rows = Math.ceil(network.towns.length / columns);
const nodes = network.towns.map((town, index) => {
  const row = Math.floor(index / columns);
  const column = index % columns;
  return {
    ...town,
    x: 48 + (row % 2 === 0 ? column : columns - 1 - column) * 112,
    y: 32 + row * 72,
    labelY: row % 2 === 0 ? 15 + row * 72 : 51 + row * 72,
  };
});
const nodeById = new Map(nodes.map(node => [node.id, node]));
const connectionDescription = network.connections.map(({ from, to }) =>
  `${nodeById.get(from)?.name} to ${nodeById.get(to)?.name}`
).join('; ');

export function InfoOffice({ page, townId }: Props) {
  return (
    <section className="ticket-office info-office" aria-labelledby="info-office-title">
      <h2 id="info-office-title">{page === 'menu' ? 'Information office' : 'Railway map'}</h2>
      {page === 'menu' ? (
        <>
          <ul className="ticket-destinations" aria-label="Information services">
            <li aria-current="true"><span>Railway map</span></li>
          </ul>
          <div className="ticket-controls">
            <span><kbd>E</kbd> View map</span>
            <span><kbd>Esc</kbd> Leave</span>
          </div>
        </>
      ) : (
        <>
          <svg className="railway-map" viewBox={`0 0 320 ${rows * 72}`} role="img" aria-labelledby="map-title map-description">
            <title id="map-title">Town railway connections</title>
            <desc id="map-description">{connectionDescription}. Current town is marked in gold.</desc>
            {network.connections.map(({ from, to }) => {
              const start = nodeById.get(from)!;
              const end = nodeById.get(to)!;
              return <line key={`${from}-${to}`} x1={start.x} y1={start.y} x2={end.x} y2={end.y} />;
            })}
            {nodes.map(node => (
              <g key={node.id} className={node.id === townId ? 'current-town' : undefined}>
                <rect x={node.x - 5} y={node.y - 5} width="10" height="10" />
                <text x={node.x} y={node.labelY} textAnchor="middle">{node.name}</text>
              </g>
            ))}
          </svg>
          <p className="map-legend"><span aria-hidden="true">■</span> Current town · Lines show direct trains</p>
          <div className="ticket-controls"><span><kbd>Esc</kbd> Back</span></div>
        </>
      )}
    </section>
  );
}
