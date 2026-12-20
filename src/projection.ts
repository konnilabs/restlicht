// Filter projected edges in world space with a pixel footprint + a growing physical penumbra.
// Running after interpolation preserves even thin mullions at oblique angles on both render paths.
export const doorProjection = `
  float depth=vSurface.z-13.;
  float pen=0.024+max(0.,depth)*0.041;
  float edge=abs(vSurface.x-9.)-0.932-depth*0.15;
  float aa=pen+fwidth(edge)*0.78;
  float reach=pen+fwidth(depth);
  float mask=(1.-smoothstep(-aa,aa,edge))*(1.-smoothstep(3.21-reach,3.21+reach,depth));
  float power=mask*(1.9-depth*0.45)*smoothstep(-0.15,0.12,depth);
  outgoingLight+=vec3(.32,.132,.029)*power*texture2D(map,vMapUv).rgb;
`
export const sunProjection = `
  float travel=30.-vSurface.x;
  float hitZ=vSurface.z-travel*0.65;
  float hitY=travel*0.345;
  float penumbra=0.02+travel*0.009;
  float ew=penumbra+0.65*fwidth(hitZ);
  float eh=penumbra+0.65*fwidth(hitY);
  float bar=abs(mod(hitZ-10.+1.4,2.8)-1.4);
  float light=smoothstep(.096-ew,.096+ew,bar)*smoothstep(.064-eh,.064+eh,abs(hitY-3.68));
  float post=abs(mod(vSurface.z-0.65*(25.7-vSurface.x)+4.5,7.)-3.5);
  light*=mix(smoothstep(.7-ew,.7+ew,post),1.,smoothstep(25.2,25.9,vSurface.x));
  light*=smoothstep(10.+.1-ew,10.+.1+ew,hitZ)*smoothstep(.32-eh,.32+eh,hitY);
  float shade=1.;
  for(int j=0;j<3;j++){
    float row=15.85+float(j)*7.;
    for(int i=0;i<2;i++) {
      float seatZ=row+float(i)*1.4;
      float behind=(float(i)-.5)*.64;
      float across=abs(vSurface.z-seatZ-.65*1.17);
      float acrossBack=abs(vSurface.z-seatZ+behind-.65*2.15);
      float along=min(abs(vSurface.x-17.34+1.17)-1.02,abs(vSurface.x-25.9+1.17)-2.19);
      float alongBack=min(abs(vSurface.x-17.34+2.15)-1.02,abs(vSurface.x-25.9+2.15)-2.19);
      shade*=.13+.87*smoothstep(-.095,.095,max(along,across-.38));
      shade*=.13+.87*smoothstep(-.095,.095,max(alongBack,acrossBack-.39));
    }
  }
  if(vSurface.x>15.1 && vSurface.z>10.1)
    outgoingLight+=vec3(1.3,.67,.26)*light*shade*texture2D(map,vMapUv).rgb;
`
