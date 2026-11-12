import { describe, expect, it } from 'vitest';
import { FrontmatterError, parseFrontmatter } from './frontmatter';
import { stripFrontmatter } from './frontmatterBlock';

describe('parseFrontmatter', () => {
  it('parses valid frontmatter and returns the body', () => {
    const result = parseFrontmatter('---\ntitle: Hi\nsummary: There\n---\n## Body\n');
    expect(result.data).toEqual({ title: 'Hi', summary: 'There' });
    expect(result.body).toBe('## Body\n');
  });

  it('handles CRLF line endings', () => {
    const result = parseFrontmatter('---\r\ntitle: Hi\r\n---\r\n\r\nText');
    expect(result.data).toEqual({ title: 'Hi' });
    expect(result.body).toBe('Text');
  });

  it('handles a BOM', () => {
    expect(parseFrontmatter('﻿---\ntitle: Hi\n---\nText').data).toEqual({ title: 'Hi' });
  });

  it('throws when frontmatter is missing', () => {
    expect(() => parseFrontmatter('# Just a heading')).toThrow(FrontmatterError);
    expect(() => parseFrontmatter('\n---\ntitle: x\n---\n')).toThrow(FrontmatterError);
  });

  it('throws when frontmatter is not closed', () => {
    expect(() => parseFrontmatter('---\ntitle: x\n')).toThrow(/closing/);
  });

  it('throws FrontmatterError with the YAML message for invalid YAML', () => {
    expect(() => parseFrontmatter('---\nsummary: a: b\n---\n')).toThrow(FrontmatterError);
    expect(() => parseFrontmatter('---\nsummary: a: b\n---\n')).toThrow(/Invalid YAML/);
  });

  it('removes leading blank lines from the body', () => {
    expect(parseFrontmatter('---\ntitle: x\n---\n\n\n\nFirst').body).toBe('First');
  });
});

describe('stripFrontmatter', () => {
  it('returns the body like parseFrontmatter does', () => {
    const source = '---\ntitle: Hi\nsummary: There\n---\n\n## Body\n';
    expect(stripFrontmatter(source)).toBe(parseFrontmatter(source).body);
    expect(stripFrontmatter(source)).toBe('## Body\n');
  });

  it('handles CRLF and a BOM', () => {
    expect(stripFrontmatter('\uFEFF---\r\ntitle: Hi\r\n---\r\n\r\nText')).toBe('Text');
  });

  it('does not parse the YAML, so invalid YAML is stripped without an error', () => {
    expect(stripFrontmatter('---\ntitle: [unclosed\n---\nText')).toBe('Text');
  });

  it('throws when the frontmatter is missing or not closed', () => {
    expect(() => stripFrontmatter('# Heading')).toThrow(FrontmatterError);
    expect(() => stripFrontmatter('---\ntitle: x\n')).toThrow(/closing/);
  });
});
