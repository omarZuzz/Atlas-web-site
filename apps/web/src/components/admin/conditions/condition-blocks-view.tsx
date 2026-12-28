import { conditionBlocks } from '@atlas/shared';

/** D-44: muestra el texto plano de condiciones como párrafos y viñetas. */
export function ConditionBlocksView({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-3 text-sm text-navy">
      {conditionBlocks(text).map((block, index) =>
        block.type === 'list' ? (
          <ul key={index} className="list-disc pl-5">
            {block.items.map((item, itemIndex) => (
              <li key={itemIndex}>{item}</li>
            ))}
          </ul>
        ) : (
          <p key={index} className="whitespace-pre-line">
            {block.text}
          </p>
        ),
      )}
    </div>
  );
}
