-- RF_04: no se repite el nombre de una especialidad, sin distinguir mayúsculas ni espacios.
-- Es un trigger y no un índice único para que se pueda aplicar aunque ya existan repetidas.
CREATE OR REPLACE FUNCTION public.fn_validar_nombre_especialidad() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    NEW.nombre := btrim(NEW.nombre);
    IF NEW.nombre = '' THEN
        RAISE EXCEPTION 'Escriba el nombre de la especialidad.';
    END IF;
    -- Dos registros simultáneos del mismo nombre esperan su turno.
    PERFORM pg_advisory_xact_lock(3603, hashtext(lower(NEW.nombre)));
    IF EXISTS (SELECT 1 FROM public.especialidad
               WHERE lower(btrim(nombre)) = lower(NEW.nombre)
                 AND id_especialidad IS DISTINCT FROM NEW.id_especialidad) THEN
        RAISE EXCEPTION 'Ya existe una especialidad con ese nombre.';
    END IF;
    RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_validar_nombre_especialidad ON public.especialidad;
CREATE TRIGGER trg_validar_nombre_especialidad BEFORE INSERT OR UPDATE OF nombre ON public.especialidad
    FOR EACH ROW EXECUTE FUNCTION public.fn_validar_nombre_especialidad();
