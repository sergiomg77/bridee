import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countCities, normalizeCity, sameCity } from './cityMatch';

test('normalizeCity treats accents, spaces and "city" the same', () => {
  assert.equal(normalizeCity('Hà Nội'), 'hanoi');
  assert.equal(normalizeCity('Ha Noi'), 'hanoi');
  assert.equal(normalizeCity('Hanoi'), 'hanoi');
  assert.equal(normalizeCity('Đà Nẵng'), 'danang');
  assert.equal(normalizeCity('Da Nang City'), 'danang');
});

test('normalizeCity maps Saigon and TP. HCM to Ho Chi Minh', () => {
  assert.equal(normalizeCity('Ho Chi Minh City'), 'hochiminh');
  assert.equal(normalizeCity('TP. Hồ Chí Minh'), 'hochiminh');
  assert.equal(normalizeCity('Thành phố Hồ Chí Minh'), 'hochiminh');
  assert.equal(normalizeCity('Saigon'), 'hochiminh');
  assert.equal(normalizeCity('HCMC'), 'hochiminh');
});

test('sameCity is false for empty values', () => {
  assert.equal(sameCity('', ''), false);
  assert.equal(sameCity(null, 'Hanoi'), false);
  assert.equal(sameCity('Hanoi', 'Hà Nội'), true);
  assert.equal(sameCity('Hanoi', 'Hue'), false);
});

test('countCities groups spellings and sorts by count', () => {
  assert.deepEqual(countCities(['Hanoi', 'Hà Nội', 'Saigon', null, 'Hanoi', 'Ho Chi Minh City']), [
    { city: 'Hanoi', count: 3 },
    { city: 'Saigon', count: 2 },
  ]);
});
