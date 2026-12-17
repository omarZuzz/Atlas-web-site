/** Mensajes al usuario del módulo bookings (español de Chile). */
export const BOOKING_MESSAGES = {
  departureUnavailable:
    'Esta salida ya no está disponible. Actualiza la página y elige otra fecha.',
  cabinRequired: 'Elige una cabina.',
  cabinUnavailable: 'La cabina elegida no está disponible en esta salida.',
  tooManyPassengers: (max: number) => `Son máximo ${max} pasajeros por cabina.`,
  notFound: 'No encontramos la solicitud.',
} as const;
