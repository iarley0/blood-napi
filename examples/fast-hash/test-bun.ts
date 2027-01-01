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
  maybeGreet,
  requireNonEmpty,
} from './dist/bun.ts';

// Primitives
assert.equal(addI32(19, 23), 42);
assert.equal(mulI64(9007199254740993n, 2n), 18014398509481986n);
assert.equal(scaleF64(3.5, 2.0), 7.0);
assert.equal(isEven(4), true);
assert.equal(isEven(5), false);

// UTF-8 strings (empty, accents, emoji)
assert.equal(greet(''), 'Olá, ! 🩸');
assert.equal(greet('Iarley'), 'Olá, Iarley! 🩸');
assert.equal(greet('ação 🚀'), 'Olá, ação 🚀! 🩸');

// Buffers & subarrays (empty, byteOffset > 0)
const emptyBuf = new Uint8Array(0);
assert.equal(xorBytes(emptyBuf, 0x5a).length, 0);
assert.equal(typeof fnv1aHash(emptyBuf), 'bigint');

const input = new TextEncoder().encode('blood-napi');
const hash = fnv1aHash(input);
assert.equal(typeof hash, 'bigint');
assert.notEqual(hash, fnv1aHash(new TextEncoder().encode('blood-napi!')));

const padded = new TextEncoder().encode('XXblood-napiYY');
const sub = new Uint8Array(padded.buffer, padded.byteOffset + 2, input.length);
assert.equal(sub.byteOffset > 0, true);
assert.equal(fnv1aHash(sub), hash);

const xored = xorBytes(input, 0x5a);
const roundtrip = xorBytes(xored, 0x5a);
assert.deepEqual(roundtrip, input);

// Option<T> (scalar and str)
assert.equal(positiveOnly(7), 7);
assert.equal(positiveOnly(-3), null);
assert.equal(maybeGreet('Blood'), 'Hi, Blood!');
assert.equal(maybeGreet(''), null);

// Result<T, str> (scalar and str)
assert.equal(checkedDiv(10, 2), 5);
assert.throws(() => checkedDiv(10, 0), /division by zero/);
assert.equal(requireNonEmpty('ok'), 'ok');
assert.throws(() => requireNonEmpty(''), /input must not be empty/);

// bigint range checks
assert.throws(() => mulI64(1n << 70n, 2n), RangeError);
assert.throws(() => mulI64(-(1n << 70n), 2n), RangeError);

// Controlled trap + post-trap recovery
assert.equal(triggerTrap(1), 20);
assert.throws(() => triggerTrap(99), /trap|bound|index/i);
assert.equal(addI32(1, 2), 3);
assert.equal(greet('after-trap'), 'Olá, after-trap! 🩸');

console.log('ok: fast-hash bun:ffi E2E test passed (hash=' + hash.toString(16) + ')');
