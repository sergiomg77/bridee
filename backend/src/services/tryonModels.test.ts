import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TRYON_MODELS, VTO_MODEL, defaultModel, engineFor, isTryOnModel } from './tryonModels';

test('the default model comes from the server variables, then the built-in fallback', () => {
  assert.equal(defaultModel({}), 'gemini-2.5-flash-image');
  assert.equal(defaultModel({ BRIDEE_TRYON_MODEL: '' }), 'gemini-2.5-flash-image');
  assert.equal(defaultModel({ BRIDEE_TRYON_MODEL: 'gemini-3-pro-image' }), 'gemini-3-pro-image');
  assert.equal(defaultModel({ BRIDEE_TRYON_ENGINE: 'vto', BRIDEE_TRYON_MODEL: 'gemini-3-pro-image' }), VTO_MODEL);
});

test('only the original model runs on the vto engine', () => {
  const vto = TRYON_MODELS.filter((m) => engineFor(m.id) === 'vto').map((m) => m.id);
  assert.deepEqual(vto, [VTO_MODEL]);
});

test('only listed models are accepted', () => {
  assert.equal(isTryOnModel('gemini-2.5-flash-image'), true);
  assert.equal(isTryOnModel('some-other-model'), false);
  assert.equal(isTryOnModel(undefined), false);
});
