---------------------------- MODULE Concurrencia ----------------------------
(***************************************************************************)
(* Dos recepcionistas reservan la misma hora del mismo medico mientras el  *)
(* administrador lo da de baja. Cada proceso primero consulta y despues    *)
(* guarda. El bloqueo representa pg_advisory_xact_lock en PostgreSQL.      *)
(***************************************************************************)
EXTENDS Integers, FiniteSets

CONSTANTS Reservas,        \* procesos que agendan
          Baja,            \* proceso que da de baja al medico
          BloqueaReserva,  \* TRUE: la reserva espera su turno
          BloqueaBaja,     \* TRUE: la baja usa el mismo bloqueo
          Nadie

VARIABLES paso, bloqueo, guardadas, activo
vars == <<paso, bloqueo, guardadas, activo>>
Procesos == Reservas \cup {Baja}
Bloquea(p) == IF p = Baja THEN BloqueaBaja ELSE BloqueaReserva

Init == /\ paso = [p \in Procesos |-> "inicio"]
        /\ bloqueo = Nadie /\ guardadas = {} /\ activo = TRUE

Entrar(p) ==
    /\ paso[p] = "inicio"
    /\ IF Bloquea(p) THEN (bloqueo = Nadie /\ bloqueo' = p) ELSE UNCHANGED bloqueo
    /\ paso' = [paso EXCEPT ![p] = "consulta"]
    /\ UNCHANGED <<guardadas, activo>>

\* Consulta los datos confirmados y decide.
Consultar(p) ==
    /\ paso[p] = "consulta"
    /\ LET permitido == activo /\ guardadas = {}
       IN paso' = [paso EXCEPT ![p] = IF permitido THEN "guarda" ELSE "rechazado"]
    /\ bloqueo' = IF bloqueo = p /\ ~(activo /\ guardadas = {}) THEN Nadie ELSE bloqueo
    /\ UNCHANGED <<guardadas, activo>>

Guardar(p) ==
    /\ paso[p] = "guarda"
    /\ IF p = Baja THEN (activo' = FALSE /\ UNCHANGED guardadas)
                   ELSE (guardadas' = guardadas \cup {p} /\ UNCHANGED activo)
    /\ paso' = [paso EXCEPT ![p] = "listo"]
    /\ bloqueo' = IF bloqueo = p THEN Nadie ELSE bloqueo

Termino == \A p \in Procesos : paso[p] \in {"listo", "rechazado"}
Next == \/ \E p \in Procesos : (Entrar(p) \/ Consultar(p) \/ Guardar(p))
        \/ Termino /\ UNCHANGED vars
Spec == Init /\ [][Next]_vars

\* RF_06: la hora se reserva una sola vez.
UnaSolaReserva == Cardinality(guardadas) <= 1
\* RF_07: no queda una cita con un medico dado de baja.
SinCitaConInactivo == ~(guardadas # {} /\ ~activo)
=============================================================================
