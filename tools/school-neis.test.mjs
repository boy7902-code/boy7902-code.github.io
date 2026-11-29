import test from 'node:test';
import assert from 'node:assert/strict';
import '../school-neis.js';
const N = globalThis.FamilySchoolNeis;

const MEAL_JSON = {
  mealServiceDietInfo: [
    { head: [{ list_total_count: 1 }] },
    { row: [
      { MMEAL_SC_NM: '중식', DDISH_NM: '친환경강황밥(초)* <br/>아욱된장국(초)* (5.6.9) <br/>돼지고기자장볶음(초)* (5.6.10.13.16) <br/>미니아이스크림(초) (1.2.5) <br/>배추김치(초)* (9)' },
    ] },
  ],
};
const TT_JSON = {
  elsTimetable: [
    { head: [{ list_total_count: 4 }] },
    { row: [
      { PERIO: '3', ITRT_CNTNT: '즐거운생활' },
      { PERIO: '1', ITRT_CNTNT: '국어' },
      { PERIO: '4', ITRT_CNTNT: '즐거운생활' },
      { PERIO: '2', ITRT_CNTNT: '국어' },
    ] },
  ],
};

test('meal parsing strips allergy numbers and grade marks, keeps dish names intact', () => {
  assert.equal(N.parseMeal(MEAL_JSON), '친환경강황밥, 아욱된장국, 돼지고기자장볶음, 미니아이스크림, 배추김치');
});
test('meal parsing keeps names with slashes and middle dots whole', () => {
  const json = { mealServiceDietInfo: [{}, { row: [{ MMEAL_SC_NM: '중식', DDISH_NM: '수육/쌈장(초)* (5.6) <br/>자율·자치활동용 김(초) (9)' }] }] };
  assert.equal(N.parseMeal(json), '수육/쌈장, 자율·자치활동용 김');
});
test('non-lunch rows are ignored when a lunch row exists', () => {
  const json = { mealServiceDietInfo: [{}, { row: [
    { MMEAL_SC_NM: '조식', DDISH_NM: '토스트(초) (1.2)' },
    { MMEAL_SC_NM: '중식', DDISH_NM: '비빔밥(초) (5.6)' },
  ] }] };
  assert.equal(N.parseMeal(json), '비빔밥');
});
test('timetable parsing sorts by period', () => {
  assert.equal(N.parseTimetable(TT_JSON), '국어, 국어, 즐거운생활, 즐거운생활');
});
test('days without data parse to empty strings', () => {
  assert.equal(N.parseMeal({ RESULT: { CODE: 'INFO-200' } }), '');
  assert.equal(N.parseTimetable({ RESULT: { CODE: 'INFO-200' } }), '');
  assert.equal(N.parseMeal(null), '');
  assert.equal(N.parseTimetable(undefined), '');
});
test('get returns null for unknown dates', () => {
  assert.equal(N.get('2026-11-30'), null);
});
