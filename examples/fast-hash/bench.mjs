import { performance } from 'node:perf_hooks';
import native from './dist/index.js';

const FNV_OFFSET = 14695981039346656037n;
const FNV_PRIME = 1099511628211n;
const MASK_64 = 0xffffffffffffffffn;

function fnv1aJsBigInt(buf) {
  let h = FNV_OFFSET;
  for (let i = 0; i < buf.length; i++) {
    h = ((h ^ BigInt(buf[i])) * FNV_PRIME) & MASK_64;
  }
  return h;
}

// Deterministic non-trivial payload (LCG bytes)
const payload = Buffer.allocUnsafe(64 * 1024);
let seed = 0x12345678;
for (let i = 0; i < payload.length; i++) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  payload[i] = seed >>> 24;
}

const rounds = 7;
const iterations = 100;

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

// Warmup
native.fnv1aHash(payload);
fnv1aJsBigInt(payload);

const bloodTimes = [];
const jsTimes = [];
let bloodOut = 0n;
let jsOut = 0n;

for (let r = 0; r < rounds; r++) {
  const t0 = performance.now();
  for (let i = 0; i < iterations; i++) {
    bloodOut = native.fnv1aHash(payload);
  }
  bloodTimes.push(performance.now() - t0);

  const t1 = performance.now();
  for (let i = 0; i < iterations; i++) {
    jsOut = fnv1aJsBigInt(payload);
  }
  jsTimes.push(performance.now() - t1);
}

if (bloodOut !== jsOut) {
  throw new Error(`hash mismatch: blood=${bloodOut} js=${jsOut}`);
}

const bloodMed = median(bloodTimes);
const jsMed = median(jsTimes);

console.log(`payload=${payload.length}B x ${iterations} iters, median of ${rounds} rounds (hash=${bloodOut.toString(16)})`);
console.log(`blood-napi (N-API): ${bloodMed.toFixed(2)} ms`);
console.log(`pure-js (BigInt):   ${jsMed.toFixed(2)} ms`);
console.log(`ratio vs BigInt JS: ${(jsMed / bloodMed).toFixed(2)}x`);
