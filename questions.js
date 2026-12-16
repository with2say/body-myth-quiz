// ===== 설정 =====
// 구글 Apps Script 웹앱 URL을 넣으면 응답이 구글 시트에 쌓입니다.
// 비워 두면 '데모 모드'로 동작합니다(이 기기에만 저장).
window.CONFIG = {
  ENDPOINT: 'https://script.google.com/macros/s/AKfycbyJpn3xDXyP86lkWlAeBF3kaYqQIniafgz7i1P5zq1pVQmcTDraK4oGkCYobmsfyWzl/exec',
  TITLE: '우리 몸 오해 퀴즈',
  SUBTITLE: '도서부가 1년 동안 읽은 책에서 뽑은 문제',
  MAX_CLASS: 12,
  BOOKS_PER_PLAY: 3, // 한 번에 무작위로 고르는 책 수 (책당 3문제)
};

// ===== 책 =====
// prescription: 결과 화면 '책 처방전'에 나오는 추천 이유.
// 시율이가 직접 쓴 한 줄 추천으로 바꾸면 더 좋습니다.
window.BOOKS = [
  {
    id: 'sleep',
    title: '우리는 왜 잠을 자야 할까',
    author: '매슈 워커',
    area: '잠과 건강',
    prescription: '잠을 줄여서 공부 시간을 버는 게 왜 손해인지 알려 주는 수면 과학자의 책. 시험 기간 전에 읽어 보세요.',
  },
  {
    id: 'brain-future',
    title: '뇌의 미래',
    author: '미겔 니코렐리스',
    area: '뇌과학',
    prescription: '생각만으로 기계를 움직이는 연구를 직접 한 과학자의 이야기. 뇌가 생각보다 훨씬 유연하다는 걸 알게 돼요.',
  },
  {
    id: 'spark',
    title: '운동화 신은 뇌',
    author: '존 레이티',
    area: '운동과 뇌',
    prescription: '운동이 몸보다 뇌에 더 좋을 수 있다는 이야기. 공부 시간이 부족하다고 운동부터 줄이고 있다면 꼭 읽어 보세요.',
  },
  {
    id: 'hat',
    title: '아내를 모자로 착각한 남자',
    author: '올리버 색스',
    area: '환자와 뇌',
    prescription: '뇌에 문제가 생긴 환자들을 한 사람의 삶으로 바라본 신경과 의사의 기록. 병보다 사람을 먼저 보게 돼요.',
  },
  {
    id: 'gene-shop',
    title: '내가 유전자 쇼핑으로 태어난 아이라면?',
    author: '정혜경',
    area: '유전자와 생명윤리',
    prescription: '유전자 검사와 맞춤 아기처럼 곧 우리 앞에 올 생명공학 문제를 청소년 눈높이로 묻는 책이에요.',
  },
  {
    id: 'plague',
    title: '페스트',
    author: '알베르 카뮈',
    area: '감염병',
    prescription: '감염병이 퍼진 도시에서 사람들이 어떻게 행동하는지 그린 소설. 감염병이 왜 모두의 문제인지 생각하게 돼요.',
  },
];

// ===== 문항 =====
// answer: true = O, false = X
// check: true 인 문항은 책에서 해당 대목(쪽수)을 꼭 확인할 것
window.QUESTIONS = [
  // 우리는 왜 잠을 자야 할까
  { id: 's01', book: 'sleep', answer: false,
    text: '주말에 몰아서 자면 주중에 부족했던 잠이 완전히 회복된다.',
    explain: '잠은 은행 빚처럼 나중에 몰아서 갚을 수 없어요. 부족했던 잠의 영향은 주말에 자도 다 사라지지 않아요.' },
  { id: 's02', book: 'sleep', answer: false,
    text: '시험 전날은 밤새 공부하는 게 자는 것보다 기억에 유리하다.',
    explain: '잠을 못 자면 새로운 내용을 기억으로 만드는 능력이 크게 떨어져요. 공부한 내용은 자는 동안 정리돼요.' },
  { id: 's03', book: 'sleep', answer: true,
    text: '오후 3시에 마신 커피의 카페인은 밤 9시에도 절반 가까이 몸에 남아 있다.',
    explain: '카페인이 몸에서 절반으로 줄어드는 데 보통 5~7시간이 걸려요.' },

  // 뇌의 미래
  { id: 'q01', book: 'brain-future', answer: false,
    text: '생각만으로 로봇 팔을 움직이는 기술은 아직 공상과학일 뿐이다.',
    explain: '원숭이가 뇌 신호만으로 로봇 팔을 움직인 실험이 이미 있어요. 이런 기술을 뇌-기계 인터페이스(BMI)라고 해요.' },
  { id: 'q02', book: 'brain-future', answer: false,
    text: '기억 하나, 동작 하나는 신경세포 하나가 맡는다.',
    explain: '하나의 동작이나 생각은 수많은 신경세포가 함께 활동해서 만들어져요.' },
  { id: 'q03', book: 'brain-future', answer: true,
    text: '도구를 오래 쓰면 뇌는 그 도구를 몸의 일부처럼 받아들인다.',
    explain: '뇌 속 몸의 지도는 고정돼 있지 않아서, 익숙한 도구까지 몸처럼 포함하게 돼요.' },

  // 운동화 신은 뇌
  { id: 'q04', book: 'spark', answer: false,
    text: '운동은 근육에만 좋고 뇌세포와는 관계없다.',
    explain: '운동을 하면 뇌세포의 성장을 돕는 물질(BDNF)이 늘어나요. 책에서는 이를 뇌의 비료에 비유해요.' },
  { id: 'q05', book: 'spark', answer: false,
    text: '공부 시간이 부족하면 운동 시간부터 줄이는 게 성적에 유리하다.',
    explain: '수업 전 체육 시간을 늘린 미국 네이퍼빌 학교에서 오히려 학생들의 성적이 올랐어요.' },
  { id: 'q06', book: 'spark', answer: true,
    text: '운동은 가벼운 우울감을 줄이는 데 효과가 있다.',
    explain: '규칙적인 운동이 기분을 조절하는 뇌 속 물질을 늘려 우울감을 줄이는 데 도움이 돼요.' },

  // 아내를 모자로 착각한 남자
  { id: 'q07', book: 'hat', answer: false,
    text: '눈에 이상이 없으면 사물을 알아보는 데도 문제가 없다.',
    explain: '제목 속 P 선생은 시력이 멀쩡했지만, 뇌가 본 것을 해석하지 못해 아내의 머리를 모자로 착각했어요.' },
  { id: 'q08', book: 'hat', answer: false,
    text: '약으로 증상을 없애면 환자의 삶은 무조건 나아진다.',
    explain: '틱 증상을 약으로 줄인 레이는 드럼 연주의 재능까지 함께 잃었어요. 그래서 평일에만 약을 먹기로 했어요.' },
  { id: 'q09', book: 'hat', answer: true,
    text: '음악이 뇌 손상 환자의 일상 동작을 돕기도 한다.',
    explain: 'P 선생은 노래를 부르면서 옷을 입고 밥을 먹을 수 있었어요.' },

  // 내가 유전자 쇼핑으로 태어난 아이라면?
  { id: 'q10', book: 'gene-shop', answer: false, check: true,
    text: '유전자 검사를 하면 나중에 걸릴 병을 확실히 알 수 있다.',
    explain: '대부분의 병은 유전자만으로 정해지지 않아요. 검사로 알 수 있는 건 걸릴 가능성(확률)이에요.' },
  { id: 'q11', book: 'gene-shop', answer: false, check: true,
    text: '외모나 지능을 골라 낳는 "맞춤 아기"는 한국에서 법으로 허용된다.',
    explain: '우리나라는 생명윤리법으로 이런 목적의 배아 선택과 유전자 조작을 금지하고 있어요.' },
  { id: 'q12', book: 'gene-shop', answer: true, check: true,
    text: '유전자가 똑같은 일란성 쌍둥이도 서로 다른 병에 걸릴 수 있다.',
    explain: '사는 환경과 생활 습관에 따라 같은 유전자라도 다르게 작동할 수 있어요.' },

  // 페스트
  { id: 'q13', book: 'plague', answer: false,
    text: '페스트(흑사병)는 바이러스가 일으키는 병이다.',
    explain: '페스트는 페스트균이라는 세균이 일으켜요. 소설은 도시 곳곳에서 쥐가 죽어 나가는 장면으로 시작해요.' },
  { id: 'q14', book: 'plague', answer: false,
    text: '흑사병은 중세에 사라진 병이라 지금은 걸리는 사람이 없다.',
    explain: '지금도 일부 지역에서 환자가 나와요. 소설의 배경도 중세가 아니라 1940년대 도시예요.' },
  { id: 'q15', book: 'plague', answer: true,
    text: '지금은 페스트를 항생제로 치료할 수 있다.',
    explain: '세균이 원인이라 일찍 발견하면 항생제로 치료할 수 있어요.' },
];

window.SOURCES = ['숏폼(릴스·쇼츠·틱톡)', '유튜브 긴 영상', 'SNS·커뮤니티', '가족', '학교 수업', '책', '인터넷 검색·AI'];
