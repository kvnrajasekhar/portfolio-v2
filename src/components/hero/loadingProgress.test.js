import assert from 'node:assert/strict';
import test from 'node:test';
import { getLoadingProgress } from './loadingProgress.js';

test('loading starts at zero and never completes while assets are pending', () => {
  assert.equal(getLoadingProgress(0), 0);
  assert.ok(getLoadingProgress(60000) < 100);
});

test('loading progresses monotonically and reaches 100 after readiness or fallback', () => {
  for (const readyAt of [800, 2500, 8000]) {
    let previous = 0;
    for (let elapsed = 0; elapsed <= readyAt + 400; elapsed += 20) {
      const progress = getLoadingProgress(elapsed, readyAt);
      assert.ok(progress >= previous && progress <= 100);
      previous = progress;
    }
    assert.equal(getLoadingProgress(readyAt + 400, readyAt), 100);
  }
});
