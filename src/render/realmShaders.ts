/** Moon court: R and G on the sky, B and A on the stone quay.
 * Extra atlas rows hold a separate articulated dragon and drifting cloud. */
export const BATTLE_REALMS_GLSL = `
const vec2 COURT_SIZE = vec2(1152.,648.);

ivec2 courtPoint(vec2 uv) {
  return ivec2(clamp(floor(uv*COURT_SIZE),vec2(0),COURT_SIZE-1.));
}

vec3 tidalSky(vec2 uv) {
  ivec2 pixel = courtPoint(uv);
  pixel.y = min(pixel.y,279);
  vec2 p = vec2(pixel);
  float t = u_dynamic ? u_time : 0.;
  vec3 col = texelFetch(u_farTex, pixel, 0).rgb;
  if (u_dynamic) {
    vec2 mask = texelFetch(u_inkTex, pixel, 0).rg;
    if (mask.r > .5) {
      // Crossfade two advected samples before the flow cycles. The
      // curling crest has inward velocity, the flanks break sideways.
      vec2 q = (p - vec2(580.,174.)) / vec2(148.,35.);
      float mid = 1.-smoothstep(.64,1.63,length(q));
      vec2 current = mix(vec2(4.,1.), vec2(-6.7*q.x+3.4*q.y,1.7-1.3*q.x),mid);
      current *= .54 + mask.x*.58;
      float lane = p.y*.013+sin(p.x*.038)*.046;
      float a = fract(t*.94+lane);
      float b = fract(a+.5);
      ivec2 pa = pixel-ivec2(round(current*(a-.5)*1.8));
      ivec2 pb = pixel-ivec2(round(current*(b-.5)*1.8));
      pa.x=clamp(pa.x,0,1151);
      pb.x=clamp(pb.x,0,1151);
      vec3 sea = mix(texelFetch(u_farTex,pa,0).rgb,texelFetch(u_farTex,pb,0).rgb,abs(a*2.-1.));
      col = mix(col,sea,.78);
      float glint = .5+.5*sin(t*4.8-p.y*.53 + 2.1*cos(p.x*.12+t));
      col += vec3(.24,.31,.31)*smoothstep(.3,.84,col.b)*glint*mask.r;
    } else if (mask.r>.0) {
      float lane = fract(p.x*.619);
      float phase = fract(p.y*.062-t*(1.+lane)+lane*7.);
      col += vec3(.58,.75,.96)*mask.r*max(0.,1.-abs(phase-.5)*4.6);
    }
    if (mask.g>0.) {
      float glow=.5+.3*sin(.097*p.x+t*1.67)+.2*cos(p.y*.12+t*3.63);
      col += (p.y<71. ? vec3(.36,.36,.41) : vec3(.32,.21,.098))*glow*mask.g;
    }
  }
  if (p.x>345. && p.x<915. && p.y<191.) {
    vec2 dragon = p - vec2(444.,13.);
    if (u_dynamic) {
      // Keep the muzzle and both antlers rigid; send a travelling wave
      // from the tail to the neck. The lower coil dives behind the cloud.
      float section = clamp(dragon.x,0.,247.);
      float tail = 1. - smoothstep(155.,247.,section);
      dragon.x -= 7.*sin(t*.48)+tail*3.3*sin(t*1.1-section*.034);
      dragon.y -= 3.*sin(t*.74) + (2.+tail*5.)*sin(t*1.27-section*.026);
    }
    if (all(greaterThanEqual(dragon,vec2(0))) && dragon.x<352. && dragon.y<138.) {
      vec4 beast=texelFetch(u_inkTex,ivec2(dragon)+ivec2(0,540),0);
      col=mix(col,beast.rgb,beast.a);
    }
    vec2 mist = p - vec2(376.,82.);
    if (u_dynamic) mist -= vec2(18.*sin(t*.23),3.6*sin(t*.47+p.x*.013));
    if (all(greaterThanEqual(mist,vec2(0))) && mist.x<512. && mist.y<93.) {
      vec4 fog=texelFetch(u_inkTex,ivec2(mist)+ivec2(352,540),0);
      col=mix(col,fog.rgb,fog.a);
    }
  }
  return col;
}

vec4 tidalStage(vec2 uv) {
  ivec2 pixel=courtPoint(uv);
  vec2 p=vec2(pixel);
  float t=u_time;
  if (u_dynamic && p.y>117. && p.y<183. && abs(abs(p.x-575.5)-354.5)<17.) {
    float drape=clamp((p.y-117.)/57.,0.,1.);
    float wind=1.93*sin(drape*4.7-t*2.31+sign(p.x-576.)) + .55*cos(t*4.6-drape*7.1);
    pixel.x+=int(round(wind*drape));
  }
  vec4 stage=texelFetch(u_midTex,pixel,0);
  if (!u_dynamic || stage.a<=0. || p.y>=540.) return stage;
  vec2 mask=texelFetch(u_inkTex,pixel,0).ba;
  if (mask.x>.75) {
    float pulse=.61+.29*sin(t*3.67+p.x*.021)+.1*cos(t*8.12);
    stage.rgb+=vec3(.26,.21,.098)*pulse;
  } else if (mask.x>0.) {
    float channel=fract(p.x*.618);
    float water=fract(p.y*.029-t*(1.57+channel*.76)+channel*7.);
    float crest=max(0.,1.-abs(water-.5)*4.);
    stage.rgb+=vec3(.55,.83,.92)*mask.x*crest;
  } else if (p.y>187. && p.y<528.) {
    // Animated reflected light follows the roughness of each inlaid tile.
    float z=p.y-187.;
    float dist=abs(p.x-575.5);
    float a=abs(dist-390.-z*.16);
    float b=abs(dist-418.-z*.19);
    float glint=(1.-smoothstep(1.,33.,min(a,b)))*(1.-smoothstep(67.,271.,z));
    float speck=.5+.5*sin(t*1.26+p.y*.075+cos(p.x*.21+t*1.78));
    float sheen=smoothstep(.72,.97,mask.y);
    stage.rgb+=vec3(.19,.134,.049)*speck*glint*sheen;
    float path=1.-smoothstep(17.,129.,abs(78.-(p.x-576.)-z*.121));
    stage.rgb+=vec3(.034,.062,.102)*sheen*speck*path*(1.-smoothstep(0.,325.,z));
  }
  return stage;
}

// Furnace Pass. Liquid metal and the fissures locked in basalt share B,
// distinguished by the alpha code. The far face and its hanging chains
// stay rigid. Thermal vibration affects the rising column of ash only.
vec3 furnaceSky(vec2 uv) {
  ivec2 pt=courtPoint(uv);
  pt.y=min(pt.y,252);
  vec2 p=vec2(pt);
  float t=u_dynamic ? u_time : 0.;
  if (u_dynamic && abs(p.x-852.)<73. && p.y<91.) {
    float hot=1.-smoothstep(9.,72.,abs(p.x-852.));
    pt.x+=int(round(1.4*hot*sin(t*3.79+p.y*.22)));
  }
  vec3 col=texelFetch(u_farTex,pt,0).rgb;
  if (u_dynamic) {
    vec2 m=texelFetch(u_inkTex,pt,0).rg;
    if (m.x>0.) {
      float fall=p.y*.29+cos((p.x-.24*p.y)*.68+t*2.2)-t*5.7;
      float run=sin(fall+.8*sin(fall*.57+t));
      col+=vec3(.31,.39,.083)*m.x*smoothstep(-.78,.94,run);
    }
    if (m.y>0.) {
      float pulse=.47+.32*sin(t*2.83)+.19*cos(t*5.67+p.x*.061);
      col+=vec3(.32,.46,.097)*m.y*pulse;
    }
    vec2 brow=abs(vec2(p.x-576.,p.y-105.))-vec2(21.,0.);
    if (abs(brow.x)<22. && brow.y<18.) {
      float eye=1.-smoothstep(1.,18.,length(brow*vec2(.8,1.41)));
      col+=vec3(.28,.076,.016)*eye*(.55+.45*sin(t*2.83));
    }
  }
  // Two curling smoke banks appear between the temple and the rear rail.
  if (p.x<453. || p.x>725.) {
    bool right=p.x>576.;
    vec2 ash=p-(right ? vec2(775.,100.) : vec2(-148.,97.));
    if (u_dynamic) {
      ash.x-=16.*sin(t*.54+(right ? 1.72 : .0)) + 3.7*cos(ash.y*.126-t*.43);
      ash.y+=4.3*sin(t*.83+p.x*.013);
    }
    if (all(greaterThanEqual(ash,vec2(0.))) && ash.x<576. && ash.y<113.) {
      vec4 fog=texelFetch(u_inkTex,ivec2(ash)+ivec2(right ? 576 : 0,536),0);
      float lengthwise=smoothstep(0.,86.,min(ash.x,576.-ash.x));
      col=mix(col,fog.rgb,fog.a*lengthwise);
    }
  }
  return col;
}

vec4 furnaceStage(vec2 uv) {
  ivec2 pt=courtPoint(uv);
  vec4 floorTex=texelFetch(u_midTex,pt,0);
  if (!u_dynamic || floorTex.a==0. || pt.y>=536) return floorTex;
  vec2 p=vec2(pt);
  vec2 m=texelFetch(u_inkTex,pt,0).ba;
  float t=u_time;
  if (m.y>.94) {
    float height=(p.y-185.)*.072;
    float eddy=1.91*cos(t*1.42+p.x*.037+height)-t*1.87;
    float pulse=.5+.39*sin(height+eddy)+.11*cos(p.y*.163+eddy+t*.31);
    ivec2 drift=ivec2(round(vec2(2.*sin(eddy),cos(p.x*.21+t*3.11))));
    ivec2 dst=clamp(pt+drift,ivec2(0),ivec2(1151,535));
    vec3 slag=texelFetch(u_midTex,dst,0).rgb;
    floorTex.rgb=mix(floorTex.rgb,slag,.37)+vec3(.16,.091,.012)*pulse*m.x;
  } else if (m.x>.63) {
    float burst=.49+.21*sin(t*6.2+p.x*.18)+.3*cos(t*8.36+p.y*.21);
    floorTex.rgb+=vec3(.37,.42,.094)*burst;
  } else if (m.x>0.) {
    float glow=.4+.32*cos(length((p-vec2(576.,342.))*vec2(1.,2.))*.076-t*2.3)
                 +.18*sin(t*3.6+p.x*.02);
    floorTex.rgb+=vec3(.43,.28,.068)*glow*m.x;
  }
  return floorTex;
}

vec3 cinders(vec3 col,vec2 uv) {
  vec2 p=vec2(courtPoint(uv));
  // Blowing sparks at three depths. Sparse in the centre of the court.
  if (!u_dynamic || (p.y>214. && abs(p.x-576.)<451.)) return col;
  float t=u_time;
  float lane=p.x+floor(p.y*.33+3.6*sin(t*.94+p.y*.041));
  float rate=19.+26.*fract(floor(lane/42.)*.618);
  vec2 air=vec2(lane,p.y+floor(t*rate));
  vec2 id=floor(air/42.);
  vec2 rnd=fract(id*vec2(.3231,.436)+id.yx*vec2(.4271,.7983));
  vec2 d=mod(air,42.)-floor(4.+rnd*34.);
  float reach=1.-smoothstep(179.,225.,p.y)*(1.-smoothstep(460.,498.,abs(p.x-576.)));
  float spark=max(0.,1.-(abs(d.x)*.8+abs(d.y)*.32));
  return col+vec3(.76,.42,.101)*spark*rnd.y*reach;
}


// Southern Gate. The lintel, stairs and balustrade are in the court plane.
// The distant stair continues through the opening beyond a drifting veil.
vec3 heavenlySky(vec2 uv) {
  ivec2 point=courtPoint(uv);
  point.y=min(point.y,392);
  vec2 p=vec2(point);
  vec3 col=texelFetch(u_farTex,point,0).rgb;
  vec2 haze=p-vec2(0.,93.);
  if (u_dynamic) {
    float t=u_time;
    vec2 ink=texelFetch(u_inkTex,point,0).rg;
    if (ink.r>0.) {
      float lane=fract(p.x*.618);
      float flow=fract(p.y*.061-t*(1.39+lane*.7)+lane*7.);
      col+=vec3(.54,.63,.71)*ink.r*max(0.,1.-abs(flow-.5)*4.);
    }
    if (ink.g>0.) {
      float gild=.5+.5*sin(p.x*.036+p.y*.028-t*1.19);
      col+=vec3(.23,.12,.046)*ink.g*gild;
    }
    haze.x=mod(haze.x-floor(t*7.),1152.);
    haze.y+=4.*sin(t*.57+p.x*.013);
  }
  if (haze.y>=0. && haze.y<125.) {
    vec4 fog=texelFetch(u_inkTex,ivec2(haze)+ivec2(0,536),0);
    col=mix(col,fog.rgb,fog.a);
  }
  return col;
}

vec4 heavenlyStage(vec2 uv) {
  ivec2 pixel=courtPoint(uv);
  vec2 p=vec2(pixel);
  float t=u_time;
  if (u_dynamic && p.y>=78. && p.y<176.) {
    float off=abs(p.x-576.);
    bool close=abs(off-317.)<15.;
    if (close || abs(off-159.)<10.) {
      float fall=(p.y-(close ? 78. : 90.))/(close ? 90. : 62.);
      float along=smoothstep(0.,.94,fall)*(1.-smoothstep(.97,1.14,fall));
      float profile=1.-smoothstep(close ? 9. : 6.,close ? 15. : 10.,abs(off-(close ? 317. : 159.)));
      float fold=2.74*sin(fall*4.3-t*2.2+sign(p.x-576.))+.77*sin(fall*7.34-t*3.45);
      pixel.x+=int(round((fold+.5)*along*profile));
    }
  }
  vec4 stage=texelFetch(u_midTex,pixel,0);
  if (!u_dynamic || stage.a==0. || p.y>=536.) return stage;
  vec2 m=texelFetch(u_inkTex,pixel,0).ba;
  if (m.x>0.) {
    float glare=.53+.22*cos(p.x*.04-t*1.76)+.23*sin(t*2.63+p.y*.13);
    stage.rgb+=vec3(.264,.153,.047)*m.x*glare;
  }
  if (p.y>=188.) {
    float caustic=.5+.5*sin(t*1.27+p.y*.077+cos(p.x*.21+t*1.19));
    float pearl=smoothstep(.67,.96,m.y);
    float ray=.38+.34*cos(p.x*.048+p.y*.021+t*.83)+.21*sin((p.x+p.y*.62)*.035-t*.52);
    float path=1.-smoothstep(18.,158.,abs(p.x-576.+(p.y-189.)*.43));
    stage.rgb+=vec3(.157,.142,.074)*path*pearl*(caustic*.39+ray)*(1.-smoothstep(196.,487.,p.y));
    if (abs(p.x-576.)<181. && abs(p.y-340.)<72.) {
      float gold=smoothstep(.066,.211,stage.r-stage.b);
      float sweep=.5+.5*cos(t*1.62-abs(p.x-576.)*.076-abs(p.y-340.)*.023);
      stage.rgb+=vec3(.103,.082,.029)*sweep*gold;
    }
  }
  return stage;
}

vec3 godbeam(vec3 col,vec2 uv) {
  if (!u_dynamic) return col;
  vec2 p=vec2(courtPoint(uv));
  if (p.y>349.) return col;
  float slant=p.x+p.y*.51;
  float soft=cos(slant*.028+u_time*.42)+.46*sin(slant*.069-u_time*.27);
  float streak=sin(slant*.137+u_time*.53);
  float ray=smoothstep(.32,1.84,soft+streak*.5);
  return mix(col,vec3(1.,.953,.742),ray*.213*(1.-smoothstep(102.,347.,p.y)));
}

`;
