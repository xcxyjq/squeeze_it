// 评论区：读取 / 保存修改与更新建议。默认最新在前，可切换为最早在前；发表成功后新评论始终出现在最上方。

const MAX_NAME = 24;
const MAX_BODY = 500;

function formatTime(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const day = `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  return date.getFullYear() === now.getFullYear() ? day : `${date.getFullYear()}-${day}`;
}

function errorMessage(code, status) {
  switch (code) {
    case 'empty_comment':
      return '评论内容不能为空，写点建议再发表吧。';
    case 'too_long':
      return `评论最多 ${MAX_BODY} 个字，请精简一下。`;
    case 'rate_limited':
      return '发表得太快啦，休息几分钟再试。';
    case 'too_large':
      return '内容太长啦，请精简一下。';
    case 'invalid_json':
    case 'invalid_payload':
      return '提交内容格式有问题，请刷新页面后再试。';
    default:
      return status === 0 ? '网络好像开小差了，请稍后再试。' : '评论区暂时不可用，请稍后再试。';
  }
}

export function initComments() {
  const form = document.querySelector('#commentForm');
  const list = document.querySelector('#commentList');
  const empty = document.querySelector('#commentEmpty');
  const hint = document.querySelector('#commentHint');
  const orderBtn = document.querySelector('#commentsOrderBtn');
  const nameInput = document.querySelector('#commentName');
  const bodyInput = document.querySelector('#commentBody');
  const submitBtn = document.querySelector('#commentSubmit');
  if (!form || !list || !orderBtn) return;

  let order = 'desc'; // desc = 最新在前，asc = 最早在前
  let comments = [];
  let submitting = false;
  let loading = false;

  function setHint(text, tone = '') {
    if (!hint) return;
    hint.textContent = text;
    hint.dataset.tone = tone;
  }

  function syncOrderButton() {
    const newestFirst = order === 'desc';
    orderBtn.textContent = newestFirst ? '时间：最新在前 ↓' : '时间：最早在前 ↑';
    orderBtn.setAttribute('aria-pressed', newestFirst ? 'true' : 'false');
    orderBtn.title = newestFirst ? '点击切换为最早在前' : '点击切换为最新在前';
  }

  function sortComments() {
    const dir = order === 'asc' ? 1 : -1;
    comments.sort((a, b) => {
      const ta = Date.parse(a.createdAt) || 0;
      const tb = Date.parse(b.createdAt) || 0;
      if (ta !== tb) return (ta - tb) * dir;
      return ((a.id || 0) - (b.id || 0)) * dir;
    });
  }

  function render() {
    sortComments();
    list.replaceChildren();
    if (empty) empty.hidden = comments.length > 0;
    comments.forEach((item) => {
      const article = document.createElement('article');
      article.className = 'comment-item';

      const head = document.createElement('div');
      head.className = 'comment-item-head';

      const avatar = document.createElement('span');
      avatar.className = 'comment-avatar';
      avatar.setAttribute('aria-hidden', 'true');
      const name = (item.name || '匿名捏捏').trim() || '匿名捏捏';
      avatar.textContent = Array.from(name)[0].toUpperCase();

      const author = document.createElement('strong');
      author.className = 'comment-author';
      author.textContent = name;

      const time = document.createElement('time');
      time.className = 'comment-time';
      time.dateTime = item.createdAt || '';
      time.textContent = formatTime(item.createdAt);

      head.append(avatar, author, time);

      const body = document.createElement('p');
      body.className = 'comment-text';
      body.textContent = item.body || '';

      article.append(head, body);
      list.appendChild(article);
    });
  }

  async function load() {
    if (loading) return;
    loading = true;
    if (empty) empty.hidden = true;
    try {
      const response = await fetch(`/api/comments?order=${order}`, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        credentials: 'same-origin',
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data || !data.ok) throw new Error('bad response');
      comments = Array.isArray(data.comments) ? data.comments : [];
      render();
    } catch (error) {
      console.warn('[捏它吧] 评论区加载失败：', error);
      if (list.childElementCount === 0) {
        const fail = document.createElement('p');
        fail.className = 'comment-fail';
        fail.textContent = '评论区暂时加载失败，稍后再来看看吧。';
        list.replaceChildren(fail);
      }
      if (empty) empty.hidden = true;
    } finally {
      loading = false;
    }
  }

  orderBtn.addEventListener('click', () => {
    order = order === 'desc' ? 'asc' : 'desc';
    syncOrderButton();
    sortComments();
    render();
    load();
  });

  if (bodyInput) {
    bodyInput.addEventListener('input', () => {
      const remaining = MAX_BODY - bodyInput.value.length;
      if (remaining <= 80) setHint(`还可以输入 ${Math.max(0, remaining)} 个字。`);
      else if (hint && hint.dataset.tone === 'error') setHint('评论会保存在本站，最新发表的排在最上方。');
    });
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submitting) return;
    const body = (bodyInput?.value || '').trim();
    const name = (nameInput?.value || '').trim().slice(0, MAX_NAME);
    if (!body) {
      setHint('评论内容不能为空，写点建议再发表吧。', 'error');
      bodyInput?.focus();
      return;
    }
    if (body.length > MAX_BODY) {
      setHint(`评论最多 ${MAX_BODY} 个字，请精简一下。`, 'error');
      bodyInput?.focus();
      return;
    }

    submitting = true;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = '发表中…';
    }
    setHint('正在保存你的建议…');
    try {
      const response = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        cache: 'no-store',
        credentials: 'same-origin',
        body: JSON.stringify({ name, body }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data || !data.ok) {
        setHint(errorMessage(data?.error, response.status), 'error');
        return;
      }
      // 新评论永远出现在列表最上方：发表后切回“最新在前”并按时间重排
      order = 'desc';
      syncOrderButton();
      comments = [data.comment, ...comments];
      render();
      if (bodyInput) bodyInput.value = '';
      setHint('建议已保存，新评论排在最上方啦。', 'success');
      if (nameInput) nameInput.blur();
    } catch (error) {
      console.warn('[捏它吧] 发表评论失败：', error);
      setHint(errorMessage('', 0), 'error');
    } finally {
      submitting = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = '发表建议';
      }
    }
  });

  syncOrderButton();
  load();
}
