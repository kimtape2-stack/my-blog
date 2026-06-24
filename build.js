const fs = require('fs');
const path = require('path');

const postsDir = path.join(__dirname, 'posts');
const outputFile = path.join(__dirname, 'posts.json');

function parseFrontMatter(content) {
  const match = content.match(/^---\s*\n([\s\S]*?)\n---\s*\n([\s\S]*)$/);
  if (!match) return { meta: {}, body: content };

  const meta = {};
  for (const line of match[1].split('\n')) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const value = line.slice(idx + 1).trim();
    meta[key] = value;
  }
  return { meta, body: match[2] };
}

function extractExcerpt(body, maxLength = 150) {
  const text = body
    .replace(/^#.*$/gm, '')
    .replace(/[#*`>_~\-\[\]()!]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > maxLength ? text.slice(0, maxLength) + '...' : text;
}

if (!fs.existsSync(postsDir)) {
  fs.mkdirSync(postsDir);
}

const files = fs.readdirSync(postsDir).filter((f) => f.endsWith('.md'));

const posts = files.map((file) => {
  const content = fs.readFileSync(path.join(postsDir, file), 'utf-8');
  const { meta, body } = parseFrontMatter(content);
  return {
    file,
    title: meta.title || file.replace(/\.md$/, ''),
    date: meta.date || '',
    excerpt: meta.excerpt || extractExcerpt(body),
  };
});

posts.sort((a, b) => (a.date < b.date ? 1 : -1));

fs.writeFileSync(outputFile, JSON.stringify(posts, null, 2), 'utf-8');
console.log(`posts.json 생성 완료: ${posts.length}개의 글`);
