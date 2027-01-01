# Contributing to blood-napi

Thanks for contributing!

## Architecture Invariants

- Keep the generator core (`src/ir.blood`, `src/config.blood`, `src/parser.blood`, `src/codegen_*.blood`, `src/packager.blood`) **100% pure Blood**: zero I/O, zero `std.Unsafe`, and zero `allow_ffi`.
- Isolate all filesystem and subprocess side effects behind `BuildFs` and `BuildProc` in `src/services.blood`.
- Always pass `--rt-prefix <pfx>` and `--emit-header` on every `blood build --emit staticlib|cdylib` invocation.
- Always free returned byte handles via `<pfx>_free_bytes(handle)` on every return, error, and trap path.

## Local Verification

```bash
blood check
blood lint
blood test
blood build -o target/blood-napi
./target/blood-napi build --path examples/fast-hash --target both
./target/blood-napi test --path examples/fast-hash
```

## Pull Requests

1. Open a PR against `main`.
2. Ensure `blood check`, `blood lint`, `blood test`, and the E2E suite pass with zero warnings.
3. Add or update unit/property tests for any parser, IR, or codegen changes.
