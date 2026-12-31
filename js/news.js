/* posts: a feed you can scroll. posts are github issues in the site's own repository, opened by purple and labelled "news",
   so a new one is on the site moments after it is posted: nothing to build, nothing to upload. hearts and replies are the
   issue's own. with a key saved at #announce, there is a box on top to post from.
   if github cannot be reached, the posts in data.js are shown on their own */
(() => {
  const { $, $$, still } = OP, REPO = 'ObviouslyPurplee/obviouslypurplee.github.io', BY = 'ObviouslyPurplee', API = `https://api.github.com/repos/${REPO}/issues`, HEAD = { accept: 'application/vnd.github+json' };
  const N = OP.newsroom = { open: false }, feed = $('#post-list'), pill = $('#more-new'), flash = $('#flash'), dot = $('#bar nav a[href="#posts"]'), box = $('#announce');
  const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) || '' : v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { return ''; } };
  const esc = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), plural = (n, s) => `${n} ${s}${n === 1 ? '' : 's'}`;
  const ago = d => { const m = (Date.now() - d) / 6e4, now = new Date(); return m < 1 ? 'now' : m < 60 ? `${Math.floor(m)}m` : m < 1440 ? `${Math.floor(m / 60)}h` : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(d.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }) }); };
  const rich = s => esc(s).replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>').replace(/(^|\s)(https?:\/\/)([^\s<]+)/g, (_, a, b, c) => `${a}<a href="${b}${c}" target="_blank" rel="noopener">${c.length > 34 ? c.slice(0, 32) + '…' : c.replace(/\/$/, '')}</a>`).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|\s)@(\w{2,30})/g, '$1<a href="https://x.com/$2" target="_blank" rel="noopener">@$2</a>').replace(/\n{3,}/g, '\n\n').replace(/\n/g, '<br>');
  const base = OP.news.map((n, i) => ({ id: 'a' + i, who: n.who, face: OP.thumb(n.pic), at: new Date(n.date), text: n.text, pics: [] })), order = l => l.sort((a, b) => b.at - a.at); let live = [], waiting = [], fresh = [], known = null, token = store('op-key');

  const parse = i => { // an issue: its pictures are taken out of the words and shown under them
    const pics = [], head = i.title.trim(), body = (i.body || '').replace(/<!--[\s\S]*?-->/g, '').replace(/!\[[^\]]*\]\((https:\/\/[^\s)]+)\)|<img[^>]*src="(https:\/\/[^"]+)"[^>]*>/g, (_, a, b) => { pics.push(a || b); return ''; }).trim(), lead = head.replace(/…$/, '');
    return { id: i.number, who: 'purple', face: OP.thumb('2026pfp'), at: new Date(i.created_at), text: !body ? head : body.replace(/\s+/g, ' ').startsWith(lead) ? body : `**${head}**\n${body}`, pics: pics.slice(0, 4), url: `https://github.com/${REPO}/issues/${i.number}`, likes: (i.reactions?.heart || 0) + (i.reactions?.['+1'] || 0), replies: i.comments || 0 };
  };
  const DAISY = `<svg viewBox="-13 -13 26 26" fill="currentColor" aria-hidden="true">${[0, 60, 120, 180, 240, 300].map(a => `<ellipse cy="-7.4" rx="3.1" ry="5" transform="rotate(${a})" fill="none" stroke="currentColor" stroke-width="1.7"/>`).join('')}<circle r="2.6"/></svg>`, TALK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11h-8l-5 4v-4H4z"/></svg>', LINK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4M8 7.5L12 3.5l4 4M5 13v7h14v-7"/></svg>';
  const card = p => `<article class="post${fresh.includes(p.id) ? ' in' : ''}" id="post-${p.id}"><img src="${p.face}" alt=""><div><div class="by"><b>${p.who}</b>${p.who === 'purple' ? '<span>@obviouslypurple</span>' : ''}<a href="#post-${p.id}"><time datetime="${p.at.toISOString()}" title="${p.at.toLocaleString()}">${ago(p.at)}</time></a></div><div class="tx">${rich(p.text)}</div>${p.pics.length ? `<div class="pics" data-n="${p.pics.length}">${p.pics.map(u => `<button data-pic aria-label="enlarge the picture"><img src="${esc(u)}" alt="" loading="lazy" decoding="async"></button>`).join('')}</div>` : ''}<div class="acts">${p.url ? `<a href="${p.url}" target="_blank" rel="noopener" aria-label="${plural(p.replies, 'reply').replace('replys', 'replies')}. reply on github">${TALK}${p.replies || ''}</a><a class="like" href="${p.url}" target="_blank" rel="noopener" aria-label="${plural(p.likes, 'like')}. like it on github">${DAISY}${p.likes || ''}</a>` : ''}<button data-copy="${p.id}" aria-label="copy a link to this post">${LINK}<span></span></button></div></div></article>`;
  const draw = () => { feed.innerHTML = order([...live, ...base]).map(card).join(''); fresh = []; };
  const mark = () => { const t = live[0]?.at.getTime() || 0; if (N.open) store('op-news', t); dot.classList.toggle('fresh', !N.open && t > +store('op-news')); };
  const letIn = () => { fresh = waiting.map(p => p.id); live = order([...waiting, ...live]); waiting = []; pill.hidden = true; draw(); mark(); };
  pill.onclick = () => { letIn(); scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }); };
  document.addEventListener('click', e => { const b = e.target.closest('[data-pic]'), c = e.target.closest('[data-copy]'); if (b) { const d = $('#pic'); $('img', d).src = $('img', b).src; d.showModal(); } if (c) { navigator.clipboard?.writeText(`${location.origin}${location.pathname}#post-${c.dataset.copy}`).then(() => { $('span', c).textContent = 'link copied'; setTimeout(() => { $('span', c).textContent = ''; }, 1600); }).catch(() => {}); } });

  /* look for something new: when you arrive, and every so often while the page is being looked at */
  let last = 0; const look = async () => {
    if (document.hidden || Date.now() - last < 55e3) return; last = Date.now();
    try {
      const r = await fetch(`${API}?creator=${BY}&labels=news&state=open&per_page=50`, { headers: HEAD, cache: 'no-cache' }); if (!r.ok) return;
      const list = (await r.json()).filter(i => !i.pull_request && i.user?.login === BY).map(parse), added = known && list.filter(p => !known.has(p.id)), ids = new Set(added?.map(p => p.id)); known = new Set([...(known || []), ...list.map(p => p.id)]);
      const held = new Set(waiting.map(p => p.id)); live = list.filter(p => !ids.has(p.id) && !held.has(p.id)); waiting = [...(added || []), ...waiting].filter(p => list.some(q => q.id === p.id)); if (waiting.length && (!N.open || scrollY < 300)) letIn(); else { draw(); mark(); } pill.hidden = !waiting.length; pill.textContent = `show ${plural(waiting.length, 'new post')}`; if (added?.length && !N.open) say(added[0]); if (!added) point();
    } catch (e) {}
  };
  /* someone is elsewhere on the site when it goes up: it comes on as a subtitle */
  let gone = 0; const say = p => { flash.innerHTML = `<a href="#posts"><small>just posted</small>${esc(p.text.replace(/\*\*/g, '').slice(0, 110))}${p.text.length > 110 ? '…' : ''}</a>`; flash.classList.add('on'); clearTimeout(gone); gone = setTimeout(() => flash.classList.remove('on'), 14000); };
  flash.onclick = () => flash.classList.remove('on');
  const point = () => { const id = /^#(?:news|post)-(\w+)$/.exec(location.hash)?.[1], p = id && $('#post-' + CSS.escape(id)); if (p) { p.scrollIntoView({ block: 'center' }); p.classList.add('lit'); } };
  N.show = on => { if (on) setTimeout(point, 120); if (on === N.open) return; N.open = on; if (on) { flash.classList.remove('on'); draw(); mark(); last = Math.min(last, Date.now() - 2e4); look(); } };
  draw(); setTimeout(look, 1200); setInterval(look, 9e4); document.addEventListener('visibilitychange', look); addEventListener('focus', look);

  /* ---------- posting. #announce asks for a key once, and then the box is on top of the feed ---------- */
  const form = $('#say'), text = $('#say-text'), out = $('#say-out'), go = $('#say-go'), key = $('#an-key'), hub = body => `https://github.com/${REPO}/issues/new?${new URLSearchParams({ labels: 'news', title: '', body })}`;
  const state = () => { form.hidden = !token; }; state(); $('#an-hub').href = hub('');
  const ask = () => { if (location.hash !== '#announce') return; history.replaceState(null, '', '#posts'); dispatchEvent(new HashChangeEvent('hashchange')); if (token) return void text.focus(); $('#an-out').textContent = ''; if (!box.open) box.showModal(); key.focus(); }; addEventListener('hashchange', ask); N.ask = ask;
  const count = () => { const n = text.value.trim().length; go.disabled = !n; $('#say-n').textContent = n > 800 ? 1000 - n : ''; }; text.oninput = count; text.onkeydown = e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) form.requestSubmit(); };
  form.onsubmit = async e => {
    e.preventDefault(); const body = text.value.trim(), flat = body.replace(/\s+/g, ' '), title = flat.length > 70 ? flat.slice(0, 69) + '…' : flat; if (!body) return; go.disabled = true; out.textContent = 'posting'; let r; try { r = await fetch(API, { method: 'POST', headers: { ...HEAD, authorization: `Bearer ${token}` }, body: JSON.stringify({ title, body, labels: ['news'] }) }); } catch (err) {}
    if (r?.ok) { const p = parse(await r.json()); known?.add(p.id); waiting = [p]; text.value = ''; out.textContent = ''; letIn(); return count(); } go.disabled = false; out.textContent = !r ? 'could not reach github. try again?' : /40[134]/.test(r.status) ? 'github did not accept your key. sign out and paste a new one.' : `github said no (${r.status}).`;
  };
  $('#say-forget').onclick = () => { token = ''; store('op-key', null); out.textContent = ''; state(); };
  $('#an-form').onsubmit = e => { e.preventDefault(); const v = key.value.trim(); if (!v) return; token = v; key.value = ''; store('op-key', v); state(); box.close(); text.focus(); };
})();
