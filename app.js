(function () {
  const C = window.CONFIG, BOOKS = window.BOOKS, QS = window.QUESTIONS;
  const bookById = Object.fromEntries(BOOKS.map(b => [b.id, b]));
  const $ = id => document.getElementById(id);
  const show = id => ['s-intro', 's-quiz', 's-survey', 's-result'].forEach(s => $(s).classList.toggle('hidden', s !== id));
  const DONE_KEY = 'bmq-submitted-live';

  const state = { grade: '', cls: '', i: 0, answers: [], source: '', streak: 0, title: '' };
  let peerQ = {}; // 친구들 문항별 정답 수

  // 점수별 결과 유형
  const TYPES = [
    { min: .9, emoji: '🕵️', name: '인간 팩트체커', desc: '숏폼이 뭐라 해도 흔들리지 않는 정보 감별 능력자예요.' },
    { min: .75, emoji: '🧠', name: '건강 상식 고수', desc: '웬만한 오해는 다 피해 갔어요. 틀린 몇 개만 챙기면 완벽해요.' },
    { min: .55, emoji: '🧭', name: '반반 탐험가', desc: '아는 것과 헷갈리는 것이 반반. 책 한 권이면 고수가 될 수 있어요.' },
    { min: .35, emoji: '📱', name: '숏폼 영향권', desc: '어디선가 들은 말이 꽤 섞여 있었어요. 출처를 한 번 의심해 봐요.' },
    { min: 0, emoji: '🙃', name: '반대로 알기 장인', desc: '거의 다 반대로 알고 있었어요. 오늘 제일 많이 배운 사람이에요.' },
  ];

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
  function pickQuestions() {
    const n = C.BOOKS_PER_PLAY || BOOKS.length;
    const ids = BOOKS.map(b => b.id);
    for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    ids.length = Math.min(n, ids.length);
    state.books = ids.map(id => BOOKS.find(b => b.id === id));
    state.qs = ids.flatMap(id => QS.filter(q => q.book === id));
  }
  function startQuiz() { pickQuestions(); state.i = 0; state.answers = []; state.streak = 0; state.saved = false; state.source = ''; show('s-quiz'); renderQ(); }
  $('btn-start').onclick = startQuiz;
  loadRanking('intro-rank-bars', null).then(ok => { if (ok) $('intro-rank').classList.remove('hidden'); });

  // ---------- 문제 ----------
  function renderQ() {
    const q = state.qs[state.i], b = bookById[q.book];
    $('prog').style.width = (state.i / state.qs.length * 100) + '%';
    $('q-book').textContent = `${b.title}(${b.author})`;
    $('q-num').textContent = `${state.i + 1} / ${state.qs.length}`;
    $('q-text').textContent = q.text;
    ['btn-o', 'btn-x'].forEach(id => { $(id).classList.remove('picked'); $(id).disabled = false; });
    $('reveal').classList.add('hidden');
    $('btn-next').classList.add('hidden');
    window.scrollTo(0, 0);
  }

  function choose(val) {
    if (state.answers.length > state.i) return;
    const q = state.qs[state.i];
    const correct = (val === 'O') === q.answer;
    state.answers.push({ id: q.id, pick: val, correct: correct ? 1 : 0 });
    $('btn-o').classList.toggle('picked', val === 'O');
    $('btn-x').classList.toggle('picked', val === 'X');
    ['btn-o', 'btn-x'].forEach(id => $(id).disabled = true);
    state.streak = correct ? state.streak + 1 : 0;
    const btn = $(val === 'O' ? 'btn-o' : 'btn-x');
    btn.classList.remove('pop', 'shake'); void btn.offsetWidth; btn.classList.add(correct ? 'pop' : 'shake');
    const p = peerQ[q.id];
    const peer = p && p.n >= 5 ? `<div class="peer">친구들 중 <b>${Math.round(p.correct / p.n * 100)}%</b>가 맞혔어요</div>` : '';
    const streak = state.streak >= 3 ? `<span class="streak">🔥 ${state.streak}연속 정답</span>` : '';
    const r = $('reveal');
    r.className = 'reveal ' + (correct ? 'good' : 'bad');
    r.innerHTML = `<strong>${correct ? '정답이에요' : '아쉬워요'} · 정답은 ${q.answer ? 'O' : 'X'}${streak}</strong>${esc(q.explain)}${peer}`;
    if (correct && state.streak >= 3) burst();
    if (state.answers.length === state.qs.length) state.done = true;
    $('btn-next').textContent = state.i === state.qs.length - 1 ? '마지막 질문으로' : '다음';
    $('btn-next').classList.remove('hidden');
  }
  $('btn-o').onclick = () => choose('O');
  $('btn-x').onclick = () => choose('X');

  $('btn-next').onclick = () => {
    state.i++;
    if (state.i < state.qs.length) renderQ();
    else { $('prog').style.width = '100%'; show('s-survey'); window.scrollTo(0, 0); }
  };

  // ---------- 설문 ----------
  $('sources').innerHTML = window.SOURCES.map(s => `<button data-s="${esc(s)}">${esc(s)}</button>`).join('');
  $('sources').onclick = e => {
    const btn = e.target.closest('button'); if (!btn) return;
    state.source = btn.dataset.s;
    $('sources').querySelectorAll('button').forEach(x => x.classList.toggle('picked', x === btn));
  };

  function makeRow() {
    return {
      t: new Date().toISOString(), grade: Number(state.grade), cls: Number(state.cls),
      score: state.answers.filter(a => a.correct).length, total: state.qs.length, source: state.source,
      feedback: ($('feedback').value || '').trim().slice(0, 200), answers: state.answers,
    };
  }

  // 9문제를 다 풀고 마지막 질문 화면에서 창을 닫아도 점수는 저장
  function flushOnLeave() {
    if (!state.done || state.saved) return;
    state.saved = true;
    window.Store.beacon(makeRow());
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushOnLeave(); });
  window.addEventListener('pagehide', flushOnLeave);

  $('btn-submit').onclick = async () => {
    $('btn-submit').disabled = true; $('btn-submit').textContent = '저장하는 중...';
    const row = makeRow();
    // 한 폰을 여러 명이 돌려 풀 수 있으니 끝까지 푼 판은 모두 저장. 실패하면 두 번 더 시도
    let ok = true;
    if (!state.saved) { state.saved = true; ok = await saveRow(row); if (!ok) state.saved = false; }
    state.done = false;
    renderResult(row);
    showSaveState(ok, row);
    $('btn-submit').textContent = '결과 보기';
  };

  async function saveRow(row) {
    for (let k = 0; k < 3; k++) {
      try {
        const r = await window.Store.submit(row);
        if (r && r.ok) { localStorage.setItem(DONE_KEY, String(Number(localStorage.getItem(DONE_KEY) || 0) + 1)); return true; }
        console.warn('저장 거부', r);
      } catch (err) { console.warn('저장 실패', err); }
      await new Promise(res => setTimeout(res, 1200 * (k + 1)));
    }
    return false;
  }

  function showSaveState(ok, row) {
    const box = $('save-state'); if (!box) return;
    if (ok) { box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = '<b>결과가 아직 저장되지 않았어요.</b> 인터넷 연결을 확인하고 눌러 주세요. <button id="btn-resave" class="btn-small">다시 저장</button>';
    $('btn-resave').onclick = async () => {
      $('btn-resave').disabled = true; $('btn-resave').textContent = '저장하는 중...';
      const ok2 = await saveRow(row);
      if (ok2) { state.saved = true; box.innerHTML = '저장됐어요. 고마워요!'; loadRanking('r-rank', `${row.grade}-${row.cls}`); }
      else { $('btn-resave').disabled = false; $('btn-resave').textContent = '다시 저장'; }
    };
  }

  // ---------- 결과 ----------
  function renderResult(row) {
    show('s-result'); window.scrollTo(0, 0);
    const total = state.qs.length;
    const ratio = row.score / total;
    const type = TYPES.find(t => ratio >= t.min);
    state.title = type.name;
    $('r-emoji').textContent = type.emoji;
    $('r-type').textContent = type.name;
    $('r-score').innerHTML = `${row.score}<span> / ${total}</span>`;
    $('r-comment').textContent = type.desc;
    const pn = Object.values(peerQ).reduce((a, x) => a + x.n, 0), pc = Object.values(peerQ).reduce((a, x) => a + x.correct, 0);
    $('r-avg').textContent = pn >= 30 ? `친구들 평균 ${(pc / pn * total).toFixed(1)}점` : '';
    if (ratio >= .75) burst();

    // 책별 점수
    const perBook = state.books.map(b => {
      const ids = QS.filter(q => q.book === b.id).map(q => q.id);
      const got = row.answers.filter(a => ids.includes(a.id));
      const correct = got.filter(a => a.correct).length;
      return { b, n: ids.length, correct };
    });
    $('r-books').innerHTML = perBook.map(x =>
      barRow(`${x.b.title}`, `${x.correct} / ${x.n}`, x.correct / x.n, false)).join('');

    // 처방: 정답률이 가장 낮은 책
    const rx = perBook.slice().sort((a, b) => a.correct / a.n - b.correct / b.n)[0];
    $('rx-book').textContent = rx.b.title;
    $('rx-author').textContent = `${rx.b.author} · ${rx.b.area}`;
    $('rx-why').textContent = rx.b.prescription;
    $('rx-reason').textContent = rx.correct === rx.n
      ? '모든 책 문제를 다 맞혔어요. 그래도 이 책은 한번 읽어 볼 만해요.'
      : `처방 이유: 이 책에서 나온 ${rx.n}문제 중 ${rx.n - rx.correct}문제를 반대로 알고 있었어요.`;

    // 틀린 문제
    const myths = row.answers.filter(a => !a.correct).map(a => QS.find(q => q.id === a.id));
    $('r-myths-card').classList.toggle('hidden', myths.length === 0);
    $('r-myths').innerHTML = myths.map(q =>
      `<div class="myth">${esc(q.text)}<br><span class="ans">정답 ${q.answer ? 'O' : 'X'}</span> <span class="muted">${esc(q.explain)}</span></div>`).join('');

    loadRanking('r-rank', `${row.grade}-${row.cls}`);
  }

  async function loadRanking(elId, myKey) {
    try {
      const r = await window.Store.get('ranking');
      if (r.questions) peerQ = r.questions;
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
    const text = state.title
      ? `나는 '${state.title}' 나왔어. 너는 우리 몸에 대해 뭘 반대로 알고 있을까? 3분 OX 퀴즈 풀어 봐!`
      : '우리 몸, 정말 반대로 알고 있던 것들. 도서부가 읽은 책에서 뽑은 OX 퀴즈 풀어 봐!';
    if (navigator.share) { try { await navigator.share({ title: C.TITLE, text, url }); } catch (e) {} return; }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); alert('링크를 복사했어요. 단톡방에 붙여 넣어 주세요.'); }
    catch (e) { prompt('아래 링크를 복사해 주세요', url); }
  };
  $('btn-retry').onclick = () => { $('feedback').value = ''; state.source = '';
    $('sources').querySelectorAll('button').forEach(x => x.classList.remove('picked'));
    startQuiz(); };

  // ---------- 효과 ----------
  function burst() {
    const colors = ['#3182f6', '#f47230', '#00a661', '#f2a600', '#ee7fac'];
    for (let i = 0; i < 28; i++) {
      const d = document.createElement('i');
      d.className = 'confetti';
      d.style.left = (40 + Math.random() * 20) + 'vw';
      d.style.background = colors[i % colors.length];
      d.style.setProperty('--dx', (Math.random() * 80 - 40) + 'vw');
      d.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg');
      d.style.animationDelay = (Math.random() * .15) + 's';
      document.body.appendChild(d);
      setTimeout(() => d.remove(), 1400);
    }
  }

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
