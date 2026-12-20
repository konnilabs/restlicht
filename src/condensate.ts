import * as T from 'three'

// Light from the shaft catches the bottom of the copper and the wet couplings.
export function condensateFinish(mat: T.MeshStandardMaterial) {
  const copper = mat.name === 'CondensateCopper'
  mat.customProgramCacheKey = () => copper ? 'condensate-copper' : 'condensate'
  mat.onBeforeCompile = (shader) => {
    if (copper) {
      // Discolouration collects around the bends rather than along the dry run.
      const location = 'varying vec3 vLine;\n'
      shader.vertexShader = location + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\n vLine = position;'
      )
      shader.fragmentShader = location + shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec3 p = mat3(47.,-82.,128.,163.,49.,82.,144.,-36.,93.) * vLine;
         float grain = dot(sin(p + 1.45*sin(1.7*p.zxy + p.yzx)), vec3(.32,.33,.35));
         float damp = smoothstep(.64,.696,-vLine.y);
         float tarnish = smoothstep(.44,.9,grain + damp*.45);
         diffuseColor.rgb *= .9 + .18 * grain;
         diffuseColor.rgb = mix(diffuseColor.rgb, vColor.rgb*vec3(.025,.143,.098), tarnish*.87);`
      )
    }
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
       vec3 metalN = inverseTransformDirection(normal, viewMatrix);
       vec3 ray = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
       float stripe = smoothstep(.82, .99, abs(dot(ray, vec3(.82,-.48,.31))));
       float sky = smoothstep(.42,.9,-ray.y);
       reflectedLight.indirectDiffuse += diffuseColor.rgb * (.155 - .045 * metalN.y);
       reflectedLight.indirectSpecular += metalnessFactor * vColor.rgb *
         (.37 * stripe + .072 * sky) * mix(vec3(1.), diffuseColor.rgb, .37);`
    )
  }
}

// World positions shared by the two spouts and the water shader.
export const outlets = [[20.05, 25.39], [20.86, 24.62]] as const

// Both drops share one draw. Grow a pendant bead, then let its lower edge
// reach the water exactly at the onset, without integrating frame by frame.
export class FallingDrops extends T.InstancedMesh {
  private transform = new T.Matrix4()
  private travel: number

  constructor(private height: number) {
    const bead = new T.SphereGeometry(1, 12, 8)
    const water = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec3 vNormal, vEye;
        void main() {
          vec3 p = position;
          p.xz *= .95 - .39 * p.y;
          vec4 world = instanceMatrix * vec4(p,1.);
          vNormal = normal;
          vEye = cameraPosition - world.xyz;
          gl_Position = projectionMatrix * viewMatrix * world;
        }`,
      fragmentShader: `
        varying vec3 vNormal, vEye;
        void main() {
          vec3 n = normalize(vNormal);
          vec3 eye = normalize(vEye);
          float rim = pow(1.-abs(dot(n,eye)),2.);
          float glint = smoothstep(.68,.95,dot(n,vec3(.48,-.78,.4)));
          float bounce = smoothstep(.6,.95,n.y);
          vec3 color = vec3(.023,.16,.28) + vec3(.98,1.37,1.89) * (glint+rim+.75*bounce);
          gl_FragColor = vec4(color, .55+.45*max(glint,rim));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
    super(bead, water, outlets.length)
    this.name = 'condensate-drops'
    this.travel = Math.sqrt((2 * (height - 0.03)) / 9.81)
    this.instanceMatrix.setUsage(T.DynamicDrawUsage)
    // Fixed bounds for the full travel, including both tips.
    this.boundingSphere = new T.Sphere(new T.Vector3(20.455, height / 2, 25.005), height / 2 + 0.2)
  }

  place(i: number, remaining: number) {
    const [x, z] = outlets[i]
    const growth = 1 - T.MathUtils.smoothstep(remaining, this.travel, this.travel + 1.4)
    const flight = Math.max(0, this.travel - remaining)
    const width = 0.005 + 0.005 * growth
    const radius = 0.003 + 0.012 * growth
    const y = this.height - radius - 4.905 * flight * flight
    this.transform.makeScale(width, radius, width).setPosition(x, y, z)
    this.setMatrixAt(i, this.transform)
    this.instanceMatrix.needsUpdate = true
  }
}
