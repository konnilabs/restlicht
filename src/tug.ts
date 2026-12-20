import { Mesh, PlaneGeometry, ShaderMaterial, type MeshStandardMaterial } from 'three'
import type { Kit } from './kit'

// Warm rim light from the apron and cool sky reflected along the panels.
// The parked tractor has no lights switched on, including the amber beacon.
export function tugFinish(mat: MeshStandardMaterial) {
  const trailer = mat.name.startsWith('Trailer')
  mat.customProgramCacheKey = () => trailer ? 'trailer-dawn' : 'tug-dawn'
  mat.onBeforeCompile = (shader) => {
    if (trailer) shader.defines = { ...shader.defines, TRAILER: 1 }
    const varying = 'varying vec3 vTug;\n'
    shader.vertexShader = varying + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n vTug = position;'
    )
    shader.fragmentShader = varying + shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
       #ifdef TRAILER
         // Red foil on the two rear plates. The stamped silver scratches
         // and rubber surrounds keep their original finish.
         if (vTug.z < -1.17 && abs(vTug.x) < .51 && diffuseColor.r > 2. * diffuseColor.b) {
           diffuseColor.rgb *= vec3(.87,.074,.23);
         }
       #endif`
    ).replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
       vec3 n = inverseTransformDirection(normal, viewMatrix);
       vec3 ray = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
       float dawn = smoothstep(.18,.75,ray.x-.55*ray.z);
       float sky = smoothstep(-.25,.44,ray.y);
       vec3 horizon = mix(vec3(.24,.31,.43), vec3(1.,.53,.22), dawn);
       reflectedLight.indirectDiffuse += diffuseColor.rgb *
         (vec3(.88,.81,.76) * (.72+.27*n.y) + vec3(1.48,.76,.25) * max(0.,dot(n,vec3(.83,.29,-.54))));
       reflectedLight.indirectSpecular += vColor.rgb * (.035 + metalnessFactor*.58) *
         (horizon * (.23 + .95 * sky) + vec3(.38,.47,.58) * sky);
       // Darken the wheel wells and the underside close to the concrete.
       #ifdef TRAILER
         vec2 wheel = vec2(vTug.y-.22,abs(vTug.z)-.82) * (.30/.22);
       #else
         vec2 wheel = vec2(vTug.y-.30,abs(vTug.z)-.82);
       #endif
       float r = length(wheel);
       float well = smoothstep(.16,.29,r) * (1.-smoothstep(.31,.38,r))
                  * smoothstep(.03,.24,wheel.x);
       float contact = (.42+.58*smoothstep(0.,.45,vTug.y))*(1.-.78*well);
       reflectedLight.indirectDiffuse *= contact;
       reflectedLight.indirectSpecular *= contact;
       // Fade the pair of moulded sidewall rings below pixel size.
       float relief = min(abs(r-.213),abs(r-.225));
       float band = (1.-smoothstep(.001,.0035,relief)) * (1.-smoothstep(.003,.01,fwidth(r)));
       #ifdef TRAILER
         reflectedLight.indirectSpecular += vec3(.013,.016,.019) * band * smoothstep(.63,.64,abs(vTug.x));
       #else
         reflectedLight.indirectSpecular += vec3(.013,.016,.019) * band * smoothstep(.658,.674,abs(vTug.x));
       #endif`
    )
  }
}

export function parkedTug(k: Kit) {
  const x = k.level.width + 9.5, y = -0.7, z = k.level.depth / 2 + 6
  // Align the ring (+2.4 m) with the tractor hitch (−1.497 m).
  const separation = 1.497 + 2.4
  if (!k.level.campaign) {
    k.model('tug', x, y, z)
    k.model('trailer', x, y, z - separation)
  }

  // One horizontal patch for both vehicles combines
  // tyre contact, the low morning sun and the broken reflection on wet concrete.
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { separation: { value: separation } },
    vertexShader: `
      varying vec3 surface;
      varying vec2 offset;
      void main() {
        offset = position.xz;
        surface = (modelMatrix * vec4(position, 1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(surface, 1.);
      }`,
    fragmentShader: `
      uniform float separation;
      varying vec3 surface;
      varying vec2 offset;
      float softBox(vec2 p, vec2 extent, float blur) {
        vec2 d = abs(p) - extent;
        return 1. - smoothstep(-blur,blur,length(max(d,0.)) + min(max(d.x,d.y),0.));
      }
      void main() {
        vec2 p = offset;
        float tyre = softBox(abs(p) - vec2(.555,.82), vec2(.16,.18), .12);
        float chassis = softBox(p, vec2(.72,1.31), .39);
        // The hall and tower use the same incoming sun direction (+1,.345,-.65).
        vec2 shear = vec2(p.x,p.y + .65*p.x);
        float body = softBox(shear + vec2(1.35,0.), vec2(1.51,1.48), .27);
        float seat = softBox(shear + vec2(3.2,.73), vec2(.99,.44), .41);
        float shade = max(max(.31*body,.19*seat),max(.86*tyre,.71*chassis));
        vec2 q = p + vec2(0.,separation);
        float wheels = softBox(abs(q) - vec2(.555,.82), vec2(.11,.14), .09);
        float bed = softBox(q, vec2(.69,1.14), .27);
        vec2 trailerShear = vec2(q.x,q.y+.65*q.x);
        float deck = softBox(trailerShear + vec2(.88,0.), vec2(1.08,1.2), .28);
        float drawbar = softBox(trailerShear + vec2(.78,-1.79), vec2(.21,.57), .21);
        shade = max(shade,max(max(.91*wheels,.72*bed),max(.32*deck,.25*drawbar)));
        vec3 view = cameraPosition - surface;
        vec2 ray = normalize(view.xz);
        float toward = dot(ray,p);
        float width = abs(dot(vec2(ray.y,-ray.x),p));
        float height = toward * view.y / length(view.xz);
        float glint = (1.-smoothstep(.76,1.65,width)) * smoothstep(.12,.48,height)
          * (1.-smoothstep(.71,.99,height)) * (1.-smoothstep(3.,5.,toward));
        float side = abs(dot(vec2(ray.y,-ray.x),q));
        float reflectedHeight = dot(ray,q) * view.y / length(view.xz);
        glint = max(glint, .58 * (1.-smoothstep(.84,1.36,side))
          * smoothstep(.22,.47,reflectedHeight) * (1.-smoothstep(.59,.82,reflectedHeight))
          * (1.-smoothstep(3.,5.,dot(ray,q))));
        vec3 reflected = mix(vec3(.009,.013,.024),vec3(.46,.22,.038),glint);
        gl_FragColor = vec4(reflected,max(shade,.17*glint));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const patch = new Mesh(new PlaneGeometry(8, 12 + separation).rotateX(-Math.PI / 2).translate(-2, 0, -separation / 2), material)
  patch.name = 'tug-shadow'
  patch.position.set(x, y + 0.002, z)
  k.scene.add(patch)
}
