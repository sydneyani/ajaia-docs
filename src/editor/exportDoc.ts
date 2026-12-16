import TurndownService from 'turndown';

const turndown = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  bulletListMarker: '-',
});

turndown.addRule('underline', {
  filter: ['u'],
  replacement: (content) => `<u>${content}</u>`,
});

function fileBase(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return slug || 'document';
}

function download(filename: string, mime: string, contents: string): void {
  const blob = new Blob([contents], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function exportMarkdown(title: string, html: string): void {
  const body = turndown.turndown(html).trim();
  const hasHeading = /<h1[\s>]/i.test(html);
  const markdown = hasHeading ? `${body}\n` : `# ${title}\n\n${body}\n`;
  download(`${fileBase(title)}.md`, 'text/markdown;charset=utf-8', markdown);
}

export function exportHtml(title: string, html: string): void {
  const documentHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: Georgia, "Times New Roman", serif; max-width: 720px; margin: 48px auto; line-height: 1.65; color: #1c2430; padding: 0 24px; }
    h1, h2, h3 { line-height: 1.25; }
    code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; background: #f3f5f8; padding: 0.1em 0.35em; border-radius: 4px; }
    pre { background: #f6f8fb; padding: 12px 14px; border-radius: 8px; overflow: auto; }
    blockquote { border-left: 3px solid #c5d4ee; margin-left: 0; padding-left: 1em; color: #3d4756; }
    a { color: #1c5fd4; }
  </style>
</head>
<body>
${html}
</body>
</html>
`;
  download(`${fileBase(title)}.html`, 'text/html;charset=utf-8', documentHtml);
}
