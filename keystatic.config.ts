import { config, fields, collection } from '@keystatic/core';
export default config({
  storage: { kind: 'cloud' },
  cloud: { project: 'naiquoy/blog' },
  collections: {
    posts: collection({
      label: '文章',
      slugField: 'title',
      path: 'src/content/posts/*',
      format: { contentField: 'content' },
      schema: {
        title: fields.slug({ name: { label: '标题' } }),
        author: fields.text({ label: '作者', defaultValue: 'Marshall' }),
        description: fields.text({ label: '摘要', multiline: true }),
        pubDatetime: fields.datetime({ label: '发布日期', defaultValue: { kind: 'now' } }),
        featured: fields.checkbox({ label: '精选', defaultValue: false }),
        draft: fields.checkbox({ label: '草稿', defaultValue: false }),
        tags: fields.array(fields.text({ label: '标签' }), { label: '标签', itemLabel: p => p.value }),
        content: fields.mdx({ label: '正文', extension: 'md' }),
      },
    }),
  },
});
