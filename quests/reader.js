'use strict';
// A quest notice never loads its GM bundle. Static scripts also work in offline copies.
window.griffinGuides = Object.create(null);
const guideRequests = new Map();
function loadGuide(id) {
  if (!guideRequests.has(id)) {
    const script = document.createElement('script');
    const req = new Promise((resolve,reject) => {
      script.onload = () => window.griffinGuides[id] ? resolve(window.griffinGuides[id]) : reject();
      script.onerror = reject;
      script.src = 'guides/'+id+'.js?v=30';
      document.head.append(script);
    }).catch(err => {
      script.remove();
      guideRequests.delete(id);
      throw err;
    });
    guideRequests.set(id,req);
  }
  return guideRequests.get(id);
}

const escapeBook = value => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function bookText(text) {
  return escapeBook(text)
    .replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')
    .replace(/(^|\s)с\. (\d{1,2})(?=\D|$)/g,'$1<button class="paper-ref" data-to="leaf-$2">с. $2</button>');
}
function bookBlock(s, q, pageIndex, index) {
  if (s.startsWith('# ')) {
    if (!pageIndex && !index) return '';
    return '<h3>'+bookText(s.slice(2))+'</h3>';
  }
  if (s.startsWith('## ')) {
    const reward=s.startsWith('## Награда за приключение');
    return '<h4'+(reward?' id="treasure"':'')+'>'+ (reward?icon('coin'):'')+bookText(s.slice(3))+'</h4>';
  }
  if (s.startsWith('> ')) return '<blockquote>'+bookText(s.slice(2).replace(/\n> ?/g,'\n')).replaceAll('\n','<br>')+'</blockquote>';
  if (s.startsWith('- ')) return '<ul>'+s.split('\n').map(l=>'<li>'+bookText(l.slice(2))+'</li>').join('')+'</ul>';
  if (/^(\*\*)?Сил \d/.test(s)) {
    const parts=s.split('\n');
    const values=escapeBook(parts.shift().replaceAll('**','')).trim().split(/\s*•\s*|\s{2,}/);
    return '<div class="stats">'+values.map(x=>'<span>'+x+'</span>').join('')+'</div>'+
      (parts.length?'<p>'+bookText(parts.join(' '))+'</p>':'');
  }
  if (pageIndex===0 && index===1) return '';
  const flavor = /^\*\*(Передайте|При угрозе|Дополнительная встреча|В сцене \d)/.test(s) ? 'hint' : s.startsWith('**Попытка.') ? 'roll' : '';
  return '<p class="'+flavor+'">'+bookText(s).replaceAll('\n','<br>')+'</p>';
}
function questExit(q) {
  if (history.state?.fromQuest) return history.back();
  history.replaceState(null,'',featured ? location.pathname+location.search : '#quest/'+q.id);
  route();
}
function jumpGuide(id) {
  const section = document.getElementById(id);
  if (!section) return;
  section.scrollIntoView({block:'start'});
  section.focus({preventScroll:true});
  if (id.startsWith('leaf-') || id==='handouts' || id==='memo') $('#chapters').value=id;
}
function guideJournal(q) {
  const record=read(q);
  const el=$('#memo');
  el.innerHTML='<h3>'+icon('feather')+' Заметки мастера</h3>'+
    (record.state ? '<label for="guide-note">'+progress[record.state]+' · Только в этом браузере</label><textarea rows="4" id="guide-note" maxlength="8000" placeholder="Кого встретили герои, где остановились…"></textarea>' :
      '<p>Добавьте приключение в журнал, чтобы сохранить заметки в этом браузере.</p><button class="primary" id="guide-save">'+icon('mark')+'Добавить в журнал</button>');
  if (record.state) {
    const note=$('#guide-note');
    note.value=record.note || '';
    note.oninput=()=>write(q,{...read(q),state:read(q).state||record.state,note:note.value});
  } else $('#guide-save').onclick=()=>{
    write(q,{state:'saved'});
    render();
    guideJournal(q);
    $('#guide-note').focus();
  };
}
async function showGuide(q) {
  reader.innerHTML='<div class="empty" role="status">Открываем сценарий…</div>';
  let data;
  try {data=await loadGuide(q.id)}
  catch {
    if (readingQuest!==q) return;
    reader.innerHTML='<div class="empty"><h2>Сценарий не загрузился</h2><button class="primary" id="retry">Повторить</button><a href="pdf/'+q.id+'-master.pdf">Читать PDF мастера</a><button id="leave">К объявлению</button></div>';
    $('#retry').onclick=()=>showGuide(q);
    $('#leave').onclick=()=>questExit(q);
    return;
  }
  if (readingQuest!==q) return;
  const {chapters,cards,bestiary}=data;
  const options=chapters.map(({label,blocks},i)=>{
    const text=i===0?'Подготовка':label.startsWith('Бестиарий')?label+' · '+blocks[0].slice(2):
      label.startsWith('Встреча ')?label+' · '+blocks[0].slice(2).replace(/^\d+\. /,''):label;
    return '<option value="leaf-'+(i+1)+'">'+(i+1)+'. '+escapeBook(text)+'</option>';
  }).join('');
  const pages=chapters.map(({label,blocks},i)=>
    '<section tabindex="-1" class="chapter" id="leaf-'+(i+1)+'"><div class="rubric"><span>'+escapeBook(label)+'</span><span>'+(i+1)+' / '+chapters.length+'</span></div>'+
    blocks.map((s,k)=>bookBlock(s,q,i,k)).join('')+'</section>').join('');
  const handouts=cards.map(([name,body],i)=>{
    const src='assets/handout-'+(i+1)+'.webp';
    return '<div class="handout"><h4>'+escapeBook(name)+'</h4>'+
      (q.id==='01' ? '<a href="'+src+'" target="_blank" rel="noopener"><img src="'+src+'" loading="lazy" alt="'+escapeBook(body)+'"></a>' : '<p>'+escapeBook(body)+'</p>')+
      '<button data-copy="'+i+'">'+icon('link')+'Скопировать текст</button>'+
      (q.id==='01'?'<a href="'+src+'" download>Скачать карточку</a>':'')+'</div>';
  }).join('');
  reader.innerHTML=`
    <div class="read-head">
      <button id="leave">${icon('back')}К объявлению</button>
      <button id="send">${icon('link')}Ссылка игрокам</button>
    </div>
    <div class="reading-title">
      <p>Дело № ${q.id} · ${q.place} · ${q.holiday || q.type}</p>
      <h1>${q.name}</h1>
      <p>${q.level}-й уровень · 3–5 героев · ${lengthText(q)} · D&amp;D 5e</p>
    </div>
    <div class="booknav">
      <label>${icon('book')}<select id="chapters" aria-label="Оглавление сценария">${options}<option value="handouts">Материалы для игроков</option><option value="memo">Мои заметки</option></select>${icon('down')}</label>
      <div>
        <button data-to="leaf-${q.id==='01'?3:4}">Сцены</button>
        <button data-to="treasure">Награды</button>
        <button data-to="leaf-${bestiary+1}">Бестиарий</button>
        <button data-to="handouts">Раздатка</button>
        <button data-to="memo" title="Мои заметки" aria-label="Мои заметки">${icon('feather')}</button>
      </div>
    </div>
    <article class="manuscript">
      <div class="downloads">
        <a href="pdf/${q.id}-master.pdf" download="${q.id} — ${q.name} — мастеру.pdf">${icon('scroll')}PDF мастера</a>
        <a href="pdf/${q.id}-players.pdf" download="${q.id} — ${q.name} — игрокам.pdf">${icon('scroll')}PDF игрокам</a>
        <button id="print-guide" title="Распечатать сценарий">${icon('print')}Печать</button>
      </div>
      ${pages}
      <section id="handouts" tabindex="-1" class="chapter">
        <div class="rubric">Для игроков</div>
        <h3>Раздаточные материалы</h3>
        <p>Отправьте объявление до игры. Остальные карточки выдавайте по ходу сюжета.</p>
        ${handouts}
      </section>
      <section id="memo" tabindex="-1" class="chapter"></section>
      <div class="guide-bottom"><button data-to="reader">${icon('back')}К началу</button><a href="${featured?(location.protocol==='file:'?'index.html':'./'):''}#${journal?'journal':'board'}">Вернуться ${journal?'в журнал':'к доске'}</a></div>
    </article>`;
  $('#leave').onclick=()=>questExit(q);
  $('#send').onclick=()=>copyPoster(q);
  $('#print-guide').onclick=()=>window.print();
  $('#chapters').onchange=e=>jumpGuide(e.target.value);
  for(const button of reader.querySelectorAll('[data-to]')) button.onclick=()=>jumpGuide(button.dataset.to);
  for(const button of reader.querySelectorAll('[data-copy]')) button.onclick=()=>{
    const [name,body]=cards[Number(button.dataset.copy)];
    copyText(name+'\n\n'+body,'Карточка скопирована');
  };
  guideJournal(q);
}
let tickPending=false;
window.addEventListener('scroll',()=>{
  if (!readingQuest || tickPending) return;
  tickPending=true;
  requestAnimationFrame(()=>{
    tickPending=false;
    const select=$('#chapters');
    if (!select || document.activeElement===select) return;
    const edge=$('.booknav').getBoundingClientRect().bottom+36;
    const target=[...reader.querySelectorAll('.chapter')].filter(s=>s.getBoundingClientRect().top<=edge).pop();
    select.value=target?.id||'leaf-1';
  });
},{passive:true});
