/** Traduce un error de red o de la API a un mensaje que el usuario pueda entender. */
export function mensajeDeError(error: any, porDefecto: string): string {
  if (error?.name === 'TimeoutError') {
    return 'El servidor tardó demasiado en responder. Inténtelo de nuevo.';
  }
  if (error?.status === 0) {
    return 'No se pudo conectar con el servidor. Revise su conexión a Internet.';
  }
  const mensaje = error?.error?.error;
  return typeof mensaje === 'string' ? mensaje : porDefecto;
}
