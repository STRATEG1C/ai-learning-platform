import { memo, type ReactNode } from 'react';
import Markdown, { type Components } from 'react-markdown';

const ALLOWED = ['p', 'code', 'strong', 'em'];
const components: Components = {
  // Quiz text is one line: no paragraph wrapper.
  p: ({ children }: { children?: ReactNode }) => <>{children}</>,
};

/** Renders only inline code, bold and italic. Everything else is shown as plain text. */
export const InlineMarkdown = memo(function InlineMarkdown({ text }: { text: string }) {
  return (
    <Markdown skipHtml allowedElements={ALLOWED} unwrapDisallowed components={components}>
      {text}
    </Markdown>
  );
});
