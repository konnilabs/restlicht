import type { MeshStandardMaterial } from 'three'

// Local coordinates are shared by all instances of panel.glb. Model the
// illuminated reflector and the dimmer tube ends without a per-panel texture.
export function panelEmission(mat: MeshStandardMaterial, variant: string, power: { value: number }) {
  const tube = mat.name === 'PanelLight'
  const strength = tube ? 3.25 : 0.8
  mat.emissive.set(variant === 'warm' ? 0xffd697 : 0xc3e7ff)
  mat.emissiveIntensity = variant === 'off' || variant === 'auto' ? 0 : strength
  mat.customProgramCacheKey = () => mat.name
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 vPanel;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n vPanel = position;'
    )
    shader.fragmentShader = 'varying vec3 vPanel;\n' + shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      float ends = 1.0 - smoothstep(0.44, 0.53, abs(vPanel.x));
      ${tube ? 'totalEmissiveRadiance *= 0.48 + 0.52 * ends;' : `
      float tubeDist = abs(abs(vPanel.z) - 0.128);
      float facing = smoothstep(-0.070, -0.035, vPanel.y);
      float spread = 1.0 - smoothstep(0.0, 0.137, tubeDist);
      totalEmissiveRadiance *= ends * facing * (0.17 + 0.83 * spread);
      `}`
    )
  }
  return () => { mat.emissiveIntensity = strength * power.value }
}
