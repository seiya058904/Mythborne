/**
 * Pack original transparent poses and black additive plates into GPU sheets.
 * Node 24 + local ffmpeg. Supply the V6 source directory and a staging folder.
 * Coordinates are seams reviewed on the source painting, not a guessed grid.
 */
import { readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { strikeJoints } from '../src/render/strikeJoints.ts';
import { execFileSync } from 'node:child_process';

const [, , source, dest, selection='all'] = process.argv;
if (!source || !dest) throw new Error('Specify source directory and staging directory');
mkdirSync(dest,{recursive:true});
const ff = (args, input) => execFileSync('ffmpeg',['-nostdin','-loglevel','error', ...args],
  { input, maxBuffer: 128*1024*1024, windowsHide:true });
function read(key,folder=source) {
  const file=join(folder,key+'.png');
  const header=readFileSync(file);
  const w=header.readUInt32BE(16),h=header.readUInt32BE(20);
  const data=ff(['-i',file,'-f','rawvideo','-pix_fmt','rgba','-']);
  if(data.length!==w*h*4) throw new Error(file);
  return {data,w,h};
}
const clamp = k=>Math.min(1,Math.max(0,k));
function smooth(k) {
  const t=clamp(k);
  return t*t*(3-2*t);
}

function sprite(image,[x0,y0,x1,y1],light=false,minArea=110) {
  const stride=image.w*4, w=x1-x0,h=y1-y0;
  const data=Buffer.alloc(w*h*4);
  let left=w,right=0,top=h,bottom=0;
  for(let y=0;y<h;y++){
    image.data.copy(data,y*w*4,(y+y0)*stride+x0*4,(y+y0)*stride+x1*4);
    for(let x=0;x<w;x++){
      const i=(y*w+x)*4;
      const a=data[i+3];
      if(light) {
        // Black is zero energy. Suppress boundary noise in the gutter.
        const edge=smooth(Math.min(x,y,w-x-1,h-y-1)/13);
        for(let c=i;c<i+3;c++) data[c]=Math.round(Math.max(0,data[c]-3)*edge);
        data[i+3]=255;
      } else {
        data[i+3]=Math.round(255*smooth((a-99)/129));
      }
    }
  }
  if (light) return {w,h,data};
  // Discard detached dust. Do not use a fill from the border: the holes in
  // a bow, between fingers or through a bronze guard must stay transparent.
  const seen=new Uint8Array(w*h), queue=new Int32Array(w*h);
  for(let i=0;i<w*h;i++) {
    if(!data[4*i+3] || seen[i])continue;
    let count=1,peak=0;
    queue[0]=i;
    seen[i]=1;
    for(let j=0;j<count;j++){
      const n=queue[j], x=n%w;
      peak=Math.max(peak,data[n*4+3]);
      for(let dy=-w;dy<=w;dy+=w)for(let dx=x===0?0:-1;dx<=(x===w-1?0:1);dx++){
        const m=n+dy+dx;
        if(m>=0 && m<w*h && !seen[m] && data[m*4+3]){
          seen[m]=1;
          queue[count++]=m;
        }
      }
    }
    if(count<minArea || peak<235){
      for(let j=0;j<count;j++)data[4*queue[j]+3]=0;
    } else {
      for(let j=0;j<count;j++){
        const x=queue[j]%w,y=Math.floor(queue[j]/w);
        left=Math.min(left,x);right=Math.max(right,x);
        top=Math.min(top,y);bottom=Math.max(bottom,y);
      }
    }
  }
  if(right<=left || bottom<=top)throw Error('Empty matte');
  const W=right-left+1,H=bottom-top+1,trim=Buffer.alloc(W*H*4);
  for(let y=0;y<H;y++) {
    data.copy(trim,y*W*4,((y+top)*w+left)*4,((y+top)*w+right+1)*4);
    for(let x=0;x<W;x++){
      // Softly finish a loose ribbon cut by a sheet edge.
      const ix=x+left+x0,iy=y+top+y0;
      const edge=Math.min(ix,image.w-1-ix,iy,image.h-1-iy);
      if(edge<10)trim[(y*W+x)*4+3]*=smooth(edge/10);
    }
  }
  return {data:trim,w:W,h:H};
}

function pack(name,frames,cols,rows,pitch,light=false,step=pitch){
  const W=cols*pitch,H=rows*step, out=Buffer.alloc(W*H*4);
  if(light)for(let i=3;i<out.length;i+=4)out[i]=255;
  for(const [index,src] of frames.entries()) {
    if(!src)continue;
    const scale=Math.min((pitch-14)/src.w,(step-14)/src.h);
    const w=Math.round(src.w*scale),h=Math.round(src.h*scale);
    const x0=(index%cols)*pitch+Math.floor((pitch-w)/2);
    const y0=Math.floor(index/cols)*step+Math.floor((step-h)/2);
    if(name==='poles'||name==='arsenal')console.log(index,[x0,y0,w,h]);
    if(y0+h>H) throw Error('Sheet full');
    // Area integration in premultiplied colour. Restore straight alpha only
    // for the file, allowing bilinear sampling after premultiplied upload.
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const lx=x*src.w/w, rx=(x+1)*src.w/w, ty=y*src.h/h, by=(y+1)*src.h/h;
      let red=0,green=0,blue=0,weight=0;
      for(let j=Math.floor(ty);j<by;j++)for(let i=Math.floor(lx);i<rx;i++){
        const k=(j*src.w+i)*4;
        const a=src.data[k+3]*(Math.min(rx,i+1)-Math.max(lx,i))*(Math.min(by,j+1)-Math.max(ty,j));
        weight+=a;
        red+=a*src.data[k];green+=a*src.data[k+1];blue+=a*src.data[k+2];
      }
      const p=((y0+y)*W+x0+x)*4;
      if(weight>0){
        out[p]=Math.round(red/weight);out[p+1]=Math.round(green/weight);out[p+2]=Math.round(blue/weight);
        out[p+3]=Math.round(weight/((rx-lx)*(by-ty)));
      }
    }
  }
  if(name==='strikes') splitArms(out,W);
  if(name==='assault') splitArms(out,W,12);
  const input=['-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-i','-','-frames:v','1'];
  if(name==='poles'||name==='arsenal')ff([...input,'-compression_level','9','-y',join(dest,name+'.png')],out);
  else if(name.startsWith('oaths/'))ff([...input,'-c:v','libwebp','-q:v','96',
    '-compression_level','6','-y',join(dest,name+'.webp')],out);
  else ff([...input,'-c:v','libwebp',
    '-lossless','1','-compression_level','6','-y',join(dest,name+'.webp')],out);
  console.log(name,frames.filter(Boolean).length,W,H);
}

// Reassemble the two types of inlaid gold from the north segment. The raw
// AI casting repeats individual trigrams. Read each from the centre to the rim.
function arrangeTrigrams(im) {
  const src=Buffer.from(im.data);
  const signs=['111','011','010','001','000','100','101','110'];
  const cx=955,cy=289;
  const step=Math.PI/4;
  for(let y=-176;y<=176;y++)for(let x=-176;x<=176;x++){
    const r=Math.hypot(x,y);
    const weight=smooth((r-107)/5)*smooth((171-r)/6);
    if(!weight)continue;
    const angle=Math.atan2(x,-y);
    const sector=Math.round(angle/step);
    const local=angle-step*sector;
    const col=Math.round(Math.sin(local)*r);
    const row=Math.cos(local)*r;
    if(Math.abs(col)>40 || row<110 || row>166)continue;
    const j=Math.round(2*clamp((row-119)/35));
    const solid=signs[(sector+8)%8][j]==='1';
    const sample=(solid?153:136)+Math.round(119+j*17.5-row);
    const i=((cy+y)*im.w+cx+x)*4;
    const from=(sample*im.w+956+col)*4;
    for(let c=0;c<3;c++)im.data[i+c]=Math.round(src[i+c]*(1-weight)+src[from+c]*weight);
  }
}

function quadrants(key, left, right, upper, lower) {
  const im=read(key);
  if(key==='votive1')arrangeTrigrams(im);
  if(key==='stampede') {
    // The opening hoof carries a small patch of painted earth. Gravel
    // belongs on the ground, not on the animal once it leaves its footing.
    for(let y=452;y<512;y++)for(let x=525;x<612;x++){
      const edge=531+(y-466)*.707;
      im.data[(y*im.w+x)*4+3]*=smooth((edge-x)/2.3);
    }
  }
  if(key==='assault2'){
    // The bull's knuckles pass between two folds of the green sleeve.
    const leftIm={...im,data:Buffer.from(im.data)};
    for(let y=0;y<left;y++){
      const x=y<244?650:y<261?645:631;
      for(let i=626;i<=659;i++) (i<x?im:leftIm).data[4*(y*im.w+i)+3]=0;
    }
    return [sprite(leftIm,[0,0,660,left]),sprite(im,[626,0,im.w,right]),
      sprite(im,[0,left,lower,im.h]),sprite(im,[lower,right,im.w,im.h])];
  }
  // The tower lifts off Li Jing's palm. Keep the thumb and fingertips,
  // including the shallow troughs where they overlap its bottom moulding.
  if(key==='avatars8'){
    const palm=[[1046,248],[1111,248],[1117,243],[1148,240],[1152,234],
      [1158,231],[1162,231],[1164,235],[1168,231],[1171,232],[1172,233],
      [1175,232],[1179,233],[1181,238],[1182,243],[1220,243]];
    for(let i=1;i<palm.length;i++){
      const [l,t]=palm[i-1], [r,b]=palm[i];
      for(let x=l;x<r;x++){
        const edge=t+(x-l)*(b-t)/(r-l);
        for(let y=0;y<edge+1;y++)im.data[(y*im.w+x)*4+3]*=smooth(y-edge+.5);
      }
    }
  }
  // Keep the separate subjects through the curved gutter below the
  // fire jet, forearm or general's baton.
  const bends={avatars4:[903,596],avatars9:[922,549],celestial3:[818,584],celestial5:[880,581]};
  if(key in bends){
    const [y,seam]=bends[key];
    const rect=[0,left,lower,im.h];
    const other=[seam,right,im.w,im.h];
    const mask={...im,data:Buffer.from(im.data)};
    for(let j=right;j<im.h;j++){
      for(let x=seam;x<lower;x++) (j<y?mask:im).data[(j*im.w+x)*4+3]=0;
    }
    return [sprite(im,[0,0,upper,left]),sprite(im,[upper,0,im.w,right]),sprite(im,rect),sprite(mask,other)];
  }
  return [[0,0,upper,left],[upper,0,im.w,right],[0,left,lower,im.h],[lower,right,im.w,im.h]]
    // Tongtian's four detached blades each get a separate physical trajectory.
    .map((box,i)=>sprite(im,box,false,key==='avatars2'&&i===1?12000:110));
}

if(selection==='all'||selection==='forms'){
  const poses=[
    ...quadrants('avatars1',592,612,606,603),
    ...quadrants('avatars2',611,628,626,630),
    ...quadrants('avatars3',599,574,630,626),
    ...quadrants('avatars4',577,548,652,652),
    ...quadrants('avatars5',620,611,618,605),
    ...quadrants('avatars6',597,599,582,577),
    ...quadrants('avatars7',625,609,628,620),
    ...quadrants('avatars8',610,604,631,640)
  ];
  poses[2]=poses.pop();
  poses.push(...quadrants('avatars9',652,652,620,616));
  pack('incarnations',poses,6,6,340);
}

if(selection==='all'||selection==='celestial'){
  const figures=[
    ...quadrants('celestial1',639,621,622,633),
    ...quadrants('celestial2',572,552,653,636),
    ...quadrants('celestial3',603,602,655,651),
    ...quadrants('celestial4',626,596,619,620),
    ...quadrants('celestial5',586,601,599,613),
    ...quadrants('celestial6',620,615,615,605),
  ];
  figures.push(...quadrants('celestial7',609,617,627,613));
  const extra=quadrants('celestial9',614,618,627,627);
  figures[17]=extra[2];
  figures[19]=extra[3];
  figures.push(extra[0],extra[1]);
  pack('epiphanies',figures,5,6,340);
}

if(selection==='all'||selection==='gestures'){
  const im=read('limbs1');
  const images=Array.from({length:4},(_,i)=>{
    const plate={...im,data:Buffer.from(im.data)};
    for(let x=0;x<im.w;x++){
      const rows=[0,259,514,x<871?771:756,1024];
      for(let y=0;y<im.h;y++){
        if(y<rows[i]||y>=rows[i+1])plate.data[(y*im.w+x)*4+3]=0;
      }
    }
    return sprite(plate,[0,0,im.w,im.h]);
  });
  pack('gestures',images,1,4,768,false,178);
}

if(selection==='all'||selection==='ribbons'){
  const lines=[
    [0,309,521,739,1024],[33,277,493,718,965],
    [49,284,489,720,961],[25,266,500,739,977],
  ];
  const [silk,...energy]=lines.map((edges,i)=>{
    const plate=read('swath'+(i+1));
    if(plate.w!==1536||plate.h!==1024)throw Error('Mismatched stroke atlas');
    return edges.slice(1).map((y,j)=>sprite(plate,[0,edges[j],plate.w,y],i!==0));
  });
  pack('brocade',silk,1,4,1024,false,110);
  pack('streaks',energy.flat(),1,12,864,true,168);
}

if(selection==='all'||selection==='leaves'){
  const layers=['pilgrims','tiding'].flatMap((key,i)=>{
    const input=read(key);
    const y=i?[0,339,663,1024]:[0,337,672,1024];
    const x=i?[0,375,788,1153,1536]:[0,389,768,1153,1536];
    return y.slice(1).flatMap((v,j)=>x.slice(1).map((u,k)=>sprite(input,[x[k],y[j],u,v],false,64)));
  });
  pack('leaves',layers,6,4,128);
}

if(selection==='all'||selection==='gilt'){
  for(const [key,edges,step] of [
    ['endpapers',[0,288,516,766,1024],166],
    ['vestments',[0,243,448,763,1024],206],
  ]){
    const image=read(key);
    const strips=edges.slice(1).map((bottom,i)=>sprite(image,[0,edges[i],image.w,bottom],false,37));
    pack(key,strips,1,4,1024,false,step);
  }
}
if(selection==='all'||selection==='lights'){
  const lights=['lights1','lights2'].flatMap((key,j)=>{
    const image=read(key);
    const edges=j?[0,437,779,1254]:[0,415,814,1254];
    return Array.from({length:9},(_,i)=>{
      const x=i%3*418,y=Math.floor(i/3);
      return sprite(image,[x,edges[y],x+418,edges[y+1]],true);
    });
  });
  pack('brushfire',lights,6,3,320,true);
}

if(selection==='all'||selection==='skies'){
  // Four CPU source sheets. On the GPU only the active view and a few
  // recent ones are kept, preserving all the detail of the source panels.
  for(let group=0;group<5;group++){
    const heavens=[1,2].map(i=>read('horizons'+(group*2+i)));
    if(heavens.some(im=>im.w!==1536||im.h!==1024))throw Error('Unexpected sky registration');
    const name=['heavens','origins','immortality','abyss','firmament'][group];
    ff(['-f','rawvideo','-pix_fmt','rgba','-s','1536x2048','-i','-','-frames:v','1','-c:v','libwebp',
      '-quality','95','-compression_level','6','-y',join(dest,name+'.webp')],Buffer.concat(heavens.map(im=>im.data)));
    console.log(name,8);
  }
}

if(selection==='all'||selection==='terraces'){
  const sets=[
    ...quadrants('terraces1',627,627,626,626),
    ...quadrants('terraces2',640,640,626,628),
    ...quadrants('terraces3',633,630,613,622),
  ];
  for(const {data,w,h} of sets){
    // A misty edge even when two neighbouring headlands nearly touch.
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const rim=Math.min(x,w-x-1)/w;
      data[(y*w+x)*4+3]*=smooth((rim-.018)/.109)*smooth((h-y)/(h*.257));
    }
  }
  pack('terraces',sets,3,4,606,false,350);
}

if(selection==='all'||selection==='hunters'){
  pack('hunters',[
    ...quadrants('pursuit',537,540,756,779),
    ...quadrants('stampede',623,583,630,670),
    ...quadrants('stalk',606,614,641,683),
    ...quadrants('prowl',623,623,625,658),
  ],4,4,352);
}

if(selection==='all'||selection==='instruments'){
  pack('instruments',[
    ...quadrants('votive1',603,594,650,639),
    ...quadrants('votive2',533,558,845,810),
    ...quadrants('votive3',596,629,637,581),
    ...quadrants('votive4',587,583,625,626),
  ],4,4,368);
}

if(selection==='all'||selection==='tablets'){
  const image=read('gems1');
  const jewels=Array.from({length:6},(_,i)=>{
    const x=i%3*512,y=Math.floor(i/3)*512;
    return sprite(image,[x,y,x+512,y+512]);
  });
  pack('tablets',[
    ...quadrants('invites1',552,569,623,609),
    ...quadrants('invites2',622,611,600,623),
    ...quadrants('invites3',639,619,626,641),
    ...quadrants('invites4',621,676,616,595),
    ...quadrants('invites5',585,591,663,615),
    ...quadrants('invites6',606,587,621,631),
    ...jewels,
  ],5,6,288);
}

if(selection==='all'||selection==='relics'){
  // V7: node scripts/build_battle_art.mjs output/v6/sources public/assets/ui relics output/v7/assets
  // Follow with python scripts/build_treasures.py for the matching pixel cards.
  const chosen=selection==='relics' && process.argv[5];
  function plate(key,folder=source) {
    const image=read(key,folder);
    if(image.w!==1536||image.h!==1024)throw Error('Unexpected relic registration');
    return image;
  }
  // Keep the sprite cutter's feather outside the intact tips at sheet edges.
  function chaosSheet(image) {
    const pad=10,w=image.w+2*pad,h=image.h+2*pad,data=Buffer.alloc(w*h*4);
    for(let y=0;y<image.h;y++){
      image.data.copy(data,((y+pad)*w+pad)*4,y*image.w*4,(y+1)*image.w*4);
    }
    return rect=>sprite({data,w,h},rect.map(edge=>edge+pad));
  }
  const relics=['relics1','relics2','relics3'].flatMap(key=>{
    const image=plate(key);
    return Array.from({length:6},(_,i)=>{
      const x=i%3*512,y=Math.floor(i/3)*512;
      return sprite(image,[x,y,x+512,y+512]);
    });
  });
  if(chosen){
    // The vortex set supplies the first five. Use the wider gold scale
    // from Titan for the ruler so its graduations survive the 34 px hand.
    const vortex=chaosSheet(plate('singularity',chosen));
    const ruler=chaosSheet(plate('titan',chosen));
    relics.push(
      vortex([0,0,502,504]),vortex([502,0,1019,504]),vortex([1019,0,1536,504]),
      vortex([0,504,502,1024]),vortex([502,504,1019,1024]),ruler([1019,504,1536,1024]),
    );
  } else {
    // The earlier chaos sheets have staggered gutters at the clapper and ruler.
    const cut=chaosSheet(plate('relics4'));
    relics.push(...[
      [0,0,512,517],[512,0,1021,513],[1021,0,1536,497],
      [0,517,512,1024],[512,513,1009,1024],[1009,497,1536,1024],
    ].map(cut));
  }
  pack('sacraments',relics,6,4,256);
}

// A small overlap under the vambrace covers its bearing during a swing.
// Lower boundaries keep the head of the cape and the thumb of the back
// hand on the body, even where both touch an attacker's gauntlet.
function splitArms(data,W,offset=0) {
  const borders=[
    [[249,143],[275,118],[310,68],[358,66],[358,187],[264,188],[249,175]],
    [[233,69],[325,12],[358,12],[358,154],[251,151],[235,142]],
    [[218,63],[330,9],[358,9],[358,132],[244,143],[222,125]],
    [[248,76],[277,50],[321,17],[358,15],[358,116],[267,119],[248,118]],
    [[250,114],[269,98],[331,65],[358,64],[358,166],[263,161],[250,155]],
    [[246,123],[280,101],[313,67],[358,66],[358,174],[260,165],[246,166]],
    [[253,124],[278,106],[292,100],[317,77],[358,74],[358,191],[254,186]],
    [[247,132],[286,105],[313,82],[358,77],[358,186],[271,189],[247,186]],
    [[269,94],[358,66],[358,165],[291,160],[276,155]],
    [[271,126],[305,107],[353,90],[358,156],[271,155]],
    [[267,111],[303,99],[358,67],[358,153],[267,149]],
    [[267,111],[303,99],[358,67],[358,153],[267,149]],
    [[244,131],[263,110],[299,73],[358,61],[358,181],[274,190],[245,174]],
    [[242,121],[287,75],[358,65],[358,173],[255,192],[244,165]],
    [[250,133],[272,109],[334,79],[358,79],[358,175],[268,182],[250,171]],
    [[249,118],[286,90],[358,57],[358,172],[285,176],[248,156]],
    [[268,131],[299,108],[358,96],[358,194],[266,187]],
    [[257,100],[306,75],[358,75],[358,181],[287,178],[254,161]],
    [[254,130],[288,115],[318,83],[358,90],[358,188],[255,167]],
    [[261,118],[275,98],[358,84],[358,189],[268,178]],
    [[278,128],[355,119],[358,170],[278,169]],
    [[278,128],[355,119],[358,170],[278,169]],
    [[278,131],[315,116],[358,111],[358,174],[279,174]],
    [[272,132],[321,109],[358,110],[358,178],[278,178]],
  ];
  for(const [i,[ex,ey,,,top]] of strikeJoints.slice(offset,offset+12).entries()) {
    const poly=borders[i+offset];
    const source=(Math.floor(i/4)*360+top)*W+i%4*360+180;
    const target=(1080+Math.floor(i/6)*180)*W+i%6*180;
    for(let v=0;v<180;v++)for(let u=0;u<180;u++){
      const x=180+u,y=top+v;
      let arm=false;
      for(let j=0;j<poly.length;j++){
        const [x1,y1]=poly[j], [x2,y2]=poly[(j+1)%poly.length];
        if((y1>y)!==(y2>y) && x<x1+(x2-x1)*(y-y1)/(y2-y1)) arm=!arm;
      }
      if(!arm)continue;
      const q=(source+v*W+u)*4;
      data.writeUInt32LE(data.readUInt32LE(q),(target+v*W+u)*4);
      const a=clamp((ex+16-x-Math.abs(y-ey)*.13)/9);
      data[q+3]=Math.round(data[q+3]*a);
    }
  }
}

if(selection==='all'||selection==='strikes'){
  const strokes=[
    ...quadrants('strikes1',608,636,625,622),
    ...quadrants('strikes2',619,619,616,623),
    ...quadrants('strikes3',595,593,649,645),
  ];
  pack('strikes',strokes,4,4,360);
}

if(selection==='all'||selection==='assault'||selection==='study'){
  const poses=[
    ...quadrants('assault1',609,610,624,629),
    ...quadrants('assault2',590,607,650,638),
    ...quadrants('assault3',437,437,860,854),
  ];
  pack(selection==='study'?'study':'assault',poses,4,4,360);
}

if(selection==='all'||selection==='poles'){
  // Hand tracing between the tassels of Yu Long and Tian Peng.
  const poles=['poles1','poles2'].flatMap((key,j)=>{
    const source=read(key);
    if(source.w!==1536||source.h!==1024)throw Error(key);
    return Array.from({length:4},(_,i)=>{
      const im={...source,data:Buffer.from(source.data)};
      for(let x=0;x<im.w;x++){
        const cuts=j?[0,254,x<208?561:x<580?487:553,815,1024]:
          [0,274,x<640?545:474,709,1024];
        for(let y=0;y<im.h;y++){
          if(y<cuts[i]||y>=cuts[i+1]) im.data[(y*im.w+x)*4+3]=0;
        }
      }
      return sprite(im,[0,0,im.w,im.h]);
    });
  });
  pack('poles',poles,1,8,1024,false,224);
}

// Separating unawakened and awakened costumes keeps only the current
// battle's painted close-ups alive. Normalized pin positions refer to the
// 720-square plate after trim, including its seven-pixel texture gutter.
// Some adjacent locks interleave. Trace the transparent valley between them
// and fail on contact, so an accidental slice never becomes a production pose.
function parting(source,center) {
  const {w,h,data}=source, right={w,h,data:Buffer.from(data)};
  const span=Math.round(w*.119), n=span*2+1, x0=center-span;
  const path=new Int16Array(n*h);
  let costs=new Float64Array(n);
  for(let y=0;y<h;y++){
    const next=new Float64Array(n);
    for(let i=0;i<n;i++){
      let best=i;
      for(let j=Math.max(0,i-6);j<=Math.min(n-1,i+6);j++)
        if(costs[j]+Math.abs(i-j)<costs[best]+Math.abs(i-best))best=j;
      path[y*n+i]=best;
      let a=0;
      for(let r=-2;r<=2;r++)a+=data[(y*w+x0+i+r)*4+3]**2*(r===0?128:1);
      next[i]=costs[best]+a+Math.abs(i-best)+Math.abs(i-span)*.01;
    }
    costs=next;
  }
  let i=costs.indexOf(Math.min(...costs));
  for(let y=h-1;y>=0;y--){
    const x=x0+i;
    if(data[(y*w+x)*4+3]>99)throw Error('No clear seam at '+[x,y]);
    right.data.fill(0,y*w*4,(y*w+x)*4);
    data.fill(0,(y*w+x)*4,(y+1)*w*4);
    i=path[y*n+i];
  }
  return [sprite(source,[0,0,w,h],false,176),sprite(right,[0,0,w,h],false,176)];
}
if(selection==='all'||selection==='oaths'||selection.startsWith('oath-')){
  mkdirSync(join(dest,'oaths'),{recursive:true});
  const registrations={
    sun_wukong:865,pangu:882,nuwa:753,nezha:874,yang_jian:876,
    tongtian:884,hou_yi:853,fuxi:881,yuanshi:732,xingtian:888,
    baize:757,laojun:735,guanyin:770,jiang_ziya:760,tang_sanzang:758,
    yunxiao:771,hong_haier:880,tieshan:763,zhao_gongming:860,niu_mowang:873,wen_zhong:751,
    ao_bing:872,leizhenzi:879,shen_gongbao:715,zhu_bajie:754,sha_wujing:868,
    boss_aobing:[754,'boss_lijing'],boss_wenzhong:[882,'boss_niumowang'],
    enemy_yaksha:[878,'enemy_fire_demon'],enemy_sky_guard:[769,'enemy_fox_spirit'],
    enemy_thunder_warden:[886,'enemy_chaos_fiend'],
    boss_luohou:875,
  };
  for(const [id,entry] of Object.entries(registrations)){
    if(selection.startsWith('oath-')&&selection!=='oath-'+id)continue;
    const version={hou_yi:'-b',jiang_ziya:'-c',zhu_bajie:'-c'}[id]??'';
    const source=read('oath-'+id+version);
    const [x,second]=Array.isArray(entry)?entry:[entry,id+'_awakened'];
    const [left,right]=parting(source,x);
    // Face the same way on every source plate. In combat only the lens
    // changes direction, including when an ally appears as a rival.
    for (const [key,plate] of [[id,left],[second,right]]) {
      if(!['jiang_ziya','boss_luohou','boss_aobing','boss_lijing','enemy_sky_guard','enemy_fox_spirit','enemy_thunder_warden'].includes(key))continue;
      const {w,h,data}=plate;
      for(let y=0;y<h;y++)for(let x=0;x<(w>>1);x++){
        const a=(y*w+x)*4,b=(y*w+w-1-x)*4;
        const v=data.readUInt32LE(a);
        data.writeUInt32LE(data.readUInt32LE(b),a);
        data.writeUInt32LE(v,b);
      }
    }
    pack('oaths/'+id,[left],1,1,720);
    pack('oaths/'+second,[right],1,1,720);
  }
}

if(selection==='all'||selection==='offerings'){
  pack('offerings',[
    ...quadrants('regalia1',514,526,645,634),
    ...quadrants('regalia2',669,623,662,624),
    ...quadrants('regalia3',629,586,644,633),
    ...quadrants('beasts1',615,594,633,635),
  ],4,4,320);
  const staff=read('poles3');
  const top={...staff,data:Buffer.from(staff.data)};
  // The halberd tassel extends past the first brass ring of the staff.
  for(let y=470;y<557;y++)for(let x=0;x<staff.w;x++){
    (y<(x<1060?547:484)?staff:top).data[(y*staff.w+x)*4+3]=0;
  }
  pack('arsenal',[sprite(top,[0,0,1536,255]),sprite(top,[0,255,1536,556]),
    sprite(staff,[0,470,1536,774]),sprite(staff,[0,774,1536,1024])],1,4,1024,false,224);
}

if(selection==='all'||selection==='companions'){
  pack('companions',[
    ...quadrants('companions1',597,639,650,627),
    ...quadrants('companions2',632,611,631,636),
    ...quadrants('companions3',616,620,605,623),
  ],4,3,320);
}

// V7 originals are kept separately from the V6 master paintings.
if(selection==='portraits7'){
  mkdirSync(join(dest,'oaths'),{recursive:true});
  const studies=['tongtian','niu_mowang_awakened','xingtian','xingtian_awakened'];
  for(const [key,id] of [['marshal','zhu_bajie'],['admiral','zhu_bajie_awakened'],...studies.map(id=>[id,id])]){
    const p=read(key);
    pack('oaths/'+id,[sprite(p,[0,0,p.w,p.h])],1,1,1080);
  }
}
if(selection==='realms'){
  for(const key of ['genesis-sky','realms','omens','empyrean','pilgrimage','tutelary']){
    ff(['-i',join(source,key+'.png'),'-frames:v','1','-c:v','libwebp','-quality','95',
        '-compression_level','6','-y',join(dest,key+'.webp')]);
  }
}
if(selection==='genesis'){
  const axes=read('genesis');
  pack('genesis',[sprite(axes,[0,0,768,1024]),sprite(axes,[768,0,1536,1024])],2,1,416,false,1000);
}

if(selection==='all'||selection==='insignia'){
  const titles=read('impact-seals'), crests=read('fanfare');
  const cuts=[0,213,386,540,701,837,1024];
  const badges=Array.from({length:6},(_,i)=>{
    const x=i%2*512, y=Math.floor(i/2)*512;
    return sprite(crests,[x,y,x+512,y+512],false,45);
  });
  pack('fanfare',badges,2,3,160);
  pack('impact-seals',cuts.slice(1).map((y,i)=>sprite(titles,[0,cuts[i],1536,y],false,65)),1,6,672,false,98);
}
