// Source of the "Sync job boards" bookmarklet. You click it while on Prosple or JobStreet (or a LinkedIn/Indeed
// results page). It runs in your own browser, so it can read pages those sites block from our server.
// - Prosple: fetches every internship category page in the background and reads the job data embedded in each page.
// - JobStreet: fetches the internship search pages in the background; if that returns nothing, reads the open page.
// - LinkedIn / Indeed / other: reads the job cards on the open page.
// Then it sends everything to /api/import and shows the result in a small panel.

export const PROSPLE_PAGES = [
  "/software-engineering-internships-philippines",
  "/data-science-internships-philippines",
  "/it-internships-philippines",
  "/entry-level-artificial-intelligence-jobs-philippines",
  "/internships-in-manila-philippines",
  "/entry-level-remote-jobs",
];
export const JOBSTREET_PAGES = [
  "/virtual-assistant-jobs",
  "/remote-virtual-assistant-jobs",
  "/work-from-home-virtual-assistant-jobs",
  "/executive-assistant-work-from-home-jobs",
  "/software-developer-internship-jobs",
  "/ai-intern-jobs",
  "/machine-learning-intern-jobs",
  "/it-internship-jobs",
  "/data-intern-jobs",
  "/remote-internship-jobs",
];

// OnlineJobs.ph is the main board for Filipino VAs; employer names are hidden, pay is free text.
export const ONLINEJOBS_SEARCHES = [
  "virtual assistant", "executive assistant", "admin assistant", "social media", "customer service",
  "data entry", "gohighlevel", "automation", "bookkeeping", "lead generation",
];

export const EXTRACTOR = String.raw`
function radarText(el) { return el ? el.innerText.replace(/\s*\n+\s*/g, ' | ').trim() : ''; }
function radarCardsFromDom(doc, host) {
  var out = [], seen = {};
  function add(url, text, extra) {
    if (!url || seen[url]) return; seen[url] = 1;
    var c = { url: url.split('#')[0], text: (text || '').slice(0, 1500) };
    for (var k in extra) if (extra[k]) c[k] = extra[k];
    out.push(c);
  }
  var abs = function (h) { try { return new URL(h, location.origin).href; } catch (e) { return ''; } };
  if (/jobstreet\.com/.test(host)) {
    doc.querySelectorAll('article').forEach(function (art) {
      var a = art.querySelector('a[data-automation="jobTitle"]'); if (!a) return;
      var co = art.querySelector('[data-automation="jobCompany"]');
      var loc = [].map.call(art.querySelectorAll('[data-automation="jobLocation"]'), function (e) { return e.textContent; }).join(', ');
      add(abs(a.getAttribute('href')).split('?')[0], (art.innerText || art.textContent || '').replace(/\s*\n+\s*/g, ' | '), { title: a.textContent.trim(), company: co && co.textContent.trim(), location: loc });
    });
  } else if (/linkedin\.com/.test(host)) {
    doc.querySelectorAll('.base-card, .job-card-container, li[data-occludable-job-id]').forEach(function (card) {
      var a = card.querySelector('a.base-card__full-link, a.job-card-list__title, a.job-card-container__link, a[href*="/jobs/view/"]'); if (!a) return;
      var t = card.querySelector('.base-search-card__title, .job-card-list__title, strong');
      var co = card.querySelector('.base-search-card__subtitle, .artdeco-entity-lockup__subtitle, .job-card-container__primary-description');
      var loc = card.querySelector('.job-search-card__location, .job-card-container__metadata-item, .artdeco-entity-lockup__caption');
      add(abs(a.getAttribute('href')).split('?')[0], radarText(card), { title: t && t.innerText.trim(), company: co && co.innerText.trim(), location: loc && loc.innerText.trim() });
    });
  } else if (/indeed\./.test(host)) {
    doc.querySelectorAll('.job_seen_beacon, [data-testid="slider_item"]').forEach(function (card) {
      var a = card.querySelector('h2 a, a.jcs-JobTitle'); if (!a) return;
      var co = card.querySelector('[data-testid="company-name"]');
      var loc = card.querySelector('[data-testid="text-location"]');
      add(abs(a.getAttribute('href')), radarText(card), { title: a.innerText.trim(), company: co && co.innerText.trim(), location: loc && loc.innerText.trim() });
    });
  } else if (/prosple\.com/.test(host)) {
    doc.querySelectorAll('li').forEach(function (li) {
      var a = li.querySelector('a[href*="/jobs-internships/"]');
      if (a) add(abs(a.getAttribute('href')).split('?')[0], radarText(li), { title: a.innerText.trim(), company: (li.innerText.split(String.fromCharCode(10))[0] || '').trim() });
    });
  }
  return out;
}
function radarProspleFromHtml(html) {
  var m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/); if (!m) return [];
  var refs = {};
  (function walk(o, d) {
    if (d > 40 || o == null) return;
    if (typeof o === 'string') { if (o.length > 200 && o.trim().charAt(0) === '{' && o.indexOf('detailPageURL') > -1) { try { walk(JSON.parse(o), d + 1); } catch (e) {} } return; }
    if (typeof o !== 'object') return;
    if (!Array.isArray(o)) for (var k in o) if (/^[A-Z][A-Za-z]+:\d+$/.test(k)) refs[k] = o[k];
    for (var k2 in o) walk(o[k2], d + 1);
  })(JSON.parse(m[1]), 0);
  var deref = function (x) { return x && x.__ref ? refs[x.__ref] : x; };
  var out = [];
  Object.keys(refs).forEach(function (k) {
    var o = refs[k];
    if (!o || o.__typename !== 'Opportunity' || !o.detailPageURL || o.expired) return;
    var emp = deref(o.parentEmployer) || {};
    var geo = (o.geoAddresses || []).map(function (g) { return g.label || [g.locality, g.region, g.country].filter(Boolean).join(', '); }).join('; ');
    var s = o.salary || {}; var cur = deref(s.currency) || deref(o.salaryCurrency) || {};
    var curLabel = cur.label || cur.code || 'PHP';
    var pay = s.value ? curLabel + ' ' + s.value + (s.rate ? ' / ' + s.rate : '') : (o.minSalary ? curLabel + ' ' + o.minSalary + (o.maxSalary && o.maxSalary !== o.minSalary ? '-' + o.maxSalary : '') : (o.salaryDescription || ''));
    var start = o.startDate && o.startDate.category ? (deref(o.startDate.category) || {}).label : (typeof o.startDate === 'string' ? o.startDate : '');
    var fields = (o.studyFields || []).map(function (f) { return [f.label].concat((f.children || []).map(function (c) { return c.label; })).join(', '); }).join('; ');
    var countries = (o.remoteCountries || []).map(function (c) { var r = deref(c) || {}; return r.label || r.name || ''; }).filter(Boolean);
    out.push({
      url: location.origin + o.detailPageURL, text: o.title, structured: true, title: o.title,
      company: emp.advertiserName || emp.title || '', location: geo || (o.workMode === 'REMOTE' ? 'Remote' : ''),
      remote: o.workMode === 'REMOTE', hybrid: o.workMode === 'HYBRID', deadline: o.applicationsCloseDate || undefined,
      salary: pay || undefined, start: start || undefined, applyUrl: o.applyByUrl || undefined,
      description: [(o.overview && o.overview.summary) || '', fields ? 'Study fields: ' + fields : ''].join(' '),
      remoteCountries: countries
    });
  });
  return out;
}
function radarOnlineJobsFromDoc(doc) {
  var out = [];
  doc.querySelectorAll('.jobpost-cat-box').forEach(function (box) {
    var a = box.querySelector('a[href*="/jobseekers/job/"]'); var h = box.querySelector('h4'); if (!a || !h) return;
    var badge = h.querySelector('.badge'); var emp = badge ? badge.textContent.trim() : '';
    var title = h.textContent.replace(emp, '').replace(/\s+/g, ' ').trim();
    var p = box.querySelector('p[data-temp-2]'); var posted = p ? p.getAttribute('data-temp-2') : '';
    var rate = box.querySelector('dd'); var desc = box.querySelector('.desc');
    var tags = [].map.call(box.querySelectorAll('.job-tag .badge'), function (t) { return t.textContent.trim(); });
    var onsite = /hybrid|on-?site|office/i.test(title);
    out.push({
      url: new URL(a.getAttribute('href'), location.origin).href.split('?')[0], text: title, structured: true, title: title,
      company: 'Employer on OnlineJobs.ph', location: onsite ? title : 'Remote (Philippines)', remote: !onsite,
      salary: rate ? rate.textContent.trim() : undefined, employment: emp === 'Any' ? '' : emp,
      postedAt: posted ? new Date(posted.replace(' ', 'T') + 'Z').toISOString() : undefined,
      description: desc ? desc.textContent.replace(/See More/g, '').replace(/\s+/g, ' ').trim() : '', tags: tags,
      remoteCountries: ['Philippines']
    });
  });
  return out;
}
async function radarSweep(panel) {
  var host = location.hostname, all = [], seen = {};
  function keep(list) { list.forEach(function (c) { if (!seen[c.url]) { seen[c.url] = 1; all.push(c); } }); }
  async function getHtml(path) { var r = await fetch(path, { credentials: 'include' }); return r.ok ? r.text() : ''; }
  if (/prosple\.com/.test(host)) {
    var pages = __PROSPLE__; var done = 0;
    for (var i = 0; i < pages.length; i++) {
      for (var start = 0; start < 200; start += 20) {
        panel('Scanning Prosple… ' + (++done) + ' pages, ' + all.length + ' listings');
        var before = all.length;
        try { keep(radarProspleFromHtml(await getHtml(pages[i] + (start ? '?start=' + start : '')))); } catch (e) {}
        if (all.length === before) break;
      }
    }
    if (!all.length) keep(radarCardsFromDom(document, host));
  } else if (/onlinejobs\.ph/.test(host)) {
    var kws = __ONLINEJOBS__; var c = 0;
    for (var q = 0; q < kws.length; q++) {
      for (var off = 0; off < 180; off += 30) {
        panel('Scanning OnlineJobs.ph… ' + (++c) + ' pages, ' + all.length + ' listings');
        var bb = all.length;
        try { keep(radarOnlineJobsFromDoc(new DOMParser().parseFromString(await getHtml('/jobseekers/jobsearch' + (off ? '/' + off : '') + '?jobkeyword=' + encodeURIComponent(kws[q])), 'text/html'))); } catch (e) {}
        if (all.length === bb) break;
      }
    }
    if (!all.length) keep(radarOnlineJobsFromDoc(document));
  } else if (/jobstreet\.com/.test(host)) {
    var jpages = __JOBSTREET__; var n = 0;
    for (var j = 0; j < jpages.length; j++) {
      for (var p = 1; p <= 3; p++) {
        panel('Scanning JobStreet… ' + (++n) + ' pages, ' + all.length + ' listings');
        var b = all.length;
        try { keep(radarCardsFromDom(new DOMParser().parseFromString(await getHtml(jpages[j] + '?page=' + p), 'text/html'), host)); } catch (e) {}
        if (all.length === b) break;
      }
    }
    if (!all.length) keep(radarCardsFromDom(document, host));
  } else {
    keep(radarCardsFromDom(document, host));
  }
  return all;
}`;

export function bookmarkletHref(origin: string) {
  const body = `${EXTRACTOR.replace("__PROSPLE__", JSON.stringify(PROSPLE_PAGES)).replace("__JOBSTREET__", JSON.stringify(JOBSTREET_PAGES)).replace("__ONLINEJOBS__", JSON.stringify(ONLINEJOBS_SEARCHES))}
(async function () {
  var box = document.getElementById('radar-sync') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'radar-sync' }));
  box.style.cssText = 'position:fixed;z-index:2147483647;right:16px;bottom:16px;max-width:320px;padding:14px 16px;border-radius:18px;background:rgba(28,28,30,.92);color:#fff;font:600 14px/1.4 -apple-system,system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.3);backdrop-filter:blur(12px)';
  function panel(t) { box.textContent = 'Internship Radar · ' + t; }
  panel('Starting…');
  var cards = await radarSweep(panel);
  if (!cards.length) { panel('No job listings found here. Open Prosple or JobStreet and click again.'); return; }
  panel('Sending ' + cards.length + ' listings…');
  try {
    var r = await fetch(${JSON.stringify(origin + "/api/import")}, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cards: cards }) });
    var d = await r.json();
    panel(d.error ? d.error : 'Done: ' + d.added + ' new matches added from ' + d.received + ' listings (' + d.filteredOut + ' filtered out).');
  } catch (e) { panel('Could not reach the Radar site (' + e.message + ')'); }
  setTimeout(function () { box.remove(); }, 12000);
})();`;
  return "javascript:" + encodeURIComponent(body.replace(/\n\s*/g, " "));
}
