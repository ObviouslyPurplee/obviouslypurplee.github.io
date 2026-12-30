/* news. the newest announcement is the line under a full-screen shot, and the ones before it are below.
   announcements are github issues in the site's own repository, opened by purple and labelled "news", so a new one is on the
   site moments after it is posted: nothing to build, nothing to upload. #announce is where they are written.
   if github cannot be reached, the posts in data.js are shown on their own */
(() => {
  const { $, $$, wait, still, world: W } = OP, REPO = 'ObviouslyPurplee/obviouslypurplee.github.io', BY = 'ObviouslyPurplee', API = `https://api.github.com/repos/${REPO}/issues`;
  const N = OP.newsroom = { open: false }, first = $('#news-now'), rest = $('#posts'), flash = $('#flash'), dot = $('#bar nav a[href="#news"]');
  const esc = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), day = d => d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const ago = d => { const m = (Date.now() - d) / 6e4; return m < 2 ? 'just now' : m < 60 ? `${Math.round(m)} minutes ago` : m < 1440 ? `${Math.round(m / 60)} ${m < 90 ? 'hour' : 'hours'} ago` : day(d); };
  const link = s => esc(s).replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>').replace(/(^|\s)(https?:\/\/[^\s<]+)/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\n+/g, '<br>');
  const base = OP.news.map(n => ({ id: n.date, who: n.who, face: OP.thumb(n.pic), at: new Date(n.date), text: n.text })); let posts = base, seen = null, fresh = false;
  try { seen = +localStorage.getItem('op-news') || 0; } catch (e) {}

  const parse = i => { // an issue: the title is the headline, and the first picture in it goes on show
    let body = i.body || '', pic = ''; body = body.replace(/<!--[\s\S]*?-->/g, '').replace(/!\[[^\]]*\]\((https:\/\/[^\s)]+)\)|<img[^>]*src="(https:\/\/[^"]+)"[^>]*>/g, (_, a, b) => { pic ||= a || b; return ''; }).trim();
    return { id: i.number, who: 'purple', face: OP.thumb('2026pfp'), at: new Date(i.created_at), head: i.title.trim(), text: body, pic, live: 1 };
  };
  const words = p => `${p.head ? `<b>${link(p.head)}</b>` : ''}${p.text ? `<span>${link(p.text)}</span>` : ''}`;
  const draw = () => {
    const [a, ...b] = posts; first.innerHTML = `<p class="when"><i></i>${p_(a)}</p><div class="line${a.head ? '' : ' plain'}">${words(a)}</div>${a.pic ? `<button class="shot-pic" aria-label="enlarge the picture"><img src="${esc(a.pic)}" alt="" decoding="async"></button>` : ''}`;
    first.classList.toggle('live', Date.now() - a.at < 864e5);
    rest.innerHTML = b.map((p, n) => `<article class="post" style="--n:${n}"><div class="by"><img src="${p.face}" alt=""><p>${p.who}<time>${ago(p.at)}</time></p></div><div class="line${p.head ? '' : ' plain'}">${words(p)}</div>${p.pic ? `<button class="shot-pic" aria-label="enlarge the picture"><img src="${esc(p.pic)}" alt="" loading="lazy" decoding="async"></button>` : ''}</article>`).join('');
  };
  const p_ = p => `${p.who} · <time>${ago(p.at)}</time>`;
  const mark = () => { const t = posts[0].at.getTime(); if (N.open) { seen = t; fresh = false; try { localStorage.setItem('op-news', t); } catch (e) {} } else fresh = posts[0].live && t > seen; dot.classList.toggle('fresh', fresh); };
  document.addEventListener('click', e => { const b = e.target.closest('.shot-pic'); if (b) { const d = $('#pic'); $('img', d).src = $('img', b).src; d.showModal(); } });

  /* look for something new: when you arrive, and every so often while the page is being looked at */
  let last = 0, top = null; const look = async () => {
    if (document.hidden || Date.now() - last < 55e3) return; last = Date.now();
    try {
      const r = await fetch(`${API}?creator=${BY}&labels=news&state=open&per_page=30`, { headers: { accept: 'application/vnd.github+json' }, cache: 'no-cache' }); if (!r.ok) return;
      const list = (await r.json()).filter(i => !i.pull_request && i.user && i.user.login === BY).map(parse), was = top; top = list[0]?.id ?? 0; posts = [...list, ...base].sort((a, b) => b.at - a.at); draw(); mark();
      if (was !== null && top > was) { if (N.open) { first.classList.remove('in'); void first.offsetWidth; first.classList.add('in'); } else say(posts[0]); }
    } catch (e) {}
  };
  /* someone is on the site when it goes up: it comes on as a subtitle, wherever they are */
  let gone = 0; const say = p => { flash.innerHTML = `<a href="#news"><small>just in</small>${esc(p.head || p.text)}</a>`; flash.classList.add('on'); clearTimeout(gone); gone = setTimeout(() => flash.classList.remove('on'), 14000); };
  flash.onclick = () => flash.classList.remove('on');
  N.show = on => { if (on === N.open) return; N.open = on; if (on) { flash.classList.remove('on'); draw(); mark(); last = Math.min(last, Date.now() - 2e4); look(); } };
  draw(); setTimeout(look, 1200); setInterval(look, 9e4); document.addEventListener('visibilitychange', look); addEventListener('focus', look);

  /* ---------- #announce: write it here. it goes up as a github issue, either through github's own page or straight from here ---------- */
  const box = $('#announce'), head = $('#an-head'), text = $('#an-text'), key = $('#an-key'), out = $('#an-out'), go = $('#an-go'); let token = ''; try { token = localStorage.getItem('op-key') || ''; } catch (e) {}
  const state = () => { box.classList.toggle('keyed', !!token); go.textContent = token ? 'announce it' : 'continue on github'; };
  const ask = () => { if (location.hash !== '#announce') return; history.replaceState(null, '', '#news'); dispatchEvent(new HashChangeEvent('hashchange')); state(); out.textContent = ''; if (!box.open) box.showModal(); head.focus(); };
  addEventListener('hashchange', ask); N.ask = ask;
  $('#an-form').onsubmit = async e => {
    e.preventDefault(); const title = head.value.trim(), body = text.value.trim(); if (!title) return head.focus();
    if (!token) { open(`https://github.com/${REPO}/issues/new?${new URLSearchParams({ labels: 'news', title, body })}`, '_blank', 'noopener'); out.textContent = 'press "create" on github and it is live.'; return; }
    go.disabled = true; out.textContent = 'putting it up'; let r; try { r = await fetch(API, { method: 'POST', headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${token}` }, body: JSON.stringify({ title, body, labels: ['news'] }) }); } catch (err) {} go.disabled = false;
    if (!r || !r.ok) { out.textContent = !r ? 'could not reach github. try again?' : r.status === 401 || r.status === 403 || r.status === 404 ? 'github did not accept that key. make a new one below.' : `github said no (${r.status}).`; if (r && r.status < 405) { token = ''; try { localStorage.removeItem('op-key'); } catch (err) {} state(); } return; }
    posts = [parse(await r.json()), ...posts]; top = posts[0].id; draw(); mark(); head.value = text.value = ''; out.textContent = 'it is live.'; await wait(900); box.close(); scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
  };
  $('#an-save').onclick = () => { const v = key.value.trim(); if (!v) return key.focus(); token = v; key.value = ''; try { localStorage.setItem('op-key', v); } catch (e) {} out.textContent = 'saved on this device only.'; state(); };
  $('#an-forget').onclick = () => { token = ''; try { localStorage.removeItem('op-key'); } catch (e) {} out.textContent = 'forgotten.'; state(); };
})();
