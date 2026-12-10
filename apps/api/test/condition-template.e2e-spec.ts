import { conditionTemplateSchema, generalConditionTemplateResponseSchema } from '@atlas/shared';
import { ConditionTemplatesService } from '../src/modules/catalogs/application/condition-templates.service.js';
import { GetGeneralConditionTemplateUseCase } from '../src/modules/catalogs/application/get-general-condition-template.use-case.js';
import { SaveGeneralConditionTemplateUseCase } from '../src/modules/catalogs/application/save-general-condition-template.use-case.js';
import { CONDITION_TEMPLATE_REPOSITORY } from '../src/modules/catalogs/domain/condition-template.js';
import { PLAIN_TEXT_SANITIZER } from '../src/modules/catalogs/domain/ship.js';
import { SanitizeHtmlPlainTextSanitizer } from '../src/modules/catalogs/infrastructure/sanitize-html-plain-text.sanitizer.js';
import { AdminConditionTemplateController } from '../src/modules/catalogs/interface/admin-condition-template.controller.js';
import { InMemoryConditionTemplates } from './fakes/catalog-fakes.js';
import { createAdminTestApp, type AdminTestApp } from './support/admin-test-app.js';

/** HU-CRU-08 · D-44: la única plantilla general de condiciones, por HTTP. */
describe('Plantilla general de condiciones (e2e)', () => {
  let t: AdminTestApp;
  const templates = new InMemoryConditionTemplates();
  const PATH = '/api/v1/admin/condition-template';

  beforeAll(async () => {
    t = await createAdminTestApp({
      controllers: [AdminConditionTemplateController],
      providers: [
        GetGeneralConditionTemplateUseCase,
        SaveGeneralConditionTemplateUseCase,
        { provide: CONDITION_TEMPLATE_REPOSITORY, useValue: templates },
        { provide: PLAIN_TEXT_SANITIZER, useClass: SanitizeHtmlPlainTextSanitizer },
      ],
    });
  });

  afterAll(() => t.app.close());

  it('exige sesión (401); editar exige catalogs.manage (403), leer no', async () => {
    await t.http().get(PATH).expect(401);
    await t.http('AGENTE').put(PATH).send({ body: 'Texto' }).expect(403);
  });

  it('mientras Atlas no la escribe, devuelve data null', async () => {
    const res = await t.http('AGENTE').get(PATH).expect(200);
    expect(generalConditionTemplateResponseSchema.parse(res.body)).toEqual({ data: null });
  });

  it('guarda texto plano saneado con viñetas y lo audita; sin cambios no audita', async () => {
    const auditsBefore = t.audit.entries.length;
    const body = 'Documentos:\n- Pasaporte vigente <b>6 meses</b>\n<script>x</script>\n\n\n\nFin.';
    const res = await t.http('ADMIN').put(PATH).send({ body }).expect(200);
    expect(conditionTemplateSchema.parse(res.body).body).toBe(
      'Documentos:\n- Pasaporte vigente 6 meses\n\nFin.',
    );
    expect(t.audit.entries.at(-1)).toMatchObject({
      action: 'condition_template.create',
      entity: 'condition_templates',
    });
    await t.http('ADMIN').put(PATH).send({ body }).expect(200);
    expect(t.audit.entries.length).toBe(auditsBefore + 1);

    const read = await t.http('AGENTE').get(PATH).expect(200);
    expect(read.body.data.body).toBe('Documentos:\n- Pasaporte vigente 6 meses\n\nFin.');
  });

  it.each([
    [{ body: '  <p></p> ' }, 'Escribe el texto de la plantilla.'],
    [{ body: 'x'.repeat(10001) }, 'La plantilla admite hasta 10.000 caracteres; tiene 10.001.'],
    [{}, 'El texto de la plantilla debe ser texto.'],
  ])('valida la entrada (400): %#', async (body, message) => {
    const res = await t.http('ADMIN').put(PATH).send(body).expect(400);
    const text = Array.isArray(res.body.message) ? res.body.message.join(' ') : res.body.message;
    expect(text).toContain(message);
  });

  it('el servicio público entrega la general para precargarla en el paquete', async () => {
    const service = new ConditionTemplatesService(templates);
    expect(await service.general()).toEqual({
      id: 'plantilla-general',
      body: 'Documentos:\n- Pasaporte vigente 6 meses\n\nFin.',
    });
  });
});
