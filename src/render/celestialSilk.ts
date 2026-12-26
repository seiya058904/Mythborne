import type { GlEngine } from './glEngine';

/** Two lit selvages and a rolling bias cut. The spine is a Catmull-Rom
 * spline in portrait-height units. Computing both sides in the vertex
 * shader lets a skein untwist, edge on, and show its darker reverse. */
export const SILK_VS=`#version 300 es
precision highp float;
uniform vec4 loom;  // portrait center (px), height, signed strip width
uniform vec2 res;
uniform vec2 spine[8];
uniform vec4 wind;  // time, seed, acceleration, depth
uniform highp int mode;
out vec4 v;
out vec2 n;

vec2 point(float x) {
  float s=clamp(x,0.,.999995)*7.;
  int i=int(s);
  vec2 a=spine[max(i-1,0)], b=spine[i], c=spine[i+1], d=spine[min(i+2,7)];
  float t=fract(s);
  vec2 p=b+.5*t*((c-a)+t*((2.*a-5.*b+4.*c-d)+t*(3.*(b-c)+d-a)));
  float q=wind.x-wind.y;
  vec2 swell=vec2(cos(x*15.3-q*1.55)+.5*sin(x*26.4-q*2.2),
                  sin(x*12.0-q*1.68)+.3*sin(x*33.1-q*2.5));
  return p+wind.z*vec2(.023,.04)*swell*(.15+.85*x);
}
vec2 screen(vec2 p) { return vec2(-1.,1.)+p/res*vec2(2.,-2.); }
float hash(float i){return fract(52.982*fract(.087329*i));}
void main() {
  if(mode==2) {
    float f=float(gl_VertexID/2)/168.;
    float side=float(gl_VertexID%2)*2.-1.;
    float theta=3.67+f*3.32+.11*sin(wind.x) + wind.y*.016;
    float radius=.556+.014*sin(f*11.+wind.x+wind.y);
    float tail=fract((f-wind.x*.31)*1.82+wind.y);
    float band=.003+.021*pow(1.-tail,9.)+.003*sin(25.*f+wind.x);
    float rx=radius*cos(theta), ry=radius*sin(theta);
    float q=wind.w;
    vec2 path=vec2(rx,.315-.197*ry);
    path.y+=q*rx+.01*cos(11.*f-wind.x*1.84);
    path.y+=side*(.009+band)*sin(f*3.14159);
    gl_Position=vec4(screen(loom.xy+loom.z*path),0.,1.);
    v=vec4(f,side,tail,band);
    n=vec2(0.);
    return;
  }
  if (mode==1) {
    float i=float(gl_VertexID/6)+wind.y;
    int k=gl_VertexID%6;
    vec2 uv=vec2(k==1||k==2||k==4?1.:-1.,k==2||k==4||k==5?1.:-1.);
    float a=hash(i*21.), b=hash(i*13.2);
    float age=fract(wind.x*(.095+.14*b)+hash(i*7.7));
    float life=sin(age*3.14159);
    float spark=pow(.5+.5*cos(wind.x*3.68+i*18.),6.);
    float dir=sign(b-.5);
    vec2 p=vec2(dir*(.125+a*.53),.52-age*1.17);
    p.x+=.058*cos(7.*age+11.*b);
    p.y+=.13*(abs(p.x)-.5);
    float r=clamp(loom.z*.036,4.,46.)*(.22+.65*spark)*(.5+.8*a)*life;
    if (mod(i,4.)>1.) r*=.36;
    gl_Position=vec4(screen(loom.xy+loom.z*p+uv*r),0.,1.);
    v=vec4(uv,life,spark);
    n=vec2(a,b);
    return;
  }
  float f=float(gl_VertexID/2)/168.;
  float side=float((gl_VertexID%2)*2-1);
  float wave=f*12.25-wind.x*1.48+wind.y;
  vec2 p=point(f);
  vec2 tangent=normalize(point(f+.001)-point(f-.001));
  vec2 across=vec2(-tangent.y,tangent.x);
  float angle=.21+1.2*sin(.57*wave+f*1.07)+.52*sin(1.38*wave+wind.y)+wind.w;
  float taper=smoothstep(0.,.06,f)*(1.-smoothstep(.79,1.,f));
  float bias=loom.w*(.453+.072*sin(f*6.7+wind.y)+.084*cos(.63*wave))*taper;
  p+=side*bias*(across*cos(angle)+tangent*.13*sin(wave));
  gl_Position=vec4(screen(loom.xy+loom.z*p),0.,1.);
  v=vec4(f,side,angle,taper);
  n=tangent;
}`;

export const SILK_FS=`#version 300 es
precision highp float;
uniform vec4 silk;
uniform vec4 wind;
uniform highp int mode;
in vec4 v;
in vec2 n;
out vec4 frag;
void main() {
  if(mode==2) {
    float s=abs(v.y);
    float body=(1.-smoothstep(.03,.195,s))*.86+.5*pow(1.-s,2.);
    float dots=pow(max(0.,cos(v.x*381.+wind.x*16.)),12.);
    float amp=pow(1.-v.z,4.);
    float rays=(1.-smoothstep(.0,.08,s*.04+.006))*dots;
    vec3 c=mix(silk.rgb,vec3(1.,.89,.58),max(amp,body*.8));
    float alpha=sin(v.x*3.14159)*(.4+.62*amp+.42*rays);
    frag=vec4(c,silk.w*alpha*(body+.5*amp*(1.-s)));
    return;
  }
  if (mode==1) {
    vec2 p=abs(v.xy);
    float r=length(p);
    float lens=.9*pow(max(0.,1.-r),4.);
    float ray=max(0.,1.-sqrt(p.x*p.y)*6.-r*.91);
    float star=min(1.,lens*1.18+ray*(.9+v.w));
    frag=vec4(mix(vec3(1.,.56,.13),vec3(1.,1.,.83),star),silk.a*star*v.z);
    return;
  }
  float f=v.x, h=v.y, e=abs(h);
  float t=wind.x;
  float a=v.z+h*.31+.092*sin(9.*h+v.z)+.035*sin(31.*h-12.*f);
  vec3 normal=normalize(vec3(-n.y*sin(a),n.x*sin(a),cos(a)));
  vec3 sun=normalize(vec3(-.48,-.72,.66));
  float nv=abs(dot(normal,sun));
  float grazing=pow(1.-abs(normal.z),3.);
  float luster=pow(nv,11.)*.5+grazing*.37;
  float satin=.37+.53*nv+.15*cos(15.*f-t+1.7*h)+.11*abs(normal.z);
  satin*=mix(.86,1.,smoothstep(-.21,.25,normal.z));
  // A taut, hair-thin gold pick next to a broken inner weft.
  float feather=clamp(fwidth(h),.006,.32);
  float hem=smoothstep(.938-feather,.963+feather,e);
  float pick=1.-smoothstep(.003,.008+feather,abs(e-.837));
  float fret=.5+.5*cos(f*302.+h*6.);
  float crossGrain=.015*cos(h*130.+10.*f)+.02*cos(f*533.);
  vec3 metal=mix(vec3(.59,.22,.065),vec3(1.3,1.,.56),clamp(satin+luster*.6+.16*fret,0.,1.));
  vec3 c=silk.rgb*(max(.23,satin)+crossGrain)+luster*mix(silk.rgb,vec3(1.,.76,.57),.43);
  if (mode==3) {
    // A translucent white silk woven with nacre. A thin film runs across the
    // rolling normal, so the far side of the same fold has the opposite hue.
    float delta=1.33*h+v.z*1.14+f*21.-t*.72+wind.y;
    vec3 nacre=.5+.5*cos(vec3(.2,2.23,4.31)+delta);
    vec3 pearl=mix(silk.rgb,vec3(.49,.52,.63)+nacre*vec3(.59,.53,.44),.83);
    float sheen=pow(.5+.5*cos(delta*2.1-.6),8.);
    c=pearl*(.71+.43*satin+crossGrain)+vec3(.81,.73,.58)*(.55*luster+.33*sheen);
    c=mix(c,vec3(1.24,.99,.74),smoothstep(.89,.98,e));
  }
  c=mix(c,metal,hem+pick*(.35+.48*fret));
  c+=vec3(1.,.85,.42)*smoothstep(.942,1.,e)*(.33+.19*fret);
  float opacity=silk.a*smoothstep(0.,.19,v.w)*(1.-smoothstep(1.-feather*.98,1.002,e));
  frag=vec4(c,opacity);
}`;

export type SilkColor = [number,number,number];
export const vermilion:SilkColor=[1.18,.093,.066];
export const ocean:SilkColor=[.05,.84,.83];
export const marigold:SilkColor=[1.25,.57,.135];
export const wisteria:SilkColor=[.63,.43,1.17];

function weave(engine:GlEngine) {
  const gl=engine.gl;
  const program=engine.getSilkProgram() ?? engine.linkProgram(SILK_VS,SILK_FS);
  const loc=(name:string)=>gl.getUniformLocation(program,name);
  const origin=loc('loom'), res=loc('res'), spine=loc('spine[0]'),
        wind=loc('wind'), silk=loc('silk'), mode=loc('mode');
  engine.canvas.addEventListener('webglcontextlost',()=>looms.delete(engine),{once:true});
  return (x:number,y:number,size:number,time:number,alpha:number,curve?:Float32Array,
      width=0,tint:SilkColor=marigold,phase=0,breath=1,twist=0,orbit=false,nacre=false)=>{
    gl.useProgram(program);
    gl.bindVertexArray(null);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,curve?gl.ONE_MINUS_SRC_ALPHA:gl.ONE);
    gl.uniform2f(res,engine.width,engine.height);
    gl.uniform4f(origin,x,y,size,width);
    gl.uniform4f(silk,...tint,alpha);
    gl.uniform4f(wind,time,phase,breath,twist);
    gl.uniform1i(mode,orbit?2:!curve?1:nacre?3:0);
    if(curve||orbit) {
      if(curve) gl.uniform2fv(spine,curve);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,338);
    } else {
      gl.drawArrays(gl.TRIANGLES,0,6*(engine.qualityTier==='low'?28:74));
    }
  };
}
const looms=new WeakMap<GlEngine,ReturnType<typeof weave>>();
export function silkPainter(gl:GlEngine) {
  let paint=looms.get(gl);
  if(!paint) { paint=weave(gl); looms.set(gl,paint); }
  return paint;
}
