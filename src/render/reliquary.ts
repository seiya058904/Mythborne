/** Loom, two rollers, pendants, and the opening between lid and body.
 * Local units are measured in multiples of the object height. These are
 * front-lit objects so the painter's order can stay fixed during the lift. */
export const CASE_VERTICES=5*20*24*6;

export const PACK_VS=`#version 300 es
precision highp float;
uniform vec2 u_res, u_pos, u_size, u_tilt;
uniform float u_time, u_roll, u_lift, u_tier, u_rip, u_dissolve;
uniform bool u_vault, u_reducedMotion;

out vec2 uv;
out vec3 world;
flat out highp int part;

vec2 grid() {
  int tri=gl_VertexID%6;
  int cell=gl_VertexID/6;
  part=cell/480;
  return (vec2(cell%20,cell/20%24)+vec2(tri==1||tri==2||tri==4?1.:0.,tri==2||tri==4||tri==5?1.:0.))/vec2(20.,24.);
}
void main(){
  vec2 q=grid();
  float aspect=u_size.x/u_size.y;
  float t=u_reducedMotion?0.:u_time;
  float weight=u_reducedMotion?.48:1.;
  float r=u_rip;
  float k=u_dissolve;
  float lift=smoothstep(.46,.993,r);
  vec3 p=vec3(0.);
  float px=q.x-.5;
  if(u_vault){
    // Separate hinges keep the rigid lid resting on the same gilded seam
    // until the horizontal gesture releases it.
    const float seam=.2645;
    if(part==0){
      uv=vec2(.06+q.x*.88,q.y);
      p=vec3((uv.x-.5)*aspect,seam-.5-(1.-q.y)*.174*lift*weight,-.014);
    } else if(part==1){
      uv=vec2(q.x,mix(seam,1.,q.y));
      p=vec3(px*aspect,uv.y-.5,.018*(1.-px*px*4.));
    } else if(part==2) {
      uv=vec2(q.x,q.y*seam);
      float a=-.47*lift*weight;
      // Rotate around a pin at the back of the case, then draw the
      // glowing inside lip along the underside of the open lid.
      vec2 rim=vec2(uv.y-seam,.37);
      p=vec3(px*aspect,seam-.5+rim.x*cos(a)+rim.y*sin(a),rim.y*cos(a)-rim.x*sin(a)-.37);
      p.z+=.022*(1.-px*px*4.);
    } else { gl_Position=vec4(2.,2.,0.,1.); return; }
  } else {
    float flex=smoothstep(.62,1.,r);
    const float top=.175;
    const float foot=.822;
    // Unbound brocade winds over a moving, horizontal cylinder. Its arc
    // length stays constant. The curling edge casts a moving silk highlight.
    float start=top+.132*flex+.514*k;
    if(part==0 || part==1) {
      uv=vec2(q.x,mix(top,foot,q.y));
      float l=(uv.y-start);
      float a=clamp(l/.047,-3.14159,0.);
      p=vec3(px*aspect,max(0.,l)+start+sin(a)*.047-.5,
        (1.-cos(a))*.047+.026*(1.-px*px*4.));
      if(l<-.1477) p.y=start-.5;
      if(part==0) {
        // The two weights are fixed to the caps, with a slight phase lag.
        float side=sign(px);
        float swing=sin(t*2.27+side*.72)*.032+u_tilt.x*.46+r*.079;
        float d=uv.y-top;
        p=vec3(px*aspect+d*sin(swing)*.67,top+d*cos(swing)-.5+flex*.014,
             sin(2.82*t+side)*d*.035);
      }
    } else if(part==2 || part==3) {
      float m=part==2?foot:top;
      uv=vec2(q.x,part==2?mix(foot,1.,q.y):q.y*top);
      float theta=3.05*(q.y-.5);
      vec2 cylinder=vec2(uv.y-m,.037*cos(theta));
      float angle=part==2?0.:flex*1.33;
      p=vec3(px*aspect,m-.5+cylinder.x*cos(angle)-cylinder.y*sin(angle),
        cylinder.x*sin(angle)+cylinder.y*cos(angle));
      if(part==3) p.y-=.12*flex*weight;
    } else { gl_Position=vec4(2.,2.,0.,1.); return; }
  }
  float roll=u_roll;
  p.xy=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*p.xy;
  p.xz=mat2(cos(u_tilt.x),-sin(u_tilt.x),sin(u_tilt.x),cos(u_tilt.x))*p.xz;
  p.yz=mat2(cos(u_tilt.y),sin(u_tilt.y),-sin(u_tilt.y),cos(u_tilt.y))*p.yz;
  world=p;
  float z=1.-p.z/3.6;
  vec2 xy=u_pos/u_res*2.-1.;
  gl_Position=vec4((xy*z+p.xy*(1.+u_lift*.075)*u_size.y/u_res*2.)*vec2(1.,-1.),0.,z);
}`;

export const PACK_FS=`#version 300 es
precision highp float;
uniform sampler2D u_packTex;
uniform vec2 u_tilt;
uniform float u_time, u_tier, u_rip, u_dissolve;
uniform bool u_vault, u_reducedMotion;
uniform vec3 u_glowCol;
in vec2 uv;
in vec3 world;
flat in highp int part;
out vec4 fragColor;

float hash(vec2 p) {return fract(52.982*fract(dot(p,vec2(.0671,.005837))));}
void main() {
  float r=u_rip, k=u_dissolve;
  float calm=u_reducedMotion?.34:1.;
  float t=u_reducedMotion?0.:u_time;
  if(k>=1.)discard;
  vec3 normal=normalize(cross(dFdy(world),dFdx(world)));
  float center=u_vault ? (353.+u_tier*733.) :
    u_tier<.5 ? 406.:u_tier<1.5 ? 1085.:1765.;
  float range=u_vault?676.:420.;
  vec2 sampleUV=vec2((center+range*(uv.x-.5))/2172.,uv.y);
  vec4 col=texture(u_packTex,sampleUV);
  bool interior=u_vault&&part==0;
  vec2 point=uv;
  if (interior) {
    point.y=.2645-(1.-uv.y)*.17;
    float flutes=pow(.5+.5*cos(uv.x*121.+2.*sin(t*6.+uv.x*67.)),4.);
    float beam=sin(uv.x*3.14159);
    float crack=pow(uv.y,3.)+pow(1.-uv.y,8.);
    vec3 well=mix(u_glowCol*vec3(.19,.115,.057),mix(u_glowCol,vec3(1.),.79),
      clamp(.07+.49*flutes*beam+.5*crack+.53*beam,0.,1.));
    col=vec4(well,1.);
  }
  if(col.a<.045)discard;
  if (!u_vault) {
    float edge=.317;
    if(part==0 && abs(uv.x-.5)<edge) discard;
    if(part==1 && abs(uv.x-.5)>=edge) discard;
    if(part==3) col.a*=1.-smoothstep(.72,.93,r);
    if(part==0) col.a*=1.-smoothstep(.81,.986,r);
    if(part==1 && uv.y<.175+.132*smoothstep(.62,1.,r)+.514*k-.146) discard;
  }
  float rough=hash(floor(sampleUV*vec2(2172.,724.)));
  vec2 local=point-vec2(.5,u_vault?.568:.473);
  vec2 dial=local*vec2(u_vault?1.:.577,1.);
  float radial=length(dial);
  float lum=dot(col.rgb,vec3(.28,.58,.14));
  float bronze=smoothstep(.08,.5,col.r-col.b)*smoothstep(.34,.95,lum)+smoothstep(.75,.91,lum)*.32;
  float n=abs(dot(normal,normalize(vec3(.42,-.48,.81))));
  vec3 gleam=mix(vec3(1.,.78,.36),vec3(1.,1.,.92),n);
  if(!interior){
    col.rgb*=.88+.18*n;
    col.rgb+=gleam*pow(n,12.)*(.062+.48*bronze);
    if(!u_reducedMotion){
      float across=(fract(t*(.216+.064*u_tier)+.39)-.50)*2.49;
      float ray=abs(local.x+local.y*.52+u_tilt.x*.93-u_tilt.y*.76-across);
      float edge=1.-smoothstep(.009,.025,ray);
      float band=1.-smoothstep(.028,.14,ray);
      col.rgb+=gleam*(.1+bronze*.64)*(band*.38+edge*.52);
      float sparkle=pow(max(0.,sin(t*3.25+714.*rough)),14.);
      if(rough>.92)col.rgb+=bronze*sparkle*vec3(1.,.94,.73);
      float breathing=pow(.5+.5*sin(2.41*t-17.*radial),2.);
      float radius=u_vault?.112:.169;
      col.rgb+=u_glowCol*breathing*(.07+.083*u_tier)*lum*(1.-smoothstep(.064,radius,radial));
    }
  }

  // Complete the lock at the gesture, tracing the embroiderer's circular
  // knot on a scroll, or the straight hinge on a box.
  float angle=atan(dial.y,dial.x+.00001)*.15915494+.5;
  float seam=u_vault?abs(point.y-.2645):abs(radial-.173);
  float cursor=u_vault?point.x:angle;
  float trace=1.-smoothstep(r*.94,r*1.07+.004,cursor);
  if (r>0.) {
    float seal=(1.-smoothstep(.001,.023,seam))*trace*smoothstep(0.,.12,r);
    float trail=1.-smoothstep(.012,.06,seam+abs(cursor-r)*.44);
    col.rgb+=calm*(seal*.48*u_glowCol+trail*vec3(.45,.27,.11));
    float lift=smoothstep(.47,1.,r);
    float fire=1.-smoothstep(0.,.275,radial);
    col.rgb+=calm*lift*fire*(.38+lum*1.57)*u_glowCol;
  }
  if(k>.0) {
    float field=radial*.94+.084*sin(11.*angle*6.283+radial*17.)+.052*rough;
    float edge=field-(k*1.27-.16);
    if(edge<0.)discard;
    col.rgb+=calm*(1.-smoothstep(.0,.15,edge))*mix(vec3(1.),u_glowCol,.75);
    col.a*=1.-smoothstep(.67,1.,k);
  }
  fragColor=col;
}`;
