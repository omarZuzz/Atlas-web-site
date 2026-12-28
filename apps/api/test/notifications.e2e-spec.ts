import { notificationListResponseSchema } from '@atlas/shared';
import {
  CountMyUnreadNotificationsUseCase,
  ListMyNotificationsUseCase,
  MarkNotificationReadUseCase,
} from '../src/modules/notifications/application/notification-inbox.use-cases.js';
import {
  NOTIFICATION_REPOSITORY,
  type NewNotification,
  type NotificationRecord,
  type NotificationRepository,
} from '../src/modules/notifications/domain/notification.js';
import { AdminNotificationsController } from '../src/modules/notifications/interface/admin-notifications.controller.js';
import { NotificationsService } from '../src/modules/notifications/application/notifications.service.js';
import { createAdminTestApp, type AdminTestApp } from './support/admin-test-app.js';

/** Avisos en memoria con las mismas reglas que Prisma (sin leer primero, `dedupe_key` única). */
class InMemoryNotifications implements NotificationRepository {
  readonly rows: (NotificationRecord & { userId: string; dedupeKey: string })[] = [];
  private seq = 0;

  createIfAbsent(notification: NewNotification): Promise<boolean> {
    if (this.rows.some((row) => row.dedupeKey === notification.dedupeKey)) {
      return Promise.resolve(false);
    }
    this.seq += 1;
    this.rows.push({
      id: `n-${this.seq}`,
      userId: notification.userId,
      type: notification.type,
      title: notification.title,
      body: notification.body ?? null,
      packageId: notification.packageId ?? null,
      dedupeKey: notification.dedupeKey,
      readAt: null,
      createdAt: new Date(Date.UTC(2026, 11, 10, 12, 0, this.seq)),
    });
    return Promise.resolve(true);
  }

  listForUser(userId: string, page: { skip: number; take: number }) {
    const mine = this.rows
      .filter((row) => row.userId === userId)
      .sort(
        (a, b) =>
          Number(a.readAt !== null) - Number(b.readAt !== null) ||
          b.createdAt.getTime() - a.createdAt.getTime(),
      );
    return Promise.resolve({
      items: mine.slice(page.skip, page.skip + page.take),
      totalItems: mine.length,
      unreadCount: mine.filter((row) => row.readAt === null).length,
    });
  }

  countUnread(userId: string): Promise<number> {
    return Promise.resolve(
      this.rows.filter((row) => row.userId === userId && row.readAt === null).length,
    );
  }

  markRead(id: string, userId: string, at: Date): Promise<NotificationRecord | null> {
    const row = this.rows.find((item) => item.id === id && item.userId === userId);
    if (!row) return Promise.resolve(null);
    row.readAt ??= at;
    return Promise.resolve({ ...row });
  }
}

/** HU-CRU-53 · Campana y bandeja de avisos. */
describe('Avisos del panel (e2e)', () => {
  let t: AdminTestApp;
  const repository = new InMemoryNotifications();
  const BASE = '/api/v1/admin/notifications';

  beforeAll(async () => {
    t = await createAdminTestApp({
      controllers: [AdminNotificationsController],
      providers: [
        NotificationsService,
        ListMyNotificationsUseCase,
        CountMyUnreadNotificationsUseCase,
        MarkNotificationReadUseCase,
        { provide: NOTIFICATION_REPOSITORY, useValue: repository },
      ],
    });
    const notify = t.app.get(NotificationsService);
    for (const [userId, key, title] of [
      ['agente-1', 'a:1', 'Paquete por vencer'],
      ['agente-1', 'a:2', 'Paquete vencido'],
      ['admin-1', 'b:1', 'Dólar desactualizado'],
    ] as const) {
      await notify.notifyOnce({
        userId,
        type: 'PACKAGE_EXPIRING',
        packageId: 'pkg-1',
        title,
        dedupeKey: key,
      });
    }
    // criterio 3: la misma clave no se repite.
    expect(
      await notify.notifyOnce({
        userId: 'agente-1',
        type: 'PACKAGE_EXPIRING',
        title: 'Repetido',
        dedupeKey: 'a:1',
      }),
    ).toBe(false);
  });

  afterAll(() => t.app.close());

  it('exige sesión y cada persona ve solo sus avisos, con el contador de la campana', async () => {
    await t.http().get(BASE).expect(401);
    const count = await t.http('AGENTE').get(`${BASE}/unread-count`).expect(200);
    expect(count.body).toEqual({ unreadCount: 2 });
    const inbox = notificationListResponseSchema.parse(
      (await t.http('AGENTE').get(BASE).expect(200)).body,
    );
    expect(inbox.unreadCount).toBe(2);
    expect(inbox.data.map((item) => item.title)).toEqual(['Paquete vencido', 'Paquete por vencer']);
  });

  it('abrir un aviso lo marca como leído una vez, lo audita y no deja leer los ajenos', async () => {
    const own = repository.rows.find((row) => row.dedupeKey === 'a:1')!;
    const other = repository.rows.find((row) => row.dedupeKey === 'b:1')!;
    await t.http('AGENTE').post(`${BASE}/${other.id}/read`).expect(404);
    const read = await t.http('AGENTE').post(`${BASE}/${own.id}/read`).expect(200);
    expect(read.body.readAt).not.toBeNull();
    expect(read.body.packageId).toBe('pkg-1');
    const audits = () => t.audit.entries.filter((entry) => entry.action === 'notification.read');
    expect(audits()).toHaveLength(1);
    await t.http('AGENTE').post(`${BASE}/${own.id}/read`).expect(200);
    expect(audits()).toHaveLength(1);
    const count = await t.http('AGENTE').get(`${BASE}/unread-count`).expect(200);
    expect(count.body).toEqual({ unreadCount: 1 });
    const inbox = (await t.http('AGENTE').get(BASE).expect(200)).body;
    expect(inbox.data.map((item: { title: string }) => item.title)).toEqual([
      'Paquete vencido',
      'Paquete por vencer',
    ]);
  });
});
