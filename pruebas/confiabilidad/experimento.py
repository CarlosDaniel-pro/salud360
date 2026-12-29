"""Inyecta fallos y sondea cada 100 ms las dos versiones a la vez.
Un supervisor reinicia Node 1 s después de cada caída.
Uso en laboratorio Linux: python3 experimento.py salida.json"""
import json, subprocess, sys, threading, time, urllib.request, urllib.error

VERSIONES = {'antes': (3101, 'carga_antes', None), 'despues': (3102, 'carga_despues', None)}
DURACION = 540
PLAN = [(45, 'F1 corte de conexiones de la BD'), (105, 'F2 caída del proceso Node'), (165, 'F3 BD detenida 10 s'),
        (240, 'F1 corte de conexiones de la BD'), (300, 'F2 caída del proceso Node'), (355, 'F3 BD detenida 10 s'),
        (430, 'F1 corte de conexiones de la BD'), (485, 'F2 caída del proceso Node')]
sh = lambda c: subprocess.run(c, shell=True, capture_output=True, text=True).stdout.strip()

def token(puerto):
    datos = json.dumps({'correo': 'admin@prueba.local', 'contrasena': 'Pruebas-Salud360'}).encode()
    r = urllib.request.Request(f'http://127.0.0.1:{puerto}/api/auth/login', datos, {'content-type': 'application/json'})
    return json.load(urllib.request.urlopen(r, timeout=5))['token']

inicio = None
muestras = {v: [] for v in VERSIONES}
def sondear(v, puerto, t):
    n = 0
    while True:
        objetivo = inicio + n * 0.1
        n += 1
        if objetivo > inicio + DURACION: return
        falta = objetivo - time.time()
        if falta < -0.1: continue
        if falta > 0: time.sleep(falta)
        marca = time.time() - inicio
        try:
            r = urllib.request.Request(f'http://127.0.0.1:{puerto}/api/especialidades', headers={'authorization': f'Bearer {t}'})
            ok = urllib.request.urlopen(r, timeout=1).status == 200
        except Exception:
            ok = False
        muestras[v].append((round(marca, 3), ok))

tokens = {v: token(p) for v, (p, _, _) in VERSIONES.items()}
inicio = time.time()
hilos = [threading.Thread(target=sondear, args=(v, p, tokens[v])) for v, (p, _, _) in VERSIONES.items()]
[h.start() for h in hilos]
aplicados = []
for momento, tipo in PLAN:
    time.sleep(max(0, inicio + momento - time.time()))
    aplicados.append((round(time.time() - inicio, 2), tipo))
    print(aplicados[-1], flush=True)
    if tipo.startswith('F1'):
        sh("""su postgres -c "psql -c \\"select pg_terminate_backend(pid) from pg_stat_activity where datname like 'carga_%'\\"" """)
    elif tipo.startswith('F2'):
        for puerto, _, _ in VERSIONES.values():
            sh(f"kill -9 $(lsof -ti tcp:{puerto} -sTCP:LISTEN)")
    else:
        sh('pg_ctlcluster 16 main stop -m immediate'); time.sleep(10); sh('pg_ctlcluster 16 main start')
[h.join() for h in hilos]

def analizar(ms):
    cortes, abierto = [], None
    for t, ok in ms:
        if not ok and abierto is None: abierto = t
        if ok and abierto is not None: cortes.append([abierto, t]); abierto = None
    if abierto is not None: cortes.append([abierto, DURACION])
    unidos = []
    for c in cortes:                         # menos de 2 s entre cortes = mismo fallo
        if unidos and c[0] - unidos[-1][1] < 2: unidos[-1][1] = c[1]
        else: unidos.append(c)
    caido = sum(b - a for a, b in unidos); n = len(unidos)
    r = {'fallos': n, 'caido_s': round(caido, 2), 'operativo_s': round(DURACION - caido, 2), 'cortes': unidos,
         'muestras': len(ms), 'disponibilidad_pct': round(100 * (DURACION - caido) / DURACION, 3)}
    if n: r.update(MTTF_s=round((DURACION - caido) / n, 2), MTTR_s=round(caido / n, 2), MTBF_s=round(DURACION / n, 2))
    return r
json.dump({'duracion_s': DURACION, 'fallos_inyectados': aplicados, 'versiones': {v: analizar(m) for v, m in muestras.items()}},
          open(sys.argv[1], 'w'), ensure_ascii=False, indent=1)
print('LISTO')
