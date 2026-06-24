document.addEventListener('DOMContentLoaded', () => {
  const supportWarning = document.getElementById('support-warning');
  const writeForm = document.getElementById('write-form');

  if (typeof window.showDirectoryPicker !== 'function') {
    supportWarning.hidden = false;
    writeForm.hidden = true;
    return;
  }

  const pickFolderButton = document.getElementById('pick-folder');
  const folderStatus = document.getElementById('folder-status');
  const postForm = document.getElementById('post-form');
  const saveButton = document.getElementById('save-button');
  const saveStatus = document.getElementById('save-status');
  const dateInput = document.getElementById('date');

  dateInput.value = new Date().toISOString().slice(0, 10);

  let rootHandle = null;

  async function withRetry(fn, attempts = 5, delayMs = 300) {
    for (let i = 0; i < attempts; i++) {
      try {
        return await fn();
      } catch (err) {
        const isLast = i === attempts - 1;
        if (err.name !== 'InvalidStateError' || isLast) throw err;
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }

  pickFolderButton.addEventListener('click', async () => {
    try {
      rootHandle = await window.showDirectoryPicker({ mode: 'readwrite' });
      folderStatus.textContent = `선택된 폴더: ${rootHandle.name}`;
      saveButton.disabled = false;
    } catch (err) {
      if (err.name !== 'AbortError') {
        folderStatus.textContent = '폴더 선택에 실패했습니다.';
        console.error(err);
      }
    }
  });

  postForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!rootHandle) return;

    saveButton.disabled = true;
    saveStatus.textContent = '저장 중...';

    try {
      const title = document.getElementById('title').value.trim();
      const date = dateInput.value;
      const content = document.getElementById('content').value;

      const filename = `${date}-${slugify(title)}.md`;
      const fileContent = `---\ntitle: ${title}\ndate: ${date}\n---\n\n${content}\n`;

      await withRetry(async () => {
        const postsHandle = await rootHandle.getDirectoryHandle('posts', { create: true });
        const fileHandle = await postsHandle.getFileHandle(filename, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(fileContent);
        await writable.close();
      });

      await withRetry(() => regeneratePostsJson(rootHandle));

      saveStatus.textContent = `저장 완료! (${filename}) 목록 페이지에서 확인하세요.`;
      postForm.reset();
      dateInput.value = new Date().toISOString().slice(0, 10);
    } catch (err) {
      saveStatus.textContent = `저장에 실패했습니다: ${err.name} - ${err.message}`;
      console.error(err);
    } finally {
      saveButton.disabled = false;
    }
  });

  async function regeneratePostsJson(rootHandle) {
    const postsHandle = await rootHandle.getDirectoryHandle('posts', { create: true });
    const posts = [];

    for await (const [name, handle] of postsHandle.entries()) {
      if (handle.kind !== 'file' || !name.endsWith('.md')) continue;
      const file = await handle.getFile();
      const text = await file.text();
      const { meta, body } = parseFrontMatter(text);
      posts.push({
        file: name,
        title: meta.title || name.replace(/\.md$/, ''),
        date: meta.date || '',
        excerpt: meta.excerpt || extractExcerpt(body),
      });
    }

    posts.sort((a, b) => (a.date < b.date ? 1 : -1));

    const postsJsonHandle = await rootHandle.getFileHandle('posts.json', { create: true });
    const writable = await postsJsonHandle.createWritable();
    await writable.write(JSON.stringify(posts, null, 2));
    await writable.close();
  }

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
      .replace(/[#*`>_~\-[\]()!]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    return text.length > maxLength ? text.slice(0, maxLength) + '...' : text;
  }

  function slugify(title) {
    const slug = title
      .trim()
      .replace(/[\\/:*?"<>|]/g, '')
      .replace(/\s+/g, '-');
    return slug || 'untitled';
  }
});
