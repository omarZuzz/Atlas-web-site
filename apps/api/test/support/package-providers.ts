import type { Provider } from '@nestjs/common';
import {
  GetPackagePublishCheckUseCase,
  PublishPackageUseCase,
  PublishedPackageRefresher,
  SavePackageScheduleUseCase,
} from '../../src/modules/packages/application/package-publish.use-cases.js';
import { TransitionPackageStatusUseCase } from '../../src/modules/packages/application/transition-package-status.use-case.js';
import { PACKAGE_STATUS_REPOSITORY } from '../../src/modules/packages/domain/package-status.repository.js';
import type { InMemoryPackages } from '../fakes/package-fakes.js';

/**
 * Proveedores de publicación y estados que necesita `AdminPackagesController` (módulo 07). El
 * repositorio falso de paquetes también guarda los cambios de estado.
 */
export const packageStatusProviders = (packages: InMemoryPackages): Provider[] => [
  PublishedPackageRefresher,
  SavePackageScheduleUseCase,
  GetPackagePublishCheckUseCase,
  PublishPackageUseCase,
  TransitionPackageStatusUseCase,
  { provide: PACKAGE_STATUS_REPOSITORY, useValue: packages },
];
