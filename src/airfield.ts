import * as T from 'three'
import type { Kit } from './kit'
import { airstairsMount } from './airstairsMount'
import { airstairsShadow } from './airstairs'
import { projection, windowView } from './panorama'

// Leave a little more room for the illuminated hangars, left of the tower.
// Compress only at grazing angles and fade to the zenith above the image.
const air = `
  vec2 airUV(vec3 ray) {
    vec3 hit = cylinder(ray);
    float a = atan(hit.z, hit.x);
    float centre = 1. - .405285 * a*a;
    return vec2(.5 + a*(.399 - .034*a*a) - .116*centre*centre, .385 + 1.16*hit.y/radius);
  }
  vec3 airLight(vec2 uv, float edge) {
    vec3 sky = texture2D(panorama, uv).rgb;
    sky = mix(sky, vec3(.09,.17,.30), smoothstep(.83,1.05,uv.y));
    return sky * vec3(1.69,1.76,1.88) * (1.-.39*edge) + vec3(.009,.015,.022)*edge;
  }
`
const output = `
    gl_FragColor = vec4(light, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
const background = air + `
  void main() {
    vec3 ray = pane - cameraPosition;
    ray /= length(ray.xz);
    vec3 light = airLight(airUV(ray), pow(1.-abs(ray.x),3.));
` + output

// The apron is a horizontal mesh. At the outer edge sample exactly the
// same sightline as the window so there is no seam or moving horizon.
const ground = projection + air + airstairsShadow + `
  uniform sampler2D concrete;
  uniform vec2 towerBase;
  uniform vec2 stairsBase;
  float stripe(float d, float halfWidth, float filterWidth) {
    return 1. - smoothstep(halfWidth-filterWidth, halfWidth+filterWidth, abs(d));
  }
  void main() {
    vec3 ray = pane - cameraPosition;
    ray /= length(ray.xz);
    vec2 uv = airUV(ray);
    float edge = pow(1.-abs(ray.x),3.);
    vec2 p = pane.xz - origin.xz;
    vec2 grid = (p+vec2(.5,1.5))/5.;
    vec2 cell = floor(grid);
    float seed = fract(52.982 * fract(dot(cell,vec2(.06711,.00584))));
    vec2 texel = grid + vec2(seed, .31*seed);
    vec2 dx = dFdx(grid), dy = dFdy(grid);
    float grain = textureGrad(concrete,texel,dx,dy).r;
    float damp = texture2D(concrete, p.yx*vec2(.058,.024), 2.).r;
    vec2 aa = max(fwidth(p)*.65,vec2(.003));
    vec2 joint = 5.*abs(fract(grid+.5)-.5);
    vec2 seams = (1.-smoothstep(vec2(.012)-aa,vec2(.012)+aa,joint))*min(vec2(1.),.018/aa);

    // Embedded paint follows the surface, even at shallow viewing angles.
    float across = mod(p.x+.5,5.) - 2.5;
    float lane = stripe(across,.066,aa.x) * (1.-smoothstep(12.1,12.3,p.x));
    float dash = stripe(p.x-4.1,.075,aa.x)*stripe(mod(p.y,3.)-1.5,.74,aa.y);
    vec2 tower = pane.xz - towerBase;
    float rim = length(tower);
    float ringAA = max(.004,fwidth(rim));
    float ring = stripe(rim-5.2,.08,ringAA) * min(1.,.12/ringAA);
    vec3 base = vec3(.35,.38,.45) * (.79 + .29*seed);
    base = mix(base,vec3(1.50,.86,.21),lane);
    base = mix(base,vec3(1.47,1.5,1.57),max(dash,ring));
    base *= .089 + .59*grain;

    // Break the sky reflection with the concrete grain and darker wet patches.
    float wet = smoothstep(.20,.39,damp + .20*(grain-.25));
    vec2 reflection = vec2(uv.x+.026*(grain-.26), .77-uv.y+.23*(damp-.26));
    vec3 spill = texture2D(panorama,reflection,1.8).rgb;
    float specular = (.055+.44*wet) / (1.+abs(ray.y)*1.6);
    // Shaft shadow in the incident direction used inside the hall.
    vec2 axis = normalize(vec2(-1.,.65));
    float reach = dot(tower,axis);
    float side = abs(dot(tower,vec2(axis.y,-axis.x)));
    float blur = .22 + max(reach,0.)*.07;
    float shadow = smoothstep(-1.,1.,reach)*(1.-smoothstep(31.,46.,reach))
      * (1.-smoothstep(1.65-blur,1.65+blur,side));
    // Keep the reflection attached to the shaft while the eye moves.
    float behind = dot(-tower,ray.xz);
    float mirror = (1.-smoothstep(.95,2.1+abs(behind)*.08,abs(dot(tower,vec2(-ray.z,ray.x)))))
      * smoothstep(0.,1.5,behind) * (1.-smoothstep(12.,17.,-behind*ray.y));
    vec3 light = base*(1.-shadow*.33) + spill * specular * (1.-.83*mirror)*(1.-.48*shadow);
    // Blue haloes and streaks around the recessed lenses.
    float along = mod(p.y+40.2,2.4)-1.2;
    vec2 delta = vec2(across,along);
    float spread = length(vec2(dot(delta,ray.xz)*.34, dot(delta,vec2(-ray.z,ray.x))));
    float streak = (1.-smoothstep(.0,.24,spread))*(.36+.64*wet);
    float row = (1.-smoothstep(12.0,12.7,p.x))
      * smoothstep(-40.,-39.,p.y)*(1.-smoothstep(40.2,41.1,p.y));
    light += vec3(.022,.14,.27)*streak*row;
    light *= 1.-.52*max(seams.x,seams.y);
    // Radial contact under the concrete footing and a shorter one under
    // the access steps, which extend west of the circular base.
    float steps = length((tower - vec2(-3.43,.187)) * vec2(.65,1.));
    light *= (.20+.80*smoothstep(2.7,4.7,rim)) * (.45+.55*smoothstep(.55,1.45,steps));
    light *= .56+.44*smoothstep(.2,5.,p.x);
    light *= 1.-.35*edge;
    // Keep concrete under the tower and its painted perimeter. Resume
    // the panorama blend before reaching either edge of the ground mesh.
    float pad = smoothstep(5.3,14.,rim);
    float fade = max(smoothstep(14.,33.,p.x)*pad,smoothstep(40.,45.,p.x));
    fade = max(fade,smoothstep(44.,68.,abs(p.y)));
    light = mix(light, airLight(uv,edge), fade);
    light *= 1.-fade*(.22*shadow + .16*mirror);
    light *= 1.-stairShade(pane.xz-stairsBase, min(.12,max(aa.x,aa.y)));
` + output

// Use the outdoor sight distance for the shaft and cab. The denser hall
// fog would obscure the beacon and wash out the glazed control room.
export function towerFinish(mat: T.MeshStandardMaterial) {
  mat.fog = false
  if (mat.name === 'TowerLight') return
  mat.customProgramCacheKey = () => 'apron-haze'
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `float mist = 1. - exp(-.000106 * dot(vViewPosition, vViewPosition));
       outgoingLight = mix(outgoingLight, vec3(.225, .238, .304), mist);
       #include <opaque_fragment>`
    )
  }
}

export function airfield(k: Kit) {
  const { width, depth } = k.level
  const origin = new T.Vector3(width, 1.62, depth / 2)
  const towerBase = new T.Vector2(width + 39, origin.z - 22)
  const stairs = airstairsMount(width, depth)
  const map = k.image('/assets/airfield/dawn.jpg')
  const view = windowView(k, 'airfield', origin, depth, 180, map, background)
  const concrete = k.image('/assets/airfield/apron.jpg')
  concrete.wrapS = concrete.wrapT = T.RepeatWrapping
  concrete.anisotropy = 4
  const mat = new T.ShaderMaterial({
    uniforms: {
      ...view,
      concrete: { value: concrete },
      towerBase: { value: towerBase },
      stairsBase: { value: new T.Vector2(stairs.x, stairs.z) },
    },
    vertexShader: `
      varying vec3 pane;
      void main() {
        pane = (modelMatrix * vec4(position,1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(pane,1.);
      }
    `,
    fragmentShader: ground,
  })
  const apron = new T.Mesh(new T.PlaneGeometry(45, 140), mat)
  apron.name = 'apron'
  apron.rotation.x = -Math.PI / 2
  apron.position.set(width + 22.5, -0.7, depth / 2)
  k.scene.add(apron)
  // Campaign models are placed from the level inventory.
  if (k.level.campaign) return
  k.model('tower', towerBase.x, apron.position.y, towerBase.y)
  k.model('airstairs', stairs.x, stairs.y, stairs.z)

  // Keep the six markers centred in selected bays between the 2.8 m mullions.
  for (const bay of [0, 2, 5, 7, 9, 12])
    k.model('beacon', width + .49, apron.position.y, 1.6 + 2.8 * (bay + .5))

  // Recessed runway lights, with flush metal collars and a blue inset lens.
  for (const x of [32, 37, 42]) {
    for (let z = -20; z < 60; z += 2.4) {
      k.pipe(x, -0.698, z, .137, .013, 'y', 0x34383e, .82)
      k.pipe(x, -0.686, z, .109, .012, 'y', 0x868790, .83, .081)
      k.pipe(x, -0.67, z, .074, .022, 'y', 0x76daff, 2.6, .055)
    }
  }
}
