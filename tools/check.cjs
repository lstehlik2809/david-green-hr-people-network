const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const context = vm.createContext({});
for (const file of ['data.js', 'editions.js', 'merge.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context);
}
const {rawNodes, rawEdges, newIssues, buildNetwork} =
  vm.runInContext('({rawNodes,rawEdges,newIssues,buildNetwork})', context);

// Reversed baseline edges and repeated credits must each count once.
const sample = buildNetwork([['A',2],['B',1]], [[1,0,1]], [{names:['A','B','B','C']}]);
assert.equal(sample.nodes[1][1], 2);
assert.equal(sample.edges.length, 3);
assert.equal(sample.maxShared, 2);

const months = new Map(newIssues.map(issue => [issue.month, issue.names]));
assert.equal(months.size, newIssues.length);
assert(!months.get('April 2026').includes('Richard Rosenow')); // highlighted someone else's work
assert(months.get('July 2026').includes('Richard Rosenow'));   // credited for the census
assert(!months.get('July 2026').includes('Al Adamsen'));       // congratulations list
assert(!months.get('December 2026').includes('Hung Lee'));    // referral only
assert(months.get('June 2026').includes('Eric Anicich'));       // plain-text author
assert(months.get('November 2026').includes('Ravin Jesuthasan')); // referral AND featured video

const {nodes, edges, total, maxShared} = buildNetwork(rawNodes, rawEdges, newIssues);
const count = new Map(rawNodes.map(([name, n]) => [name,n]));
const pairs = new Map();
function add(a,b,n) {
  const key = [a,b].sort().join('\0');
  pairs.set(key, (pairs.get(key) || 0) + n);
}
for (const [a,b,w] of rawEdges) add(rawNodes[a][0], rawNodes[b][0], w);
for (const {names} of newIssues) {
  assert.equal(new Set(names).size, names.length);
  for (const a of names) {
    count.set(a, (count.get(a) || 0)+1);
    for (const b of names) if (a<b) add(a,b,1);
  }
}
assert.equal(count.size, nodes.length);
for (const [name,n] of nodes) {
  assert.equal(n,count.get(name));
  assert(n>=1 && n<=total);
  count.delete(name);
}
let maximum = 0;
for (const [a,b,w] of edges) {
  const key = [nodes[a][0],nodes[b][0]].sort().join('\0');
  assert(a!==b && w<=Math.min(nodes[a][1],nodes[b][1]));
  assert.equal(w,pairs.get(key),key);
  pairs.delete(key);
  maximum = Math.max(maximum,w);
}
assert.equal(pairs.size,0);
assert.equal(maximum,maxShared);
console.log({total, names:nodes.length, pairs:edges.length, maxShared});
