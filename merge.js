'use strict';
// The first 60 editions exist only as aggregates. Add each reviewed month once.
// Only index pairs in the extension, keeping the large baseline in its original order.
function buildNetwork(baseNodes, baseEdges, issues) {
  const nodes = baseNodes.map(([name, count]) => [name, count]);
  const index = new Map(nodes.map(([name], i) => [name, i]));
  const increments = new Map();
  const stride = nodes.length + issues.reduce((sum, issue) => sum + issue.names.length, 0);
  const key = (a,b) => Math.min(a,b) * stride + Math.max(a,b);
  for (const {names} of issues) {
    const seen = [];
    for (const name of new Set(names)) {
      if (!index.has(name)) {
        index.set(name, nodes.length);
        nodes.push([name, 0]);
      }
      const i = index.get(name);
      nodes[i][1]++;
      for (const j of seen) {
        const pair = key(i,j);
        const edge = increments.get(pair);
        if (edge) edge[2]++;
        else increments.set(pair, [i,j,1]);
      }
      seen.push(i);
    }
  }
  let maxShared = 0;
  const edges = baseEdges.map(edge => {
    const [a,b,w] = edge;
    const pair = key(a,b);
    const change = increments.get(pair);
    if (change) increments.delete(pair);
    const updated = change ? [a,b,w+change[2]] : edge;
    maxShared = Math.max(maxShared, updated[2]);
    return updated;
  });
  for (const edge of increments.values()) {
    edges.push(edge);
    maxShared = Math.max(maxShared, edge[2]);
  }
  return {nodes, edges, maxShared, total: 60 + issues.length};
}
