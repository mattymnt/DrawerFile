// the memory views PDFium exposes; its types point to @types/emscripten, which is not installed
interface EmscriptenModule {
  wasmBinary?: ArrayBuffer
  HEAPU8: Uint8Array
  HEAP32: Int32Array
  HEAPF32: Float32Array
  HEAPF64: Float64Array
}
