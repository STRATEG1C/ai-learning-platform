import { ExternalLink } from 'lucide-react';
import {
  Children,
  isValidElement,
  useContext,
  type ComponentPropsWithoutRef,
  type JSX,
  type ReactNode,
} from 'react';
import { useTranslation } from 'react-i18next';
import type { ExtraProps } from 'react-markdown';
import { Link, useInRouterContext, useLocation } from 'react-router';
import { VisuallyHidden } from '@/components/VisuallyHidden';
import { LessonBlock } from '@/features/lesson/blocks/LessonBlock';
import { Quiz } from '@/features/lesson/quiz/Quiz';
import { isBlockKind } from '@/data/blocks';
import { CodeBlock } from './CodeBlock';
import { QuizFinishContext } from './quizFinishContext';
import { nodeText, omitNode } from './reactText';
import styles from './MarkdownContent.module.css';

type Props<T extends keyof JSX.IntrinsicElements> = ComponentPropsWithoutRef<T> & ExtraProps;

function Heading({ tag: Tag, ...props }: Props<'h2'> & { tag: 'h2' | 'h3' }) {
  const { t } = useTranslation();
  const { id, children, ...rest } = omitNode(props);
  if (!id) {
    return (
      <Tag {...rest} className={styles[Tag]}>
        {children}
      </Tag>
    );
  }
  return (
    <Tag
      {...rest}
      id={id}
      className={`${styles.heading} ${styles[Tag]}`}
      aria-labelledby={`${id}-text`}
    >
      <span id={`${id}-text`} data-heading-text="">
        {children}
      </span>
      <a className={styles.anchor} href={`#${id}`} aria-label={t('lesson.anchor')}>
        <span aria-hidden="true">#</span>
      </a>
    </Tag>
  );
}

export function Heading2(props: Props<'h2'>) {
  return <Heading tag="h2" {...props} />;
}

export function Heading3(props: Props<'h3'>) {
  return <Heading tag="h3" {...props} />;
}

export function MarkdownLink(props: Props<'a'>) {
  const { t } = useTranslation();
  const { href, children, ...rest } = omitNode(props);
  if (href && /^https?:\/\//i.test(href)) {
    return (
      <a {...rest} className={styles.link} href={href} target="_blank" rel="noopener noreferrer">
        {children}
        <ExternalLink className={styles.externalIcon} size={14} aria-hidden="true" />
        <VisuallyHidden> {t('lesson.externalLink')}</VisuallyHidden>
      </a>
    );
  }
  if (href && !href.startsWith('#') && !/^[a-z][a-z0-9+.-]*:/i.test(href)) {
    return (
      <LessonLink {...rest} href={href}>
        {children}
      </LessonLink>
    );
  }
  return (
    <a {...rest} className={styles.link} href={href}>
      {children}
    </a>
  );
}

export function MarkdownImage(props: Props<'img'>) {
  const { alt, ...rest } = omitNode(props);
  return <img {...rest} className={styles.image} alt={alt ?? ''} loading="lazy" />;
}

export function MarkdownTable(props: Props<'table'>) {
  return (
    <div className={styles.tableWrap}>
      <table {...omitNode(props)} className={styles.table} />
    </div>
  );
}

export function InlineCode(props: Props<'code'>) {
  return <code {...omitNode(props)} className={styles.inlineCode} />;
}

interface CodeElementProps {
  className?: string;
  children?: ReactNode;
  'data-filename'?: string;
  'data-language'?: string;
}

/** A fenced block arrives as `<pre><code/></pre>`: render a CodeBlock, the quiz or a lesson block. */
export function MarkdownPre(props: Props<'pre'>) {
  const onFinish = useContext(QuizFinishContext);
  const child = Children.toArray(props.children).find(isValidElement);
  if (!child) return <pre {...omitNode(props)} />;
  const code = child.props as CodeElementProps;
  const className = code.className ?? '';
  if (code['data-language'] === 'quiz' || /(^|\s)language-quiz(\s|$)/.test(className)) {
    return <Quiz source={nodeText(code.children)} onFinish={onFinish} />;
  }
  const language =
    code['data-language'] ?? /(?:^|\s)language-(\S+)/.exec(className)?.[1] ?? undefined;
  if (isBlockKind(language))
    return <LessonBlock kind={language} source={nodeText(code.children)} />;
  return (
    <CodeBlock
      text={nodeText(code.children).replace(/\n$/, '')}
      filename={code['data-filename']}
      language={language}
      codeClassName={className || undefined}
    >
      {code.children}
    </CodeBlock>
  );
}

export function Paragraph(props: Props<'p'>) {
  return <p {...omitNode(props)} className={styles.paragraph} />;
}

export function UnorderedList(props: Props<'ul'>) {
  return <ul {...omitNode(props)} className={styles.list} />;
}

export function OrderedList(props: Props<'ol'>) {
  return <ol {...omitNode(props)} className={styles.orderedList} />;
}

export function Blockquote(props: Props<'blockquote'>) {
  return <blockquote {...omitNode(props)} className={styles.blockquote} />;
}

export function Rule(props: Props<'hr'>) {
  return <hr {...omitNode(props)} className={styles.rule} />;
}

/**
 * A link to another lesson, written relative to the lesson's URL: `slug` for the same course,
 * `../course-id/slug` for another. Navigates inside the app instead of reloading the page.
 */
function LessonLink({ href, children, ...rest }: ComponentPropsWithoutRef<'a'> & { href: string }) {
  if (!useInRouterContext()) {
    return (
      <a {...rest} className={styles.link} href={href}>
        {children}
      </a>
    );
  }
  return (
    <RouterLessonLink {...rest} href={href}>
      {children}
    </RouterLessonLink>
  );
}

function RouterLessonLink({
  href,
  children,
  ...rest
}: ComponentPropsWithoutRef<'a'> & { href: string }) {
  const { pathname } = useLocation();
  const url = new URL(href, `http://app${pathname}`);
  return (
    <Link {...rest} className={styles.link} to={url.pathname + url.search + url.hash}>
      {children}
    </Link>
  );
}
