/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

interface FormattedTextProps {
  text: string;
}

/**
 * Renders raw text, converting Markdown-like double asterisks (**text**) into <strong> blocks.
 */
export function FormattedText({ text }: FormattedTextProps) {
  if (!text) return null;
  const parts = text.split('**');
  return (
    <>
      {parts.map((part, index) => {
        const isBold = index % 2 === 1;
        return isBold ? (
          <strong key={index} className="font-bold text-gray-900 dark:text-gray-100">
            {part}
          </strong>
        ) : (
          <span key={index}>{part}</span>
        );
      })}
    </>
  );
}
