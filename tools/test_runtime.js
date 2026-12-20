#!/usr/bin/env node
// Dependency-free mocked-WebGL test for the inline glTF runtime.
// This exercises GLB parsing, bind-pose matrices, animation sampling, and static-model compatibility.
const fs = require('fs');
const vm = require('vm');

const html = fs.readFileSync('index.html', 'utf8');
let runtime = html.split('// Offline WebGL1 glTF runtime:')[1]
  .split("window.addEventListener('beforeunload'")[0]
  .split('\n').slice(1).join('\n');
runtime = runtime.split("try{initGL();loadGLB('assets/models/benny_rigged.glb')")[0];

const gl = {
  VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, COMPILE_STATUS: 3, LINK_STATUS: 4,
  DEPTH_TEST: 5, CULL_FACE: 6, BLEND: 7, SRC_ALPHA: 8, ONE_MINUS_SRC_ALPHA: 9,
  ARRAY_BUFFER: 10, ELEMENT_ARRAY_BUFFER: 11, STATIC_DRAW: 12, FLOAT: 13,
  TRIANGLES: 14, UNSIGNED_INT: 15, UNSIGNED_SHORT: 16,
  COLOR_BUFFER_BIT: 1, DEPTH_BUFFER_BIT: 2,
  createProgram() { return {}; }, attachShader() {}, linkProgram() {},
  getProgramParameter() { return true; }, getProgramInfoLog() { return ''; }, useProgram() {},
  createShader() { return {}; }, shaderSource() {}, compileShader() {},
  getShaderParameter() { return true; }, getShaderInfoLog() { return ''; },
  enable() {}, blendFunc() {}, createBuffer() { return {}; }, deleteBuffer() {},
  bindBuffer() {}, bufferData() {},
  getAttribLocation(_p, name) { return ({ p: 0, n: 1, j: 2, wt: 3, vc: 4 })[name]; },
  enableVertexAttribArray() {}, disableVertexAttribArray() {}, vertexAttribPointer() {}, vertexAttrib4f() {},
  getUniformLocation(_p, name) { return name; }, uniformMatrix4fv() {}, uniform4fv() {}, uniform1f() {},
  viewport() {}, clearColor() {}, clear() {}, drawElements() { this.drawCount = (this.drawCount || 0) + 1; }
};
const canvas = {
  clientWidth: 68, clientHeight: 68, width: 0, height: 0,
  getContext() { return gl; }, addEventListener() {}, setPointerCapture() {}
};
const elements = {
  viewerStatus: { textContent: '' }, animationStatus: { textContent: '' },
  viewerHost: { firstChild: canvas, insertBefore() {} },
  bennyRig: { innerHTML: '', appendChild() {} }
};
const context = {
  console, Float32Array, Uint16Array, Uint32Array, DataView, ArrayBuffer, TextDecoder, Math,
  performance: { now: () => 1000 }, requestAnimationFrame() {}, devicePixelRatio: 1,
  viewer: canvas, elements, MODEL_INFO: { benny: { name: 'Benny' }, rabbit: { name: 'Rabbit' } },
  activeModel: 'benny', modelRotating: false,
  document: { querySelectorAll() { return []; } }, playBennyAction() {},
  $: id => elements[id] || { textContent: '' }, gl, window: {},
  fetch: async url => ({
    ok: true,
    arrayBuffer: async () => {
      const bytes = fs.readFileSync(url);
      return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    }
  })
};

vm.createContext(context);
const testCode = runtime + `
;globalThis.runRuntimeTest = async () => {
  initGL();
  await loadGLB('assets/models/benny_rigged.glb');
  if (!gltf || gltf.skins[0].joints.length !== 18) throw new Error('Benny skin did not load');
  updateSkin();
  let maxRestError = 0;
  const identity = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
  for (let joint = 0; joint < gltf.skins[0].joints.length; joint++) {
    const matrix = skinMatrices.slice(joint * 16, joint * 16 + 16);
    for (let k = 0; k < 16; k++) maxRestError = Math.max(maxRestError, Math.abs(matrix[k] - identity[k]));
  }
  const names = Object.keys(gltf.animations);
  if (names.length !== 6) throw new Error('Expected six animation clips');
  let finiteSkinMatrices = true;
  for (const name of names) {
    playAnimation(name, false);
    updateAnimation(clipStart + clipDuration * 500);
    updateSkin();
    finiteSkinMatrices = finiteSkinMatrices && Array.from(skinMatrices.slice(0, gltf.skins[0].joints.length * 16)).every(Number.isFinite);
  }
  if (maxRestError > 1e-5) throw new Error('Bind-pose joint matrices are not identity: ' + maxRestError);
  if (!finiteSkinMatrices) throw new Error('Non-finite skin matrix generated');
  await loadGLB('assets/models/rabbit.glb');
  if (!elements.viewerStatus.textContent.includes('静态 GLB')) throw new Error('Static Rabbit compatibility failed');
  drawModel();
  return { jointCount: 18, clips: names, maxRestError, finiteSkinMatrices, rabbitStatus: elements.viewerStatus.textContent, drawCalls: gl.drawCount || 0 };
};`;
vm.runInContext(testCode, context);
context.runRuntimeTest().then(result => {
  console.log('PASS: mocked WebGL runtime');
  console.log(JSON.stringify(result, null, 2));
}).catch(error => {
  console.error('FAIL: mocked WebGL runtime:', error);
  process.exitCode = 1;
});
