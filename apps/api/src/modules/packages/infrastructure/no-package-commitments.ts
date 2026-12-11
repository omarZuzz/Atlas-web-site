import { Injectable } from '@nestjs/common';
import type { PackageCommitmentsPort } from '../domain/package-commitments.js';

/** Mientras no existan reservas ni cotizaciones, ningún paquete tiene compromisos (D-69). */
@Injectable()
export class NoPackageCommitments implements PackageCommitmentsPort {
  hasCommitments(): Promise<boolean> {
    return Promise.resolve(false);
  }
}
