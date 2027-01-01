import { performance } from 'node:perf_hooks';
import native from './dist/index.js';

const FNV_OFFSET = 14695981039346656037n;
const FNV_PRIME = 1099511628211n;
const MASK_64 = 0xffffffffffffffffn;

function fnv1aJs(buf) {
  let h = FNV_OFFSET;
  for (let i = 0; i < buf.length; i++) {
    h = ((h ^ BigInt(buf[i])) * FNV_PRIME) & MASK_64;
  }
  return h;
}

const payload = Buffer.alloc(64 * 1024, 0x42);
const iterations = 200;

// Warmup
native.fnv1aHash(payload);
fnv1aJs(payload);

const t0 = performance.now();
let bloodOut = 0n;
for (let i = 0; i < iterations; i++) {
  bloodOut = native.fnv1aHash(payload);
}
const bloodMs = performance.now() - t0;

const t1 = performance.now();
let jsOut = 0n;
for (let i = 0; i < iterations; i++) {
  jsOut = fnv1aJs(payload);
}
const jsMs = performance.now() - t1;

if (bloodOut !== jsOut) {
  throw new Error(`hash mismatch: blood=${bloodOut} js=${jsOut}`);
}

console.log(`payload=${payload.length}B x ${iterations} iterations (hash=${bloodOut.toString(16)})`);
console.log(`blood-napi: ${bloodMs.toFixed(2)} ms`);
console.log(`pure-js:    ${jsMs.toFixed(2)} ms`);
console.log(`speedup:    ${(jsMs / bloodMs).toFixed(2)}x`);
