const LABELS: Record<string, string> = {
  python: 'Python',
  py: 'Python',
  sql: 'SQL',
  bash: 'Bash',
  sh: 'Bash',
  shell: 'Bash',
  zsh: 'Bash',
  ts: 'TypeScript',
  typescript: 'TypeScript',
  tsx: 'TSX',
  js: 'JavaScript',
  javascript: 'JavaScript',
  jsx: 'JSX',
  json: 'JSON',
  yaml: 'YAML',
  yml: 'YAML',
  html: 'HTML',
  xml: 'XML',
  css: 'CSS',
  text: 'Text',
  txt: 'Text',
  dockerfile: 'Dockerfile',
  ini: 'INI',
  toml: 'TOML',
  markdown: 'Markdown',
  md: 'Markdown',
};

/** A readable name for a code fence language, or the raw name when it is not in the table. */
export function languageLabel(language: string): string {
  return LABELS[language.toLowerCase()] ?? language;
}
