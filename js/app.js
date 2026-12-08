import { loadDesktop } from './data.js';

const $ = (sel) => document.querySelector(sel);
const els = {
  wallpaper: $('#wallpaper'),
  name: $('#site-name'),
  menu: $('#menu'),
  menuToggle: $('#menu-toggle'),
  clock: $('#clock'),
  icons: $('#icons'),
  scrim: $('#scrim'),
  win: $('#window'),
  winBar: $('#window-bar'),
  winTitle: $('#window-title'),
  winBody: $('#window-body'),
  winClose: $('#window-close'),
};

let data;
let admin = false;
let lastFocus = null;
let closeTimer = null;
let pendingClose = false;

init();

async function init() {
  try {
    data = await loadDesktop();
  } catch (err) {
    console.error(err);
    els.icons.innerHTML = '';
    const p = document.createElement('p');
    p.className = 'load-error';
    p.textContent = '바탕화면 설정을 불러오지 못했어요. data/desktop.json 파일을 확인해 주세요.';
    els.icons.replaceWith(p);
    return;
  }

  admin = data.features.adminPreview &&
    (new URLSearchParams(location.search).has('admin') || location.hash === '#edit-desktop');

  document.title = data.site.title;
  $('#page-title').textContent = data.site.title;
  els.name.textContent = data.site.name;

  applyWallpaper(data.wallpaper);
  renderMenu();
  renderIcons();
  startClock();
  bindWindowEvents();

  window.addEventListener('hashchange', route);
  route();
}

/* ---------- 바탕화면 ---------- */

function applyWallpaper(wp) {
  const s = els.wallpaper.style;
  s.background = '';
  if (wp.type === 'image') {
    s.backgroundImage = `url("${wp.value}")`;
    s.backgroundSize = 'cover';
    s.backgroundPosition = 'center';
  } else {
    s.background = wp.value;
  }
}

function renderMenu() {
  els.menu.replaceChildren();
  const items = [...data.menu];
  if (admin) items.push({ label: '꾸미기 (미리보기)', open: 'edit-desktop', admin: true });

  for (const item of items) {
    const li = document.createElement('li');
    let el;
    if (item.href) {
      el = document.createElement('a');
      el.href = item.href;
      if (/^https?:/.test(item.href)) { el.target = '_blank'; el.rel = 'noopener'; }
    } else {
      el = document.createElement('button');
      el.type = 'button';
      el.addEventListener('click', () => { closeMenu(); openWindow(item.open); });
    }
    el.textContent = item.label;
    if (item.admin) el.classList.add('is-admin');
    li.append(el);
    els.menu.append(li);
  }

  els.menuToggle.addEventListener('click', () => {
    const open = !els.menu.classList.contains('is-open');
    els.menu.classList.toggle('is-open', open);
    els.menuToggle.setAttribute('aria-expanded', String(open));
  });
}

function closeMenu() {
  els.menu.classList.remove('is-open');
  els.menuToggle.setAttribute('aria-expanded', 'false');
}

function renderIcons() {
  els.icons.replaceChildren();
  for (const icon of data.icons) {
    if (icon.hidden) continue;
    const li = document.createElement('li');
    let el;

    if (icon.action === 'link') {
      el = document.createElement('a');
      el.href = icon.href;
      el.target = '_blank';
      el.rel = 'noopener';
    } else if (icon.action === 'window') {
      el = document.createElement('button');
      el.type = 'button';
      el.addEventListener('click', () => openWindow(icon.window));
    } else {
      el = document.createElement('div');
      el.classList.add('icon--deco');
    }
    el.classList.add('icon');

    const img = document.createElement('img');
    img.className = 'icon__img';
    img.src = icon.image;
    img.alt = '';
    if (icon.tilt) img.style.transform = `rotate(${icon.tilt}deg)`;

    const label = document.createElement('span');
    label.className = 'icon__label';
    label.textContent = icon.label;
    if (icon.action === 'link') {
      const arrow = document.createElement('span');
      arrow.textContent = ' ↗';
      arrow.setAttribute('aria-label', '(새 탭)');
      label.append(arrow);
    }

    el.append(img, label);
    li.append(el);
    els.icons.append(li);
  }
}

/* ---------- 시계 ---------- */

function startClock() {
  const days = '일월화수목금토';
  const tick = () => {
    const d = new Date();
    const h = d.getHours();
    const time = `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`;
    const date = `${d.getMonth() + 1}월 ${d.getDate()}일 (${days[d.getDay()]})`;
    els.clock.dateTime = d.toISOString();
    els.clock.innerHTML = `<span class="clock__date">${date} </span>${time}`;
  };
  tick();
  setInterval(tick, 1000);
}

/* ---------- 창 (한 번에 하나만) ---------- */

// 창은 주소 끝의 #이름 으로 열고 닫습니다. (예: /#selected-work)
// 그래서 링크로 공유할 수 있고, 뒤로가기를 누르면 창이 닫힙니다.
// 창 안에서 한 단계 들어갈 때마다 기록(depth)을 남겨서,
// 브라우저 뒤로가기는 한 단계 위로, 빨간 버튼은 바탕화면으로 돌아가게 합니다.
function openWindow(id) {
  if (!id) return;
  if (location.hash === `#${id}`) { route(); return; }
  const depth = els.win.hidden ? 1 : ((history.state && history.state.depth) || 0) + 1;
  history.pushState({ depth }, '', `#${id}`);
  route();
}

function closeWindow() {
  const depth = history.state && history.state.depth;
  if (depth) {
    pendingClose = true;
    history.go(-depth);
  } else {
    history.replaceState(null, '', location.pathname + location.search);
    route();
  }
}

// 창 안의 ‹ 버튼: 한 단계 위로
function goUp(parentId) {
  const depth = history.state && history.state.depth;
  if (depth > 1) history.back();
  else { history.replaceState({ depth: 1 }, '', `#${parentId}`); route(); }
}

// 주소의 #이름 으로 어떤 창·화면을 보여 줄지 정합니다.
// Selected Work 안에서는 #selected-work(분야 폴더) → #분야id(트리+카드) → #프로젝트id(상세)
function resolve(id) {
  if (id === 'edit-desktop' && admin) return { win: settingsWindow() };
  if (data.windows[id]) {
    const win = data.windows[id];
    return win.type === 'library' ? { win, view: { level: 'root', winId: id } } : { win };
  }
  for (const [winId, win] of Object.entries(data.windows)) {
    if (win.type !== 'library') continue;
    const area = (win.areas || []).find((a) => a.id === id);
    if (area) return { win, view: { level: 'area', winId, area } };
    const project = (win.projects || []).find((p) => p.id === id);
    if (project) {
      const a = win.areas.find((x) => x.id === project.area);
      return { win, view: { level: 'project', winId, area: a, project } };
    }
  }
  return null;
}

function route() {
  if (pendingClose) {
    // 공유 링크로 바로 들어온 경우에도 창을 닫으면 바탕화면이 되도록
    pendingClose = false;
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    hideWindow();
    return;
  }
  const id = decodeURIComponent(location.hash.slice(1));
  const found = id ? resolve(id) : null;
  if (found) showWindow(found.win, found.view);
  else hideWindow();
}

function showWindow(win, view) {
  clearTimeout(closeTimer);
  const wasHidden = els.win.hidden;
  if (wasHidden) lastFocus = document.activeElement;

  els.winTitle.textContent = win.title || '';
  els.win.classList.toggle('window--small', win.size === 'small');
  els.win.classList.toggle('window--library', win.type === 'library');
  els.winBody.replaceChildren(renderContent(win, view));
  els.winBody.scrollTop = 0;

  els.win.hidden = false;
  els.win.style.transform = '';
  if (wasHidden) {
    void els.win.offsetWidth; // 열림 애니메이션
    els.win.classList.add('is-open');
    els.scrim.classList.add('is-open');
    document.body.classList.add('has-window');
    // 키보드·클릭으로 연 경우에만 닫기 버튼에 포커스 (주소로 바로 들어온 경우는 생략)
    if (lastFocus && lastFocus !== document.body) els.winClose.focus({ preventScroll: true });
  }
}

function hideWindow() {
  if (els.win.hidden) return;
  els.win.classList.remove('is-open');
  els.scrim.classList.remove('is-open');
  document.body.classList.remove('has-window');
  closeTimer = setTimeout(() => { els.win.hidden = true; }, 200);
  if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
}

function bindWindowEvents() {
  els.winClose.addEventListener('click', closeWindow);
  els.scrim.addEventListener('click', closeWindow);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !els.win.hidden) closeWindow();
    if (e.key === 'Tab' && !els.win.hidden) trapFocus(e);
  });

  // 모바일: 창 윗부분을 아래로 끌어내리면 닫힘
  let startY = null;
  els.winBar.addEventListener('touchstart', (e) => { startY = e.touches[0].clientY; }, { passive: true });
  els.winBar.addEventListener('touchmove', (e) => {
    if (startY === null) return;
    const dy = Math.max(0, e.touches[0].clientY - startY);
    els.win.style.transform = `translateY(${dy}px)`;
  }, { passive: true });
  els.winBar.addEventListener('touchend', (e) => {
    if (startY === null) return;
    const dy = e.changedTouches[0].clientY - startY;
    startY = null;
    els.win.style.transform = '';
    if (dy > 90) closeWindow();
  });
}

function trapFocus(e) {
  const f = els.win.querySelectorAll('button, a[href], input, [tabindex]:not([tabindex="-1"])');
  if (!f.length) return;
  const first = f[0];
  const last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

/* ---------- 창 내용 ---------- */

function renderContent(win, view) {
  switch (win.type) {
    case 'library': return renderLibrary(win, view);
    case 'text': return renderText(win);
    case 'projects': return renderProjects(win);
    case 'gallery': return renderGallery(win);
    case 'settings': return win.render();
    default: {
      const p = document.createElement('p');
      p.className = 'empty';
      p.textContent = '빈 폴더예요.';
      return p;
    }
  }
}

function renderText(win) {
  const box = document.createElement('div');
  box.className = 'text';
  if (win.heading) {
    const h = document.createElement('p');
    h.className = 'text__heading';
    h.textContent = win.heading;
    box.append(h);
  }
  if (win.subheading) {
    const h = document.createElement('p');
    h.className = 'text__sub';
    h.textContent = win.subheading;
    box.append(h);
  }
  for (const line of win.body || []) {
    const p = document.createElement('p');
    const parts = line.split('{email}');
    parts.forEach((part, i) => {
      p.append(part);
      if (i < parts.length - 1) {
        const a = document.createElement('a');
        a.href = `mailto:${data.site.email}`;
        a.textContent = data.site.email;
        p.append(a);
      }
    });
    box.append(p);
  }
  return box;
}

function media(item, cls) {
  if (item.video) {
    // 영상: 누르기 전에는 내려받지 않고 첫 화면(poster)만 보여 줌
    const v = document.createElement('video');
    v.src = item.video;
    if (item.poster) v.poster = item.poster;
    v.controls = true;
    v.preload = 'none';
    v.playsInline = true;
    if (cls) v.className = cls;
    v.classList.add('media-video');
    if (item.ratio) v.style.aspectRatio = item.ratio;
    v.setAttribute('aria-label', item.caption || '영상');
    return v;
  }
  if (item.src) {
    const img = document.createElement('img');
    img.src = item.src;
    img.alt = item.alt || item.caption || '';
    img.loading = 'lazy';
    if (cls) img.className = cls;
    if (item.ratio) img.style.aspectRatio = item.ratio;
    return img;
  }
  const ph = document.createElement('div');
  ph.className = `ph ${cls || ''}`;
  ph.style.aspectRatio = item.ratio || '1/1';
  return ph;
}

function renderProjects(win) {
  const wrap = document.createElement('div');
  for (const p of win.projects || []) {
    const art = document.createElement('article');
    art.className = 'project';

    const head = document.createElement('div');
    head.className = 'project__head';
    const t = document.createElement('h3');
    t.className = 'project__title';
    t.textContent = `${p.number || ''}  ${p.title || ''}`.trim();
    const meta = document.createElement('p');
    meta.append(p.meta || '');
    if (p.date) {
      const em = document.createElement('em');
      em.textContent = p.date;
      meta.append(document.createElement('br'), em);
    }
    const desc = document.createElement('p');
    desc.textContent = p.description || '';
    head.append(t, meta, desc);

    const imgs = document.createElement('div');
    imgs.className = 'project__images';
    for (const im of p.images || []) {
      const fig = document.createElement('figure');
      fig.append(media(im));
      if (im.caption) {
        const cap = document.createElement('figcaption');
        cap.textContent = im.caption;
        fig.append(cap);
      }
      imgs.append(fig);
    }

    art.append(head, imgs);
    wrap.append(art);
  }
  return wrap;
}

function renderGallery(win) {
  const grid = document.createElement('div');
  grid.className = 'gallery';
  for (const item of win.items || []) {
    const card = document.createElement(item.href ? 'a' : 'div');
    card.className = 'gallery__item';
    if (item.href) { card.href = item.href; card.target = '_blank'; card.rel = 'noopener'; }
    card.append(media({ ratio: '4/3', ...item }, 'gallery__media'));
    const cap = document.createElement('span');
    cap.className = 'gallery__cap';
    cap.textContent = item.caption || '';
    card.append(cap);
    if (item.project) {
      const go = document.createElement('button');
      go.type = 'button';
      go.className = 'gallery__go';
      go.textContent = '프로젝트 보기 ›';
      go.addEventListener('click', () => openWindow(item.project));
      card.append(go);
    }
    grid.append(card);
  }
  return grid;
}

/* ---------- Selected Work: 분야 폴더 → 트리+카드 → 상세 ---------- */

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined && text !== null) n.textContent = text;
  return n;
}

function navButton(cls, onClick) {
  const b = el('button', cls);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

function renderLibrary(win, view) {
  const wrap = el('div', 'lib');
  const { level, winId, area, project } = view;

  // 경로 표시줄
  const bar = el('div', 'lib__bar');
  const back = navButton('lib__back', () => goUp(level === 'project' ? area.id : winId));
  back.textContent = '‹';
  back.setAttribute('aria-label', '한 단계 위로');
  back.disabled = level === 'root';
  const crumbs = el('nav', 'lib__crumbs');
  crumbs.setAttribute('aria-label', '현재 위치');
  const trail = [{ id: winId, label: win.title }];
  if (area) trail.push({ id: area.id, label: area.name });
  if (project) trail.push({ id: project.id, label: project.name });
  trail.forEach((c, i) => {
    if (i) crumbs.append(el('span', 'lib__sep', '›'));
    if (i === trail.length - 1) crumbs.append(el('span', 'lib__here', c.label));
    else { const b = navButton('lib__crumb', () => openWindow(c.id)); b.textContent = c.label; crumbs.append(b); }
  });
  bar.append(back, crumbs);
  wrap.append(bar);

  if (level === 'root') {
    wrap.append(renderAreaFolders(win));
  } else {
    const split = el('div', 'lib__split');
    split.append(renderTree(win, area, project), level === 'area' ? renderAreaCards(win, area) : renderProject(project, area));
    wrap.append(split);
  }
  return wrap;
}

function projectsIn(win, areaId) {
  return (win.projects || []).filter((p) => p.area === areaId);
}

function renderAreaFolders(win) {
  const grid = el('div', 'lib__folders');
  for (const a of win.areas || []) {
    const b = navButton('lib__folder', () => openWindow(a.id));
    const img = el('img');
    img.src = 'assets/icons/folder.svg';
    img.alt = '';
    b.append(img, el('span', 'lib__folder-name', a.name), el('span', 'lib__folder-desc', a.description || ''),
             el('span', 'lib__folder-count', `프로젝트 ${projectsIn(win, a.id).length}개`));
    grid.append(b);
  }
  return grid;
}

function renderTree(win, area, project) {
  const nav = el('nav', 'lib__tree');
  nav.setAttribute('aria-label', '분야와 프로젝트');
  nav.append(el('p', 'lib__tree-title', win.title));
  for (const a of win.areas || []) {
    const open = area && a.id === area.id;
    const b = navButton('lib__tree-area' + (open && !project ? ' is-current' : ''), () => openWindow(a.id));
    b.setAttribute('aria-expanded', String(!!open));
    const img = el('img'); img.src = 'assets/icons/folder.svg'; img.alt = '';
    b.append(el('span', 'lib__caret', open ? '▾' : '▸'), img, el('span', 'lib__tree-name', a.name),
             el('span', 'lib__tree-count', String(projectsIn(win, a.id).length)));
    nav.append(b);
    if (open) {
      for (const p of projectsIn(win, a.id)) {
        const pb = navButton('lib__tree-project' + (project && p.id === project.id ? ' is-current' : ''), () => openWindow(p.id));
        pb.textContent = p.name;
        nav.append(pb);
      }
    }
  }
  return nav;
}

function thumb(p) {
  if (p.thumbnail) {
    const img = el('img', 'lib__thumb');
    img.src = p.thumbnail; img.alt = ''; img.loading = 'lazy';
    return img;
  }
  // 썸네일이 없으면 프로젝트 색 + 아이콘으로 대신
  const box = el('div', 'lib__thumb lib__thumb--empty');
  box.style.setProperty('--tint', p.color || '#999');
  const img = el('img'); img.src = p.icon; img.alt = '';
  box.append(img);
  return box;
}

function tagList(items) {
  const ul = el('ul', 'lib__tags');
  for (const t of items || []) ul.append(el('li', '', t));
  return ul;
}

function renderAreaCards(win, area) {
  const main = el('div', 'lib__main');
  const head = el('div', 'lib__head');
  head.append(el('h3', 'lib__title', area.name), el('p', 'lib__desc', `${area.description || ''} · ${projectsIn(win, area.id).length}개`));
  const grid = el('div', 'lib__cards');
  for (const p of projectsIn(win, area.id)) {
    const card = navButton('lib__card', () => openWindow(p.id));
    const name = el('span', 'lib__card-name');
    name.append(el('span', 'lib__no', p.number), document.createTextNode(' ' + p.name));
    name.querySelector('.lib__no').style.color = p.color || '';
    card.append(thumb(p), name, el('span', 'lib__card-sum', p.summary), tagList((p.stack || []).slice(0, 3)));
    grid.append(card);
  }
  main.append(head, grid);
  return main;
}

function renderProject(p, area) {
  const main = el('article', 'lib__main lib__detail');
  const head = el('div', 'lib__phead');
  const icon = el('img', 'lib__picon'); icon.src = p.icon; icon.alt = '';
  const titles = el('div');
  const eyebrow = el('p', 'lib__eyebrow', `${p.number} · ${area.name}`);
  eyebrow.style.color = p.color || '';
  const h = el('h3', 'lib__title', p.name);
  if (p.subtitle) h.append(el('span', 'lib__sub', ' ' + p.subtitle));
  titles.append(eyebrow, h);
  if (p.award) titles.append(el('p', 'lib__award', p.award));
  head.append(icon, titles);
  main.append(head, el('p', 'lib__summary', p.summary));
  main.append(el('p', 'lib__meta', [p.kind, p.date].filter(Boolean).join(' · ')));
  if (p.stats && p.stats.length) {
    const row = el('dl', 'lib__stats');
    for (const st of p.stats) {
      const cell = el('div', 'lib__stat' + (st.accent ? ' is-accent' : ''));
      cell.append(el('dt', '', st.label), el('dd', '', st.value));
      row.append(cell);
    }
    main.append(row);
  }
  if (p.role) { const r = el('p', 'lib__role'); r.append(el('b', '', '역할 '), p.role); main.append(r); }

  if (p.highlights && p.highlights.length) {
    main.append(el('p', 'lib__label', '핵심 기술'));
    const ul = el('ul', 'lib__bullets');
    for (const h2 of p.highlights) ul.append(el('li', h2.startsWith('[') ? 'is-todo' : '', h2));
    main.append(ul);
  }
  if (p.result) { const r = el('p', 'lib__result'); r.append(el('b', '', '결과 '), p.result); main.append(r); }
  main.append(tagList(p.stack));
  if (p.links && p.links.length) {
    const links = el('div', 'lib__links');
    p.links.forEach((l, i) => {
      const a = el('a', 'lib__link' + (i === 0 ? ' is-primary' : ''), `${l.label} ↗`);
      a.href = l.href; a.target = '_blank'; a.rel = 'noopener';
      links.append(a);
    });
    main.append(links);
  }
  if (p.images && p.images.length) {
    const imgs = el('div', 'lib__images' + (p.images.length === 1 ? ' is-single' : ''));
    for (const im of p.images) {
      const fig = el('figure', im.wide ? 'is-wide' : '');
      fig.append(media(im));
      if (im.caption) fig.append(el('figcaption', '', im.caption));
      imgs.append(fig);
    }
    main.append(imgs);
  }
  return main;
}

/* ---------- 꾸미기 미리보기 (주소 끝에 ?admin 또는 #edit-desktop) ----------
   여기서 바꾼 내용은 저장되지 않습니다. 마음에 들면
   'JSON 복사'로 설정을 복사해 data/desktop.json에 붙여 넣으세요.
   2안으로 갈 때 이 창에 로그인과 저장 기능을 붙입니다. */

function settingsWindow() {
  return {
    title: '바탕화면 꾸미기 (미리보기)',
    size: 'large',
    type: 'settings',
    render: renderSettings,
  };
}

function renderSettings() {
  const box = document.createElement('div');
  box.className = 'settings';

  const note = document.createElement('p');
  note.className = 'settings__note';
  note.textContent = '여기서 바꾼 건 미리보기예요. 마음에 들면 아래 ‘JSON 복사’를 눌러 data/desktop.json에 붙여 넣으세요.';

  // 배경
  const wpSec = document.createElement('section');
  wpSec.innerHTML = '<h3>바탕화면</h3>';
  const wpGrid = document.createElement('div');
  wpGrid.className = 'settings__wallpapers';
  for (const preset of data.wallpaperPresets) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'settings__wp';
    b.setAttribute('aria-label', preset.name);
    b.style.background = preset.type === 'image' ? `center / cover url("${preset.value}")` : preset.value;
    if (preset.value === data.wallpaper.value) b.classList.add('is-active');
    b.addEventListener('click', () => {
      data.wallpaper = { type: preset.type, value: preset.value };
      applyWallpaper(data.wallpaper);
      wpGrid.querySelectorAll('.is-active').forEach((x) => x.classList.remove('is-active'));
      b.classList.add('is-active');
    });
    wpGrid.append(b);
  }
  wpSec.append(wpGrid);

  // 아이콘
  const icSec = document.createElement('section');
  icSec.innerHTML = '<h3>아이콘</h3>';
  const list = document.createElement('ul');
  list.className = 'settings__icons';
  for (const icon of data.icons) {
    const li = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = icon.label;
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.textContent = icon.hidden ? '보이기' : '숨기기';
    toggle.addEventListener('click', () => {
      icon.hidden = !icon.hidden;
      toggle.textContent = icon.hidden ? '보이기' : '숨기기';
      renderIcons();
    });
    li.append(name, toggle);
    list.append(li);
  }
  icSec.append(list);

  const copy = document.createElement('button');
  copy.type = 'button';
  copy.className = 'settings__copy';
  copy.textContent = 'JSON 복사 (wallpaper + icons)';
  copy.addEventListener('click', async () => {
    const out = JSON.stringify({ wallpaper: data.wallpaper, icons: data.icons }, null, 2);
    try {
      await navigator.clipboard.writeText(out);
      copy.textContent = '복사했어요';
    } catch {
      const ta = document.createElement('textarea');
      ta.value = out;
      ta.className = 'settings__out';
      copy.after(ta);
      ta.select();
    }
  });

  const cols = document.createElement('div');
  cols.className = 'settings__cols';
  cols.append(wpSec, icSec);
  box.append(note, cols, copy);
  return box;
}
