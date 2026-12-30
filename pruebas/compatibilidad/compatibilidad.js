// Recorre la web y la app en dos navegadores, en tamaño de escritorio y de teléfono, contra la API real.
// Requiere Playwright, la API en el puerto 3000 con la base de PRUEBAS recién creada,
// la web en http://localhost:4200 y la app en http://localhost:8100.
// NAVEGADORES='{"Chrome":"/ruta/chrome","Edge":"/ruta/msedge"}' SALIDA=carpeta node compatibilidad.js
// CDN=carpeta usa copias locales de Bootstrap y los iconos si el equipo no tiene Internet.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { codigo, pasoActual } = require('../../backend/seguridad/mfa');

const NAVEGADORES = JSON.parse(process.env.NAVEGADORES);
const SALIDA = process.env.SALIDA || '.';
const WEB = 'http://localhost:4200';
const APP = 'http://localhost:8100';
const CLAVE = 'Pruebas-Salud360';
const TAMANOS = { escritorio: { width: 1366, height: 768 }, movil: { width: 390, height: 844 } };
const secretos = {};
const usados = {};
const resultados = [];

// Un código sirve una sola vez: si ya se usó, espera el siguiente.
async function siguienteCodigo(correo) {
    while (pasoActual() <= (usados[correo] || 0)) await new Promise((r) => setTimeout(r, 500));
    usados[correo] = pasoActual();
    return codigo(secretos[correo], usados[correo]);
}
async function usarCdnLocal(contexto) {
    if (!process.env.CDN) return;
    const paquetes = [[/bootstrap@[\d.]+\/(.*)/, 'bootstrap'], [/bootstrap-icons@[\d.]+\/(.*?)(\?.*)?$/, 'bootstrap-icons'],
        [/font-awesome\/[\d.]+\/(.*)/, '@fortawesome/fontawesome-free'], [/animate\.css\/[\d.]+\/(.*)/, 'animate.css']];
    await contexto.route(/^https:/, (ruta) => {
        for (const [patron, paquete] of paquetes) {
            const m = patron.exec(ruta.request().url());
            const archivo = m && path.join(process.env.CDN, 'node_modules', paquete, m[1]);
            if (archivo && fs.existsSync(archivo)) return ruta.fulfill({ path: archivo });
        }
        return ruta.abort();
    });
}
// Ancho que queda fuera de la pantalla, aunque la página oculte la barra de desplazamiento.
const desborde = (p) => p.evaluate(() => Math.max(...[document.documentElement, ...document.querySelectorAll('app-layout > div, app-layout .overflow-auto')]
    .map((e) => e.scrollWidth - e.clientWidth)));

async function entrarWeb(p, correo) {
    await p.goto(`${WEB}/login`);
    await p.fill('input[type=email]', correo);
    await p.fill('input[type=password]', CLAVE);
    await p.click('button[type=submit]');
    await p.waitForURL(/inicio|agenda/);
}
// Responde el cuadro de la web. La primera vez, también registra la aplicación de códigos.
async function responderWeb(p, correo, foto) {
    await p.waitForSelector('.swal2-popup .swal2-input:visible');
    if (!secretos[correo]) {
        if (foto) await foto('mfa_activar');
        await p.fill('.swal2-input', CLAVE);
        await p.click('.swal2-confirm');
        secretos[correo] = await p.locator('.swal2-popup code').innerText();
    }
    if (foto) await foto('mfa_codigo');
    await p.fill('.swal2-input', await siguienteCodigo(correo));
    await p.click('.swal2-confirm');
}

const CASOS = {
    'Administrador: crear especialidad con MFA': async(p, foto, sufijo) => {
        await entrarWeb(p, 'admin@prueba.local');
        await p.goto(`${WEB}/admin/especialidades`);
        await p.click('button[data-bs-target="#modalFormEspecialidad"], button:has-text("Agregar")');
        await p.waitForSelector('.modal.show');
        await p.waitForTimeout(400);
        await p.fill('.modal.show input[type=text]', `Prueba ${sufijo}`);
        await p.fill('.modal.show textarea', 'Compatibilidad');
        await p.click('.modal.show button[type=submit]');
        await responderWeb(p, 'admin@prueba.local', foto);
        await p.getByText(`Prueba ${sufijo}`).first().waitFor();
    },
    'Administrador: reporte de indicadores': async(p, foto) => {
        await entrarWeb(p, 'admin@prueba.local');
        await p.goto(`${WEB}/admin/reportes`);
        await p.getByText('Tasa de atención').waitFor();
        await foto('reporte');
        const [archivo] = await Promise.all([p.waitForEvent('download'), p.click('text=Descargar CSV')]);
        if (!/^indicadores_.*\.csv$/.test(archivo.suggestedFilename())) throw new Error('CSV sin nombre');
    },
    'Recepción: agenda de citas': async(p, foto) => {
        await entrarWeb(p, 'recepcion@prueba.local');
        await p.getByText('Paciente', { exact: false }).first().waitFor();
        await foto('agenda');
    },
    'Médico: avisos de citas': async(p, foto) => {
        await entrarWeb(p, 'medico1@prueba.local');
        await p.click('app-notificaciones button');
        await p.getByText('Avisos de citas').waitFor();
        await foto('avisos');
    },
    'App: recepción cancela una cita con MFA': async(p, foto, sufijo, preparar) => {
        const correo = 'recepcion@prueba.local';
        await preparar();
        await p.goto(`${APP}/login`);
        await p.fill('#correoElectronico', correo);
        await p.fill('#password', CLAVE);
        await p.click('.boton-login-normal');
        await p.waitForURL(/citas/);
        await p.locator('.acciones-cita .peligro').first().click();
        await p.locator('ion-alert button', { hasText: 'Cancelar cita' }).click();
        await p.waitForSelector('app-verificacion-mfa input');
        if (!secretos[correo]) {
            await foto('app_mfa_activar');
            await p.fill('#mfa-contrasena', CLAVE);
            await p.click('.guardar');
            secretos[correo] = await p.locator('app-verificacion-mfa code').innerText();
        }
        await foto('app_mfa_codigo');
        await p.fill('#mfa-codigo', await siguienteCodigo(correo));
        await p.click('app-verificacion-mfa .guardar');
        await p.getByText('La cita se canceló').waitFor();
        await foto('app_cancelada');
    }
};

async function correr(nombre, ejecutable) {
    const navegador = await chromium.launch({ executablePath: ejecutable, args: ['--no-sandbox'] });
    for (const [tamano, viewport] of Object.entries(TAMANOS)) {
        const contexto = await navegador.newContext({ viewport, deviceScaleFactor: 2, isMobile: tamano === 'movil',
            hasTouch: tamano === 'movil', locale: 'es-EC', timezoneId: 'America/Guayaquil' });
        await usarCdnLocal(contexto);
        for (const [caso, accion] of Object.entries(CASOS)) {
            const p = await contexto.newPage();
            p.setDefaultTimeout(8000);
            const errores = [];
            p.on('pageerror', (e) => errores.push(e.message));
            const anchos = [];
            const foto = async(n) => {
                await p.waitForTimeout(500);
                anchos.push(await desborde(p));
                await p.screenshot({ path: path.join(SALIDA, `${nombre.toLowerCase()}_${tamano}_${n}.png`) });
            };
            let detalle = '';
            try {
                await accion(p, foto, `${nombre} ${tamano}`, prepararCita);
            } catch (e) {
                detalle = e.message.split('\n')[0];
                await foto('error').catch(() => {});
            }
            if (errores.length) detalle += ` errores: ${errores.join(' | ')}`;
            if (Math.max(0, ...anchos) > 1) detalle += ` la página se desborda ${Math.max(...anchos)} px`;
            resultados.push([nombre, navegador.version(), `${tamano} ${viewport.width}x${viewport.height}`, caso, detalle ? 'FALLA' : 'CUMPLE', detalle.trim()]);
            console.log(resultados.at(-1).join('|'));
            await p.evaluate(() => localStorage.clear()).catch(() => {});
            await p.close();
        }
        await contexto.close();
    }
    await navegador.close();
}

// Una cita futura por recorrido, para que la app tenga algo que cancelar.
const pool = require('../../backend/db');
let semana = 40;
async function prepararCita() {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + ((8 - d.getUTCDay()) % 7 || 7) + 7 * semana++);
    await pool.query(`INSERT INTO cita_medica (id_paciente, id_medico, id_especialidad, fecha, hora_inicio, hora_fin, motivo)
        VALUES (1, 1, 1, $1, '08:00', '08:30', 'Compatibilidad')`, [d.toISOString().slice(0, 10)]);
}

(async() => {
    if (!/prueba/i.test(process.env.DB_NAME || '')) throw new Error('DB_NAME debe contener "prueba": los datos cambian.');
    for (const [nombre, ejecutable] of Object.entries(NAVEGADORES)) await correr(nombre, ejecutable);
    fs.writeFileSync(path.join(SALIDA, 'compatibilidad.csv'),
        ['navegador|versión|tamaño|recorrido|resultado|detalle', ...resultados.map((r) => r.join('|'))].join('\n') + '\n');
    await pool.end();
})();
