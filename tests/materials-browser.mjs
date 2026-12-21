// Verify the CPU footstep mask against the actual GLSL function over the
// Tunnels water patch. Browser uses the live module sources from Vite.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'

const server = await createServer({ server: { host: '127.0.0.1', port: 5371, hmr: false }, logLevel: 'error' })
let browser
try {
  await server.listen()
  browser = await chromium.launch({
    channel: 'chromium',
    args: ['--enable-gpu', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])],
  })
  const page = await browser.newPage({ serviceWorkers: 'block' })
  await page.route('**/water-test', route => route.fulfill({
    contentType: 'text/html',
    body: '<canvas width="256" height="256"></canvas>',
  }))
  await page.goto(server.resolvedUrls.local[0] + 'water-test')
  const result = await page.evaluate(async () => {
    const { waterline, waterPatch, waterGrain, inWaterFilm } = await import('/src/standingWater.ts')
    const { Puddles } = await import('/src/puddles.ts')
    const { classicTunnelsSurface } = await import('/src/materials.ts')
    const water = new Puddles({})
    const shader = { uniforms: {}, fragmentShader: '' }
    water.bind(shader)
    const gl = document.querySelector('canvas').getContext('webgl2')
    const program = gl.createProgram()
    const compile = (type, src) => {
      const s = gl.createShader(type)
      gl.shaderSource(s, src)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
      gl.attachShader(program, s)
    }
    compile(gl.VERTEX_SHADER, `#version 300 es
      void main() {
        float x = gl_VertexID == 1 ? 3. : -1.;
        float y = gl_VertexID == 2 ? 3. : -1.;
        gl_Position = vec4(x,y,0.,1.);
      }`)
    compile(gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float;
      #define texture2D texture
      ${shader.fragmentShader}
      out vec4 dst;
      void main() {
        vec2 uv = gl_FragCoord.xy / 256.;
        vec2 point = uPatch.xy + uv * uPatch.zw;
        ${waterline}
        dst = vec4(step(edge,0.),0.,0.,1.);
      }`)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, 256, 256, 0, gl.RG, gl.UNSIGNED_BYTE, waterGrain())
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.uniform4fv(gl.getUniformLocation(program, 'uPatch'), waterPatch)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    const pixels = new Uint8Array(4 * 256 * 256)
    gl.readPixels(0, 0, 256, 256, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
    const metrics = { count: 0, water: 0, mismatch: 0, overrides: 0 }
    for (let i = 0; i < 256 * 256; i++) {
      const x = waterPatch[0] + ((i % 256) + 0.5) / 256 * waterPatch[2]
      const z = waterPatch[1] + (Math.floor(i / 256) + 0.5) / 256 * waterPatch[3]
      const cpu = inWaterFilm(x, z)
      const gpu = !!pixels[4 * i]
      if (cpu !== gpu) metrics.mismatch++
      if (cpu && classicTunnelsSurface(x, z).id === 'drain') metrics.overrides++
      if (cpu) metrics.water++
      metrics.count++
    }
    water.dispose()
    return metrics
  })
  console.log('Material mask', result)
  // Linear texture filtering can vary at the subpixel boundary.
  assert(result.mismatch / result.count < 0.003)
  assert(result.water > 1000 && result.overrides > 0)
} finally {
  await browser?.close()
  await server.close()
}
