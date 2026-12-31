'use strict';
const byId = id => document.getElementById(id);
const fmt = n => n.toLocaleString('en-US');
const editions = n => n + (n === 1 ? ' edition' : ' editions');
function normalizeName(name) {
  return name.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase()
    .replace(/[’']/g,'').replace(/[-.,]/g,' ').replace(/\s+/g,' ').trim();
}

function start({nodes, edges, total, maxShared}, issues) {
  const name = i => nodes[i][0];
  const count = i => nodes[i][1];
  const ids = nodes.map((_,i) => i).sort((a,b) => count(b)-count(a) || name(a).localeCompare(name(b),'en'));
  const keys = nodes.map(n => normalizeName(n[0]));
  const minimum = byId('minimum'), shared = byId('shared'), search = byId('search');
  const matches = byId('matches'), ranking = byId('ranking'), within = byId('within');
  const opening = Math.ceil(total / 2);
  minimum.max = total;
  shared.max = maxShared;
  minimum.value = shared.value = opening;
  byId('period').textContent = total + ' monthly editions · April 2021 – ' + issues.at(-1).month;
  function showSources(container, entries) {
    container.replaceChildren();
    container.hidden = !entries.length;
    if (container.id === 'citations') container.append('Recent editions ');
    for (const {month, url} of entries) {
      const a = document.createElement('a');
      a.textContent = month;
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener';
      container.append(a);
    }
  }
  showSources(byId('sources'), issues);
  const perPage = 10;
  // Sort once. A pair has one record regardless of how many editions it shares.
  const sorted = edges.slice().sort((a,b) => b[2]-a[2]);
  const incident = nodes.map(() => []);
  for (const edge of sorted) {
    incident[edge[0]].push(edge);
    incident[edge[1]].push(edge);
  }
  let selected = null, previous, lowered = false, table = false, page = 1;
  let visible, pairs, ranks;
  const graph = createNetwork(nodes, select, id => {
    ranking.querySelector('.active')?.classList.remove('active');
    if (id !== null) byId('rank-'+id)?.classList.add('active');
  }, total, maxShared);
  const button = (i, cls='') => {
    const b = document.createElement('button');
    b.className = cls;
    b.dataset.id = i;
    b.textContent = name(i);
    return b;
  };
  const cell = (row, content) => row.insertCell().append(content);

  function renderTable() {
    const pages = Math.ceil(pairs.length/perPage);
    page = Math.max(1, Math.min(pages, Math.round(page) || 1));
    const rows = byId('rows');
    rows.replaceChildren();
    for (let [a,b,w] of pairs.slice((page-1)*perPage, page*perPage)) {
      if (b === selected) [a,b] = [b,a];
      const row = rows.insertRow();
      cell(row,a === selected ? name(a) : button(a));
      cell(row,button(b));
      cell(row,String(w));
    }
    byId('page').value = page;
    byId('page').max = pages;
    byId('pageCount').textContent = 'of ' + fmt(pages);
    byId('prev').disabled = page === 1;
    byId('next').disabled = page >= pages;
  }

  function renderRanks() {
    const focus = selected !== null;
    byId('rankTitle').textContent = focus ? 'Shared editions' : 'Editions per name';
    byId('rankIntro').textContent = focus
      ? 'With ' + name(selected) + ' · out of ' + count(selected)
      : 'Out of '+total+' · Select a name to see its pairs.';
    within.hidden = ranks.length<=20;
    within.value = '';
    listRanks();
  }
  within.oninput = listRanks;
  function listRanks() {
    const focus = selected!==null;
    const terms = normalizeName(within.value).split(' ');
    const filtered = ranks.filter(([i]) => terms.every(t => keys[i].includes(t)));
    ranking.replaceChildren();
    ranking.scrollTop = 0;
    let offset = 0;
    function more() {
      const start = offset;
      for (const [i,n] of filtered.slice(start,start+100)) {
        const b = button(i,'rank');
        b.id = 'rank-'+i;
        const label = document.createElement('span');
        label.textContent = name(i);
        const bar = document.createElement('i');
        bar.style.width = 100*n/(focus ? count(selected) : total) + '%';
        const unit = document.createElement('span');
        unit.className = 'sr';
        unit.textContent = (focus ? ' shared' : '')+(n===1?' edition':' editions');
        b.replaceChildren(label, String(n), bar, unit);
        b.onmouseenter = () => graph.highlight(i);
        b.onmouseleave = () => graph.highlight(null);
        b.onfocus = b.onmouseenter;
        b.onblur = b.onmouseleave;
        ranking.append(b);
        offset++;
      }
      if (offset < filtered.length) {
        const load = document.createElement('button');
        load.textContent = 'Show more ('+fmt(filtered.length-offset)+' left)';
        load.onclick = () => {
          load.remove();
          more();
          ranking.children[start+100].focus();
        };
        ranking.append(load);
      }
    }
    more();
    if (!filtered.length) ranking.textContent = 'No matching names in this view.';
  }

  function renderView() {
    byId('mapView').setAttribute('aria-pressed',!table);
    byId('pairView').setAttribute('aria-pressed',table);
    byId('map').hidden = table;
    byId('table').hidden = !table || !pairs.length;
    byId('empty').hidden = !!pairs.length;
    if (table) renderTable();
    else graph.show(visible,pairs,selected);
  }

  function refresh(startPage=1) {
    const min = +minimum.value, weight = +shared.value;
    for (const input of [minimum,shared]) {
      input.style.setProperty('--pct',100*(input.value-1)/(input.max-1)+'%');
      input.setAttribute('aria-valuetext',editions(+input.value));
    }
    byId('nameMin').value = min;
    byId('pairMin').value = weight;
    const focus = selected !== null;
    byId('focus').hidden = !focus;
    if (focus) {
      const other = ([a,b]) => a===selected ? b : a;
      pairs = incident[selected].filter(e => e[2]>=weight && count(other(e))>=min);
      ranks = pairs.map(e => [other(e),e[2]]).sort((a,b) => b[1]-a[1] || count(b[0])-count(a[0]) || name(a[0]).localeCompare(name(b[0]),'en'));
      visible = [selected,...ranks.map(r => r[0])];
      byId('person').textContent = name(selected);
      byId('frequency').textContent = count(selected)+' of '+total+' editions';
      showSources(byId('citations'), issues.filter(issue => issue.names.includes(name(selected))));
      byId('allPairs').hidden = min===1 && weight===1;
      byId('adjusted').textContent = (lowered ? 'Minimums lowered for this search. ' : '')+
        (min===1 && weight===1 ? 'Showing all pairs with this name.' : 'The first minimum applies to other names.');
    } else {
      visible = ids.filter(i => count(i)>=min);
      ranks = visible.map(i => [i,count(i)]);
      pairs = sorted.filter(([a,b,w]) => w>=weight && count(a)>=min && count(b)>=min);
    }
    byId('totals').textContent = fmt(visible.length)+(visible.length===1?' name':' names')+' · '+
      fmt(pairs.length)+(pairs.length===1?' pair':' pairs');
    byId('guide').textContent = pairs.length>1000
      ? 'Many lines overlap. Use Pairs for exact counts or select a name to isolate its pairs.'
      : matchMedia('(pointer: coarse)').matches
      ? 'Tap a name or line. Zoom in to pan.'
      : 'Select a name to isolate its pairs. Scroll to zoom, drag to pan.';
    page = startPage;
    renderRanks();
    renderView();
  }

  function preset(min,weight,showTable=false,startPage=1) {
    closeSearch(true);
    selected = null;
    lowered = false;
    table = showTable;
    minimum.value = min;
    shared.value = weight;
    refresh(startPage);
  }
  function clear() {
    if (selected !== null) preset(...previous);
  }
  function select(i,fromSearch=false) {
    if (i===null || (i===selected && !fromSearch)) {
      closeSearch(true);
      clear();
      return;
    }
    if (selected===null) previous = [minimum.value,shared.value,table,page];
    selected = i;
    if (fromSearch) {
      const old = [minimum.value,shared.value];
      minimum.value = Math.min(+minimum.value,count(i));
      shared.value = Math.min(+shared.value,count(i));
      lowered = old[0]!==minimum.value || old[1]!==shared.value;
    } else lowered = false;
    closeSearch(true);
    refresh();
    byId('clear').focus({preventScroll:true});
    byId('focus').scrollIntoView({block:'nearest'});
  }
  for (const container of [ranking,byId('rows')]) {
    container.onclick = event => {
      const b = event.target.closest('button[data-id]');
      if (b) select(+b.dataset.id);
    };
  }
  byId('prev').onclick = () => { page--; renderTable(); };
  byId('next').onclick = () => { page++; renderTable(); };
  byId('page').onchange = e => { page = +e.target.value; renderTable(); };
  byId('page').onkeydown = e => { if (e.key==='Enter') e.target.blur(); };
  byId('mapView').onclick = () => { table=false; renderView(); };
  byId('pairView').onclick = () => { table=true; renderView(); };
  byId('all').onclick = () => preset(1,1);
  byId('allPairs').onclick = () => {
    minimum.value = shared.value = 1;
    lowered=false;
    refresh();
    byId('clear').focus({preventScroll:true});
  };
  byId('reset').onclick = () => preset(opening,opening);
  byId('original').onclick = () => {
    preset(3,1);
    minimum.focus({preventScroll:true});
    document.querySelector('.controls').scrollIntoView();
  };
  byId('clear').onclick = () => { clear(); search.focus({preventScroll:true}); };
  minimum.oninput = shared.oninput = () => { lowered=false; refresh(); };

  let results = [], active = -1;
  function closeSearch(erase=false) {
    results = [];
    active = -1;
    byId('popup').hidden = true;
    search.setAttribute('aria-expanded','false');
    search.removeAttribute('aria-activedescendant');
    if (erase) search.value = '';
  }
  function suggest() {
    const q = normalizeName(search.value);
    closeSearch();
    if (!q) return;
    const terms = q.split(' ');
    const score = i => keys[i]===q ? 0 : keys[i].startsWith(q) ? 1 : keys[i].includes(' '+q) ? 2 : 3;
    results = ids.filter(i => terms.every(t => keys[i].includes(t))).sort((a,b) => score(a)-score(b));
    matches.replaceChildren();
    byId('matchStatus').textContent = results.length
      ? fmt(results.length)+(results.length===1?' match':' matches')+' across all names · Filters adjust to include your choice.'
      : 'No matches. Try a shorter name or check the spelling.';
    const list = document.createDocumentFragment();
    for (const i of results) {
      const item = document.createElement('div'), total = document.createElement('span');
      item.setAttribute('role','option');
      item.setAttribute('aria-selected','false');
      item.id = 'match-'+i;
      total.textContent = editions(count(i));
      item.append(name(i),total);
      item.onmousedown = e => e.preventDefault();
      item.onclick = () => select(i,true);
      list.append(item);
    }
    matches.append(list);
    byId('popup').hidden = false;
    matches.scrollTop = 0;
    search.setAttribute('aria-expanded','true');
  }
  search.oninput = search.onfocus = suggest;
  search.onblur = () => closeSearch();
  search.onkeydown = e => {
    if (e.isComposing || !results.length) return;
    if (e.key==='Enter') {
      e.preventDefault();
      select(results[Math.max(active,0)],true);
    } else if (['ArrowDown','ArrowUp'].includes(e.key)) {
      e.preventDefault();
      matches.children[active]?.setAttribute('aria-selected','false');
      active = Math.max(0,Math.min(results.length-1,active+(e.key==='ArrowDown'?1:-1)));
      const option = matches.children[active];
      option.setAttribute('aria-selected','true');
      search.setAttribute('aria-activedescendant',option.id);
      option.scrollIntoView({block:'nearest'});
    }
  };
  document.addEventListener('keydown',e => {
    if (e.key==='Escape') {
      if (!byId('popup').hidden || search.value) closeSearch(true);
      else clear();
    }
  });
  byId('scope').textContent = 'All '+fmt(nodes.length);
  byId('loading').hidden = true;
  byId('explorer').hidden = false;
  refresh();
}
try {
  start(buildNetwork(rawNodes,rawEdges,newIssues), newIssues);
} catch(error) {
  byId('explorer').hidden = true;
  byId('loading').hidden = false;
  byId('loading').textContent = 'Could not load the network. Check that all app files are available and reload.';
  console.error(error);
}
