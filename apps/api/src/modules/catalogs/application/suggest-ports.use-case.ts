import { Inject, Injectable } from '@nestjs/common';
import { PORT_REPOSITORY, type PortRecord, type PortRepository } from '../domain/port.js';

/** Cuántas sugerencias muestra el buscador del itinerario. */
export const PORT_SUGGESTIONS = 10;

/** HU-CRU-04 · criterio 1: sugiere los puertos activos existentes antes de ofrecer crear uno. */
@Injectable()
export class SuggestPortsUseCase {
  constructor(@Inject(PORT_REPOSITORY) private readonly ports: PortRepository) {}

  execute(search?: string): Promise<PortRecord[]> {
    return this.ports.suggest(search?.trim() || undefined, PORT_SUGGESTIONS);
  }
}
