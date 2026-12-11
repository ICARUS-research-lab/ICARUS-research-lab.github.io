/* ICARUS publications loader
 * Pulls the publication list live from OpenAlex (https://openalex.org) in the visitor's
 * browser, merges in manual entries from _data/publications.yml, removes hidden items and
 * duplicates (preprint + published version), and bolds lab members' names.
 * Settings come from _config.yml via the JSON block on publications.html.
 */
(function () {
  var cfgEl = document.getElementById('pub-config');
  if (!cfgEl) return;
  var cfg = JSON.parse(cfgEl.textContent);
  var listEl = document.getElementById('pub-list');
  var statusEl = document.getElementById('pub-status');
  var searchEl = document.getElementById('pub-search');
  var filterEls = document.querySelectorAll('[data-pub-filter]');
  var state = { all: [], filter: 'all', q: '' };

  var SKIP_TYPES = { erratum: 1, paratext: 1, 'peer-review': 1, retraction: 1, 'supplementary-materials': 1 };

  function norm(s) {
    return (s || '').toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  // Lab-member name matching: surname + first initial
  var memberKeys = (cfg.members || []).map(function (n) {
    var p = norm(n).split(' ');
    return p.length ? p[p.length - 1] + '|' + p[0].charAt(0) : '';
  });
  function isMember(name) {
    var p = norm(name).split(' ');
    if (!p.length) return false;
    return memberKeys.indexOf(p[p.length - 1] + '|' + p[0].charAt(0)) !== -1;
  }

  function hidden(p) {
    var doi = (p.doi || '').toLowerCase(), t = norm(p.title);
    return (cfg.hide || []).some(function (h) {
      h = String(h).toLowerCase().trim();
      if (!h) return false;
      return (doi && doi.indexOf(h) !== -1) || t.indexOf(norm(h)) !== -1;
    });
  }

  function fromOpenAlex(w) {
    var loc = w.primary_location || {};
    var src = loc.source || {};
    var type = w.type === 'preprint' || /rxiv|preprint|osf|psyarxiv/i.test(src.display_name || '') ? 'preprint' : 'article';
    return {
      title: (w.display_name || w.title || '').replace(/<[^>]+>/g, ''),
      authors: (w.authorships || []).map(function (a) { return a.author && a.author.display_name; }).filter(Boolean),
      venue: src.display_name || '',
      year: w.publication_year,
      doi: (w.doi || '').replace(/^https?:\/\/doi\.org\//i, ''),
      url: w.doi || loc.landing_page_url || '',
      oa: (w.open_access && w.open_access.oa_url) || '',
      cited: w.cited_by_count || 0,
      type: type,
      rawType: w.type
    };
  }

  function fromManual(p) {
    var authors = Array.isArray(p.authors) ? p.authors : String(p.authors || '').split(/\s*,\s*/);
    return {
      title: p.title, authors: authors, venue: p.venue || '', year: p.year,
      doi: p.doi || '', url: p.url || (p.doi ? 'https://doi.org/' + p.doi : ''),
      type: p.type || (/rxiv|preprint/i.test(p.venue || '') ? 'preprint' : 'article'), manual: true
    };
  }

  function dedupe(items) {
    var byTitle = {};
    items.forEach(function (p) {
      var k = norm(p.title).slice(0, 90);
      if (!k) return;
      var cur = byTitle[k];
      // Prefer the published article over a preprint; otherwise keep the first
      if (!cur || (cur.type === 'preprint' && p.type !== 'preprint')) byTitle[k] = p;
    });
    return Object.keys(byTitle).map(function (k) { return byTitle[k]; });
  }

  function fetchAll(filter) {
    var results = [], cursor = '*';
    var base = 'https://api.openalex.org/works?filter=' + encodeURIComponent(filter) +
      '&per-page=200&select=id,doi,display_name,publication_year,type,primary_location,authorships,open_access,cited_by_count' +
      (cfg.mailto ? '&mailto=' + encodeURIComponent(cfg.mailto) : '');
    function page() {
      return fetch(base + '&cursor=' + encodeURIComponent(cursor)).then(function (r) {
        if (!r.ok) throw new Error('OpenAlex ' + r.status);
        return r.json();
      }).then(function (d) {
        results = results.concat(d.results || []);
        cursor = d.meta && d.meta.next_cursor;
        if (cursor && results.length < 1000 && (d.results || []).length) return page();
        return results;
      });
    }
    return page();
  }

  function authorHtml(list) {
    var a = list.slice();
    var shown = a.length > 12 ? a.slice(0, 10).concat(['…', a[a.length - 1]]) : a;
    return shown.map(function (n) {
      return isMember(n) ? '<strong>' + esc(n) + '</strong>' : esc(n);
    }).join(', ');
  }

  function render() {
    var q = norm(state.q);
    var items = state.all.filter(function (p) {
      if (state.filter !== 'all' && p.type !== state.filter) return false;
      if (!q) return true;
      return norm(p.title + ' ' + p.authors.join(' ') + ' ' + p.venue + ' ' + p.year).indexOf(q) !== -1;
    });
    if (!items.length) { listEl.innerHTML = '<p class="muted">No matching publications.</p>'; return; }
    var html = '', year = null;
    items.forEach(function (p) {
      if (p.year !== year) {
        if (year !== null) html += '</ol>';
        year = p.year;
        html += '<h3 class="pub-year">' + esc(year || 'Undated') + '</h3><ol class="pub-items">';
      }
      var link = p.url ? '<a href="' + esc(p.url) + '">' + esc(p.title) + '</a>' : esc(p.title);
      html += '<li class="pub">' +
        '<p class="pub-title">' + link + '</p>' +
        '<p class="pub-authors">' + authorHtml(p.authors) + '</p>' +
        '<p class="pub-meta">' + (p.venue ? '<em>' + esc(p.venue) + '</em>' : '') +
        (p.type === 'preprint' ? ' <span class="badge">Preprint</span>' : '') +
        (p.oa && p.oa !== p.url ? ' · <a href="' + esc(p.oa) + '">Free PDF</a>' : '') +
        '</p></li>';
    });
    listEl.innerHTML = html + '</ol>';
  }

  function linkSelected(all) {
    // Give curated "selected" papers a link if the live list has a matching title
    var idx = {};
    all.forEach(function (p) { if (p.url) idx[norm(p.title).slice(0, 60)] = p.url; });
    document.querySelectorAll('[data-sel-title]').forEach(function (el) {
      if (el.querySelector('a')) return;
      var u = idx[norm(el.getAttribute('data-sel-title')).slice(0, 60)];
      if (u) el.innerHTML = '<a href="' + esc(u) + '">' + el.innerHTML + '</a>';
    });
  }

  function finish(items, note) {
    var manual = (cfg.extra || []).map(fromManual);
    var all = dedupe(manual.concat(items)).filter(function (p) { return !hidden(p) && p.title; });
    all.sort(function (a, b) { return (b.year || 0) - (a.year || 0) || a.title.localeCompare(b.title); });
    state.all = all;
    linkSelected(all);
    var n = all.filter(function (p) { return p.type !== 'preprint'; }).length;
    var pre = all.length - n;
    statusEl.textContent = note || (all.length + ' publications (' + n + ' published, ' + pre + (pre === 1 ? ' preprint' : ' preprints') + '). Updated automatically from OpenAlex.');
    render();
  }

  searchEl && searchEl.addEventListener('input', function () { state.q = searchEl.value; render(); });
  filterEls.forEach(function (b) {
    b.addEventListener('click', function () {
      filterEls.forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
      b.setAttribute('aria-pressed', 'true');
      state.filter = b.getAttribute('data-pub-filter');
      render();
    });
  });

  var ids = (cfg.openalex_author_ids || []).filter(Boolean);
  var filter = ids.length ? 'author.id:' + ids.join('|') : (cfg.orcid ? 'author.orcid:' + cfg.orcid : '');
  if (!filter) {
    finish((cfg.selected || []).map(fromManual), 'Showing the selected list. To load the full list automatically, add an OpenAlex author ID or ORCID to _config.yml.');
    return;
  }
  if (cfg.from_year) filter += ',from_publication_date:' + cfg.from_year + '-01-01';
  statusEl.textContent = 'Loading publications…';
  fetchAll(filter).then(function (works) {
    finish(works.filter(function (w) { return !SKIP_TYPES[w.type]; }).map(fromOpenAlex));
  }).catch(function () {
    finish((cfg.selected || []).map(fromManual), 'The live list could not be loaded just now, so the selected publications are shown instead.');
  });
})();
