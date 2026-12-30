------------------------------ MODULE Salud360 ------------------------------
(***************************************************************************)
(* Citas, historiales y permisos de Salud360 (RF_02, RF_06, RF_09, RF_10). *)
(* Cada accion equivale a una operacion de la API. Un dia tiene Turnos     *)
(* horas y el reloj avanza. Las constantes logicas activan o quitan una    *)
(* regla, para comprobar que el modelo detecta su ausencia.                *)
(***************************************************************************)
EXTENDS Integers, FiniteSets

CONSTANTS
    Medicos, Pacientes, Recepcion, Admin,   \* usuarios y pacientes
    Citas, Historiales,                     \* identificadores disponibles
    Turnos,                                 \* cantidad de horas del dia
    RevisaHora,         \* TRUE: no se agenda en una hora que ya paso
    RevisaCitaHistorial,\* TRUE: el historial solo cierra una cita propia
    PermiteBorrado,     \* TRUE: el paciente puede exigir el borrado (RFC-02)
    Nadie               \* valor vacio

VARIABLES citas, historiales, activo, reloj, creados

vars == <<citas, historiales, activo, reloj, creados>>
Usuarios == Medicos \cup Recepcion \cup Admin
Horas == 1..Turnos

SinCita == [estado |-> "Libre", medico |-> Nadie, paciente |-> Nadie,
            hora |-> 0, creada |-> 0, cerro |-> Nadie]
SinHistorial == [estado |-> "NoExiste", autor |-> Nadie, paciente |-> Nadie,
                 cambio |-> Nadie]

TipoCorrecto ==
    /\ citas \in [Citas -> [estado: {"Libre", "Agendada", "Finalizada", "Cancelada"},
                            medico: Medicos \cup {Nadie}, paciente: Pacientes \cup {Nadie},
                            hora: 0..Turnos, creada: 0..Turnos + 1,
                            cerro: Usuarios \cup {Nadie}]]
    /\ historiales \in [Historiales -> [estado: {"NoExiste", "Visible", "Oculto"},
                            autor: Medicos \cup {Nadie}, paciente: Pacientes \cup {Nadie},
                            cambio: Usuarios \cup {Nadie}]]
    /\ activo \in [Medicos -> BOOLEAN]
    /\ reloj \in 1..Turnos + 1
    /\ creados \subseteq Historiales

Init ==
    /\ citas = [c \in Citas |-> SinCita]
    /\ historiales = [h \in Historiales |-> SinHistorial]
    /\ activo = [m \in Medicos |-> TRUE]
    /\ reloj = 1
    /\ creados = {}

-----------------------------------------------------------------------------
Ocupa(c, m, p, t) == /\ citas[c].estado = "Agendada" /\ citas[c].hora = t
                     /\ (citas[c].medico = m \/ citas[c].paciente = p)

HoraValida(t) == RevisaHora => t >= reloj

\* RF_06. Permiso: medico o recepcion.
Agendar(u, c, m, p, t) ==
    /\ u \in Medicos \cup Recepcion
    /\ u \in Medicos => activo[u]
    /\ citas[c].estado = "Libre"
    /\ activo[m]
    /\ HoraValida(t)
    /\ ~\E o \in Citas : Ocupa(o, m, p, t)
    /\ citas' = [citas EXCEPT ![c] = [estado |-> "Agendada", medico |-> m, paciente |-> p,
                                      hora |-> t, creada |-> reloj, cerro |-> Nadie]]
    /\ UNCHANGED <<historiales, activo, reloj, creados>>

\* RF_09. Solo recepcion.
Reprogramar(u, c, t) ==
    /\ u \in Recepcion
    /\ citas[c].estado = "Agendada" /\ citas[c].hora # t
    /\ HoraValida(t)
    /\ ~\E o \in Citas \ {c} : Ocupa(o, citas[c].medico, citas[c].paciente, t)
    /\ citas' = [citas EXCEPT ![c].hora = t, ![c].creada = reloj]
    /\ UNCHANGED <<historiales, activo, reloj, creados>>

\* RF_09. Solo el medico de la cita.
Atender(u, c) ==
    /\ u \in Medicos /\ activo[u]
    /\ citas[c].estado = "Agendada" /\ citas[c].medico = u
    /\ citas' = [citas EXCEPT ![c].estado = "Finalizada", ![c].cerro = u]
    /\ UNCHANGED <<historiales, activo, reloj, creados>>

\* RF_09. Recepcion, o el medico de la cita.
Cancelar(u, c) ==
    /\ \/ u \in Recepcion
       \/ u \in Medicos /\ activo[u] /\ citas[c].medico = u
    /\ citas[c].estado = "Agendada"
    /\ citas' = [citas EXCEPT ![c].estado = "Cancelada", ![c].cerro = u]
    /\ UNCHANGED <<historiales, activo, reloj, creados>>

-----------------------------------------------------------------------------
\* RF_10. El medico registra un historial a su nombre.
CrearHistorial(u, h, p) ==
    /\ u \in Medicos /\ activo[u]
    /\ historiales[h].estado = "NoExiste" /\ h \notin creados
    /\ historiales' = [historiales EXCEPT ![h] =
           [estado |-> "Visible", autor |-> u, paciente |-> p, cambio |-> u]]
    /\ creados' = creados \cup {h}

HistorialSinCita(u, h, p) ==
    CrearHistorial(u, h, p) /\ UNCHANGED <<citas, activo, reloj>>

\* El historial creado desde una cita tambien la finaliza.
HistorialConCita(u, h, p, c) ==
    /\ CrearHistorial(u, h, p)
    /\ citas[c].estado = "Agendada"
    /\ RevisaCitaHistorial => citas[c].medico = u /\ citas[c].paciente = p
    /\ citas' = [citas EXCEPT ![c].estado = "Finalizada", ![c].cerro = u]
    /\ UNCHANGED <<activo, reloj>>

\* Editar conserva el estado y deja constancia de quien hizo el cambio.
EditarHistorial(u, h) ==
    /\ u \in Medicos /\ activo[u]
    /\ historiales[h].estado = "Visible" /\ historiales[h].autor = u
    /\ historiales' = [historiales EXCEPT ![h].cambio = u]
    /\ UNCHANGED <<citas, activo, reloj, creados>>

OcultarHistorial(u, h) ==
    /\ u \in Medicos /\ activo[u]
    /\ historiales[h].estado = "Visible" /\ historiales[h].autor = u
    /\ historiales' = [historiales EXCEPT ![h].estado = "Oculto", ![h].cambio = u]
    /\ UNCHANGED <<citas, activo, reloj, creados>>

\* Requisito nuevo de la RFC-02: borrado definitivo a pedido del paciente.
BorrarDefinitivo(h) ==
    /\ PermiteBorrado
    /\ historiales[h].estado \in {"Visible", "Oculto"}
    /\ historiales' = [historiales EXCEPT ![h] = SinHistorial]
    /\ UNCHANGED <<citas, activo, reloj, creados>>

-----------------------------------------------------------------------------
\* RF_07. Solo el administrador, y solo sin citas pendientes.
DarDeBaja(u, m) ==
    /\ u \in Admin /\ activo[m]
    /\ ~\E c \in Citas : citas[c].estado = "Agendada" /\ citas[c].medico = m
    /\ activo' = [activo EXCEPT ![m] = FALSE]
    /\ UNCHANGED <<citas, historiales, reloj, creados>>

PasaElTiempo ==
    /\ reloj <= Turnos /\ reloj' = reloj + 1
    /\ UNCHANGED <<citas, historiales, activo, creados>>

Next ==
    \/ PasaElTiempo
    \/ \E u \in Usuarios :
        \/ \E c \in Citas :
            \/ \E m \in Medicos, p \in Pacientes, t \in Horas : Agendar(u, c, m, p, t)
            \/ \E t \in Horas : Reprogramar(u, c, t)
            \/ Atender(u, c)
            \/ Cancelar(u, c)
        \/ \E h \in Historiales :
            \/ \E p \in Pacientes : HistorialSinCita(u, h, p)
            \/ \E p \in Pacientes, c \in Citas : HistorialConCita(u, h, p, c)
            \/ EditarHistorial(u, h)
            \/ OcultarHistorial(u, h)
        \/ \E m \in Medicos : DarDeBaja(u, m)
    \/ \E h \in Historiales : BorrarDefinitivo(h)

Spec == Init /\ [][Next]_vars

-----------------------------------------------------------------------------
(* Propiedades *)

\* RF_02: solo el medico de la cita la finaliza; la cancela el o recepcion.
SoloAutorizados ==
    /\ \A c \in Citas :
        /\ citas[c].estado = "Finalizada" => citas[c].cerro = citas[c].medico
        /\ citas[c].estado = "Cancelada" => citas[c].cerro \in Recepcion \cup {citas[c].medico}
    /\ \A h \in Historiales :
        historiales[h].estado # "NoExiste" => historiales[h].cambio = historiales[h].autor

\* RF_06: ni el medico ni el paciente tienen dos citas a la misma hora.
SinCruces ==
    \A c, d \in Citas :
        (c # d /\ citas[c].estado = "Agendada" /\ citas[d].estado = "Agendada"
               /\ citas[c].hora = citas[d].hora)
        => citas[c].medico # citas[d].medico /\ citas[c].paciente # citas[d].paciente

\* RF_06: ninguna cita se agenda o reprograma a una hora que ya paso.
SinCitasEnElPasado ==
    \A c \in Citas : citas[c].estado # "Libre" => citas[c].hora >= citas[c].creada

\* RF_07: ningun medico inactivo tiene citas pendientes.
SinCitasConInactivos ==
    \A c \in Citas : citas[c].estado = "Agendada" => activo[citas[c].medico]

\* RF_09: una cita cerrada no cambia nunca.
CerradaNoCambia ==
    [][\A c \in Citas : citas[c].estado \in {"Finalizada", "Cancelada"}
                        => citas'[c] = citas[c]]_vars

\* RF_10: todo historial creado sigue existiendo.
HistorialConservado ==
    \A h \in creados : historiales[h].estado # "NoExiste"
=============================================================================
