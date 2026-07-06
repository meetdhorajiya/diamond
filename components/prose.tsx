/**
 * Renders plain-text CMS content with readable, elder-friendly typography.
 * Splits on blank lines into paragraphs and preserves single line breaks
 * within a paragraph. Server-safe (no client hooks).
 */
export function Prose({ content }: { content: string }) {
  const paragraphs = content
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter((block) => block.length > 0);

  return (
    <div className="max-w-2xl space-y-5 text-lg leading-relaxed text-foreground">
      {paragraphs.map((block, i) => (
        <p key={i} className="whitespace-pre-line">
          {block}
        </p>
      ))}
    </div>
  );
}
