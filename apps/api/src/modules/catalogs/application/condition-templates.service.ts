import { Inject, Injectable } from '@nestjs/common';
import {
  CONDITION_TEMPLATE_REPOSITORY,
  type ConditionTemplateRepository,
} from '../domain/condition-template.js';

/**
 * Servicio público para `packages` (HU-CRU-08 · criterio 2, D-44): al crear un paquete se copia
 * el texto de la plantilla general en `packages.conditions_body`.
 */
@Injectable()
export class ConditionTemplatesService {
  constructor(
    @Inject(CONDITION_TEMPLATE_REPOSITORY)
    private readonly templates: ConditionTemplateRepository,
  ) {}

  /** La plantilla general, o null si Atlas todavía no la escribió. */
  async general(): Promise<{ id: string; body: string } | null> {
    const template = await this.templates.findGeneral();
    return template ? { id: template.id, body: template.body } : null;
  }
}
