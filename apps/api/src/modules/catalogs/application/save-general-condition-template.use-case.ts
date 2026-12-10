import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { CONDITIONS_BODY_MAX, GENERAL_TEMPLATE_NAME, visibleTextLength } from '@atlas/shared';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import {
  CONDITION_TEMPLATE_REPOSITORY,
  type ConditionTemplateRecord,
  type ConditionTemplateRepository,
} from '../domain/condition-template.js';
import {
  PLAIN_TEXT_SANITIZER,
  type PlainTextSanitizer,
} from '../../../shared/text/plain-text-sanitizer.js';
import { CONDITION_TEMPLATE_MESSAGES } from './catalog-messages.js';

/**
 * HU-CRU-08 · D-44: guarda el texto de la plantilla general (texto plano con párrafos y viñetas,
 * saneado). Criterio 3: los paquetes ya creados guardan su copia y no cambian.
 */
@Injectable()
export class SaveGeneralConditionTemplateUseCase {
  constructor(
    @Inject(CONDITION_TEMPLATE_REPOSITORY)
    private readonly templates: ConditionTemplateRepository,
    @Inject(PLAIN_TEXT_SANITIZER) private readonly sanitizer: PlainTextSanitizer,
    private readonly audit: AuditService,
  ) {}

  async execute(rawBody: string, actor: ActorContext): Promise<ConditionTemplateRecord> {
    const body = this.sanitizer.sanitize(rawBody);
    if (!body) throw new BadRequestException(CONDITION_TEMPLATE_MESSAGES.bodyEmpty);
    const length = visibleTextLength(body);
    if (length > CONDITIONS_BODY_MAX) {
      throw new BadRequestException(
        CONDITION_TEMPLATE_MESSAGES.bodyTooLong(CONDITIONS_BODY_MAX, length),
      );
    }
    const before = await this.templates.findGeneral();
    if (before?.body === body) return before;
    const saved = await this.templates.saveGeneral(body);
    await this.audit.record({
      userId: actor.actorId,
      action: before ? 'condition_template.update' : 'condition_template.create',
      entity: 'condition_templates',
      entityId: saved.id,
      before: before ? { name: GENERAL_TEMPLATE_NAME, body: before.body } : null,
      after: { name: GENERAL_TEMPLATE_NAME, body: saved.body },
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return saved;
  }
}
