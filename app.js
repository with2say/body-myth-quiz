(function () {
  const C = window.CONFIG, BOOKS = window.BOOKS, QS = window.QUESTIONS;
  const bookById = Object.fromEntries(BOOKS.map(b => [b.id, b]));
  const $ = id => document.getElementById(id);
  const show = id => ['s-intro', 's-quiz', 's-survey', 's-result'].forEach(s => $(s).classList.toggle('hidden', s !== id));
  const DONE_KEY = 'bmq-submitted';

  const state = { grade: '', cls: '', i: 0, answers: [], pick: null, conf: null, source: '' };

  // ---------- 시작 화면 ----------
  $('intro-pills').innerHTML = [`책 ${BOOKS.length}권`, `OX ${QS.length}문제`, '약 3분'].map(t => `<span class="pill">${t}</span>`).join('');
  $('intro-sub').textContent = `${C.SUBTITLE}이에요. 틀려도 괜찮아요, 해설이 바로 나와요.`;
  if (window.Store.isDemo()) $('demo-banner').classList.remove('hidden');
  for (let i = 1; i <= C.MAX_CLASS; i++) $('cls').insertAdjacentHTML('beforeend', `<option value="${i}">${i}반</option>`);
  $('book-list').innerHTML = BOOKS.map((b, i) =>
    `<li><span class="num">${i + 1}</span><div><span class="area">${esc(b.area)}</span>${esc(b.title)}(${esc(b.author)})</div></li>`).join('');
  const checkStart = () => {
    state.grade = $('grade').value; state.cls = $('cls').value;
    $('btn-start').disabled = !(state.grade && state.cls);
  };
  $('grade').onchange = checkStart; $('cls').onchange = checkStart;
  $('btn-start').onclick = () => { state.i = 0; state.answers = []; show('s-quiz'); renderQ(); };
  loadRanking('intro-rank-bars', null).then(ok => { if (ok) $('intro-rank').classList.remove('hidden'); });

  // ---------- 문제 ----------
  $('conf-opts').innerHTML = window.CONFIDENCE.map(c => `<button data-v="${c.v}">${c.label}</button>`).join('');

  function renderQ() {
    const q = QS[state.i], b = bookById[q.book];
    state.pick = null; state.conf = null;
    $('prog').style.width = (state.i / QS.length * 100) + '%';
    $('q-book').textContent = `${b.title}(${b.author})`;
    $('q-num').textContent = `${state.i + 1} / ${QS.length}`;
    $('q-text').textContent = q.text;
    ['btn-o', 'btn-x'].forEach(id => { $(id).classList.remove('picked'); $(id).disabled = false; });
    $('conf').classList.add('hidden');
    $('conf-opts').querySelectorAll('button').forEach(btn => { btn.classList.remove('picked'); btn.disabled = false; });
    $('reveal').classList.add('hidden');
    $('btn-next').classList.add('hidden');
    window.scrollTo(0, 0);
  }

  function choose(val) {
    if (state.conf !== null) return;
    state.pick = val;
    $('btn-o').classList.toggle('picked', val === 'O');
    $('btn-x').classList.toggle('picked', val === 'X');
    $('conf').classList.remove('hidden');
  }
  $('btn-o').onclick = () => choose('O');
  $('btn-x').onclick = () => choose('X');

  $('conf-opts').onclick = e => {
    const btn = e.target.closest('button');
    if (!btn || state.pick === null || state.conf !== null) return;
    state.conf = Number(btn.dataset.v);
    btn.classList.add('picked');
    $('conf-opts').querySelectorAll('button').forEach(x => x.disabled = true);
    ['btn-o', 'btn-x'].forEach(id => $(id).disabled = true);

    const q = QS[state.i];
    const correct = (state.pick === 'O') === q.answer;
    state.answers.push({ id: q.id, pick: state.pick, conf: state.conf, correct: correct ? 1 : 0 });
    const r = $('reveal');
    r.className = 'reveal ' + (correct ? 'good' : 'bad');
    r.innerHTML = `<strong>${correct ? '정답이에요' : '아쉬워요'} · 정답은 ${q.answer ? 'O' : 'X'}</strong>${esc(q.explain)}`;
    $('btn-next').textContent = state.i === QS.length - 1 ? '마지막 질문으로' : '다음';
    $('btn-next').classList.remove('hidden');
  };

  $('btn-next').onclick = () => {
    state.i++;
    if (state.i < QS.length) renderQ();
    else { $('prog').style.width = '100%'; show('s-survey'); window.scrollTo(0, 0); }
  };

  // ---------- 설문 ----------
  $('sources').innerHTML = window.SOURCES.map(s => `<button data-s="${esc(s)}">${esc(s)}</button>`).join('');
  $('sources').onclick = e => {
    const btn = e.target.closest('button'); if (!btn) return;
    state.source = btn.dataset.s;
    $('sources').querySelectorAll('button').forEach(x => x.classList.toggle('picked', x === btn));
    $('btn-submit').disabled = false;
  };

  $('btn-submit').onclick = async () => {
    $('btn-submit').disabled = true; $('btn-submit').textContent = '저장하는 중...';
    const score = state.answers.filter(a => a.correct).length;
    const row = {
      t: new Date().toISOString(), grade: Number(state.grade), cls: Number(state.cls),
      score, total: QS.length, source: state.source,
      feedback: $('feedback').value.trim().slice(0, 200), answers: state.answers,
    };
    // 같은 기기에서 다시 풀면 집계에는 넣지 않음 (데이터 중복 방지)
    if (!localStorage.getItem(DONE_KEY)) {
      try { await window.Store.submit(row); localStorage.setItem(DONE_KEY, '1'); }
      catch (err) { console.warn('저장 실패', err); }
    }
    renderResult(row);
    $('btn-submit').textContent = '결과 보기';
  };

  // ---------- 결과 ----------
  function renderResult(row) {
    show('s-result'); window.scrollTo(0, 0);
    const total = QS.length;
    $('r-score').innerHTML = `${row.score}<span> / ${total}</span>`;
    const ratio = row.score / total;
    $('r-comment').textContent =
      ratio >= .85 ? '건강 상식 고수예요. 친구들에게 해설을 알려 주세요.' :
      ratio >= .6 ? '꽤 잘 알고 있어요. 틀린 문제의 책을 펼쳐 보세요.' :
      '반대로 알고 있던 게 꽤 있었네요. 아래 책 처방전을 확인해 보세요.';

    // 책별 점수
    const perBook = BOOKS.map(b => {
      const ids = QS.filter(q => q.book === b.id).map(q => q.id);
      const got = row.answers.filter(a => ids.includes(a.id));
      const correct = got.filter(a => a.correct).length;
      const wrongConfident = got.filter(a => !a.correct && a.conf === 3).length;
      return { b, n: ids.length, correct, wrongConfident };
    });
    $('r-books').innerHTML = perBook.map(x =>
      barRow(`${x.b.title}`, `${x.correct} / ${x.n}`, x.correct / x.n, false)).join('');

    // 처방: 정답률 가장 낮은 책, 같으면 확신 오답이 많은 책
    const rx = perBook.slice().sort((a, b) => (a.correct / a.n - b.correct / b.n) || (b.wrongConfident - a.wrongConfident))[0];
    $('rx-book').textContent = rx.b.title;
    $('rx-author').textContent = `${rx.b.author} · ${rx.b.area}`;
    $('rx-why').textContent = rx.b.prescription;
    $('rx-reason').textContent = rx.correct === rx.n
      ? '모든 책 문제를 다 맞혔어요. 그래도 이 책은 한번 읽어 볼 만해요.'
      : `처방 이유: 이 책에서 나온 ${rx.n}문제 중 ${rx.n - rx.correct}문제를 반대로 알고 있었어요.`;

    // 확신했는데 틀린 문제
    const myths = row.answers.filter(a => !a.correct && a.conf === 3).map(a => QS.find(q => q.id === a.id));
    $('r-myths-card').classList.toggle('hidden', myths.length === 0);
    $('r-myths').innerHTML = myths.map(q =>
      `<div class="myth">${esc(q.text)}<br><span class="ans">정답 ${q.answer ? 'O' : 'X'}</span> <span class="muted">${esc(q.explain)}</span></div>`).join('');

    loadRanking('r-rank', `${row.grade}-${row.cls}`);
  }

  async function loadRanking(elId, myKey) {
    try {
      const r = await window.Store.get('ranking');
      const entries = Object.entries(r.classes || {}).sort((a, b) => b[1] - a[1]);
      if (!entries.length) { $(elId).innerHTML = '<p class="muted small">아직 참여한 반이 없어요. 첫 번째가 되어 보세요.</p>'; return false; }
      const top = entries.slice(0, 10);
      if (myKey && !top.find(e => e[0] === myKey)) {
        const mine = entries.find(e => e[0] === myKey); if (mine) top.push(mine);
      }
      const max = entries[0][1];
      $(elId).innerHTML = top.map(([k, n]) => {
        const rank = entries.findIndex(e => e[0] === k) + 1;
        const [g, c] = k.split('-');
        return barRow(`${rank}위 · ${g}학년 ${c}반${k === myKey ? ' (우리 반)' : ''}`, `${n}명`, n / max, k === myKey);
      }).join('');
      return true;
    } catch (e) { console.warn(e); $(elId).innerHTML = '<p class="muted small">순위를 불러오지 못했어요.</p>'; return false; }
  }

  $('btn-share').onclick = async () => {
    const url = location.href.split('#')[0].split('?')[0];
    const text = '우리 몸, 정말 반대로 알고 있던 것들. 도서부가 읽은 책에서 뽑은 OX 퀴즈 풀어 봐!';
    if (navigator.share) { try { await navigator.share({ title: C.TITLE, text, url }); } catch (e) {} return; }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); alert('링크를 복사했어요. 단톡방에 붙여 넣어 주세요.'); }
    catch (e) { prompt('아래 링크를 복사해 주세요', url); }
  };
  $('btn-retry').onclick = () => { $('feedback').value = ''; state.source = ''; $('btn-submit').disabled = true;
    $('sources').querySelectorAll('button').forEach(x => x.classList.remove('picked'));
    state.i = 0; state.answers = []; show('s-quiz'); renderQ(); };

  // ---------- 공통 ----------
  function barRow(name, val, ratio, me) {
    const pct = Math.max(0, Math.min(1, ratio)) * 100;
    return `<div class="bar-row${me ? ' me' : ''}" title="${esc(name)}: ${esc(val)}">
      <div class="bar-head"><span class="name">${esc(name)}</span><span class="val">${esc(val)}</span></div>
      <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div></div>`;
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  window.barRow = barRow; window.esc = esc;
})();
