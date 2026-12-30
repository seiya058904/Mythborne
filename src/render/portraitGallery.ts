import type { AtlasFrame } from './glEngine';
import { POSE_FLOATS, poseAt, portraits } from './portraitRig';

interface Pane {
  canvas:HTMLCanvasElement;
  artId:string;
  dialog:boolean;
  onScreen:boolean;
  width:number;
  hand?:HTMLElement|null;
  ctx?:CanvasRenderingContext2D;
  duplicate?:Pane;
}

/**
 * One WebGL context serves both the live board and the HTML collection.
 * Before drawing the opaque scene, borrow its back buffer as a tile sheet.
 * Copy complete tiles to the visible canvases only. No readPixels, encoded
 * images, per-card animation loops, layout calls or new WebGL contexts.
 */
export class PortraitGallery {
  private panes=new Map<HTMLCanvasElement,Pane>();
  private visible=new Set<Pane>();
  private batch:Pane[]=[];
  private tiles=new Map<string,Pane>();
  private next=0;
  private pose=new Float32Array(POSE_FLOATS);
  private program!:WebGLProgram;
  private joint!:WebGLUniformLocation|null;
  private corner!:WebGLUniformLocation|null;
  private update(pane:Pane) {
    if(pane.onScreen && pane.width>=41) {
      if(!this.visible.size)this.next=0;
      this.visible.add(pane);
    } else this.visible.delete(pane);
  }

  private sizes=new ResizeObserver(entries=>{
    for(const entry of entries) {
      const pane=this.panes.get(entry.target as HTMLCanvasElement);
      if(!pane)continue;
      pane.width=entry.contentRect.width;
      this.update(pane);
    }
  });

  private observer=new IntersectionObserver(events=>{
    for(const entry of events) {
      const pane=this.panes.get(entry.target as HTMLCanvasElement);
      if(!pane)continue;
      pane.onScreen=entry.isIntersecting && entry.intersectionRatio>=.001;
      this.update(pane);
    }
  },{threshold:.001});

  prune() {
    for(const [node,pane] of this.panes) {
      if(node.isConnected)continue;
      this.observer.unobserve(node);
      this.sizes.unobserve(node);
      this.panes.delete(node);
      this.visible.delete(pane);
    }
  }

  register(root:HTMLElement) {
    this.prune();
    for(const canvas of root.querySelectorAll<HTMLCanvasElement>('canvas[data-portrait]')) {
      const artId=canvas.dataset.portrait!;
      if(this.panes.has(canvas)||!portraits[artId])continue;
      const hand=canvas.closest<HTMLElement>('.battle-hand-dock') ?? canvas.closest<HTMLElement>('#hand-fan-stage');
      this.panes.set(canvas,{canvas,artId,hand,dialog:!!canvas.closest('dialog'),onScreen:false,width:0});
      this.sizes.observe(canvas);
      this.observer.observe(canvas);
    }
  }

  bind(gl:WebGL2RenderingContext,program:WebGLProgram) {
    this.program=program;
    this.joint=gl.getUniformLocation(program,'u_pose[0]');
    this.corner=gl.getUniformLocation(program,'u_corner');
    gl.useProgram(program);
    gl.uniform1i(gl.getUniformLocation(program,'u_atlasTex'),0);
    gl.uniform1i(gl.getUniformLocation(program,'u_maskTex'),1);
    this.next=0;
  }

  draw(canvas:HTMLCanvasElement,gl:WebGL2RenderingContext,textures:Map<string,WebGLTexture>,
       frames:Record<string,AtlasFrame>,time:number,dialog:boolean,low:boolean) {
    // A paused battle resumes on its own clock after a live modal closes.
    if(!this.visible.size || (time<this.next && this.next-time<.1))return;
    // Retain the fractional frame on 60/90 Hz displays. Rebase after a
    // clock switch instead of replaying missed ticks in a burst.
    const interval=1/(low?14:24);
    this.next=(this.next<=time && time-this.next<interval ? this.next : time)+interval;
    const w=192,h=224;
    const cols=Math.floor(canvas.width/w),rows=Math.floor(canvas.height/h);
    if(!cols||!rows)return;
    const batch=this.batch;
    for(const pane of this.visible) {
      if(pane.dialog!==dialog||pane.hand?.inert||pane.hand?.classList.contains('arena-executing')||!pane.canvas.isConnected||!frames[pane.artId])continue;
      if(!pane.ctx) {
        const ctx=pane.canvas.getContext('2d',{alpha:false});
        if(!ctx)continue;
        pane.canvas.width=w;
        pane.canvas.height=h;
        pane.ctx=ctx;
      }
      // A formation and the picker can show the same portrait. Their
      // rig, atlas origin and clock are identical. Render that tile once.
      const first=this.tiles.get(pane.artId);
      if(first) {
        pane.duplicate=first.duplicate;
        first.duplicate=pane;
      } else {
        this.tiles.set(pane.artId,pane);
        batch.push(pane);
      }
    }
    if(!batch.length)return;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.disable(gl.BLEND);
    gl.useProgram(this.program);
    gl.bindVertexArray(null);
    let boundSheet='';
    for(let first=0;first<batch.length;first+=cols*rows) {
      const n=Math.min(cols*rows,batch.length-first);
      for(let i=0;i<n;i++) {
        const id=batch[first+i].artId;
        const {x,y,sheet='cards'}=frames[id];
        if(sheet!==boundSheet){
          boundSheet=sheet;
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D,textures.get(sheet+'_atlas')!);
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D,textures.get(sheet+'_mask_atlas')!);
        }
        gl.viewport(i%cols*w,canvas.height-(Math.floor(i/cols)+1)*h,w,h);
        gl.uniform2f(this.corner,x,y);
        gl.uniform4fv(this.joint,poseAt(this.pose,id,time));
        gl.drawArrays(gl.TRIANGLES,0,3);
      }
      for(let i=0;i<n;i++) {
        // The copy chain belongs to this frame. A lost context or a hidden
        // first tile can otherwise keep a detached drag portrait alive.
        let pane:Pane|undefined=batch[first+i];
        while(pane) {
          const next:Pane|undefined=pane.duplicate;
          pane.duplicate=undefined;
          pane.ctx!.drawImage(canvas,i%cols*w,Math.floor(i/cols)*h,w,h,0,0,w,h);
          pane=next;
        }
      }
    }
    batch.length=0;
    this.tiles.clear();
  }
}
