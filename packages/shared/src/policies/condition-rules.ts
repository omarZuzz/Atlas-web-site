/**
 * HU-CRU-08 · Plantilla general de condiciones (D-44): una sola, en texto plano. Los párrafos se
 * separan con una línea en blanco y las líneas que empiezan con "- " son viñetas.
 */
export const CONDITIONS_BODY_MAX = 10000;
export const GENERAL_TEMPLATE_NAME = 'Plantilla general';

export type ConditionBlock =
  { type: 'paragraph'; text: string } | { type: 'list'; items: string[] };

const BULLET = /^[-•]\s+/;

/** Convierte el texto en párrafos y listas para mostrarlo (panel y sitio público). */
export const conditionBlocks = (text: string): ConditionBlock[] => {
  const blocks: ConditionBlock[] = [];
  for (const chunk of text.replace(/\r\n?/g, '\n').split(/\n\s*\n/)) {
    let paragraph: string[] = [];
    const flush = () => {
      if (paragraph.length > 0) blocks.push({ type: 'paragraph', text: paragraph.join('\n') });
      paragraph = [];
    };
    for (const raw of chunk.split('\n')) {
      const line = raw.trim();
      if (!line) continue;
      if (BULLET.test(line)) {
        flush();
        const item = line.replace(BULLET, '');
        const last = blocks.at(-1);
        if (last?.type === 'list') last.items.push(item);
        else blocks.push({ type: 'list', items: [item] });
      } else {
        paragraph.push(line);
      }
    }
    flush();
  }
  return blocks;
};
