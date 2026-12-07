import assert from 'node:assert/strict';
import { clampTick } from './accessLogic';

assert.equal(clampTick(60, 0), 20);
assert.equal(clampTick(15, 295), 5);
assert.equal(clampTick(15, 300), 0);
assert.equal(clampTick(-5, 0), 0);
console.log('accessLogic ok');
