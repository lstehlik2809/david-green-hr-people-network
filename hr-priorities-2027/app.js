'use strict';

const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const views = [
  { key: 'all', label: 'Full discussion', n: 126 },
  { key: 'numbered', label: 'Explicit #11 or #12', n: 58 },
  { key: 'top', label: 'Top-level only', n: 106 }
];
const limit = 10;
const params = new URLSearchParams(location.search);
const compact = matchMedia('(max-width: 900px)');
let sample = Math.max(0, views.findIndex(v => v.key === params.get('sample')));
let selected = TOPICS.find(t => t.id === params.get('topic'));
const linked = Boolean(selected);
let expanded = linked && ranked().indexOf(selected) >= limit;
let position = Math.max(0, Number.parseInt(params.get('example'), 10) - 1 || 0);
let copyTimer;

function syncTheme() {
  const name = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  $('#theme').title = 'Switch to ' + name + ' theme';
  $('#theme').setAttribute('aria-label', $('#theme').title);
}
syncTheme();
$('#theme').onclick = () => {
  const root = document.documentElement;
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('hr27-theme', root.dataset.theme); } catch {}
  syncTheme();
};

const detail = $('#detail-template').content.firstElementChild.cloneNode(true);
function placeDetail() {
  if (!compact.matches) $('#mobile').close();
  $(compact.matches ? '#mobileDetail' : '#desktop').append(detail);
}
placeDetail();
compact.addEventListener('change', placeDetail);
for (const modal of all('dialog')) {
  modal.querySelector('.close').onclick = () => modal.close();
  modal.onclick = event => {
    if (event.target !== modal) return;
    const rect = modal.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) modal.close();
  };
}
$('#how').onclick = $('.method').onclick = () => {
  $('#method').showModal();
  $('#method').scrollTop = 0;
};

function el(tag, cls, text) {
  const node = document.createElement(tag);
  node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}
function examples(t) {
  return t.examples.filter(([, numbered, reply]) =>
    sample === 0 || (sample === 1 ? numbered : !reply));
}
function query() { return $('#q').value.trim().toLowerCase(); }
function ranked() {
  const group = $('#group').value;
  const term = query();
  return TOPICS.filter(t => (!group || t.group === group) &&
    (!term || [t.name, t.definition, ...examples(t).map(e => e[0])]
      .some(text => text.toLowerCase().includes(term))))
    .sort((a, b) => b.counts[sample] - a.counts[sample] || a.name.localeCompare(b.name, 'en'));
}
function share(t, s) { return 100 * t.counts[s] / views[s].n; }
function pct(t, s) { return share(t, s).toFixed(1) + '%'; }
function bar(t, s) {
  const node = el('span', 'bar');
  node.style.width = (share(t, s) / 20 * 100) + '%';
  return node;
}
function renderExample() {
  const list = examples(selected);
  if (position >= list.length) position = 0;
  const entry = list[position];
  $('#exNum').textContent = entry ? 'Example ' + (position + 1) + ' of ' + list.length : 'No examples';
  $('.arrows').hidden = list.length < 2;
  $('#example').textContent = entry ? entry[0] : 'No one raised this topic in this selection. Try the full discussion.';
  $('#kind').textContent = entry ? (entry[2] ? 'Paraphrased reply' : 'Paraphrased comment') : '';
  $('#copy').hidden = !entry;
  clearTimeout(copyTimer);
  $('#copy span').textContent = 'Copy link';
}
function renderDetail() {
  detail.hidden = !selected;
  if (!selected) return;
  $('#topic').textContent = selected.name;
  $('#definition').textContent = selected.definition;
  $('#comparisons').replaceChildren(...views.map((view, s) => {
    const row = el('div', s === sample ? 'cmp active' : 'cmp');
    const track = el('span', '');
    track.append(bar(selected, s));
    row.title = selected.counts[s] + ' of ' + view.n + ' contributors';
    row.append(el('span', '', view.label), track, el('span', '', pct(selected, s)));
    return row;
  }));
  renderExample();
}
for (const [selector, step] of [['#prev', -1], ['#next', 1]]) {
  $(selector).onclick = () => {
    const length = examples(selected).length;
    position = (position + step + length) % length;
    renderExample();
  };
}
$('#copy span').setAttribute('aria-live', 'polite');
$('#copy').onclick = async () => {
  const link = new URL(location.pathname, location.origin);
  link.search = new URLSearchParams({
    sample: views[sample].key, topic: selected.id, example: position + 1
  });
  try {
    await navigator.clipboard.writeText(link.href);
    $('#copy span').textContent = 'Copied';
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { $('#copy span').textContent = 'Copy link'; }, 2200);
  } catch { window.prompt('Copy this link', link.href); }
};

function firstMatch() {
  return selected ? Math.max(0, examples(selected).findIndex(e => e[0].toLowerCase().includes(query()))) : 0;
}
function showTopic() {
  const target = $('#bars [aria-pressed=true]');
  if (compact.matches && target) {
    target.focus({preventScroll: true});
    $('#mobile').showModal();
    $('#mobile').scrollTop = 0;
  }
}
function makeRow(t) {
  const row = el('button', 'row');
  row.dataset.id = t.id;
  row.setAttribute('aria-pressed', t === selected);
  row.setAttribute('aria-label', t.name + ', ' + t.counts[sample] + ' of ' +
    views[sample].n + ' people, ' + pct(t, sample) + '. Show details');
  const track = el('span', 'track');
  track.append(bar(t, sample));
  row.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#arrow"/></svg>';
  row.prepend(el('span', 'name', t.name), track, el('strong', '', t.counts[sample]), el('span', 'pct', pct(t, sample)));
  row.onclick = () => {
    selected = t;
    position = firstMatch();
    for (const other of all('#bars button')) other.setAttribute('aria-pressed', other === row);
    renderDetail();
    showTopic();
  };
  return row;
}
function render(resetExample = true) {
  const results = ranked();
  const shown = expanded ? results : results.slice(0, limit);
  if (!shown.includes(selected)) {
    selected = shown[0];
    resetExample = true;
  }
  if (resetExample) position = firstMatch();
  all('#samples button').forEach((btn, i) => btn.setAttribute('aria-pressed', i === sample));
  $('#scope').textContent = 'Each of the ' + views[sample].n + ' people can count toward several topics. Select a row for examples.';
  $('#total').textContent = 'Topic (' + results.length + ')';
  $('#bars').replaceChildren(...shown.map(makeRow));
  $('#empty').hidden = Boolean(results.length);
  $('#expand').hidden = results.length <= limit;
  $('#expand').textContent = expanded ? 'Show first ' + limit : 'Show all ' + results.length + ' topics';
  $('#csv').disabled = !results.length;
  renderDetail();
}
for (const group of [...new Set(TOPICS.map(t => t.group))].sort()) {
  $('#group').add(new Option(group, group));
}
all('#samples button').forEach((btn, i) => {
  btn.onclick = () => { sample = i; selected = null; render(); };
});
$('#group').onchange = () => { expanded = true; selected = null; render(); };
$('#q').oninput = () => { expanded = true; selected = null; render(); };
function searchMode(open) {
  $('.search').hidden = !open;
  $('#searchButton').setAttribute('aria-expanded', open);
  if (open) $('#q').focus();
  else {
    $('#q').value = '';
    $('#searchButton').focus();
    render();
  }
}
$('#searchButton').onclick = () => searchMode($('.search').hidden);
$('#cancel').onclick = () => searchMode(false);
$('#q').onkeydown = event => { if (event.key === 'Escape') searchMode(false); };
$('#expand').onclick = () => {
  expanded = !expanded;
  render(false);
  if (!expanded) $('#explore').scrollIntoView();
  else all('#bars button')[limit].focus({preventScroll:true});
};
function reset(s = 0, id) {
  sample = s;
  $('#group').value = $('#q').value = '';
  $('.search').hidden = true;
  $('#searchButton').setAttribute('aria-expanded', false);
  selected = TOPICS.find(t => t.id === id);
  expanded = !!selected && ranked().indexOf(selected) >= limit;
  render();
  const row = $('#bars [aria-pressed=true]');
  row.focus({preventScroll:true});
  if (expanded) row.scrollIntoView({block:'center'});
  else $('#explore').scrollIntoView();
  if (id) showTopic();
}
all('.reset').forEach(btn => btn.onclick = () => reset());
all('.jump').forEach(btn => btn.onclick = () => {
  const [s, id] = btn.dataset.go.split('-');
  reset(Number(s), id);
});
$('#csv').title = 'Download all matching topics for this selection';
$('#csv').onclick = () => {
  const view = views[sample];
  const lines = [['Selection', 'Topic', 'Group', 'People', 'Total contributors', 'Share (%)'],
    ...ranked().map(t => [view.label, t.name, t.group, t.counts[sample], view.n, share(t, sample).toFixed(1)])];
  const csv = lines.map(line => line.map(value => '"' + String(value).replaceAll('"', '""') + '"').join(',')).join('\r\n');
  const href = URL.createObjectURL(new Blob([csv], {type:'text/csv;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = href;
  link.download = 'hr-2027-' + view.key + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(href), 10000);
};
render(false);
if (linked) {
  $('#bars [aria-pressed=true]').scrollIntoView({block:'center'});
  showTopic();
}
