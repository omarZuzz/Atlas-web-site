/**
 * HU-CRU-28 · criterio 4 y HU-CRU-35 · criterio 2: un paquete con reservas o cotizaciones no se
 * borra definitivamente. Lo implementará el módulo de reservas; hoy ninguno tiene (D-69).
 */
export interface PackageCommitmentsPort {
  hasCommitments(packageId: string): Promise<boolean>;
}

export const PACKAGE_COMMITMENTS = Symbol('PACKAGE_COMMITMENTS');
