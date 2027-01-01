import assert from 'node:assert/strict';
import native from './dist/index.js';

// Primitives
assert.equal(native.addI32(19, 23), 42);
assert.equal(native.mulI64(9007199254740993n, 2n), 18014398509481986n);
assert.equal(native.scaleF64(3.5, 2.0), 7.0);
assert.equal(native.isEven(4), true);
assert.equal(native.isEven(5), false);

// UTF-8 strings (empty, accents, emoji)
assert.equal(native.greet(''), 'Olá, ! 🩸');
assert.equal(native.greet('Iarley'), 'Olá, Iarley! 🩸');
assert.equal(native.greet('ação 🚀'), 'Olá, ação 🚀! 🩸');

// Buffer / Uint8Array zero-copy input & owned output (including empty and subarray byteOffset > 0)
const emptyBuf = Buffer.alloc(0);
assert.equal(native.xorBytes(emptyBuf, 0x5a).length, 0);
const emptyHash = native.fnv1aHash(emptyBuf);
assert.equal(typeof emptyHash, 'bigint');

const input = Buffer.from('blood-napi');
const hash = native.fnv1aHash(input);
assert.equal(typeof hash, 'bigint');
assert.equal(hash, native.fnv1aHash(new Uint8Array(input)));
assert.notEqual(hash, native.fnv1aHash(Buffer.from('blood-napi!')));

const padded = Buffer.from('XXblood-napiYY');
const sub = new Uint8Array(padded.buffer, padded.byteOffset + 2, input.length);
assert.equal(sub.byteOffset > 0, true);
assert.equal(native.fnv1aHash(sub), hash);

const xored = native.xorBytes(input, 0x5a);
const roundtrip = native.xorBytes(xored, 0x5a);
assert.deepEqual(Buffer.from(roundtrip), input);

// Option<T> (scalar and str)
assert.equal(native.positiveOnly(7), 7);
assert.equal(native.positiveOnly(-3), null);
assert.equal(native.maybeGreet('Blood'), 'Hi, Blood!');
assert.equal(native.maybeGreet(''), null);

// Result<T, str> (scalar and str)
assert.equal(native.checkedDiv(10, 2), 5);
assert.throws(() => native.checkedDiv(10, 0), /division by zero/);
assert.equal(native.requireNonEmpty('ok'), 'ok');
assert.throws(() => native.requireNonEmpty(''), /input must not be empty/);

// Invalid argument types & bigint range checks (also regression-checks str_cleanups freeing)
assert.throws(() => native.mulI64(1n << 70n, 2n), RangeError);
assert.throws(() => native.mulI64(-(1n << 70n), 2n), RangeError);
assert.throws(() => native.xorBytes(Buffer.from('abc'), 'not-a-number'), TypeError);
assert.throws(() => native.addI32('nope', 2), TypeError);

// Controlled Blood trap must become a catchable JS Error AND leave runtime healthy afterward
assert.equal(native.triggerTrap(1), 20);
assert.throws(() => native.triggerTrap(99), /trap|bound|index/i);
assert.equal(native.addI32(1, 2), 3);
assert.equal(native.greet('after-trap'), 'Olá, after-trap! 🩸');

console.log('ok: fast-hash N-API E2E test passed (hash=' + hash.toString(16) + ')');
