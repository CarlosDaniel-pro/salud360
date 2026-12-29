// k6 run -e BASE=http://localhost:3000/api -e VUS=100 -e CORREO=... -e CLAVE=... carga.js
import http from 'k6/http';
import { check, sleep } from 'k6';
export const options = {
  scenarios: { flujo: { executor: 'constant-vus', vus: Number(__ENV.VUS), duration: __ENV.DURACION || '30s' } },
  thresholds: { http_req_failed: ['rate<0.01'], http_req_duration: ['p(95)<10000'] },
  summaryTrendStats: ['avg', 'med', 'p(95)', 'p(99)', 'max'],
};
export function setup() {
  const r = http.post(`${__ENV.BASE}/auth/login`, JSON.stringify({ correo: __ENV.CORREO, contrasena: __ENV.CLAVE }),
    { headers: { 'Content-Type': 'application/json' } });
  return { token: r.json('token') };
}
export default function ({ token } = {}) {
  const p = { headers: { Authorization: `Bearer ${token}` } };
  for (const ruta of ['/pacientes', '/citas']) {
    check(http.get(`${__ENV.BASE}${ruta}`, p), { 'responde 200': (r) => r.status === 200 });
  }
  sleep(0.2);
}
export function handleSummary(d) {
  const m = d.metrics, v = m.http_req_duration.values;
  const r = { version: __ENV.VERSION, usuarios: Number(__ENV.VUS), solicitudes: m.http_reqs.values.count,
    solicitudes_por_s: +m.http_reqs.values.rate.toFixed(1), errores_pct: +(m.http_req_failed.values.rate * 100).toFixed(2),
    promedio_ms: +v.avg.toFixed(2), p95_ms: +v['p(95)'].toFixed(2), p99_ms: +v['p(99)'].toFixed(2), max_ms: +v.max.toFixed(2) };
  return { stdout: JSON.stringify(r) + '\n' };
}
