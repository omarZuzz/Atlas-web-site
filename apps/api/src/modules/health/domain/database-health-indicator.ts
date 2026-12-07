/** Puerto: verifica si la base de datos responde. Lo implementa la capa de infraestructura. */
export interface DatabaseHealthIndicator {
  isReachable(): Promise<boolean>;
}

export const DATABASE_HEALTH_INDICATOR = Symbol('DATABASE_HEALTH_INDICATOR');
