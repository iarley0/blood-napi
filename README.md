<img src="assets/icon.svg" width="64" height="64" alt="">

# blood-napi

`blood-napi` is the `napi-rs` equivalent for **Blood**: a pure-Blood CLI and binding generator that compiles Blood packages directly into:

1. **Native Node-API (`.node`) addons** for Node.js, Bun, and Deno (N-API v8, zero `node-gyp`, zero C++ — links Blood's `staticlib` with a minimal C99 wrapper via `cc`).
2. **Dynamic libraries (`cdylib`) with typed `bun:ffi` wrappers** (`.so` / `.dylib` / `.dll` via `dlopen`).
3. **TypeScript declarations (`index.d.ts`) & multi-platform npm loader** (`optionalDependencies` layout matching `napi-rs`).

## Quickstart

```bash
# Build the blood-napi CLI
blood build -o target/blood-napi

# Scaffold a new project
./target/blood-napi init my-addon --target both

# Build .node + lib*.so + index.d.ts + index.js + bun.ts
./target/blood-napi build --path examples/fast-hash --target both

# Generate multi-platform npm package.json manifests
./target/blood-napi pack --path examples/fast-hash

# Run smoke tests in Node.js (and Bun, if installed)
./target/blood-napi test --path examples/fast-hash
```

## Annotating Blood Functions

Mark any `pub fn` with `/// @napi`:

```blood
/// @napi
@overflow(wrap)
pub fn fnv1a_hash(data: [u8]) -> u64 {
    let h: u64 = 14695981039346656037
    let prime: u64 = 1099511628211
    for i in 0..data.len() {
        h = (h ^ data[i].to_u64()) * prime
    }
    h
}

/// @napi
pub fn checked_div(a: f64, b: f64) -> Result<f64, str> {
    if (b == 0.0) { .Err("division by zero") } else { .Ok(a / b) }
}
```

## Supported Types (v0.1.0)

| Blood Type | C-ABI | JS / TypeScript | Notes |
| :--- | :--- | :--- | :--- |
| `i32` / `u32` | `int32_t` / `uint32_t` | `number` | Direct conversion |
| `i64` / `u64` | `int64_t` / `uint64_t` | `bigint` | Full 64-bit precision |
| `f64` | `double` | `number` | Direct conversion |
| `bool` | `bool` | `boolean` | Direct conversion |
| `str` | `(const uint8_t*, size_t)` / `u64` handle | `string` | UTF-8 validated on entry |
| `Bytes` / `[u8]` / `Vec<u8>` | `(const uint8_t*, size_t)` / `u64` handle | `Buffer` / `Uint8Array` | Zero-copy synchronous borrow on input |
| `Option<T>` | out-param `uint8_t*` tag + value | `T \| null` | `None` maps to `null` |
| `Result<T, E>` | out-params `tag`, `err` handle + value | `T` (or throws `Error`) | Safe JS exception on `Err` |

## C-ABI Safety Guarantees

1. **Runtime isolation (`--rt-prefix <pfx>`):** Every build passes `--rt-prefix`, prefixing all runtime symbols (`<pfx>_thread_enter`, `<pfx>_last_trap_code`, `<pfx>_bytes_len`, `<pfx>_bytes_copy`, `<pfx>_free_bytes`). Multiple Blood addons can coexist in the same Node.js/Bun process without symbol collisions.
2. **Trap-to-Error conversion:** Every C N-API and `bun:ffi` wrapper checks `<pfx>_last_trap_code()` immediately after calling Blood and throws a JS `Error` instead of crashing the runtime.
3. **Zero-unsafe byte handles:** Returned `str`/`Bytes` values are stored in `std.hot` opaque `u64` handles (no `std.Unsafe` even in the generated bridge), copied directly into V8/JS memory, and freed via `<pfx>_free_bytes(handle)` unconditionally on every exit path.
4. **No `defer` across `@export`:** Inputs and UTF-8 validity are checked before invoking user code.

## Multi-Platform Publishing

Running `blood-napi pack` generates a root `package.json` with `optionalDependencies` for:
- `@<pkg>/linux-x64-gnu`
- `@<pkg>/linux-arm64-gnu`
- `@<pkg>/darwin-arm64`
- `@<pkg>/darwin-x64`
- `@<pkg>/win32-x64-msvc`

Publish each platform package with its built `<pfx>.<platform>.node` binary, then publish the root package.

## Compatibility

| Component | Tested Version |
| :--- | :--- |
| Blood | `0.0.30` |
| Node.js | `22+` (tested on `24.22.3`) |
| Bun | `1.5.0` |
| N-API | `v8` |

## Development

```bash
blood check
blood lint
blood test
blood build -o target/blood-napi
```
