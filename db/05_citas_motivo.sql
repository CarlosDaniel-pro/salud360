-- La web pedía el motivo de la consulta, pero la tabla no tenía dónde guardarlo.
-- Se puede repetir sin perder datos.
ALTER TABLE public.cita_medica ADD COLUMN IF NOT EXISTS motivo text;
