import type { MeshStandardMaterial } from 'three'

// Capsule coordinates from tools/blender/gatemic.py. The operator looks
// into the end of the grille, passengers see the curved side and collar.
const capsule = `
  vec3 head = vGateMic - vec3(0.,.3596,-.1082);
  float axial = dot(head.yz,vec2(.6,-.8));
  vec2 section = vec2(head.x,dot(head.yz,vec2(.8,.6)));
`

const perforations = `
  // Wrap 40 staggered columns around the side. The end cap has a flat grid.
  float angle = atan(section.y,section.x+1e-8);
  vec2 cell = axial < -.0001 ? vec2(angle*6.3661977,axial/.003) : section/.0032;
  float px = max(.001,length(fwidth(cell)));
  cell.x += .5*mod(floor(cell.y),2.);
  float hole = 1.-smoothstep(.34-.33*px,.34+.33*px,length(fract(cell)-.5));
  // Converge to the mean open area as the mesh becomes subpixel.
  diffuseColor.rgb *= 1.-.91*mix(hole,.36,smoothstep(.30,.87,px));
`

const controls = `
  // Unlit red indicator lens and the corrugation of the flexible arm.
  float pitch = 420.*(vGateMic.y-.33*vGateMic.z);
  float ribs = cos(6.2831853*pitch)*(1.-smoothstep(.2,.8,fwidth(pitch)));
  if (axial > -.0551 && axial < -.0479 && length(section) > .0191) {
    diffuseColor.rgb = vec3(.175,.013,.019)*vColor.rgb;
  } else if (vGateMic.y > .075 && axial < -.084) {
    diffuseColor.rgb *= 1.24+.32*ribs;
  }
  // White push-to-talk symbol on the sloped key, facing the staff member.
  vec2 p = vec2(vGateMic.x,vGateMic.z+.046)*1000.;
  float aa = clamp(.45*length(fwidth(p)),.12,3.);
  float buttonHeight = vGateMic.y-.1*(vGateMic.z+.046);
  if (abs(buttonHeight-.049) < .00015 && abs(p.y) < 20. && abs(p.x) < 30.) {
    float mic = length(vec2(p.x,p.y-clamp(p.y,-1.,7.)))-3.4;
    float cradle = max(abs(length(p)-6.4)-.85,p.y-1.);
    float post = max(abs(p.x)-.85,abs(p.y+8.5)-2.5);
    float base = max(abs(p.x)-4.5,abs(p.y+11.)-.85);
    float ink = 1.-smoothstep(-aa,aa,min(min(mic,cradle),min(base,post)));
    diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.69,.78,.82)*vColor.rgb,ink);
  }
`

export function gatemicFinish(mat: MeshStandardMaterial) {
  // Cool spill from the pale counter keeps the unlit microphone readable.
  mat.color.multiplyScalar(1.42)
  if (mat.name === 'GateMicSteel') return
  const mesh = mat.name === 'GateMicGrille'
  mat.customProgramCacheKey = () => mesh ? 'gate-mic-grille' : 'gate-mic-body'
  mat.onBeforeCompile = (shader) => {
    const varying = 'varying vec3 vGateMic;\n'
    shader.vertexShader = varying + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n vGateMic = position;'
    )
    shader.fragmentShader = varying + shader.fragmentShader.replace(
      '#include <color_fragment>', '#include <color_fragment>\n' + capsule + (mesh ? perforations : controls)
    )
  }
}
