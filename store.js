// 데이터 저장/조회. ENDPOINT가 있으면 구글 Apps Script, 없으면 이 기기(localStorage).
(function () {
  const LOCAL_KEY = 'bmq-demo-rows';
  const ep = () => (window.CONFIG.ENDPOINT || '').trim();

  function localRows() {
    try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]'); } catch (e) { return []; }
  }

  // Code.gs 의 computeStats_ 와 같은 계산
  function computeStats(rows) {
    const st = { total: rows.length, classes: {}, questions: {}, sources: {}, feedback: [], bySource: {} };
    rows.forEach(r => {
      const key = r.grade + '-' + r.cls;
      st.classes[key] = (st.classes[key] || 0) + 1;
      if (r.source) {
      st.sources[r.source] = (st.sources[r.source] || 0) + 1;
      const bs = st.bySource[r.source] || (st.bySource[r.source] = { n: 0, correct: 0 });
      (r.answers || []).forEach(a => { bs.n++; if (a.correct) bs.correct++; });
    }
      if (r.feedback) st.feedback.push({ t: r.t, text: r.feedback });
      (r.answers || []).forEach(a => {
        const q = st.questions[a.id] || (st.questions[a.id] = { n: 0, correct: 0 });
        q.n++;
        if (a.correct) q.correct++;
      });
    });
    st.feedback = st.feedback.slice(-300).reverse();
    return st;
  }

  async function submit(row) {
    if (!ep()) {
      const rows = localRows(); rows.push(row);
      localStorage.setItem(LOCAL_KEY, JSON.stringify(rows));
      return { ok: true, demo: true };
    }
    // text/plain 으로 보내야 CORS 사전 요청 없이 Apps Script로 전달됨
    const res = await fetch(ep(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(row) });
    return res.json();
  }

  // 창을 닫는 순간에도 보내지도록 (응답은 못 받음)
  function beacon(row) {
    if (!ep()) { submit(row); return; }
    const body = JSON.stringify(row);
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(ep(), new Blob([body], { type: 'text/plain;charset=utf-8' }))) return;
    } catch (e) {}
    fetch(ep(), { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body }).catch(() => {});
  }

  async function get(action) {
    if (!ep()) {
      const st = computeStats(localRows());
      return action === 'ranking' ? { total: st.total, classes: st.classes, questions: st.questions } : st;
    }
    const res = await fetch(ep() + (ep().includes('?') ? '&' : '?') + 'action=' + action);
    return res.json();
  }

  function clearLocal() { localStorage.removeItem(LOCAL_KEY); }

  // 결과 화면 미리보기용 가짜 응답 (데모 모드 전용)
  function seedSample(n) {
    const rows = localRows();
    const hard = { s01: .35, s02: .45, s03: .4, q01: .5, q02: .45, q04: .7, q05: .55, q07: .6, q08: .5, q10: .4, q11: .75, q13: .3, q14: .5 };
    for (let i = 0; i < n; i++) {
      const answers = window.QUESTIONS.map(q => {
        const p = hard[q.id] != null ? hard[q.id] : .75;
        const correct = Math.random() < p;
        return { id: q.id, pick: correct === q.answer ? 'O' : 'X', correct: correct ? 1 : 0 };
      });
      rows.push({
        t: new Date().toISOString(), grade: 2, cls: 1 + Math.floor(Math.random() * 8),
        score: answers.filter(a => a.correct).length, total: answers.length,
        source: window.SOURCES[Math.floor(Math.random() * window.SOURCES.length)],
        feedback: '', answers, sample: true,
      });
    }
    localStorage.setItem(LOCAL_KEY, JSON.stringify(rows));
  }

  window.Store = { submit, beacon, get, computeStats, clearLocal, seedSample, isDemo: () => !ep() };
})();
