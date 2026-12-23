'use strict';

const $ = selector => document.querySelector(selector);
const paths = {
  search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  star: '<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/>',
  back: '<path d="m10 5-7 7 7 7M3 12h18"/>',
  scroll: '<path d="M5 3h13a3 3 0 0 1 3 3v3h-5M8 21h10a3 3 0 0 1-3-3v-2H2v2a3 3 0 0 0 3 3h3ZM5 16V6a3 3 0 0 1 3-3m10 0a3 3 0 0 0-3 3v10M8 8h4m-4 4h4"/>',
  book: '<path d="M12 6C9 4 5 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-4-1-7 0-10 2Zm0 0v15M5 8l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1"/>',
  mute: '<path d="M11 4 5 9H2v6h3l6 5ZM16 9l6 6m-6 0 6-6"/>',
  sound: '<path d="M11 4 5 9H2v6h3l6 5ZM15 8q4 4 0 8m3-11q7 7 0 14"/>',
  help: '<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 4.5 2.6C12.2 12.4 12 13 12 14m0 3h.01"/>',
  die: '<path d="m12 1 10 5.5v11L12 23 2 17.5v-11Zm0 0L6 9l6 10 6-10-6-8ZM2 6.5 6 9h12l4-2.5M6 9l-4 8.5L12 19l10-1.5L18 9m-6 10v4"/>',
  shield: '<path d="M12 2c-2 2-6 3-9 3v6c0 5 5 9 9 11 4-2 9-6 9-11V5c-3 0-7-1-9-3Z"/><path d="M12 6v11"/>',
  swords: '<path d="M3 3l4 1 11 11-3 3L4 7Zm10 17 7-7m-3 4 4 4m-2 0 2-2M14 9l4-5 4-1-1 4-5 5m-6 3-3 3-3-3 3-3m-5 1 8 8m-5-4-4 4m0-2 2 2"/>',
  hourglass: '<path d="M5 3h14M5 21h14M7 3v3c0 3 3 4 5 6-2 2-5 3-5 6v3m10 0v-3c0-3-3-4-5-6 2-2 5-3 5-6V3M9 7h6m-6 11 3-2 3 2"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  mark: '<path d="M5 21V4q0-2 2-2h10q2 0 2 2v17l-7-5-7 5Z"/>',
  coin: '<ellipse cx="9" cy="7" rx="7" ry="3"/><path d="M2 7v4c0 1.7 3 3 7 3m7-7v1M2 11v4c0 1.7 3 3 6 3"/><circle cx="16" cy="15" r="6"/><path d="m16 13-1.5 2 1.5 2 1.5-2Z"/>',
  cross: '<path d="m5 5 14 14m0-14L5 19"/>',
  link: '<path d="m9 15 6-6m-5-2 3-3a5 5 0 1 1 7 7l-3 3m-3 3-3 3a5 5 0 1 1-7-7l3-3"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  print: '<path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zm11-3h1"/>',
  feather: '<path d="M3 21 16 8m-10 10v-6l8-8a5 5 0 0 1 7 7l-2 2h-5l2 2-3 3Z"/>'
};
function icon(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" class="i ${name}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
}
document.querySelectorAll('[data-icon]').forEach(el => el.outerHTML = icon(el.dataset.icon));
const allStories = [...adventures, ...stories];
const isCase = q => Boolean(q.place);
const adventurePage = $('#adventure');
const featured = adventures.find(q => q.id===adventurePage?.dataset.quest);
const landing = adventurePage || $('#listing');
const questPath = q => isCase(q) ? q.slug+'.html' : '#quest/'+q.id;
if (!featured) {
  for (let i=1;i<=9;i++) $('#exact').append(new Option(i+' уровень','exact-'+i));
  for (const type of new Set(allStories.map(s => s.type))) $('#type').add(new Option(type, type));
}
const filters = [...document.querySelectorAll('#filters select')];
const board = $('#posters');
const dialog = $('#dialog');
const page = $('#page');
const progress = {saved: 'В закладках', active: 'В работе', done: 'Завершён'};
const reader = $('#reader');
const boardTitle = document.title;
const batch = 9;
let limit = batch;
let boardY = 0;
let readingQuest = null;
let journal = false;
let visible = [];
let current = null;
let transient = false;
let toastTimer;
let storageReady = true;
const memory = {};
function read(q) {
  if (!storageReady) return memory[q.id] || {};
  try {
    const obj = JSON.parse(localStorage.getItem('griffin.v1.' + q.id));
    if (obj && Object.hasOwn(progress, obj.state)) return obj;
  } catch { storageReady = false; }
  return {};
}
function write(q, value) {
  memory[q.id] = value || {};
  if (!storageReady) return;
  try {
    const key = 'griffin.v1.' + q.id;
    if (value) localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
  } catch {
    storageReady = false;
    message('Хранилище недоступно. Запись сохранена только до перезагрузки.');
  }
}
function message(text) {
  clearTimeout(toastTimer);
  const target = dialog.open ? $('#feedback') : $('#toast');
  target.textContent = text;
  toastTimer = setTimeout(() => { target.textContent = ''; }, 3200);
}
function art(q) {
  const i = q.art ?? stories.indexOf(q);
  if (i===9) return '<div class="art mine" aria-hidden="true"></div>';
  return `<div class="art" style="background-position:${i % 3 * 50}% ${Math.floor(i / 3) * 50}%" aria-hidden="true"></div>`;
}
const range = q => isCase(q) ? String(q.level) : `${q.level}–${q.level + 2}`;
const lengthText = q => q.sessions === 1 ? '1 сессия' : `${q.sessions} сессии`;
const seal = q => `<span aria-hidden="true" class="seal color${q.seal}"></span>`;
const tag = q => `<span class="tag color${q.seal}">${q.holiday === "День святого Валентина" ? "14 февраля" : q.holiday || q.type}</span>`;
const statusOf = q => read(q).state;
const actionLabel = q => statusOf(q) === 'saved' ? 'Убрать закладку' : statusOf(q) ? 'Открыть запись' : 'Добавить в журнал';
function poster(q) {
  const state = statusOf(q);
  const card = document.createElement('article');
  card.className = 'poster' + (state ? ' marked' : '');
  card.innerHTML = `<div class="nail"></div>
    <div class="meta">${icon('shield')}${range(q)} ур.</div>
    <button class="bookmark icon" type="button" aria-label="${actionLabel(q)} · ${q.name}" title="${actionLabel(q)}">${icon('mark')}</button>
    ${art(q)}
    ${tag(q)}
    <h2><a href="${questPath(q)}">${q.name}</a></h2>
    <p>${q.hook}</p>
    <div class="facts">
      <span>${icon('hourglass')}${lengthText(q)}</span>
      <span title="Награда в золотых монетах">${icon('coin')}${isCase(q)?"до ":""}${q.gold} зм</span>
      ${seal(q)}
    </div>
    ${state && (journal || state !== 'saved') ? `<span class="ribbon">${progress[state]}</span>` : ''}`;
  if (isCase(q) && !journal) {
    // Preserve the filtered board on a browser Back navigation, even without bfcache.
    card.querySelector('a').addEventListener('click', event => {
      if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
      history.replaceState({listing:{filters:filters.map(s=>s.value),limit,query:$('#query').value,y:scrollY}},'');
    });
  } else card.querySelector('a').addEventListener('click', event => {
    if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    openQuest(q);
  });
  card.querySelector('button').onclick = () => {
    if (state && (state !== 'saved' || read(q).note)) return openQuest(q);
    const index = visible.indexOf(q);
    write(q, state ? null : {state:'saved'});
    render();
    const marks = board.querySelectorAll('article:not([hidden]) .bookmark');
    (marks[Math.min(index, marks.length - 1)] || $('#journal-link')).focus({preventScroll:true});
    message(state ? 'Закладка снята' : 'Квест добавлен в журнал');
  };
  return card;
}
function setSearch(active) {
  $('#search-box').hidden = !active;
  $('#find').setAttribute('aria-expanded', String(active));
  if (active) $('#query').focus();
  else $('#query').value = '';
}
function resetFilters() {
  setSearch(false);
  limit = batch;
  filters.forEach(s => s.value = '');
  render();
}
function render() {
  const saved = allStories.filter(statusOf);
  $('#count').hidden = !saved.length;
  $('#count').textContent = saved.length;
  if (featured) return;
  const [level,type,time,season] = filters.map(s => s.value);
  const archive = season==='archive';
  const pool = journal ? saved : archive ? stories : adventures;
  const normalize = s => s.toLowerCase().replace(/ё/g,'е');
  const words = normalize($('#query').value.trim()).split(/\s+/).filter(Boolean);
  visible = pool.filter(q => {
    if (level && level.startsWith('exact-')) {
      const n = Number(level.slice(6));
      if (n<q.level || n>q.level+(isCase(q)?0:2)) return false;
    } else if (level && (q.level<+level || q.level>+level+2)) return false;
    if (type && type!==q.type || time && +time!==q.sessions) return false;
    if (season && !(archive ? !isCase(q) : season==='regular' ? isCase(q) && !q.holiday : season===q.holiday)) return false;
    const search = normalize([q.id,q.name,q.hook,q.job,q.client,q.type,q.place,q.holiday].join(' '));
    return words.every(w=>search.includes(w));
  });
  const emptyJournal = journal && !saved.length;
  for (const [link, active] of [['#journal-link', journal], ['#board-link', !journal]]) {
    if (active) $(link).setAttribute('aria-current', 'page');
    else $(link).removeAttribute('aria-current');
  }
  $('h1 span').textContent = journal ? 'Мой журнал' : 'Доска квестов';
  $('#subtitle').textContent = journal ? 'Ваши закладки и приключения в этом браузере' : archive ? 'Архив · 9 коротких квестов для D&D' : '30 приключений для D&D 5e на 1–3 сессии';
  $('.controls').hidden = emptyJournal;
  $('#find').hidden = emptyJournal || !!readingQuest;
  if (emptyJournal) setSearch(false);
  $('#more').hidden = limit>=visible.length;
  $('#show-more').innerHTML = icon('scroll')+'Ещё квесты · '+Math.min(limit,visible.length)+' из '+visible.length;
  $('#random').disabled = visible.length === 0;
  $('#notice').hidden = storageReady;
  $('#notice').textContent = 'Хранилище отключено. Журнал доступен до перезагрузки страницы.';
  $('#total').textContent = 'Квестов на доске — ' + visible.length;
  filters.forEach(select => select.parentElement.classList.toggle('chosen', !!select.value));
  board.querySelectorAll('article, .empty').forEach(el => el.remove());
  if (!visible.length) {
    const empty = document.createElement('div');
    empty.className = 'empty';
    empty.innerHTML = emptyJournal
      ? `${icon('book')}<h2>Пока ни одной записи</h2><p>Нажмите на закладку в углу объявления или возьмите квест.</p><a class="primary" href="#board">К доске квестов</a>`
      : `<h2>Таких квестов нет</h2><p>Попробуйте другие условия поиска.</p><button class="primary">Сбросить фильтры</button>`;
    if (!emptyJournal) empty.querySelector('button').onclick = resetFilters;
    board.append(empty);
  }
  for (const [i,q] of visible.entries()) {
    const card = poster(q);
    card.hidden = i>=limit;
    board.append(card);
  }
}
function safeLink(q) {
  const base = location.protocol === 'file:' ? 'https://alexpingwin.github.io/quests/' : new URL('./',location.href);
  return new URL(questPath(q),base).href;
}
async function copyText(text, feedback) {
  try {
    await navigator.clipboard.writeText(text);
    message(feedback);
  } catch { window.prompt('Скопируйте текст',text); }
}
function copyPoster(q) {
  return copyText(safeLink(q),'Ссылка скопирована. Сцены мастера будут закрыты.');
}
function showPage(content) {
  page.innerHTML = content;
  $('#feedback').textContent = '';
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  document.body.classList.add('reading');
}
function openQuest(q, push = true) {
  if (push) {
    history.pushState({fromBoard: true}, '', '#quest/' + q.id);
    transient = true;
  }
  current = q;
  document.title = q.name+' · Медный грифон';
  showPage(`<div class="sheet">
    ${art(q)}
    ${tag(q)}
    <h2 id="modal-title">${q.name}</h2>
    <div class="details"><span>${icon('shield')}${range(q)} ур.</span><span>${icon('hourglass')}${lengthText(q)}</span><span>${icon('coin')}${isCase(q)?"до ":""}${q.gold} зм</span></div>
    ${isCase(q)?`<p class="location">${q.place} · 3–5 героев</p>`:''}
    <p class="lead">${isCase(q)?q.job:q.hook+' '+q.job}</p><p class="client">${q.client}</p>
    <div id="actions"></div>
    <div class="utility"><button id="copy">${icon('link')}Скопировать ссылку</button>
    <button id="print">${icon('print')}Печать</button></div>
    ${isCase(q) ? `<div class="gm-invitation">
        <button id="open-guide" type="button" class="primary">${icon('book')}Открыть сценарий мастера</button>
        <span>Сюжет, награды, бестиарий и раздатка · Спойлеры</span>
      </div>` : `
    <details id="gm"><summary>${icon('feather')}Для мастера <small>Спойлеры</small>${icon('down')}</summary>
      <h3>Тайна</h3><p>${q.truth}</p>
      ${q.scenes.map(([title, body]) => `<h3>${title}</h3><p>${body}</p>`).join('')}
      <h3>Встреча</h3><p>${q.foe}</p>
      <h3>Развязка</h3><p>${q.end}</p>
    </details>
    `}
    <div id="notes"></div>
  </div>`);
  refreshActions();
  $('#copy').onclick = () => copyPoster(q);
  if (isCase(q)) $('#open-guide').onclick = () => {
    history.pushState({fromQuest:true}, '', '#master/'+q.id);
    route();
  };
  $('#print').onclick = () => window.print();
}
function refreshActions(q = current) {
  const record = read(q);
  const state = record.state;
  const active = state === 'active';
  const actions = $('#actions');
  actions.innerHTML = `<button type="button" class="primary" id="take">${icon(active ? 'check' : 'scroll')}${active ? 'Завершить квест' : state === 'done' ? 'Взять снова' : 'Взять квест'}</button>
    <button type="button" id="save" class="secondary">${icon(state ? 'cross' : 'mark')}${state ? 'Убрать из журнала' : 'В закладки'}</button>`;
  const update = value => {
    write(q, value);
    refreshActions(q);
    if (featured) render();
    $('#take').focus({preventScroll: true});
    message(!storageReady ? 'Журнал доступен только до перезагрузки' : value ? 'Мой журнал · ' + progress[value.state] : 'Квест убран из журнала');
  };
  $('#take').onclick = () => update({...read(q), state:active ? 'done' : 'active'});
  $('#save').onclick = () => {
    if (state && read(q).note && !window.confirm('Удалить запись вместе с вашими заметками?')) return;
    update(state ? null : {state:'saved'});
  };
  $('#notes').innerHTML = '';
  if (state) {
    $('#notes').innerHTML = `<label for="note">Заметки · ${progress[state]}</label>
      <textarea id="note" rows="3" maxlength="8000" placeholder="Имена героев, улики, планы на следующую встречу…"></textarea>
      <small>${storageReady ? 'Сохраняются в этом браузере. В ссылку не попадут.' : 'Только до перезагрузки страницы.'}</small>`;
    $('#note').value = record.note || '';
    $('#note').oninput = event => write(q, {state, note:event.target.value});
  }
}
function help() {
  showPage(`<div class="sheet info">${icon('die')}<h2 id="modal-title">Медный грифон</h2>
    <p>Бесплатная доска коротких приключений для D&amp;D. Соберите за столом мастера и 3–5 игроков.</p>
    <h3>Выберите объявление</h3><p>Подберите уровень героев, тип истории и число сессий или доверьтесь кубику. Праздничные сценарии и девять прежних квестов находятся в меню «Подборка». Поиск по лупе учитывает название, место и текст объявления. Случайный квест учитывает фильтры. Награда указана в золотых монетах на всю группу.</p>
    <h3>Возьмите квест</h3><p>Закладка в углу сохраняет идею на потом. Кнопка «Взять квест» переносит его в журнал со статусом «В работе». Там же можно вести заметки и завершить приключение. Журнал хранится только в этом браузере.</p>
    <h3>Сыграйте за столом</h3><p>Отправьте игрокам ссылку или распечатайте объявление. В новых квестах кнопка «Открыть сценарий мастера» ведёт к тексту, наградам и бестиарию. Пользуйтесь оглавлением и выдавайте карточки по одной. Для печати есть PDF. Заметки в печать не попадут.</p>
    <p>В сценах Сл означает сложность проверки, КД — класс доспеха. Подстройте число противников и урон под отряд. Материалы мастера доступны любому посетителю, который сам их откроет.</p>
    <p class="fine">Независимый фанатский проект. Dungeons &amp; Dragons принадлежит Wizards of the Coast. Таверна с правообладателем не связана.</p></div>`);
}
function closePage() {
  if (!dialog.open) return;
  dialog.close();
  document.body.classList.remove('reading');
  if (current) {
    const q = current;
    current = null;
    document.title = boardTitle;
    render();
    const target = board.querySelector('a[href="' + questPath(q) + '"]') || $(journal ? '#journal-link' : '#board-link');
    target.focus({preventScroll:true});
  }
}
function dismiss() {
  if (current && transient) {
    transient = false;
    history.back();
    return;
  }
  if (current) history.replaceState(null, '', journal ? '#journal' : '#board');
  closePage();
}
function route() {
  const id = location.hash.slice(1);
  const guide = adventures.find(q => 'master/'+q.id===id && (!featured || q===featured));
  if (guide) {
    if (!readingQuest) boardY = window.scrollY;
    closePage();
    readingQuest=guide;
    landing.hidden=true;
    $('#find').hidden=true;
    reader.hidden=false;
    document.body.classList.add('in-guide');
    document.title = guide.name+' · Сценарий мастера';
    window.scrollTo(0,0);
    reader.focus({preventScroll:true});
    showGuide(guide);
    return;
  }
  const wasReading=!!readingQuest;
  if (wasReading) {
    readingQuest=null;
    reader.hidden=true;
    reader.replaceChildren();
    document.body.classList.remove('in-guide');
    landing.hidden=false;
    document.title=boardTitle;
    render();
    window.scrollTo(0,boardY);
  }
  if (featured) {
    refreshActions(featured);
    if (wasReading) $('#open-guide').focus({preventScroll:true});
    return;
  }
  const quest = allStories.find(q => 'quest/' + q.id === id);
  if (quest) {
    transient = Boolean(history.state?.fromBoard);
    openQuest(quest, false);
    return;
  }
  const wasOpen = dialog.open;
  closePage();
  const next = id === 'journal';
  if (next !== journal || (!wasOpen && !wasReading)) {
    journal = next;
    resetFilters();
    window.scrollTo(0, 0);
  }
}
function filterBoard() {limit=batch;render()}
if (featured) {
  if (location.protocol==='file:') {
    document.querySelectorAll('a[href^="./"]').forEach(a=>a.href='index.html'+a.hash);
  }
  $('#copy').onclick = () => copyPoster(featured);
  $('#print').onclick = () => window.print();
  $('#open-guide').onclick = e => {
    if (e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    history.pushState({fromQuest:true}, '', '#master/'+featured.id);
    route();
  };
} else {
  for (const select of filters) select.addEventListener('change',filterBoard);
  $('#query').oninput=filterBoard;
  $('#query').onkeydown=e=>{if(e.key==='Escape') $('#clear-search').click()};
  $('#clear-search').onclick=()=>{setSearch(false); filterBoard(); $('#find').focus()};
  $('#find').onclick=()=>{ if ($('#search-box').hidden) setSearch(true); else $('#clear-search').click() };
  $('#show-more').onclick=()=>{
    const index=limit;
    limit+=batch;
    render();
    board.querySelectorAll('h2 a')[index]?.focus({preventScroll:true});
  };
  for (const link of document.querySelectorAll('header a')) link.onclick = e => {
    if (link.hash === location.hash) {
      e.preventDefault();
      resetFilters();
      window.scrollTo(0, 0);
    }
  };
  $('#random').onclick = () => { if (visible.length) openQuest(visible[Math.floor(Math.random() * visible.length)]); };
}
$('#help').onclick = $('#about').onclick = help;
$('.close').onclick = dismiss;
dialog.addEventListener('cancel', e => { e.preventDefault(); dismiss(); });
dialog.addEventListener('click', e => {
  const r = dialog.getBoundingClientRect();
  if (e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) dismiss();
});
window.addEventListener('hashchange', route);
function syncJournal() {
  if (!dialog.open) render();
  if (featured && !readingQuest && document.activeElement!==$('#note')) refreshActions(featured);
}
window.addEventListener('storage', syncJournal);
window.addEventListener('pageshow', event => { if (event.persisted) syncJournal(); });
// A modal can be clipped to its scroll position by the print engine.
window.addEventListener('beforeprint', () => {
  if (!dialog.open) return;
  const paper = page.firstElementChild.cloneNode(true);
  paper.id = 'print-copy';
  paper.querySelectorAll('#notes, #actions, .utility, .gm-invitation, details:not([open]), summary').forEach(el => el.remove());
  document.body.append(paper);
});
window.addEventListener('afterprint', () => $('#print-copy')?.remove());

// A soft fireplace with a low rumble and irregular crackles. Starts on explicit request only.
let fireplace;
$('#sound').onclick = async () => {
  try {
    if (fireplace) {
      await fireplace.close();
      fireplace = null;
    } else {
      const ctx = new AudioContext();
      await ctx.resume();
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 19, ctx.sampleRate);
      const samples = buffer.getChannelData(0);
      let rumble = 0, pop = 0;
      for (let i = 0; i < samples.length; i++) {
        const noise = Math.random() * 2 - 1;
        rumble = 0.985 * rumble + 0.015 * noise;
        pop = Math.random() < 3.2 / ctx.sampleRate ? Math.random() * 0.12 : pop * 0.996;
        samples[i] = rumble * (0.32 + Math.sin(i / 28400) * 0.08) + noise * pop;
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(ctx.destination);
      source.start();
      fireplace = ctx;
    }
    $('#sound').innerHTML = icon(fireplace ? 'sound' : 'mute');
    $('#sound').setAttribute('aria-pressed', String(!!fireplace));
    $('#sound').title = (fireplace ? 'Выключить' : 'Включить') + ' звуки камина';
  } catch { message('Браузер не смог включить звук'); }
};
const previous = !featured && history.state?.listing;
if (previous) {
  filters.forEach((s,i)=>s.value=previous.filters[i]);
  if (previous.query) {setSearch(true);$('#query').value=previous.query;}
  limit=previous.limit;
  render();
  window.scrollTo(0,previous.y);
} else {
  render();
  route();
}
