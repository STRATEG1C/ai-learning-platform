import { memo } from 'react';
import Markdown, { type Components, type Options } from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import remarkDirective from 'remark-directive';
import remarkGfm from 'remark-gfm';
import type { QuizOutcome } from '@/domain/progress';
import type { Locale } from '@/i18n/locales';
import { CalloutAside, SolutionDetails } from './Callout';
import {
  Blockquote,
  Heading2,
  Heading3,
  InlineCode,
  MarkdownImage,
  MarkdownLink,
  MarkdownPre,
  MarkdownTable,
  OrderedList,
  Paragraph,
  Rule,
  UnorderedList,
} from './MarkdownElements';
import { QuizFinishContext } from './quizFinishContext';
import { rehypeHeadingIds } from './rehypeHeadingIds';
import { remarkCallouts } from './remarkCallouts';
import { remarkCodeMeta } from './remarkCodeMeta';
import type { QuizResult } from '@/features/lesson/quiz/quizMachine';
import './codeTheme.css';
import styles from './MarkdownContent.module.css';

const remarkPlugins: NonNullable<Options['remarkPlugins']> = [
  remarkGfm,
  remarkDirective,
  remarkCallouts,
  remarkCodeMeta,
];

const rehypePlugins: NonNullable<Options['rehypePlugins']> = [
  [
    rehypeHighlight,
    {
      detect: false,
      // Blocks like ```text or ```quiz are not highlighted instead of throwing.
      ignoreMissing: true,
      plainText: ['text', 'txt', 'plain', 'output'],
      aliases: {
        typescript: ['tsx'],
        javascript: ['jsx'],
        xml: ['html'],
        bash: ['sh', 'shell', 'zsh'],
      },
    },
  ],
  rehypeHeadingIds,
];

const components: Components = {
  a: MarkdownLink,
  aside: CalloutAside,
  details: SolutionDetails,
  code: InlineCode,
  pre: MarkdownPre,
  h2: Heading2,
  h3: Heading3,
  img: MarkdownImage,
  table: MarkdownTable,
  p: Paragraph,
  ul: UnorderedList,
  ol: OrderedList,
  blockquote: Blockquote,
  hr: Rule,
};

export interface MarkdownContentProps {
  body: string;
  /** Set when the text is not in the page language (English fallback), so it is read correctly. */
  lang?: Locale;
  /** Called when a quiz attempt finishes. */
  onQuizFinish?: (result: QuizResult) => QuizOutcome | undefined;
}

export const MarkdownContent = memo(function MarkdownContent({
  body,
  lang,
  onQuizFinish,
}: MarkdownContentProps) {
  return (
    <QuizFinishContext.Provider value={onQuizFinish}>
      <article className={styles.content} lang={lang}>
        <Markdown
          skipHtml
          remarkPlugins={remarkPlugins}
          rehypePlugins={rehypePlugins}
          components={components}
        >
          {body}
        </Markdown>
      </article>
    </QuizFinishContext.Provider>
  );
});
