// Recorded sound files in src/audio/samples/ are bundled as bytes (build.mjs, loader 'binary').
declare module '*.mp3' {
  const bytes: Uint8Array;
  export default bytes;
}
