(function () {
  const BOOKS = window.BOOKS, QS = window.QUESTIONS;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pct = x => Math.round(x * 100) + '%';
  const bookById = Object.fromEntries(BOOKS.map(b => [b.id, b]));
  let summaryText = '';

  function barRow(name, val, ratio) {
    const w = Math.max(0, Math.min(1, ratio)) * 100;
    return `<div class="bar-row" title="${esc(name)}: ${esc(val)}">
      <div class="bar-head"><span class="name">${esc(name)}</span><span class="val">${esc(val)}</span></div>
      <div class="bar-track"><div class="bar-fill" style="width:${w}%"></div></div></div>`;
  }

  async function load() {
    const st = await window.Store.get('stats');
    $('updated').textContent = '불러온 시각: ' + new Date().toLocaleString('ko-KR');
    $('k-total').textContent = st.total + '명';
    $('k-cls').textContent = Object.keys(st.classes).length + '개';

    const qrows = QS.map(q => {
      const s = st.questions[q.id] || { n: 0, correct: 0, confident: 0, confidentWrong: 0 };
      return { q, n: s.n, rate: s.n ? s.correct / s.n : 0, cw: s.n ? s.confidentWrong / s.n : 0 };
    });
    const answered = qrows.reduce((a, r) => a + r.n, 0);
    const correctAll = QS.reduce((a, q) => a + ((st.questions[q.id] || {}).correct || 0), 0);
    $('k-avg').textContent = answered ? pct(correctAll / answered) : '-';

    const sorted = qrows.slice().sort((a, b) => a.rate - b.rate);
    $('t-questions').innerHTML =
      '<tr><th>문항</th><th>정답</th><th class="num">정답률</th><th class="num">확신 오답</th></tr>' +
      sorted.map(r => `<tr><td>${esc(r.q.text)}<br><span class="muted small">${esc(bookById[r.q.book].title)}</span></td>
        <td>${r.q.answer ? 'O' : 'X'}</td><td class="num">${r.n ? pct(r.rate) : '-'}</td><td class="num">${r.n ? pct(r.cw) : '-'}</td></tr>`).join('');

    const books = BOOKS.map(b => {
      const rs = qrows.filter(r => r.q.book === b.id);
      const n = rs.reduce((a, r) => a + r.n, 0);
      const c = rs.reduce((a, r) => a + r.rate * r.n, 0);
      return { b, rate: n ? c / n : 0, n };
    }).sort((a, b) => a.rate - b.rate);
    $('b-books').innerHTML = books.map(x => barRow(`${x.b.title}(${x.b.author})`, x.n ? pct(x.rate) : '-', x.rate)).join('');

    const bc = st.byConf || {};
    const confRows = window.CONFIDENCE.map(c => { const x = bc[c.v] || { n: 0, correct: 0 }; return { label: c.label, n: x.n, rate: x.n ? x.correct / x.n : 0 }; });
    $('b-conf').innerHTML = confRows.map(r => barRow(`${r.label} (응답 ${r.n}개)`, r.n ? pct(r.rate) : '-', r.rate)).join('');

    const src = Object.entries(st.sources).sort((a, b) => b[1] - a[1]);
    const srcTotal = src.reduce((a, s) => a + s[1], 0) || 1;
    $('b-sources').innerHTML = src.length ? src.map(([k, n]) => barRow(k, `${n}명 (${pct(n / srcTotal)})`, n / src[0][1])).join('')
      : '<p class="muted small">아직 응답이 없어요.</p>';

    const cls = Object.entries(st.classes).sort((a, b) => b[1] - a[1]);
    $('b-classes').innerHTML = cls.length ? cls.map(([k, n]) => { const [g, c] = k.split('-'); return barRow(`${g}학년 ${c}반`, `${n}명`, n / cls[0][1]); }).join('')
      : '<p class="muted small">아직 응답이 없어요.</p>';

    $('feedback').innerHTML = st.feedback.length
      ? st.feedback.map(f => `<div class="feedback-item">${esc(f.text)}</div>`).join('')
      : '<p class="muted small">아직 의견이 없어요.</p>';

    // 보고서용 요약
    const worst = sorted.filter(r => r.n).slice(0, 3);
    const byCw = qrows.filter(r => r.n).sort((a, b) => b.cw - a.cw).slice(0, 3);
    summaryText = [
      `[참여] 총 ${st.total}명, ${Object.keys(st.classes).length}개 반 참여. 평균 정답률 ${answered ? pct(correctAll / answered) : '-'}.`,
      `[정답률이 가장 낮은 문항]`,
      ...worst.map((r, i) => `${i + 1}. ${r.q.text} (정답 ${r.q.answer ? 'O' : 'X'}, 정답률 ${pct(r.rate)}, ${bookById[r.q.book].title})`),
      `[확신하고 틀린 비율이 가장 높은 문항]`,
      ...byCw.map((r, i) => `${i + 1}. ${r.q.text} (확신 오답 ${pct(r.cw)})`),
      `[확신도별 정답률] ` + confRows.map(r => `${r.label} ${r.n ? pct(r.rate) : '-'}`).join(', '),
      `[책별 정답률] ` + books.map(x => `${x.b.title} ${x.n ? pct(x.rate) : '-'}`).join(', '),
      `[건강 정보를 얻는 곳] ` + src.map(([k, n]) => `${k} ${pct(n / srcTotal)}`).join(', '),
    ].join('\n');
  }

  $('btn-summary').onclick = async () => {
    try { await navigator.clipboard.writeText(summaryText); alert('요약을 복사했어요.'); }
    catch (e) { prompt('아래 내용을 복사하세요', summaryText); }
  };

  if (window.Store.isDemo()) {
    $('demo-banner').classList.remove('hidden');
    $('btn-seed').onclick = () => { window.Store.seedSample(30); load(); };
    $('btn-clear').onclick = () => { window.Store.clearLocal(); localStorage.removeItem('bmq-submitted'); load(); };
  }
  load().catch(e => { $('updated').textContent = '데이터를 불러오지 못했어요: ' + e.message; });
})();
