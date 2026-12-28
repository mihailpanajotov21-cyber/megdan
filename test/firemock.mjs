// Местен заместител на Firebase за проверките: вход и колекция ranks. node test/firemock.mjs [порт]
import http from 'node:http';
export function mock(port) {
  const users = new Map(), docs = new Map(); let deny = false;
  const srv = http.createServer((q, r) => {
    let s = '';
    q.on('data', d => { s += d; });
    q.on('end', () => {
      const b = s ? JSON.parse(s) : {}, out = (j, c = 200) => { r.writeHead(c, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }); r.end(JSON.stringify(j)); }, u = q.url;
      if (q.method === 'OPTIONS') return out({});
      if (u.includes('signInWithPassword')) return users.get(b.email)?.p === b.password ? out({ idToken: 'T' + users.get(b.email).id, localId: users.get(b.email).id, expiresIn: '3600' }) : out({ error: { message: 'INVALID_LOGIN_CREDENTIALS' } }, 400);
      if (u.includes('signUp')) { users.set(b.email, { p: b.password, id: 'u' + (users.size + 1) }); return out({ idToken: 'Tu' + users.size, localId: 'u' + users.size, expiresIn: '3600' }); }
      if (u.includes('lookup')) return /^T/.test(b.idToken) ? out({ users: [{ localId: b.idToken.slice(1) }] }) : out({ error: { message: 'INVALID_ID_TOKEN' } }, 400);
      if (deny) return out({ error: { message: 'PERMISSION_DENIED' } }, 403);
      const id = u.match(/ranks\/(\w+)/)?.[1], min = +b.structuredQuery?.where?.fieldFilter.value.integerValue, m2 = +b.structuredAggregationQuery?.structuredQuery.where.fieldFilter.value.integerValue;
      const sq = b.structuredQuery || b.structuredAggregationQuery?.structuredQuery, ff = sq?.where?.fieldFilter, fp = ff?.field.fieldPath;
      if (fp?.startsWith('t_')) {
        const v = +ff.value.integerValue, L = [...docs].filter(([, d]) => d[fp] && (ff.op === 'LESS_THAN' ? +d[fp].integerValue < v : +d[fp].integerValue > v)).sort((a, c) => a[1][fp].integerValue - c[1][fp].integerValue);
        return u.endsWith(':runQuery') ? out(L.slice(0, sq.limit).map(([k, fields]) => ({ document: { name: 'x/ranks/' + k, fields } }))) : out([{ result: { aggregateFields: { n: { integerValue: String(L.length) } } } }]);
      }
      if (u.endsWith(':runQuery')) return out([...docs].filter(([, d]) => +d.r?.integerValue > min).sort((a, c) => c[1].r.integerValue - a[1].r.integerValue).slice(0, b.structuredQuery.limit).map(([k, fields]) => ({ document: { name: 'x/ranks/' + k, fields } })));
      if (u.endsWith(':runAggregationQuery')) return out([{ result: { aggregateFields: { n: { integerValue: String([...docs.values()].filter(d => +d.r?.integerValue > m2).length) } } } }]);
      if (q.method === 'PATCH') { const m = new URL(u, 'http://x').searchParams.getAll('updateMask.fieldPaths'), old = docs.get(id) || {}; docs.set(id, m.length ? { ...old, ...Object.fromEntries(m.map(k => [k, b.fields[k]])) } : b.fields); return out({}); }
      return docs.has(id) ? out({ fields: docs.get(id) }) : out({ error: { message: 'NOT_FOUND' } }, 404);
    });
  }).listen(port);
  return { srv, docs, users, deny: v => { deny = v; } };
}
if (process.argv[1]?.endsWith('firemock.mjs')) mock(+(process.argv[2] || 8130));
