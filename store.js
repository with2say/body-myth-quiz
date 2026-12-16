// 데이터 저장/조회. ENDPOINT가 있으면 구글 Apps Script, 없으면 이 기기(localStorage).
(function () {
  const LOCAL_KEY = 'bmq-demo-rows';
  const ep = () => (window.CONFIG.ENDPOINT || '').trim();

  function localRows() {
    try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]'); } catch (e) { return []; }
  }

  // Code.gs 의 computeStats_ 와 같은 계산
  function computeStats(rows) {
    const st = { total: rows.length, classes: {}, questions: {}, sources: {}, feedback: [], byConf: { 1: { n: 0, correct: 0 }, 2: { n: 0, correct: 0 }, 3: { n: 0, correct: 0 } } };
    rows.forEach(r => {
      const key = r.grade + '-' + r.cls;
      st.classes[key] = (st.classes[key] || 0) + 1;
      if (r.source) st.sources[r.source] = (st.sources[r.source] || 0) + 1;
      if (r.feedback) st.feedback.push({ t: r.t, text: r.feedback });
      (r.answers || []).forEach(a => {
        const q = st.questions[a.id] || (st.questions[a.id] = { n: 0, correct: 0, confident: 0, confidentWrong: 0 });
        q.n++;
        if (a.correct) q.correct++;
        if (st.byConf[a.conf]) { st.byConf[a.conf].n++; if (a.correct) st.byConf[a.conf].correct++; }
        if (a.conf === 3) { q.confident++; if (!a.correct) q.confidentWrong++; }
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

  async function get(action) {
    if (!ep()) {
      const st = computeStats(localRows());
      return action === 'ranking' ? { total: st.total, classes: st.classes } : st;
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
        const conf = Math.random() < .45 ? 3 : (Math.random() < .6 ? 2 : 1);
        return { id: q.id, pick: correct === q.answer ? 'O' : 'X', conf, correct: correct ? 1 : 0 };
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

  window.Store = { submit, get, computeStats, clearLocal, seedSample, isDemo: () => !ep() };
})();
