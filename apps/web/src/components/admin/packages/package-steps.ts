/** EP-CRU-02: los 8 pasos del formulario, en la URL como `?paso=N`. */
export const PACKAGE_STEP_COUNT = 8;

export const parseStep = (value: string | string[] | undefined): number => {
  const step = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(step) && step >= 1 && step <= PACKAGE_STEP_COUNT ? step : 1;
};

export const stepHref = (packageId: string, step: number): string =>
  step === 1 ? `/admin/paquetes/${packageId}` : `/admin/paquetes/${packageId}?paso=${step}`;
