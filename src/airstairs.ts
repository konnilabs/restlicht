import type { MeshStandardMaterial } from 'three'

// Like the tractor, the stairs stand outside the hall's lighting volume.
// Use reflected dawn light on the painted stringers and the bare metal.
export function airstairsFinish(mat: MeshStandardMaterial) {
  mat.customProgramCacheKey = () => 'airstairs-dawn'
  mat.onBeforeCompile = (shader) => {
    const varying = 'varying vec3 vStair;\n'
    shader.vertexShader = varying + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n vStair = position;'
    )
    shader.fragmentShader = varying + shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
       vec3 n = inverseTransformDirection(normal, viewMatrix);
       vec3 ray = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
       float sky = smoothstep(-.25,.44,ray.y);
       vec3 dawn = mix(vec3(.24,.31,.43),vec3(1.,.53,.22),smoothstep(.18,.75,ray.x-.55*ray.z));
       reflectedLight.indirectDiffuse += diffuseColor.rgb *
         (vec3(.88,.81,.76)*(.72+.27*n.y) + vec3(1.48,.76,.25)*max(0.,dot(n,vec3(.83,.29,-.54))));
       reflectedLight.indirectSpecular += vColor.rgb * (.035 + metalnessFactor*.58) *
         (dawn*(.23+.95*sky) + vec3(.38,.47,.58)*sky);
       vec2 wheel = vec2(vStair.y-.26,abs(vStair.z)-1.24);
       float well = smoothstep(.16,.27,length(wheel))*(1.-smoothstep(.27,.39,length(wheel)))
         * smoothstep(.04,.19,wheel.x);
       float occlusion = (.35+.65*smoothstep(0.,.39,vStair.y))*(1.-.73*well);
       reflectedLight.indirectDiffuse *= occlusion;
       reflectedLight.indirectSpecular *= occlusion;`
    )
  }
}

// Project the side elevation into the apron shader. At X = 0 the ray from a
// ground fragment towards the sun (+1, .345, -.65) crosses the stairs at (z,h).
// The widths below include the displacement from both sides of the landing.
export const airstairsShadow = `
  float stairBox(vec2 p, vec2 extent, float penumbra) {
    vec2 d = abs(p) - extent;
    return 1. - smoothstep(-penumbra,penumbra,max(d.x,d.y));
  }
  float stairShade(vec2 p, float aa) {
    if (p.x < -12. || p.x > 1.5 || p.y < -3.2 || p.y > 10.5) return 0.;
    float tyre = stairBox(abs(p)-vec2(.75,1.24),vec2(.105,.12),.085+aa);
    float jack = 1.-smoothstep(.09-aa,.185+aa,length(abs(p)-vec2(.868,1.93)));
    float frame = stairBox(p,vec2(.69,2.),.38);
    float contact = max(.81*max(tyre,jack),.56*frame);
    float z = p.y+.65*p.x, h = -.345*p.x;
    float blur = .07+.075*max(h,0.)+aa;
    float chassis = stairBox(vec2(z,h-.39),vec2(2.35,.35),blur);
    float run = stairBox(vec2(z+.75,h-.63333*z-2.085),vec2(2.26,1.08),blur);
    float landing = stairBox(vec2(z-1.91,h-2.95),vec2(1.18,.78),blur);
    float brace = stairBox(vec2(z-1.78-.155*h,h-1.41),vec2(.41,1.14),blur);
    float body = max(max(run,landing),max(.78*chassis,.51*brace));
    return max(contact,.33*body*(1.-smoothstep(.08,.75,p.x)));
  }
`
