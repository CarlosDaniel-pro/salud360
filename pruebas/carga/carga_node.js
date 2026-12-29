// Mismo flujo que carga.js, para equipos sin k6. Cada usuario consulta pacientes y citas y espera 200 ms.
// BASE=http://localhost:3000/api VUS=100 CORREO=... CLAVE=... VERSION=... node carga_node.js
const http = require('node:http');
const { BASE, CORREO, CLAVE, VERSION = '', VUS = '50', DURACION_S = '30' } = process.env;
const agente = new http.Agent({ keepAlive: true, maxSockets: Infinity });

function pedir(metodo, ruta, { token, cuerpo } = {}) {
    return new Promise((resolver) => {
        const inicio = process.hrtime.bigint();
        const fin = (estado, texto) => resolver({ estado, texto, ms: Number(process.hrtime.bigint() - inicio) / 1e6 });
        const p = http.request(BASE + ruta, {
            method: metodo, agent: agente, timeout: 10000,
            headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }
        }, (r) => {
            let texto = '';
            r.on('data', (d) => { texto += d; });
            r.on('end', () => fin(r.statusCode, texto));
        });
        p.on('timeout', () => p.destroy());
        p.on('error', () => fin(0, ''));
        p.end(cuerpo ? JSON.stringify(cuerpo) : undefined);
    });
}

(async() => {
    const { texto } = await pedir('POST', '/auth/login', { cuerpo: { correo: CORREO, contrasena: CLAVE } });
    const { token } = JSON.parse(texto);
    const tiempos = [];
    let errores = 0;
    const inicio = Date.now();
    const limite = inicio + Number(DURACION_S) * 1000;
    await Promise.all(Array.from({ length: Number(VUS) }, async() => {
        while (Date.now() < limite) {
            for (const ruta of ['/pacientes', '/citas']) {
                const r = await pedir('GET', ruta, { token });
                tiempos.push(r.ms);
                if (r.estado !== 200) errores++;
            }
            await new Promise((r) => setTimeout(r, 200));
        }
    }));
    tiempos.sort((a, b) => a - b);
    const p = (q) => +tiempos[Math.min(tiempos.length - 1, Math.ceil(tiempos.length * q) - 1)].toFixed(2);
    console.log(JSON.stringify({
        version: VERSION, usuarios: Number(VUS), solicitudes: tiempos.length,
        solicitudes_por_s: +(tiempos.length / ((Date.now() - inicio) / 1000)).toFixed(1),
        errores_pct: +(100 * errores / tiempos.length).toFixed(2), p95_ms: p(0.95), p99_ms: p(0.99), max_ms: p(1)
    }));
    process.exit(0);
})();
