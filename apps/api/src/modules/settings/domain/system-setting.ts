/** Valor JSON de una clave de configuración (`system_settings.value`). */
export type SettingValue =
  string | number | boolean | null | SettingValue[] | { [key: string]: SettingValue };

export interface SystemSetting {
  key: string;
  value: SettingValue;
  updatedById: string | null;
  updatedAt: Date;
}

export interface SystemSettingRepository {
  /** Claves pedidas que existen; las que no existen no aparecen. */
  findMany(keys: readonly string[]): Promise<SystemSetting[]>;
  /** Crea o actualiza las claves en una sola transacción. */
  saveMany(values: Record<string, SettingValue>, updatedById: string | null): Promise<void>;
}

export const SYSTEM_SETTING_REPOSITORY = Symbol('SYSTEM_SETTING_REPOSITORY');
