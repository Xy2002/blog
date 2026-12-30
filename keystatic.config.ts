import { config, fields, collection } from '@keystatic/core';

const postSchema = {
  title: fields.slug({ name: { label: '标题' } }),
  author: fields.text({ label: '作者', defaultValue: 'Marshall' }),
  description: fields.text({ label: '摘要', multiline: true }),
  pubDatetime: fields.datetime({ label: '发布日期', defaultValue: { kind: 'now' } }),
  featured: fields.checkbox({ label: '精选', defaultValue: false }),
  draft: fields.checkbox({ label: '草稿', defaultValue: false }),
  tags: fields.array(fields.text({ label: '标签' }), { label: '标签', itemLabel: p => p.value }),
  content: fields.mdx({ label: '正文', extension: 'md' }),
};

const category = (label: string, dir: string) =>
  collection({
    label,
    slugField: 'title',
    path: `src/content/posts/${dir}/*`,
    format: { contentField: 'content' },
    schema: postSchema,
  });

export default config({
  storage: { kind: 'cloud' },
  cloud: { project: 'naiquoy/blog' },
  collections: {
    react: category('React', 'react'),
    css: category('CSS', 'css'),
    javascript: category('JavaScript', 'javascript'),
    browser: category('Browser', 'browser'),
    network: category('Network', 'network'),
    rust: category('Rust', 'rust'),
    algorithm: category('Algorithm', 'algorithm'),
    misc: category('其他', 'misc'),
  },
});
