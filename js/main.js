document.addEventListener('DOMContentLoaded', async () => {
  const listEl = document.getElementById('post-list');

  try {
    const res = await fetch('posts.json');
    const posts = await res.json();

    if (posts.length === 0) {
      listEl.innerHTML = '<li class="empty-state">아직 작성된 글이 없습니다.</li>';
      return;
    }

    listEl.innerHTML = posts
      .map(
        (post) => `
        <li>
          <a class="post-card" href="post.html?file=${encodeURIComponent(post.file)}">
            <h2>${escapeHtml(post.title)}</h2>
            <div class="post-date">${escapeHtml(post.date)}</div>
            <p class="post-excerpt">${escapeHtml(post.excerpt)}</p>
          </a>
        </li>
      `
      )
      .join('');
  } catch (err) {
    listEl.innerHTML = '<li class="empty-state">글 목록을 불러오지 못했습니다.</li>';
    console.error(err);
  }
});

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
