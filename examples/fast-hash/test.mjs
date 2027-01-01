import assert from 'node:assert/strict';
import native from './dist/index.js';

// Primitives
assert.equal(native.addI32(19, 23), 42);
assert.equal(native.mulI64(9007199254740993n, 2n), 18014398509481986n);
assert.equal(native.scaleF64(3.5, 2.0), 7.0);
assert.equal(native.isEven(4), true);
assert.equal(native.isEven(5), false);

// UTF-8 strings (accents + emoji)
assert.equal(native.greet('Iarley'), 'Olá, Iarley! 🩸');
assert.equal(native.greet('ação 🚀'), 'Olá, ação 🚀! 🩸');

// Buffer / Uint8Array zero-copy input & owned output
const input = Buffer.from('blood-napi');
const hash = native.fnv1aHash(input);
assert.equal(typeof hash, 'bigint');
assert.equal(hash, native.fnv1aHash(new Uint8Array(input)));
assert.notEqual(hash, native.fnv1aHash(Buffer.from('blood-napi!')));

const xored = native.xorBytes(input, 0x5a);
const roundtrip = native.xorBytes(xored, 0x5a);
assert.deepEqual(Buffer.from(roundtrip), input);

// Option<T>
assert.equal(native.positiveOnly(7), 7);
assert.equal(native.positiveOnly(-3), null);

// Result<T, E>
assert.equal(native.checkedDiv(10, 2), 5);
assert.throws(() => native.checkedDiv(10, 0), /division by zero/);

// Controlled Blood trap must become a catchable JS Error (no crash / segfault)
assert.equal(native.triggerTrap(1), 20);
assert.throws(() => native.triggerTrap(99), /trap|bound|index/i);

console.log('ok: fast-hash N-API E2E test passed (hash=' + hash.toString(16) + ')');
