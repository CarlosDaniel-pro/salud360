-- RFC-01: segundo factor (TOTP) para las operaciones críticas y avisos de citas.
-- Solo agrega tablas. Se puede repetir sin perder datos.
BEGIN;
SET LOCAL client_min_messages = warning;

CREATE TABLE IF NOT EXISTS public.mfa_usuario (
    id_usuario integer PRIMARY KEY REFERENCES public.usuario (id_usuario),
    secreto text NOT NULL,                      -- cifrado por la API (AES-256-GCM)
    activo boolean NOT NULL DEFAULT false,      -- true después del primer código correcto
    ultimo_paso bigint NOT NULL DEFAULT 0,      -- impide usar dos veces el mismo código
    creado_en timestamptz NOT NULL DEFAULT now(),
    activado_en timestamptz
);

CREATE TABLE IF NOT EXISTS public.notificacion (
    id_notificacion bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_usuario integer NOT NULL REFERENCES public.usuario (id_usuario),
    id_cita integer NOT NULL REFERENCES public.cita_medica (id_cita),
    tipo varchar(20) NOT NULL CHECK (tipo IN ('Agendada', 'Reprogramada', 'Cancelada')),
    fecha date NOT NULL,                        -- fecha y hora de la cita al momento del aviso
    hora_inicio time NOT NULL,
    leida boolean NOT NULL DEFAULT false,
    creado_en timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notificacion_usuario ON public.notificacion (id_usuario, id_notificacion DESC);
COMMIT;
