/**
 * 우리 몸 오해 퀴즈 - 응답 저장용 Google Apps Script
 *
 * 설치 방법
 * 1. 새 구글 시트를 만든다.
 * 2. 메뉴 [확장 프로그램] > [Apps Script] 를 열고 이 파일 내용을 전부 붙여 넣는다.
 * 3. [배포] > [새 배포] > 유형: 웹 앱
 *    - 다음 사용자 인증 정보로 실행: 나
 *    - 액세스 권한이 있는 사용자: 모든 사용자
 * 4. 나온 웹 앱 URL(https://script.google.com/macros/s/.../exec)을
 *    questions.js 의 CONFIG.ENDPOINT 에 넣는다.
 */
const SHEET_NAME = 'responses';
const HEADER = ['time', 'grade', 'class', 'score', 'total', 'source', 'feedback', 'answers'];

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADER);
    sh.setFrozenRows(1);
  }
  return sh;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'bad json' }); }
  const grade = Number(d.grade), cls = Number(d.cls);
  if (!(grade >= 1 && grade <= 3 && cls >= 1 && cls <= 20) || !Array.isArray(d.answers) || d.answers.length > 40) {
    return json_({ ok: false, error: 'invalid' });
  }
  const answers = d.answers.map(a => ({
    id: String(a.id).slice(0, 10), pick: a.pick === 'O' ? 'O' : 'X',
    conf: [1, 2, 3].indexOf(Number(a.conf)) >= 0 ? Number(a.conf) : 0, correct: a.correct ? 1 : 0,
  }));
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    sheet_().appendRow([
      new Date(), grade, cls,
      answers.filter(a => a.correct).length, answers.length,
      String(d.source || '').slice(0, 40),
      String(d.feedback || '').slice(0, 200),
      JSON.stringify(answers),
    ]);
  } finally {
    lock.releaseLock();
  }
  return json_({ ok: true });
}

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'ranking';
  const st = computeStats_(rows_());
  if (action === 'stats') return json_(st);
  return json_({ total: st.total, classes: st.classes });
}

function rows_() {
  const values = sheet_().getDataRange().getValues();
  return values.slice(1).map(v => ({
    t: v[0], grade: v[1], cls: v[2], source: v[5], feedback: v[6],
    answers: (function () { try { return JSON.parse(v[7]); } catch (err) { return []; } })(),
  }));
}

// store.js 의 computeStats 와 같은 계산
function computeStats_(rows) {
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
