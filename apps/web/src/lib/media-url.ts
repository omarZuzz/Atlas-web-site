/**
 * URL absoluta de un archivo de la biblioteca. La API puede devolver una ruta relativa a su
 * origen (`/api/v1/media/files/...`); la web vive en otro origen, así que se le antepone el de la API.
 */
export const mediaUrl = (url: string): string => {
  if (!url.startsWith('/') || url.startsWith('//')) return url;
  const api = process.env.NEXT_PUBLIC_API_URL;
  if (!api) return url;
  try {
    return new URL(url, new URL(api).origin).toString();
  } catch {
    return url;
  }
};
