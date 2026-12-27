-- Fase 1: auditoría de accesos y operaciones críticas (RF-10 del enunciado).
CREATE TABLE IF NOT EXISTS public.auditoria (
    id_auditoria bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    fecha timestamptz NOT NULL DEFAULT now(),
    evento varchar(40) NOT NULL,
    id_usuario integer,
    rol varchar(50),
    metodo varchar(10) NOT NULL,
    ruta varchar(300) NOT NULL,
    estado_http integer NOT NULL,
    ip varchar(64),
    detalle varchar(300)
);
CREATE INDEX IF NOT EXISTS idx_auditoria_fecha ON public.auditoria (fecha DESC);
-- Sin clave foránea a usuario: el registro debe sobrevivir aunque cambie el usuario.

CREATE OR REPLACE FUNCTION public.fn_auditoria_inmutable() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'La auditoría no se puede modificar ni borrar.';
END;
$$;
DROP TRIGGER IF EXISTS trg_auditoria_inmutable ON public.auditoria;
CREATE TRIGGER trg_auditoria_inmutable BEFORE UPDATE OR DELETE ON public.auditoria
    FOR EACH ROW EXECUTE FUNCTION public.fn_auditoria_inmutable();
DROP TRIGGER IF EXISTS trg_auditoria_no_truncate ON public.auditoria;
CREATE TRIGGER trg_auditoria_no_truncate BEFORE TRUNCATE ON public.auditoria
    FOR EACH STATEMENT EXECUTE FUNCTION public.fn_auditoria_inmutable();
