import assert from 'node:assert/strict';
import {
  addI32,
  mulI64,
  fnv1aHash,
  scaleF64,
  isEven,
  greet,
  xorBytes,
  positiveOnly,
  checkedDiv,
  triggerTrap,
} from './dist/bun.ts';

assert.equal(addI32(19, 23), 42);
assert.equal(mulI64(9007199254740993n, 2n), 18014398509481986n);
assert.equal(scaleF64(3.5, 2.0), 7.0);
assert.equal(isEven(4), true);
assert.equal(isEven(5), false);

assert.equal(greet('Iarley'), 'Olá, Iarley! 🩸');
assert.equal(greet('ação 🚀'), 'Olá, ação 🚀! 🩸');

const input = new TextEncoder().encode('blood-napi');
const hash = fnv1aHash(input);
assert.equal(typeof hash, 'bigint');
assert.notEqual(hash, fnv1aHash(new TextEncoder().encode('blood-napi!')));

const xored = xorBytes(input, 0x5a);
const roundtrip = xorBytes(xored, 0x5a);
assert.deepEqual(roundtrip, input);

assert.equal(positiveOnly(7), 7);
assert.equal(positiveOnly(-3), null);

assert.equal(checkedDiv(10, 2), 5);
assert.throws(() => checkedDiv(10, 0), /division by zero/);

assert.equal(triggerTrap(1), 20);
assert.throws(() => triggerTrap(99), /trap|bound|index/i);

console.log('ok: fast-hash bun:ffi E2E test passed (hash=' + hash.toString(16) + ')');
