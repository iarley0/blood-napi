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

// 32-bit-word FNV-1a-64 in JS (no BigInt inside the hot loop, avoids allocation overhead)
function fnv1aJsSplit32(buf) {
  let h0 = 0x84222325 >>> 0;
  let h1 = 0xcbf29ce4 >>> 0;
  for (let i = 0; i < buf.length; i++) {
    h0 = (h0 ^ buf[i]) >>> 0;
    // Multiply 64-bit (h1:h0) by 0x00000100_000001b3 mod 2^64
    const t0 = Math.imul(h0, 0x01b3);
    const t1 = Math.imul(h1, 0x01b3) + Math.imul(h0, 0x0100);
    // Carry for low 32 bits from exact 16-bit split of h0 * 0x01b3
    const lo = h0 & 0xffff;
    const hi = h0 >>> 16;
    const p0 = lo * 0x01b3;
    const p1 = hi * 0x01b3 + (p0 >>> 16);
    const carry = p1 >>> 16;
    h0 = t0 >>> 0;
    h1 = (t1 + carry) >>> 0;
  }
  return (BigInt(h1) << 32n) | BigInt(h0);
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
fnv1aJsSplit32(payload);

const bloodTimes = [];
const jsBigIntTimes = [];
const jsSplit32Times = [];
let bloodOut = 0n;
let jsBigIntOut = 0n;
let jsSplit32Out = 0n;

for (let r = 0; r < rounds; r++) {
  const t0 = performance.now();
  for (let i = 0; i < iterations; i++) {
    bloodOut = native.fnv1aHash(payload);
  }
  bloodTimes.push(performance.now() - t0);

  const t1 = performance.now();
  for (let i = 0; i < iterations; i++) {
    jsBigIntOut = fnv1aJsBigInt(payload);
  }
  jsBigIntTimes.push(performance.now() - t1);

  const t2 = performance.now();
  for (let i = 0; i < iterations; i++) {
    jsSplit32Out = fnv1aJsSplit32(payload);
  }
  jsSplit32Times.push(performance.now() - t2);
}

if (bloodOut !== jsBigIntOut || bloodOut !== jsSplit32Out) {
  throw new Error(`hash mismatch: blood=${bloodOut} bigint=${jsBigIntOut} split32=${jsSplit32Out}`);
}

const bloodMed = median(bloodTimes);
const jsBigIntMed = median(jsBigIntTimes);
const jsSplit32Med = median(jsSplit32Times);

console.log(`payload=${payload.length}B x ${iterations} iters, median of ${rounds} rounds (hash=${bloodOut.toString(16)})`);
console.log(`blood-napi (N-API):    ${bloodMed.toFixed(2)} ms`);
console.log(`pure-js (split-32):    ${jsSplit32Med.toFixed(2)} ms  (${(jsSplit32Med / bloodMed).toFixed(2)}x slower)`);
console.log(`pure-js (BigInt loop): ${jsBigIntMed.toFixed(2)} ms  (${(jsBigIntMed / bloodMed).toFixed(2)}x slower)`);
