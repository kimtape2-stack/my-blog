document.addEventListener('DOMContentLoaded', async () => {
  const titleEl = document.getElementById('post-title');
  const dateEl = document.getElementById('post-date');
  const contentEl = document.getElementById('post-content');

  const params = new URLSearchParams(window.location.search);
  const file = params.get('file');

  if (!file) {
    contentEl.innerHTML = '<p>글을 찾을 수 없습니다.</p>';
    return;
  }

  try {
    const [postsRes, mdRes] = await Promise.all([
      fetch('posts.json'),
      fetch(`posts/${file}`),
    ]);

    const posts = await postsRes.json();
    const meta = posts.find((p) => p.file === file);
    const rawText = await mdRes.text();
    const body = stripFrontMatter(rawText);

    titleEl.textContent = meta ? meta.title : file;
    dateEl.textContent = meta ? meta.date : '';
    document.title = meta ? meta.title : file;
    contentEl.innerHTML = marked.parse(body);
  } catch (err) {
    contentEl.innerHTML = '<p>글을 불러오지 못했습니다.</p>';
    console.error(err);
  }
});

function stripFrontMatter(text) {
  const match = text.match(/^---\s*\n[\s\S]*?\n---\s*\n([\s\S]*)$/);
  return match ? match[1] : text;
}
