const fs = require('fs');
const path = require('path');

const users = ['ar', 'aruba', 'hn'];
// URL order from urls.js: posts, courses, specialties, products, events
const pages = ['/posts', '/courses', '/specialties', '/products', '/events'];

function extractLHR(file) {
  const html = fs.readFileSync(file, 'utf8');
  const prefix = 'window.__LIGHTHOUSE_JSON__ = ';
  const start = html.indexOf(prefix) + prefix.length;

  // Walk through chars properly to find end of JSON object
  let depth = 0;
  let inStr = false;
  let escape = false;
  let pos = start;
  while (pos < html.length) {
    const c = html[pos];
    if (escape) { escape = false; pos++; continue; }
    if (c === '\\' && inStr) { escape = true; pos++; continue; }
    if (c === '"' && !inStr) { inStr = true; pos++; continue; }
    if (c === '"' && inStr) { inStr = false; pos++; continue; }
    if (!inStr) {
      if (c === '{' || c === '[') depth++;
      else if (c === '}' || c === ']') { depth--; if (depth === 0) break; }
    }
    pos++;
  }
  return JSON.parse(html.substring(start, pos + 1));
}

const allResults = {};

for (const user of users) {
  allResults[user] = {};
  for (let i = 1; i <= 5; i++) {
    const file = path.join('C:/Performance tests/reports', user, 'report-' + i + '.html');
    try {
      const lhr = extractLHR(file);
      const a = lhr.audits;
      const page = pages[i - 1];
      allResults[user][page] = {
        ttfb: Math.round(a['server-response-time']?.numericValue),
        lcp:  Math.round(a['largest-contentful-paint']?.numericValue),
        fcp:  Math.round(a['first-contentful-paint']?.numericValue),
        tbt:  Math.round(a['total-blocking-time']?.numericValue),
        si:   Math.round(a['speed-index']?.numericValue),
        cls:  parseFloat(a['cumulative-layout-shift']?.numericValue || 0).toFixed(3),
        perf: Math.round((lhr.categories?.performance?.score || 0) * 100),
        finalUrl: lhr.finalDisplayedUrl,
        // failed requests
        failedRequests: (a['network-requests']?.details?.items || [])
          .filter(r => r.statusCode === -1 || (r.finished === false))
          .map(r => r.url),
        totalRequests: (a['network-requests']?.details?.items || []).length,
        totalTransferKB: Math.round(
          (a['network-requests']?.details?.items || []).reduce((s, r) => s + (r.transferSize || 0), 0) / 1024
        ),
      };
    } catch (e) {
      console.error('Error on', user, i, e.message.substring(0, 80));
    }
  }
}

for (const user of users) {
  console.log('\n=== USER_' + user.toUpperCase() + ' ===');
  console.log('Page           | TTFB   | FCP    | LCP     | TBT   | SI      | CLS   | Perf | Reqs | Transfer');
  console.log('---------------|--------|--------|---------|-------|---------|-------|------|------|----------');
  for (const page of pages) {
    const r = allResults[user][page];
    if (!r) { console.log(page + ' - no data'); continue; }
    console.log(
      page.padEnd(14) + ' | ' +
      (r.ttfb + 'ms').padEnd(7) + '| ' +
      (r.fcp  + 'ms').padEnd(7) + '| ' +
      (r.lcp  + 'ms').padEnd(8) + '| ' +
      (r.tbt  + 'ms').padEnd(6) + '| ' +
      (r.si   + 'ms').padEnd(8) + '| ' +
      r.cls.padEnd(6) + '| ' +
      (r.perf + '%').padEnd(5) + '| ' +
      String(r.totalRequests).padEnd(5) + '| ' +
      r.totalTransferKB + 'KB'
    );
  }
  for (const page of pages) {
    const r = allResults[user][page];
    if (!r) continue;
    if (r.failedRequests.length > 0) {
      console.log('  FAILED in ' + page + ': ' + r.failedRequests.length + ' requests');
      r.failedRequests.slice(0, 3).forEach(u => console.log('    - ' + u));
    }
  }
}
