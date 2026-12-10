import { Inject, Injectable } from '@nestjs/common';
import {
  CONDITION_TEMPLATE_REPOSITORY,
  type ConditionTemplateRecord,
  type ConditionTemplateRepository,
} from '../domain/condition-template.js';

/** HU-CRU-08: la plantilla general, o null mientras Atlas no la haya escrito. */
@Injectable()
export class GetGeneralConditionTemplateUseCase {
  constructor(
    @Inject(CONDITION_TEMPLATE_REPOSITORY)
    private readonly templates: ConditionTemplateRepository,
  ) {}

  execute(): Promise<ConditionTemplateRecord | null> {
    return this.templates.findGeneral();
  }
}
