# AGENTS.md — blood-napi

## Architecture Rules

- Keep the generator core (`src/ir.blood`, `src/config.blood`, `src/parser.blood`, `src/codegen_*.blood`, `src/packager.blood`) 100% pure Blood with zero I/O, zero `std.Unsafe`, and zero `allow_ffi`.
- Isolate all filesystem and subprocess side effects behind `BuildFs` and `BuildProc` in `src/services.blood`.
- Always pass `--rt-prefix <pfx>` and `--emit-header` on every `blood build --emit staticlib|cdylib` invocation.
- Always free returned byte handles via `<pfx>_free_bytes(handle)` on every return, error, and trap path.

## Verification Commands

```bash
blood check
blood lint
blood test
blood build -o target/blood-napi
./target/blood-napi build --path examples/fast-hash --target both
node examples/fast-hash/test.mjs
bun examples/fast-hash/test-bun.ts
```
