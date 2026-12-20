import * as T from 'three'

// A switched-off satin screen catches broad light from the ceiling and the
// window wall. The other parts sharing this material face away or lie below it.
export function monitorGlass(mat: T.MeshStandardMaterial) {
  mat.customProgramCacheKey = () => 'StationGlass'
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 viewDir = normalize(vViewPosition);
      vec3 nWorld = inverseTransformDirection(normal, viewMatrix);
      vec3 reflected = inverseTransformDirection(reflect(-viewDir, normal), viewMatrix);
      vec3 surface = cameraPosition - inverseTransformDirection(viewDir, viewMatrix) * length(vViewPosition);
      if (nWorld.z < -.97 && surface.y > .93) {
        float grazing = pow(1. - saturate(dot(normal,viewDir)), 3.);
        float window = smoothstep(.08,.84,-reflected.x) * (1.-smoothstep(.0,.44,abs(reflected.y)));
        float bounce = smoothstep(-.73,.34,reflected.y);
        outgoingLight += vec3(.021,.039,.065) * (.12 + .48*bounce + .83*window + 1.6*grazing);
      }
      #include <opaque_fragment>
      `
    )
  }
}
