import {
  BACKDROP_FS,
  CARD_BACK_FS,
  CARD_DEITY_FS,
  CARD_FIGURE_FS,
  CARD_REFLECTION_FS,
  CARD_TREASURE_FS,
  CARD_VS,
  FULLSCREEN_VS,
  FX_BATCH_FS,
  FX_BATCH_VS,
  POST_PROCESS_FS,
  SPRITE_FS,
  SPRITE_VS,
} from './shaders';
import { SILK_FS, SILK_VS } from './celestialSilk';
import { PortraitGallery } from './portraitGallery';
import { CAMEO_FS } from './portraitShader';
import { POSE_FLOATS, poseAt } from './portraitRig';
import { CASE_VERTICES, PACK_FS, PACK_VS } from './reliquary';
import { assetUrl, fetchAsset } from '../assets';
import type { BattleSky, BattleSkyUniforms } from './battleSky';
import { eyeMarks, breathAt } from './closeupGaze';
import type { ElementType, SceneId, SettingsData } from '../types';
import type { Point, RGB } from './battleMotion';
type BattleShadersMod = typeof import('./battleShaders');

const battleSheets = {
  genesis: [2,1,1],
  'genesis-sky': [1,1,3],
  realms: [2,2,3],
  omens: [2,2,3],
  empyrean: [2,2,3],
  pilgrimage: [2,2,3],
  tutelary: [2,2,3],
  'zenith-sky': [2,2,3],
  'celestial-sky': [2,2,3],
  'celestial-dawn': [2,2,3],
  'north-sea': [1,1,3],
  celestials: [5,2,2],
  zenith: [2,2,2],
  incarnations: [6,6,2],
  epiphanies: [5,6,2],
  brushfire: [6,3,4],
  brocade: [1,4,6],
  streaks: [1,12,7],
  sacraments: [6,4,1],
  strikes: [4,4,2],
  assault: [4,4,2],
  companions: [4,3,1],
  offerings: [4,4,2],
  tablets: [5,6,2],
  instruments: [4,4,2],
  hunters: [4,4,2],
  leaves: [6,4,1],
} as const;
export type BattleSheet = keyof typeof battleSheets;

const ELEMENT_SEAL: Record<ElementType, number> = {
  metal: 1, wood: 2, water: 3, fire: 4, earth: 5, thunder: 6,
};

export interface AtlasFrame {
  /** Optional second page. Existing frames inherit their atlas from the caller. */
  sheet?: 'cards_prime';
  x: number;
  y: number;
  w: number;
  h: number;
  u0: number;
  v0: number;
  u1: number;
  v1: number;
}

// Left/right UV inset where the trimmed study has a long straight edge.
// Short, complete contours and painted weapons keep their original alpha.
const clothEdge: Readonly<Record<string,readonly [number,number]>> = {
  boss_aobing:[0,.138], boss_lijing:[.125,0], enemy_fox_spirit:[.143,0], enemy_sky_guard:[.133,.14],
  laojun:[.156,0], laojun_awakened:[0,.128],
  nuwa:[.133,0], nuwa_awakened:[0,.121], sha_wujing:[0,.054], shen_gongbao:[.168,0],
  shen_gongbao_awakened:[0,.117], tang_sanzang:[.15,0], tieshan:[.144,0], wen_zhong:[.146,0],
  wen_zhong_awakened:[.131,.132], yuanshi:[.153,0], yuanshi_awakened:[.133,.118], yunxiao:[.133,0],
};

export interface CardRenderItem {
  id: string;
  artId: string;
  atlasSource?: 'deity' | 'treasure';
  cardMode?: number;      // 0=Deity, 1=Postnatal, 2=Innate, 3=Supreme, 4=Chaos Treasure
  isMerit?: boolean;      // Independent 功德 seal corner (#FCEBA6)
  anchorGlow?: number;    // 0..1 golden Array Anchor frame flow
  x: number;
  y: number;
  w: number;
  h: number;
  rarity: number;
  tiltX: number;
  tiltY: number;
  flip: number;
  roll: number;
  lift: number;
  hover: number;
  foilLight?: number;
  seed: number;
  hitFlash: number;
  activeGlow: number;
  telegraph: number;
  dim: number;
  dissolve: number;
  frameColor: [number, number, number];
  elemColor: [number, number, number];
  element?: ElementType;
  /** Ascended deity foil. Colour and bloom are independent of the base rarity. */
  finish?: import('../data/apotheosis').DeityFinish;
  /** Draw the authored 6:7 figure over a separate backdrop, without a card or shadow. */
  figureOnly?: boolean;
  disableLighting?: boolean;
  alpha?: number;
  dangerGlow?: number;
  /** Growth reveal from 0 to 1. Both endpoints leave the original card intact. */
  engraving?: number;
  /** Stable reflected lane colour, even while a combatant crosses the board. */
  battleTeam?: 'player' | 'enemy';
  /** Signed pose is sampled at the same instant as windup, strike and recoil. */
  effort?: number;
}

export interface PackRenderItem {
  tierKey: `${'pack' | 'vault'}_${'bronze' | 'epic' | 'primordial'}`;
  tierNum: number;
  x: number;
  y: number;
  w: number;
  h: number;
  tiltX: number;
  tiltY: number;
  roll: number;
  lift: number;
  rip: number;
  dissolve: number;
  glowCol: [number, number, number];
}

export interface FxClipInstance {
  clipId: string;
  frameIndex: number;
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
  tint: [number, number, number, number];
  additive: boolean;
}

export interface PropDrawItem {
  propId: string;
  mount?: 'prop_jingu_heaven'|'prop_ember_saber'|'prop_cloud_halberd';
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
  tint: [number, number, number, number];
  flash?: number;
  additive?: boolean;
  flipX?: boolean;
}

export interface ShockwaveItem {
  x: number;
  y: number;
  t: number;
  strength: number;
}

export interface PerfSnapshot {
  /** App-owned RGBA8 textures, including generated mips and the scene FBO.
   * Excludes browser composites, renderbuffers and any driver overhead. */
  textureMiB: number;
  peakTextureMiB: number;
  uploads: number;
  /** Visible rAF intervals in this rolling window. Excludes resume intervals. */
  sampleCount: number;
  windowLimit: number;
  fps: number;
  avgMs: number;
  p95Ms: number;
  p99Ms: number;
  longFrames33: number;
  longFrames50: number;
  qualityTier: 'high' | 'medium' | 'low';
  renderer: string;
  canvasW: number;
  canvasH: number;
  dpr: number;
  jsHeapMB: number | null;
}

const MAX_FX_INSTANCES = 2048;
const REALM: Record<SceneId | 'sanctum', number> = {
  sanctum: 0, east_sea: 1, flame_mountain: 2, heaven_gate: 3, sword_array: 4, primordial_chaos: 5,
};
// Reflected colour at the edge of a standing card, and ground projection length
// in card heights. Sources match the skylight, caldera, gate, moon and vortex.
const STAGE_LIGHT: Record<SceneId, readonly [number, number, number, number]> = {
  east_sea: [0.34, 1.00, 0.89, 0.28],
  flame_mountain: [1.00, 0.45, 0.12, 0.37],
  heaven_gate: [1.00, 0.85, 0.52, 0.32],
  sword_array: [1.00, 0.35, 0.48, 0.26],
  primordial_chaos: [0.68, 0.53, 1.00, 0.31],
};
// Upper (sky) and lower (ground) extinction behind occupied slots.
const STAGE_SHADE: Record<SceneId, readonly [number, number]> = {
  east_sea: [0.44, 0.16], flame_mountain: [0.48, 0.20], heaven_gate: [0.57, 0.25],
  sword_array: [0.32, 0.16], primordial_chaos: [0.37, 0.17],
};
const HANGING_SWORDS = [
  ['prop_sword_luxian', 166, 74], ['prop_sword_zhuxian', 302, 70],
  ['prop_sword_juexian', 466, 70], ['prop_sword_xianxian', 602, 74],
] as const;

interface BackdropUniforms extends BattleSkyUniforms {
  u_farTex: WebGLUniformLocation | null;
  u_midTex: WebGLUniformLocation | null;
  u_inkTex: WebGLUniformLocation | null;
  u_farRect: WebGLUniformLocation | null;
  u_midRect: WebGLUniformLocation | null;
  u_time: WebGLUniformLocation | null;
  u_exposure: WebGLUniformLocation | null;
  u_dynamic: WebGLUniformLocation | null;
  u_realm: WebGLUniformLocation | null;
  u_swordLights: WebGLUniformLocation | null;
}

interface SpriteUniforms {
  u_plate: WebGLUniformLocation | null;
  u_spline: WebGLUniformLocation | null;
  u_eyes: WebGLUniformLocation | null;
  u_lids: WebGLUniformLocation | null;
  u_tex: WebGLUniformLocation | null;
  u_res: WebGLUniformLocation | null;
  u_pos: WebGLUniformLocation | null;
  u_size: WebGLUniformLocation | null;
  u_rot: WebGLUniformLocation | null;
  u_uvRect: WebGLUniformLocation | null;
  u_tint: WebGLUniformLocation | null;
  u_flash: WebGLUniformLocation | null;
  u_weather: WebGLUniformLocation | null;
}

interface CardUniforms {
  u_pose: WebGLUniformLocation | null;
  u_atlasTex: WebGLUniformLocation | null;
  u_maskTex: WebGLUniformLocation | null;
  u_backTex: WebGLUniformLocation | null;
  u_backMaskTex: WebGLUniformLocation | null;
  u_res: WebGLUniformLocation | null;
  u_time: WebGLUniformLocation | null;
  u_reducedMotion: WebGLUniformLocation | null;
  u_pos: WebGLUniformLocation | null;
  u_size: WebGLUniformLocation | null;
  u_tilt: WebGLUniformLocation | null;
  u_flip: WebGLUniformLocation | null;
  u_roll: WebGLUniformLocation | null;
  u_lift: WebGLUniformLocation | null;
  u_uvRect: WebGLUniformLocation | null;
  u_rarity: WebGLUniformLocation | null;
  u_cardMode: WebGLUniformLocation | null;
  u_merit: WebGLUniformLocation | null;
  u_anchorGlow: WebGLUniformLocation | null;
  u_hover: WebGLUniformLocation | null;
  u_foilLight: WebGLUniformLocation | null;
  u_seed: WebGLUniformLocation | null;
  u_hitFlash: WebGLUniformLocation | null;
  u_activeGlow: WebGLUniformLocation | null;
  u_telegraph: WebGLUniformLocation | null;
  u_dim: WebGLUniformLocation | null;
  u_dissolve: WebGLUniformLocation | null;
  u_frameColor: WebGLUniformLocation | null;
  u_elemColor: WebGLUniformLocation | null;
  u_elementSeal: WebGLUniformLocation | null;
  u_noLight: WebGLUniformLocation | null;
  u_stageLight: WebGLUniformLocation | null;
  u_engraving: WebGLUniformLocation | null;
  u_finish: WebGLUniformLocation | null;
  u_figureOnly: WebGLUniformLocation | null;
  u_alpha: WebGLUniformLocation | null;
  u_danger: WebGLUniformLocation | null;
}

interface PackUniforms {
  u_res: WebGLUniformLocation | null;
  u_time: WebGLUniformLocation | null;
  u_packTex: WebGLUniformLocation | null;
  u_pos: WebGLUniformLocation | null;
  u_size: WebGLUniformLocation | null;
  u_tilt: WebGLUniformLocation | null;
  u_roll: WebGLUniformLocation | null;
  u_lift: WebGLUniformLocation | null;
  u_tier: WebGLUniformLocation | null;
  u_vault: WebGLUniformLocation | null;
  u_reducedMotion: WebGLUniformLocation | null;
  u_rip: WebGLUniformLocation | null;
  u_dissolve: WebGLUniformLocation | null;
  u_glowCol: WebGLUniformLocation | null;
}

interface FxBatchUniforms {
  u_res: WebGLUniformLocation | null;
  u_time: WebGLUniformLocation | null;
}

interface ReflectionUniforms extends FxBatchUniforms {
  u_portraits: WebGLUniformLocation | null;
  u_primePortraits: WebGLUniformLocation | null;
  u_artSize: WebGLUniformLocation | null;
  u_surface: WebGLUniformLocation | null;
  u_groundRect: WebGLUniformLocation | null;
  u_fbo: WebGLUniformLocation | null;
}

interface PostUniforms {
  u_sceneTex: WebGLUniformLocation | null;
  u_res: WebGLUniformLocation | null;
  u_waves: WebGLUniformLocation | null;
  u_radialOrigin: WebGLUniformLocation | null;
  u_radialStrength: WebGLUniformLocation | null;
  u_screenFlash: WebGLUniformLocation | null;
  u_flashCol: WebGLUniformLocation | null;
  u_reducedMotion: WebGLUniformLocation | null;
  u_noPost: WebGLUniformLocation | null;
}

export class GlEngine {
  public canvas: HTMLCanvasElement;
  public gl: WebGL2RenderingContext;
  public width = 1280;
  public height = 720;
  public dpr = 1;

  // Programs & Cached Uniform Locations
  private progBackdrop!: WebGLProgram;
  private progSprite!: WebGLProgram;
  private progCards: WebGLProgram[] = [];
  private progPack!: WebGLProgram;
  private progFxBatch!: WebGLProgram;
  private progSilk: WebGLProgram | null = null;
  private realmPlainProgs: Array<WebGLProgram | undefined> = [];
  private realmSkyProgs: Array<WebGLProgram | undefined> = [];
  private uRealmPlain: Array<BackdropUniforms | undefined> = [];
  private uRealmSky: Array<BackdropUniforms | undefined> = [];
  private fxBattleProgs: WebGLProgram[] = [];
  private uFxBattle: FxBatchUniforms[] = [];
  private battleShaders: BattleShadersMod | null = null;
  private battleProgramsReady = false;
  private progReflection!: WebGLProgram;
  private readonly swordLights = new Float32Array(16);
  private progPost!: WebGLProgram;
  private uBackdrop!: BackdropUniforms;
  private uSprite!: SpriteUniforms;
  private uCards: CardUniforms[] = [];
  private progCameo!: WebGLProgram;
  public readonly gallery=new PortraitGallery();
  private readonly pose=new Float32Array(POSE_FLOATS);
  private readonly atRest=new Float32Array(POSE_FLOATS);
  private uPack!: PackUniforms;
  private uFxBatch!: FxBatchUniforms;
  private uReflection!: ReflectionUniforms;
  private groundRect = new Float32Array(4);
  private uPost!: PostUniforms;
  private waveVecs = new Float32Array(16);
  // Combat VFX are authored in the same unprojected CSS-pixel space as the
  // actors. Only cards and their shadows already arrive in screen space.
  private worldScale = 1;
  private worldX = 0;
  private worldY = 0;
  private worldBatch = true;

  // Geometry
  private quadVao!: WebGLVertexArrayObject;
  private stripVao!: WebGLVertexArrayObject;
  private quadVbo!: WebGLBuffer;
  private fxVao!: WebGLVertexArrayObject;
  private fxInstPosBuf!: WebGLBuffer;
  private fxInstColBuf!: WebGLBuffer;
  private fxInstParBuf!: WebGLBuffer;
  private fxPosData = new Float32Array(MAX_FX_INSTANCES * 4);
  private fxColData = new Float32Array(MAX_FX_INSTANCES * 4);
  private fxParData = new Float32Array(MAX_FX_INSTANCES * 4);
  private fxCountMix = 0;
  private fxPosAdd = new Float32Array(MAX_FX_INSTANCES * 4);
  private fxColAdd = new Float32Array(MAX_FX_INSTANCES * 4);
  private fxParAdd = new Float32Array(MAX_FX_INSTANCES * 4);
  private fxCountAdd = 0;
  private readonly fxRunsMixBand = new Uint8Array(MAX_FX_INSTANCES);
  private readonly fxRunsMixStart = new Uint16Array(MAX_FX_INSTANCES);
  private readonly fxRunsMixCount = new Uint16Array(MAX_FX_INSTANCES);
  private fxRunMixLen = 0;
  private readonly fxRunsAddBand = new Uint8Array(MAX_FX_INSTANCES);
  private readonly fxRunsAddStart = new Uint16Array(MAX_FX_INSTANCES);
  private readonly fxRunsAddCount = new Uint16Array(MAX_FX_INSTANCES);
  private fxRunAddLen = 0;
  private readonly scratchUv = new Float32Array(4);
  private readonly scratchTint = new Float32Array(4);
  private readonly scratchPlate = new Float32Array(4);
  private readonly scratchSpline = new Float32Array(4);
  private panelAssetsPromise: Promise<void> | null = null;

  // Offscreen FBO
  private sceneFbo: WebGLFramebuffer | null = null;
  private sceneTex: WebGLTexture | null = null;
  private fboW = 0;
  private fboH = 0;
  private fboFilterLinear = true;

  // Textures & Atlases
  private textures = new Map<string, WebGLTexture>();
  private readonly sources = new Map<string,HTMLImageElement|ImageBitmap>();
  private readonly recent = new Map<string,number>();
  private readonly sceneTextures = new Map<string,number>();
  private activeSceneKey: string | null = null;
  private readonly tile = document.createElement('canvas');
  private artworkBytes = 0;
  private residentBytes = 0;
  private highWater = 0;
  private uploads = 0;
  public battleAssetsLoaded = false;
  private battleAssetsPromise: Promise<void> | null = null;
  private promoteBattle?: () => void;
  public cardFrames: Record<string, AtlasFrame> = {};
  public cardAtlasW = 590;
  public cardAtlasH = 572;
  public treasureFrames: Record<string, AtlasFrame> = {};
  public treasureAtlasW = 400;
  public treasureAtlasH = 240;
  public propFrames: Record<string, AtlasFrame> = {};
  public propAtlasW = 0;
  public propAtlasH = 0;
  public fxClips: Record<string, AtlasFrame[]> = {};
  private ready = false;
  private contextLost = false;
  private restoringBattle = false;
  private generation = 0;
  private gpuRenderer = 'Unknown WebGL2';

  // PerfGuard & Telemetry
  private frameTimes: number[] = [];
  private readonly recentFrames = new Float64Array(600);
  private frameCount = 0;
  private skipInterval = false;
  private readonly initialTier: 'high' | 'medium';
  public qualityTier: 'high' | 'medium' | 'low' = 'high';
  private settings: SettingsData;

  constructor(canvas: HTMLCanvasElement, settings: SettingsData,
    onRecovery?: (state:'lost'|'ready'|'failed', error?:unknown)=>void) {
    this.canvas = canvas;
    this.settings = { ...settings };
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    if (!gl) {
      throw new Error('WebGL2 unavailable in this browser.');
    }
    this.gl = gl;

    // Graceful WebGL2 context loss & automatic restoration guard
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.contextLost = true;
      this.ready = false;
      onRecovery?.('lost');
    });
    // Browsers pause or throttle rAF while hidden. The first callback after
    // resuming also spans hidden time and would otherwise count as a hitch.
    document.addEventListener('visibilitychange', () => { this.skipInterval = true; });
    canvas.addEventListener('webglcontextrestored', () => {
      this.contextLost = false;
      this.generation++;
      this.skipInterval = true;
      // A restored context has the same dimensions but no surviving objects.
      // Reset these handles before ensureFbo's same-size fast path.
      this.sceneTex = null;
      this.sceneFbo = null;
      this.textures.clear();
      this.recent.clear();
      this.sceneTextures.clear();
      this.activeSceneKey = null;
      this.restoringBattle ||= this.battleAssetsLoaded;
      this.battleAssetsLoaded = false;
      this.battleAssetsPromise = null;
      this.panelAssetsPromise = null;
      this.battleProgramsReady = false;
      this.progSilk = null;
      this.progCards = [];
      this.uCards = [];
      this.realmPlainProgs = [];
      this.realmSkyProgs = [];
      this.uRealmPlain = [];
      this.uRealmSky = [];
      this.fxBattleProgs = [];
      this.uFxBattle = [];
      for (const source of this.sources.values()) {
        if ('close' in source) source.close();
      }
      this.sources.clear();
      this.artworkBytes=this.residentBytes=0;
      void (async () => {
        this.initGeometry();
        this.resize();
        await this.loadAllAssets();
        await this.loadPanelAssets();
        // Keep the clock paused until all previously available battle
        // layers and effects are resident again, including the new programs.
        if (this.restoringBattle) {
          await this.loadBattleAssets();
          this.restoringBattle = false;
        } else void this.loadBattleAssets().catch(() => {});
        this.skipInterval = true;
        if (this.isReady()) onRecovery?.('ready');
      })().catch(error => onRecovery?.('failed', error));
    });

    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      this.gpuRenderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || 'WebGL2');
    } else {
      this.gpuRenderer = String(gl.getParameter(gl.RENDERER) || 'WebGL2');
    }

    this.initialTier = /swiftshader|llvmpipe|software/i.test(this.gpuRenderer) ? 'medium' : 'high';
    this.qualityTier = settings.quality === 'auto' ? this.initialTier : settings.quality;

    this.initGeometry();
    this.resize();
  }

  public applySettings(settings: SettingsData): void {
    if (settings.quality !== this.settings.quality) {
      this.qualityTier = settings.quality === 'auto' ? this.initialTier : settings.quality;
      this.frameTimes.length = 0;
    }
    this.settings = { ...settings };
    this.resize();
  }

  private compileShader(type: number, src: string): WebGLShader {
    const gl = this.gl;
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return sh;
  }

  private submit(vsSrc: string, fsSrc: string): WebGLProgram {
    const gl = this.gl;
    const vs = this.compileShader(gl.VERTEX_SHADER, vsSrc);
    const fs = this.compileShader(gl.FRAGMENT_SHADER, fsSrc);
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return prog;
  }

  private checked(program: WebGLProgram): WebGLProgram {
    const gl=this.gl;
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const details=(gl.getAttachedShaders(program) ?? []).map(s=>gl.getShaderInfoLog(s)).filter(Boolean);
      const reason=[gl.getProgramInfoLog(program),...details].join('\n');
      gl.deleteProgram(program);
      throw new Error(`GLSL build failed: ${reason}`);
    }
    return program;
  }

  public linkProgram(vsSrc: string, fsSrc: string): WebGLProgram {
    return this.checked(this.submit(vsSrc, fsSrc));
  }

  public getSilkProgram(): WebGLProgram | null {
    return this.progSilk;
  }

  private async compilePrograms(pairs: [string,string][]) {
    const gl = this.gl;
    const parallel = gl.getExtension('KHR_parallel_shader_compile');
    const programs = pairs.map(([vs,fs]) => this.submit(vs,fs));
    if (!parallel) return programs;
    gl.flush();
    // Avoid blocking on LINK_STATUS under load. Retain a fallback for
    // implementations that never report completion.
    const until = performance.now() + 30000;
    while (!gl.isContextLost() && performance.now() < until &&
      programs.some(p => !gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR))) {
      await new Promise<void>(resolve => setTimeout(resolve, 15));
    }
    return programs;
  }

  private readCardUniforms(prog: WebGLProgram): CardUniforms {
    const gl = this.gl;
    return {
      u_pose: gl.getUniformLocation(prog, 'u_pose[0]'),
      u_atlasTex: gl.getUniformLocation(prog, 'u_atlasTex'),
      u_maskTex: gl.getUniformLocation(prog, 'u_maskTex'),
      u_backTex: gl.getUniformLocation(prog, 'u_backTex'),
      u_backMaskTex: gl.getUniformLocation(prog, 'u_backMaskTex'),
      u_res: gl.getUniformLocation(prog, 'u_res'),
      u_time: gl.getUniformLocation(prog, 'u_time'),
      u_reducedMotion: gl.getUniformLocation(prog, 'u_reducedMotion'),
      u_pos: gl.getUniformLocation(prog, 'u_pos'),
      u_size: gl.getUniformLocation(prog, 'u_size'),
      u_tilt: gl.getUniformLocation(prog, 'u_tilt'),
      u_flip: gl.getUniformLocation(prog, 'u_flip'),
      u_roll: gl.getUniformLocation(prog, 'u_roll'),
      u_lift: gl.getUniformLocation(prog, 'u_lift'),
      u_uvRect: gl.getUniformLocation(prog, 'u_uvRect'),
      u_rarity: gl.getUniformLocation(prog, 'u_rarity'),
      u_cardMode: gl.getUniformLocation(prog, 'u_cardMode'),
      u_merit: gl.getUniformLocation(prog, 'u_merit'),
      u_anchorGlow: gl.getUniformLocation(prog, 'u_anchorGlow'),
      u_hover: gl.getUniformLocation(prog, 'u_hover'),
      u_foilLight: gl.getUniformLocation(prog, 'u_foilLight'),
      u_seed: gl.getUniformLocation(prog, 'u_seed'),
      u_hitFlash: gl.getUniformLocation(prog, 'u_hitFlash'),
      u_activeGlow: gl.getUniformLocation(prog, 'u_activeGlow'),
      u_telegraph: gl.getUniformLocation(prog, 'u_telegraph'),
      u_dim: gl.getUniformLocation(prog, 'u_dim'),
      u_dissolve: gl.getUniformLocation(prog, 'u_dissolve'),
      u_frameColor: gl.getUniformLocation(prog, 'u_frameColor'),
      u_elemColor: gl.getUniformLocation(prog, 'u_elemColor'),
      u_elementSeal: gl.getUniformLocation(prog, 'u_elementSeal'),
      u_noLight: gl.getUniformLocation(prog, 'u_noLight'),
      u_stageLight: gl.getUniformLocation(prog, 'u_stageLight'),
      u_engraving: gl.getUniformLocation(prog, 'u_engraving'),
      u_finish: gl.getUniformLocation(prog, 'u_finish'),
      u_figureOnly: null,
      u_alpha: gl.getUniformLocation(prog, 'u_alpha'),
      u_danger: gl.getUniformLocation(prog, 'u_danger'),
    };
  }

  private async initPrograms(): Promise<void> {
    const gl = this.gl;
    // Submit every program before asking for status. Splitting the card shader
    // into four lean passes and including celestial silk lets ANGLE compile
    // everything in parallel without blocking boot on one 38 KB mega-shader.
    const programs = await this.compilePrograms([
      [FULLSCREEN_VS, BACKDROP_FS], [SPRITE_VS, SPRITE_FS],
      [CARD_VS, CARD_DEITY_FS], [CARD_VS, CARD_TREASURE_FS],
      [CARD_VS, CARD_BACK_FS], [CARD_VS, CARD_FIGURE_FS],
      [PACK_VS, PACK_FS], [FX_BATCH_VS, FX_BATCH_FS],
      [FX_BATCH_VS, CARD_REFLECTION_FS], [FULLSCREEN_VS, POST_PROCESS_FS],
      [FULLSCREEN_VS, CAMEO_FS], [SILK_VS, SILK_FS],
    ]);
    if (gl.isContextLost()) return;
    const checked = programs.map(p => this.checked(p));
    this.progBackdrop = checked[0];
    this.progSprite = checked[1];
    this.progCards = [checked[2], checked[3], checked[4], checked[5]];
    this.progPack = checked[6];
    this.progFxBatch = checked[7];
    this.progReflection = checked[8];
    this.progPost = checked[9];
    this.progCameo = checked[10];
    this.progSilk = checked[11];

    this.uBackdrop = this.readBackdropUniforms(this.progBackdrop);

    this.uSprite = {
      u_tex: gl.getUniformLocation(this.progSprite, 'u_tex'),
      u_res: gl.getUniformLocation(this.progSprite, 'u_res'),
      u_pos: gl.getUniformLocation(this.progSprite, 'u_pos'),
      u_size: gl.getUniformLocation(this.progSprite, 'u_size'),
      u_rot: gl.getUniformLocation(this.progSprite, 'u_rot'),
      u_uvRect: gl.getUniformLocation(this.progSprite, 'u_uvRect'),
      u_tint: gl.getUniformLocation(this.progSprite, 'u_tint'),
      u_flash: gl.getUniformLocation(this.progSprite, 'u_flash'),
      u_weather: gl.getUniformLocation(this.progSprite, 'u_weather'),
      u_plate: gl.getUniformLocation(this.progSprite, 'u_plate'),
      u_spline: gl.getUniformLocation(this.progSprite, 'u_spline'),
      u_eyes: gl.getUniformLocation(this.progSprite, 'u_eyes[0]'),
      u_lids: gl.getUniformLocation(this.progSprite, 'u_lids'),
    };

    this.gallery.bind(gl, this.progCameo);
    this.uCards = this.progCards.map(p => this.readCardUniforms(p));

    this.uPack = {
      u_res: gl.getUniformLocation(this.progPack, 'u_res'),
      u_time: gl.getUniformLocation(this.progPack, 'u_time'),
      u_packTex: gl.getUniformLocation(this.progPack, 'u_packTex'),
      u_pos: gl.getUniformLocation(this.progPack, 'u_pos'),
      u_size: gl.getUniformLocation(this.progPack, 'u_size'),
      u_tilt: gl.getUniformLocation(this.progPack, 'u_tilt'),
      u_roll: gl.getUniformLocation(this.progPack, 'u_roll'),
      u_lift: gl.getUniformLocation(this.progPack, 'u_lift'),
      u_tier: gl.getUniformLocation(this.progPack, 'u_tier'),
      u_vault: gl.getUniformLocation(this.progPack, 'u_vault'),
      u_reducedMotion: gl.getUniformLocation(this.progPack, 'u_reducedMotion'),
      u_rip: gl.getUniformLocation(this.progPack, 'u_rip'),
      u_dissolve: gl.getUniformLocation(this.progPack, 'u_dissolve'),
      u_glowCol: gl.getUniformLocation(this.progPack, 'u_glowCol'),
    };

    this.uFxBatch = this.readFxBatchUniforms(this.progFxBatch);
    this.uReflection = {
      u_res: gl.getUniformLocation(this.progReflection, 'u_res'),
      u_time: gl.getUniformLocation(this.progReflection, 'u_time'),
      u_portraits: gl.getUniformLocation(this.progReflection, 'u_portraits'),
      u_primePortraits: gl.getUniformLocation(this.progReflection, 'u_primePortraits'),
      u_artSize: gl.getUniformLocation(this.progReflection, 'u_artSize'),
      u_surface: gl.getUniformLocation(this.progReflection, 'u_surface'),
      u_groundRect: gl.getUniformLocation(this.progReflection, 'u_groundRect'),
      u_fbo: gl.getUniformLocation(this.progReflection, 'u_fbo'),
    };

    this.uPost = {
      u_sceneTex: gl.getUniformLocation(this.progPost, 'u_sceneTex'),
      u_res: gl.getUniformLocation(this.progPost, 'u_res'),
      u_waves: gl.getUniformLocation(this.progPost, 'u_waves') ?? gl.getUniformLocation(this.progPost, 'u_waves[0]'),
      u_radialOrigin: gl.getUniformLocation(this.progPost, 'u_radialOrigin'),
      u_radialStrength: gl.getUniformLocation(this.progPost, 'u_radialStrength'),
      u_screenFlash: gl.getUniformLocation(this.progPost, 'u_screenFlash'),
      u_flashCol: gl.getUniformLocation(this.progPost, 'u_flashCol'),
      u_reducedMotion: gl.getUniformLocation(this.progPost, 'u_reducedMotion'),
      u_noPost: gl.getUniformLocation(this.progPost, 'u_noPost'),
    };
  }

  private readBackdropUniforms(prog: WebGLProgram): BackdropUniforms {
    const gl = this.gl;
    return {
      u_farTex: gl.getUniformLocation(prog, 'u_farTex'),
      u_midTex: gl.getUniformLocation(prog, 'u_midTex'),
      u_inkTex: gl.getUniformLocation(prog, 'u_inkTex'),
      u_farRect: gl.getUniformLocation(prog, 'u_farRect'),
      u_midRect: gl.getUniformLocation(prog, 'u_midRect'),
      u_time: gl.getUniformLocation(prog, 'u_time'),
      u_exposure: gl.getUniformLocation(prog, 'u_exposure'),
      u_dynamic: gl.getUniformLocation(prog, 'u_dynamic'),
      u_realm: gl.getUniformLocation(prog, 'u_realm'),
      u_swordLights: gl.getUniformLocation(prog, 'u_swordLights[0]'),
      u_battleTone: gl.getUniformLocation(prog, 'u_battleTone'),
      u_battleCue: gl.getUniformLocation(prog, 'u_battleCue'),
      u_battleStrike: gl.getUniformLocation(prog, 'u_battleStrike'),
      u_reflection: gl.getUniformLocation(prog, 'u_reflection'),
      u_battleSigil: gl.getUniformLocation(prog, 'u_battleSigil'),
    };
  }

  private readFxBatchUniforms(prog: WebGLProgram): FxBatchUniforms {
    const gl = this.gl;
    return {
      u_res: gl.getUniformLocation(prog, 'u_res'),
      u_time: gl.getUniformLocation(prog, 'u_time'),
    };
  }

  private async upgradeBattlePrograms(mod: BattleShadersMod): Promise<void> {
    if (this.battleProgramsReady || this.contextLost) return;
    const gl = this.gl;
    const pairs: [string, string][] = [];
    for (const r of mod.BATTLE_REALM_IDS) pairs.push([FULLSCREEN_VS, mod.REALM_PLAIN_FS[r]]);
    for (const r of mod.BATTLE_REALM_IDS) pairs.push([FULLSCREEN_VS, mod.REALM_SKY_FS[r]]);
    for (const fs of mod.FX_STROKE_BANDS) pairs.push([FX_BATCH_VS, fs]);
    const programs = await this.compilePrograms(pairs);
    if (gl.isContextLost()) return;
    const checked = programs.map(p => this.checked(p));
    let idx = 0;
    for (const r of mod.BATTLE_REALM_IDS) {
      const p = checked[idx++];
      this.realmPlainProgs[r] = p;
      this.uRealmPlain[r] = this.readBackdropUniforms(p);
    }
    for (const r of mod.BATTLE_REALM_IDS) {
      const p = checked[idx++];
      this.realmSkyProgs[r] = p;
      this.uRealmSky[r] = this.readBackdropUniforms(p);
    }
    this.fxBattleProgs = checked.slice(idx);
    this.uFxBattle = this.fxBattleProgs.map(p => this.readFxBatchUniforms(p));
    this.battleProgramsReady = true;
    if (this.ready && !this.contextLost && this.sceneFbo) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.sceneFbo);
      gl.viewport(0, 0, this.fboW, this.fboH);
      this.beginFxBatch();
      for (const m of [9, 20, 31, 40, 51, 62]) {
        this.pushFxQuad(-999, -999, 16, 16, [1, 1, 1, 0.01], 0, m, 0, 1, false);
      }
      this.flushFxBatch(0, false);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
  }

  private initGeometry(): void {
    const gl = this.gl;
    const quad = new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5]);

    this.quadVao = gl.createVertexArray()!;
    gl.bindVertexArray(this.quadVao);
    this.quadVbo = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVbo);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    // The strip's first coordinate is distance along a moving centreline,
    // the second is its bank. No per-frame path uploads or canvas paint.
    const strip=new Float32Array(4*25);
    for(let i=0;i<=24;i++){
      strip.set([i/24-.5,-.5,i/24-.5,.5],i*4);
    }
    this.stripVao=gl.createVertexArray()!;
    gl.bindVertexArray(this.stripVao);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,strip,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);

    this.fxVao = gl.createVertexArray()!;
    gl.bindVertexArray(this.fxVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVbo);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    this.fxInstPosBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.fxInstPosBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.fxPosData.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(1, 1);

    this.fxInstColBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.fxInstColBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.fxColData.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(2, 1);

    this.fxInstParBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.fxInstParBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.fxParData.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(3, 1);

    gl.bindVertexArray(null);
  }

  public resize(): void {
    const rawDpr = window.devicePixelRatio || 1;
    if (this.qualityTier === 'high') {
      this.dpr = Math.min(rawDpr, 2.0);
    } else if (this.qualityTier === 'medium') {
      this.dpr = rawDpr <= 1.5 ? rawDpr : 1.0;
    } else {
      this.dpr = 1.0;
    }
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(280, Math.round(rect.width || window.innerWidth));
    this.height = Math.max(240, Math.round(rect.height || window.innerHeight));
    const bw = Math.round(this.width * this.dpr);
    const bh = Math.round(this.height * this.dpr);
    if (this.canvas.width !== bw || this.canvas.height !== bh) {
      this.canvas.width = bw;
      this.canvas.height = bh;
    }
    this.ensureFbo(bw, bh);
  }

  private ensureFbo(w: number, h: number): void {
    if (this.fboW === w && this.fboH === h && this.sceneFbo && this.sceneTex) return;
    const gl = this.gl;
    if (this.sceneTex) gl.deleteTexture(this.sceneTex);
    if (this.sceneFbo) gl.deleteFramebuffer(this.sceneFbo);

    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.fboFilterLinear = false;

    const fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    this.sceneTex = tex;
    this.sceneFbo = fbo;
    this.fboW = w;
    this.fboH = h;
    this.highWater=Math.max(this.highWater,this.artworkBytes+w*h*4);
  }

  private async loadTexture(key: string, url: string): Promise<void> {
    // ImageBitmap from an HTMLImageElement may synchronously decode a whole
    // sheet on the UI thread. Blob input lets the browser schedule its decoder.
    const generation = this.generation;
    const weapon=this.battleShaders?.armourySheets.some(sheet=>sheet===key) ?? false;
    const plate = key in battleSheets;
    const material = plate && battleSheets[key as BattleSheet][2];
    const cropped = material===3 || material===2 || material===1;
    if ((plate || weapon) && typeof createImageBitmap === 'function') {
      const blob = await (await fetchAsset(url)).blob();
      const bitmap = await createImageBitmap(blob,{premultiplyAlpha:'premultiply'}).catch(()=>null);
      if (bitmap) {
        if (generation!==this.generation) { bitmap.close(); return; }
        if (weapon) {
          const ratio=this.initialTier==='high'?.745:.61;
          const scaled=await createImageBitmap(bitmap,{
            resizeWidth:Math.round(bitmap.width*ratio),resizeHeight:Math.round(bitmap.height*ratio),
            resizeQuality:'high',premultiplyAlpha:'premultiply',
          }).catch(()=>null);
          try {
            if (generation===this.generation)
              this.upload(key,key,scaled ?? this.raster(bitmap,0,0,bitmap.width,bitmap.height,ratio),false);
          } finally { scaled?.close(); bitmap.close(); }
        }
        else if (cropped) this.sources.set(key,bitmap);
        else {
          try { this.upload(key,key,bitmap,false); }
          finally { bitmap.close(); }
        }
        return;
      }
    }
    const img = new Image();
    img.decoding = 'async';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error(`Failed to load texture ${url}`));
      img.src = assetUrl(url);
    });
    if (generation!==this.generation) return;
    // Keep the browser's decoded sources, not a permanent GPU copy of
    // every scene and every large actor. Only a 768x512 slice is used by
    // any given sky. All crop coordinates remain in native source pixels.
    if(cropped){
      await img.decode();
      if (generation===this.generation) this.sources.set(key,img);
      return;
    }
    const panel = ['skyarchive','caskets','ascension','invocations'].includes(key);
    if(panel || (key.startsWith('scene_') && key!=='scene_life') || key==='portal' || key==='votives'){
      if (panel) await img.decode();
      if (generation===this.generation) this.sources.set(key,img);
      return;
    }
    // onload only guarantees encoded bytes. Let the decoder work in parallel
    // instead of forcing a synchronous PNG decode inside texImage2D/drawImage.
    await img.decode();
    if(generation!==this.generation)return;
    if(weapon){
      // Portrait cuts still use full resolution. A pole in battle normally
      // spans 200-550 CSS px. Keep enough texels for the large finishing blow.
      const ratio=this.initialTier==='high'?.745:.61;
      this.upload(key,key,this.raster(img,0,0,img.width,img.height,ratio),false);
    }else this.upload(key,key,img,false);
  }

  private raster(img:HTMLImageElement|ImageBitmap,x:number,y:number,w:number,h:number,ratio=1) {
    const tile=this.tile;
    tile.width=Math.round(w*ratio);
    tile.height=Math.round(h*ratio);
    const ctx=tile.getContext('2d',{willReadFrequently:true})!;
    ctx.imageSmoothingEnabled=ratio!==1;
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(img,x,y,w,h,0,0,tile.width,tile.height);
    return tile;
  }

  private resident(key:string, index=-1) {
    const name=index<0?key:key+'/'+index;
    const tex=this.textures.get(name);
    if(tex){
      const bytes=this.recent.get(name);
      if(bytes){
        this.recent.delete(name);
        this.recent.set(name,bytes);
      }
      return tex;
    }
    const img=this.sources.get(key);
    if(!img)return;
    if(index<0)return this.upload(key,name,img,true);
    const [cols,rows]=battleSheets[key as BattleSheet];
    const arm=(key==='strikes'||key==='assault')&&index>=12;
    const w=img.width/(arm?8:cols),h=img.height/(arm?8:rows);
    const col=arm?(index-12)%6:index%cols, row=arm?6+Math.floor((index-12)/6):Math.floor(index/cols);
    const sx=col*w, sy=row*h;
    if (Number.isInteger(sx) && Number.isInteger(sy) && Number.isInteger(w) && Number.isInteger(h)) {
      return this.upload(key,name,img,true,[sx,sy,w,h]);
    }
    return this.upload(key,name,this.raster(img,sx,sy,w,h),true);
  }

  private evictSceneTextures(): void {
    const gl = this.gl;
    for (const [old, size] of this.sceneTextures) {
      const tex = this.textures.get(old);
      if (tex) gl.deleteTexture(tex);
      this.textures.delete(old);
      this.artworkBytes -= size;
    }
    this.sceneTextures.clear();
    this.activeSceneKey = null;
  }

  /** P0-4: Drop inactive Title/Vault/Sanctum GPU textures when entering battle
   * so battle-cast oaths and incarnations never thrash the recent LRU pool. */
  public evictPanelsForBattle(): void {
    const gl = this.gl;
    const panels = ['portal', 'votives', 'skyarchive', 'caskets', 'invocations', 'ascension'];
    for (const name of panels) {
      const size = this.recent.get(name);
      if (size === undefined) continue;
      const tex = this.textures.get(name);
      if (tex) gl.deleteTexture(tex);
      this.textures.delete(name);
      this.recent.delete(name);
      this.residentBytes -= size;
      this.artworkBytes -= size;
    }
    if (this.activeSceneKey === 'scene_sanctum') {
      this.evictSceneTextures();
    }
  }

  /** P0-4: Staggered idle pre-upload of a battle sheet cell during player planning. */
  public warmBattleCell(sheet: BattleSheet, cell: number): boolean {
    if (!this.ready || this.contextLost) return false;
    const name = sheet + '/' + cell;
    if (this.textures.has(name) || !this.sources.has(sheet)) return false;
    this.resident(sheet, cell);
    return true;
  }

  /** P0-4: Staggered idle pre-upload of an oath cut-in study during player planning. */
  public warmOath(id: string, img: HTMLImageElement | ImageBitmap): boolean {
    if (!this.ready || this.contextLost || !img.width) return false;
    const key = 'oath/' + id;
    if (this.textures.has(key)) return false;
    this.upload(key, key, img, true);
    return true;
  }

  private upload(
    key:string,
    name:string,
    img:HTMLImageElement|HTMLCanvasElement|ImageBitmap,
    evictable:boolean,
    subrect?:readonly [number,number,number,number],
  ){
    const gl = this.gl;
    const plate=key in battleSheets;
    const weapon=key.startsWith('oath/')||(this.battleShaders?.armourySheets.some(sheet=>sheet===key) ?? false);
    const mip = weapon || (plate && battleSheets[key as BattleSheet][2]<=2) || key==='brocade';
    const texW = subrect ? subrect[2] : img.width;
    const texH = subrect ? subrect[3] : img.height;
    let bytes=0;
    for(let w=texW,h=texH;;w=Math.max(1,w>>1),h=Math.max(1,h>>1)){
      bytes+=w*h*4;
      if(!mip || w===1 && h===1)break;
    }
    const isSceneLayer = evictable && key.startsWith('scene_') && key !== 'scene_life';
    if (isSceneLayer) {
      const prefix = key.replace(/_(far|mid|fg|ink)$/, '');
      if (this.activeSceneKey && this.activeSceneKey !== prefix) {
        this.evictSceneTextures();
      }
      this.activeSceneKey = prefix;
      this.sceneTextures.set(name, bytes);
    } else if(evictable){
      const limit=(this.initialTier==='high'?34:26)*1048576;
      for(const [old,size] of this.recent){
        if(this.residentBytes+bytes<=limit)break;
        gl.deleteTexture(this.textures.get(old)!);
        this.textures.delete(old);
        this.recent.delete(old);
        this.residentBytes-=size;
        this.artworkBytes-=size;
      }
      this.recent.set(name,bytes);
      this.residentBytes+=bytes;
    }
    this.spriteTexture = null;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    if (plate || weapon) gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1);
    if (subrect) {
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, img.width);
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, subrect[0]);
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS, subrect[1]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, texW, texH, 0, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    }
    if (plate || weapon) gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0);
    // The deity shader decides the reconstruction footprint. Magnified
    // colour uses texelFetch. All relief masks remain nearest at any size.
    const filter = key === 'cards_atlas' || key === 'cards_prime_atlas' || key === 'aureoles' || key === 'ascension' || key === 'portal' || key === 'caskets' || key === 'invocations' || key === 'skyarchive' || key === 'votives' ? gl.LINEAR : gl.NEAREST;
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : plate ? gl.LINEAR : filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, plate || weapon ? gl.LINEAR : filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.textures.set(name,tex);
    this.uploads++;
    this.artworkBytes+=bytes;
    this.highWater=Math.max(this.highWater,this.artworkBytes+this.fboW*this.fboH*4);
    return tex;
  }

  public async loadAllAssets(indexed?: () => void): Promise<void> {
    await Promise.all([this.initPrograms(), this.loadAtlases(indexed)]);
    if (this.contextLost) return;
    this.ready = true;
    try {
      this.warmUpShaders();
    } catch (error) {
      this.ready = false;
      throw error;
    }
  }

  private async loadAtlases(indexed?: () => void): Promise<void> {
    const [cardsMeta, primeMeta, fxMeta, treasuresMeta, propsMeta] = await Promise.all([
      fetchAsset('./assets/cards_atlas.json').then((r) => r.json()),
      fetchAsset('./assets/cards_prime_atlas.json').then((r) => r.json()),
      fetchAsset('./assets/fx_atlas.json').then((r) => r.json()),
      fetchAsset('./assets/treasures_atlas.json').then((r) => r.json()),
      fetchAsset('./assets/props_atlas.json').then((r) => r.json()),
    ]);
    for (const [name, meta] of Object.entries({ cards: cardsMeta, cards_prime: primeMeta, fx: fxMeta, treasures: treasuresMeta, props: propsMeta })) {
      const index = name === 'fx' ? meta?.clips : meta?.frames;
      if (!index || !Object.keys(index).length || !(meta.width > 0 && meta.height > 0)
          || (name === 'cards' && !(index.sun_wukong?.w > 0 && index.sun_wukong.h > 0))) {
        throw new Error(`Invalid atlas ./assets/${name}_atlas.json`);
      }
    }
    this.cardFrames = { ...cardsMeta.frames, ...primeMeta.frames };
    this.cardAtlasW = cardsMeta.width;
    this.cardAtlasH = cardsMeta.height;
    this.fxClips = fxMeta.clips;
    this.treasureFrames = treasuresMeta.frames;
    this.treasureAtlasW = treasuresMeta.width;
    this.treasureAtlasH = treasuresMeta.height;
    this.propFrames = propsMeta.frames;
    this.propAtlasW = propsMeta.width;
    this.propAtlasH = propsMeta.height;

    const texJobs: Promise<void>[] = [
      this.loadTexture('scene_life', './assets/scenes/life.png'),
      this.loadTexture('cards_atlas', './assets/cards_atlas.png'),
      this.loadTexture('cards_prime_atlas', './assets/cards_prime_atlas.png'),
      this.loadTexture('cards_prime_mask_atlas', './assets/cards_prime_mask_atlas.png'),
      this.loadTexture('aureoles', './assets/ui/aureoles.png'),
      this.loadTexture('portal', './assets/ui/portal.png'),
      this.loadTexture('votives', './assets/ui/votives.png'),
      this.loadTexture('cards_mask_atlas', './assets/cards_mask_atlas.png'),
      this.loadTexture('fx_atlas', './assets/fx_atlas.png'),
      this.loadTexture('card_back', './assets/card_back.png'),
      this.loadTexture('card_back_mask', './assets/card_back_mask.png'),
      this.loadTexture('treasures_atlas', './assets/treasures_atlas.png'),
      this.loadTexture('treasures_mask_atlas', './assets/treasures_mask_atlas.png'),
      this.loadTexture('props_atlas', './assets/props_atlas.png'),
    ];
    for (const layer of ['far', 'mid', 'fg', 'ink']) {
      texJobs.push(this.loadTexture(`scene_sanctum_${layer}`, `./assets/scenes/sanctum_${layer}.png`));
    }
    indexed?.();
    await Promise.all(texJobs);
  }

  public get battleAssetsReady(): Promise<void> {
    return this.loadBattleAssets();
  }

  /** Preload non-battle UI panels (vault / ascension) without blocking battle launch. */
  public loadPanelAssets(): Promise<void> {
    if (this.panelAssetsPromise) return this.panelAssetsPromise;
    const generation=this.generation;
    const jobs: Promise<void>[] = [];
    for (const key of ['ascension', 'skyarchive', 'caskets', 'invocations']) {
      if (!this.sources.has(key) && !this.textures.has(key)) {
        jobs.push(this.loadTexture(key, `./assets/ui/${key}.png`));
      }
    }
    this.panelAssetsPromise = Promise.all(jobs).then(() => undefined).catch((err) => {
      if(generation===this.generation) this.panelAssetsPromise = null;
      throw err;
    });
    return this.panelAssetsPromise;
  }

  /** P1-4: Load battle-only WebP sheets, armoury sheets, and battle realms
   * after #opening closes so Title boot stays fast. */
  public loadBattleAssets(foreground=false): Promise<void> {
    if (this.battleAssetsLoaded) return Promise.resolve();
    if (this.battleAssetsPromise) {
      if (foreground) this.promoteBattle?.();
      return this.battleAssetsPromise;
    }
    const requested = new Promise<void>(resolve=>{this.promoteBattle=resolve;});
    if(foreground || this.restoringBattle) this.promoteBattle?.();
    const generation=this.generation;
    this.battleAssetsPromise = (async () => {
      const bs = this.battleShaders ??= await import('./battleShaders');
      if (this.generation!==generation) return;
      const progJob = this.upgradeBattlePrograms(bs);
      const realmJobs: Promise<void>[] = [];
      for (const realm of Object.keys(REALM)) {
        if (realm === 'sanctum') continue;
        for (const layer of ['far', 'mid', 'fg', 'ink']) {
          const key = `scene_${realm}_${layer}`;
          if (!this.sources.has(key) && !this.textures.has(key)) {
            realmJobs.push(this.loadTexture(key, `./assets/scenes/${realm}_${layer}.png`));
          }
        }
      }
      const queue: [string,string][] = [];
      for (const key of Object.keys(battleSheets)) {
        if (!this.sources.has(key) && !this.textures.has(key)) {
          queue.push([key, `./assets/ui/${key}.webp`]);
        }
      }
      for (const key of bs.armourySheets) {
        if (!this.sources.has(key) && !this.textures.has(key)) {
          queue.push([key, `./assets/ui/${key}.png`]);
        }
      }
      // Bound simultaneous decodes and spread atlas uploads over frames.
      const consume = async () => {
        while(queue.length && !this.contextLost && this.generation===generation){
          const [key,url] = queue.shift()!;
          await this.loadTexture(key,url);
          if (queue.length && !document.hidden && !this.restoringBattle)
            await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
        }
      };
      const compact=matchMedia('(pointer: coarse)').matches || this.initialTier==='medium';
      const battleJobs = Array.from({length:compact?1:2},consume);
      // Add at most two decoders when the player opens campaign. All workers
      // consume the same queue and must settle before retrying a failed load.
      const main = Promise.allSettled([progJob,...realmJobs,...battleJobs]);
      const boost = Promise.race([requested,main]).then(done=>
        Promise.allSettled(!done && queue.length ? [consume(),consume()] : []));
      const jobs = (await Promise.all([main,boost])).flat();
      if (generation===this.generation) this.promoteBattle=undefined;
      const failed = jobs.find(job => job.status === 'rejected');
      if (failed?.status === 'rejected') throw failed.reason;
      if (!this.contextLost && this.generation===generation) this.battleAssetsLoaded = true;
    })().catch((err) => {
      if (this.generation===generation) this.battleAssetsPromise = null;
      throw err;
    });
    return this.battleAssetsPromise;
  }

  public warmUpShaders(): void {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sceneFbo);
    gl.viewport(0, 0, this.fboW, this.fboH);
    this.drawSanctum(0, 0, 0);
    const firstArt = Object.keys(this.cardFrames)[0];
    if (firstArt) {
      const dummyCards: CardRenderItem[] = [0, 1, 2, 3, 4].map((mode, idx) => ({
        id: `_warm_${idx}`,
        artId: firstArt,
        cardMode: mode,
        isMerit: mode === 3,
        anchorGlow: mode === 0 ? 0.5 : 0,
        x: -500,
        y: -500,
        w: 64,
        h: 80,
        rarity: mode === 0 ? 4 : Math.min(3, mode - 1),
        tiltX: 0.2,
        tiltY: 0.1,
        flip: idx === 1 ? Math.PI : 0,
        roll: 0,
        lift: 0.2,
        hover: 1,
        seed: idx + 1,
        hitFlash: 0,
        activeGlow: 0.5,
        telegraph: 0,
        dim: 0,
        dissolve: idx === 1 ? 0.2 : 0,
        dangerGlow: 0.5,
        frameColor: [1, 0.8, 0.3],
        elemColor: [1, 0.5, 0.2],
      }));
      dummyCards.push({ ...dummyCards[0], id: '_warm_fig', figureOnly: true, finish: 'gilt' });
      this.drawCards(dummyCards, 0.1);
      this.drawCards([dummyCards[0]], 0.1, 'sanctum');
    }
    this.drawPacks(
      [
        {
          tierKey: 'pack_primordial',
          tierNum: 2,
          x: -500,
          y: -500,
          w: 64,
          h: 92,
          tiltX: 0.1,
          tiltY: 0.1,
          roll: 0,
          lift: 0,
          rip: 0.3,
          dissolve: 0.1,
          glowCol: [1, 0.5, 0.3],
        },
      ],
      0.1,
    );
    const firstClip = Object.keys(this.fxClips)[0];
    if (firstClip) {
      this.drawFxClips([{ clipId: firstClip, frameIndex: 0, x: -500, y: -500, w: 48, h: 48, rot: 0, tint: [1, 1, 1, 0.01], additive: true }]);
    }
    this.beginFxBatch();
    for (let m = 0; m <= 8; m++) {
      this.pushFxQuad(-999, -999, 16, 16, [1, 1, 1, 0.01], 0, m, 0, m === 3 ? 12 : 1, m % 2 === 0);
    }
    this.flushFxBatch(0, false);
    this.flushFxBatch(0, true);
    this.drawPostProcess([{ x: 100, y: 100, t: 0.3, strength: 0.01 }], [0.5, 0.5], 0.01, 0.0, [1, 1, 1]);
    this.drawPostProcess([], [0.5, 0.5], 0.0, 0.0, [1, 1, 1]);
    gl.finish();
  }

  public isReady(): boolean {
    return this.ready && !this.contextLost && !this.restoringBattle;
  }

  public drawCameos(time:number,dialog:boolean):void {
    if(this.ready && !this.settings.reducedMotion)
      this.gallery.draw(this.canvas,this.gl,this.textures,this.cardFrames,time,dialog,this.qualityTier==='low');
  }

  public beginScenePass(): void {
    this.worldScale = 1;
    this.worldX = this.worldY = 0;
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sceneFbo);
    gl.viewport(0, 0, this.fboW, this.fboH);
    // Low-saturation Xuan-Mo (#12131A) mythic ink baseline
    gl.clearColor(0.071, 0.075, 0.102, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  /**
   * Use one pass to composite the far painting and the middle plane.
   * A little overscan keeps all edges painted when the camera recoils.
   * Portrait views crop around the palace, not the empty middle of the sky.
   */
  private drawLandscape(
    scene: SceneId | 'sanctum', time: number, pointerX: number, pointerY: number,
    zoom: number, dx: number, dy: number, exposure: number,
    sky?: BattleSky,
  ): void {
    const far = this.resident(`scene_${scene}_far`);
    const mid = this.resident(`scene_${scene}_mid`);
    const ink = this.resident(`scene_${scene}_ink`);
    if (!far || !mid || !ink) return;
    const realm = REALM[scene];
    const activeSky = !this.settings.reducedMotion && sky && sky.weight > 0.001 ? sky : undefined;
    const useSplit = this.battleProgramsReady && realm > 0;
    const prog = useSplit
      ? (activeSky ? this.realmSkyProgs[realm] : this.realmPlainProgs[realm]) ?? this.progBackdrop
      : this.progBackdrop;
    const u = useSplit
      ? (activeSky ? this.uRealmSky[realm] : this.uRealmPlain[realm]) ?? this.uBackdrop
      : this.uBackdrop;
    const gl = this.gl;
    const dynamic = this.qualityTier !== 'low' && !this.settings.reducedMotion;
    if (!dynamic) time = pointerX = pointerY = 0;
    const title = scene === 'sanctum';
    const w = this.width, h = this.height;
    const portrait = Math.min(1, Math.max(0, (1.38 - w / h) * 1.65));
    const sw = Math.max(w, h * (16 / 9)) * 1.06 * zoom;
    const sh = sw * (9 / 16);
    const focus = title ? -.091 * sw * portrait : 0;
    const horizon = Math.max(0, w * (9 / 16) - h) * .29;
    const limit = (p: number, extent: number) => Math.round(Math.max(-extent, Math.min(extent, p)));
    const skyFocus = scene === 'east_sea' ? -.054 * sw * portrait : focus;
    const x = limit(skyFocus + dx * .76 + pointerX * 6 + Math.sin(time * .28) * 3, (sw - w) * .5);
    const y = limit(horizon + dy * .76 + pointerY * 4, (sh - h) * .5);
    const mx = limit(focus + dx + pointerX * 13 + Math.sin(time * .34) * 6, (sw - w) * .5);
    const my = limit(horizon + dy + pointerY * 8, (sh - h) * .5);
    const px = sw / 768, py = sh / 432;
    const ox = (w-sw)*.5+x, oy = (h-sh)*.5+y;
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
    gl.useProgram(prog);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, far);
    gl.uniform1i(u.u_farTex, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, mid);
    gl.uniform1i(u.u_midTex, 1);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, ink);
    gl.uniform1i(u.u_inkTex, 2);
    gl.uniform4f(u.u_farRect, ((sw-w)*.5 - x)/sw, ((sh-h)*.5 - y)/sh, w/sw, h/sh);
    this.groundRect[0]=((sw-w)*.5 - mx)/sw;
    this.groundRect[1]=((sh-h)*.5 - my)/sh;
    this.groundRect[2]=w/sw;
    this.groundRect[3]=h/sh;
    gl.uniform4fv(u.u_midRect, this.groundRect);
    gl.uniform1f(u.u_time, time);
    gl.uniform1f(u.u_exposure, exposure);
    gl.uniform1i(u.u_dynamic, dynamic ? 1 : 0);
    if (u.u_realm) gl.uniform1i(u.u_realm, realm);
    if (scene === 'sword_array') {
      // Reframe all four hanging weapons on narrow devices. Store their exact
      // positions once, so the corresponding lights follow the same camera.
      const narrow = w / h < .66;
      const size = Math.min(96*px, (narrow ? Math.min(128,w*.322) : w*.284)*zoom);
      for (let i=0; i<HANGING_SWORDS.length; i++) {
        const [,sx,sy] = HANGING_SWORDS[i];
        const bob = dynamic ? Math.sin(time*1.42 + sx*.15)*3.4 : 0;
        const inner = Math.abs(sx-384)<100;
        const cap = inner ? (narrow ? Math.min(57,w*.12) : w*.274) : w*(narrow ? .448 : .421);
        const dist = Math.min(Math.abs(sx-384)*px, cap*zoom);
        this.swordLights[4*i] = 576 + Math.sign(sx-384)*dist*1152/sw;
        this.swordLights[4*i+1] = (sy+bob+(narrow ? 19 : 0))*1.5;
        this.swordLights[4*i+2] = size*1152/sw;
        this.swordLights[4*i+3] = bob*.009;
      }
      if (u.u_swordLights) gl.uniform4fv(u.u_swordLights, this.swordLights);
    }
    if (activeSky && this.battleProgramsReady && this.battleShaders) {
      this.battleShaders.bindBattleSky(gl, u, activeSky);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    this.inSpriteRun = true;
    this.drawScenery(scene, dynamic, time, sw, ox, oy, px, py, exposure);
    this.endSpriteRun();
  }

  private endSpriteRun() {
    this.inSpriteRun = false;
    this.spriteTexture = null;
    if (this.spritePlateActive) {
      this.gl.uniform4f(this.uSprite.u_plate, 0, 0, 0, 0);
      this.spritePlateActive = false;
    }
    if (this.spriteWeatherActive) {
      this.gl.uniform2f(this.uSprite.u_weather, 0, 0);
      this.spriteWeatherActive = false;
    }
  }

  private drawScenery(scene: SceneId | 'sanctum', dynamic: boolean, time: number,
    sw: number, ox: number, oy: number, px: number, py: number, exposure: number) {
    const w=this.width, h=this.height, title=scene==='sanctum';
    if (scene === 'sword_array') {
      const tex = this.textures.get('props_atlas');
      if (!tex) return;
      for (let i=0; i<HANGING_SWORDS.length; i++) {
        const [id] = HANGING_SWORDS[i];
        const fr = this.propFrames[id];
        if (!fr) continue;
        const unit=sw/1152;
        const sxScreen=ox+this.swordLights[4*i]*unit;
        const syScreen=oy+this.swordLights[4*i+1]*unit;
        const size=this.swordLights[4*i+2]*unit;
        this.drawSpriteTex(tex, sxScreen, syScreen, size, size/3, Math.PI*.5+this.swordLights[4*i+3],
          [fr.u0,fr.v0,fr.u1,fr.v1], [.91,.85,.96,w/h < .66 ? .83 : .93], 0, false);
      }
      return;
    }
    const life = this.textures.get('scene_life');
    if (!dynamic || !life) return;
    if (scene === 'primordial_chaos') {
      for (let i = 0; i < (this.qualityTier === 'high' ? 12 : 6); i++) {
        const side = i%2 ? -1 : 1;
        const phase = time * (.19 + .03*(i%3)) + i*8.76;
        const bx = 384 + side*(112 + ((i*117 + 12)%240) + Math.sin(phase)*16);
        const by = 85 + Math.sin(i*7)*52 + Math.cos(phase*2)*12;
        const size = px * (12 + i%5*4);
        const u = (224 + i%6*48)/512;
        this.drawSpriteTex(life, ox+bx*px, oy+by*py, size, size, phase,
          [u,.8,u+48/512,1], [1,1,1,.87], 0, false);
      }
    }
    if (title || scene === 'heaven_gate') {
      // Long necks remain steady while the overlapping primary feathers beat.
      for (let i = 0; i < 5; i++) {
        const close = i >= 3;
        const bx = ((time * (close ? 21 : 16) + 311 + i * 23) % 900) - 66;
        const by = (close ? (title ? 157 : 103) : 62) + i * 4 + Math.sin(bx * .018 + i) * 7;
        const wing = (Math.floor(time * 8.5) + i * 5) % 8;
        const sy = close ? .2 : 0;
        const size = (close ? 32 : 19) * py;
        this.drawSpriteTex(life, ox+bx*px, oy+by*py, size, size * .75, 0,
          [wing/8, sy, (wing+1)/8, sy+.2], [exposure, exposure, exposure, .86], 0, false);
      }
      if (title) {
        for (const side of [-1, 1]) {
          const sx = 391 + side * (153 + Math.sin(time*.24+side)*17);
          const sy = 214 + side * 34 + Math.sin(time*.41)*4;
          this.drawSpriteTex(life, ox+sx*px, oy+sy*py, px*112, py*42, 0,
            side < 0 ? [0,.8,.25,1] : [.25,.8,0,1], [exposure, exposure, exposure, .82], 0, false);
        }
      } else {
        for (let i = 0; i < (this.qualityTier === 'high' ? 14 : 7); i++) {
          const q = (time*(.075 + (i%3)*.012) + i*.618) % 1;
          const ax = (i%2 ? 680 : 12) + Math.sin(i*78)*64 + q*135 + Math.cos(q*19+i)*19;
          const ay = 166 + (i%5)*21 + q*194 + Math.sin(q*24+i)*7;
          const size = (7 + i%5) * py;
          const u = .25 + (Math.floor(time*7+i)%6)/32;
          this.drawSpriteTex(life, ox+ax*px, oy+ay*py, size, size, Math.sin(q*25+i)*1.6,
            [u,.8,u+1/32,.8+1/15], [1,1,1,Math.min(.87,q*7,(1-q)*6)], 0, false);
        }
      }
    }
  }

  public drawSanctum(time: number, pointerX: number, pointerY: number, screen = 'title'): void {
    const exposure = screen === 'title' ? .843 : screen === 'packs' ? .89 : .78;
    // Reserve a sightline to the stair between the writing and the portrait.
    const widescreen=screen==='title'&&this.width>this.height;
    const stage=widescreen?Math.min(1,(this.width/this.height-1)*2.75):0;
    this.drawLandscape('sanctum', time, pointerX, pointerY,1+.23*stage,-this.width*.137*stage,this.height*.177*stage,exposure);
    const fg = this.resident('scene_sanctum_fg');
    if (!fg) return;
    const w = Math.max(this.width, this.height * 1.18) * 1.09;
    const h = this.height * 1.09;
    const motion = this.settings.reducedMotion || this.qualityTier === 'low' ? 0 : 1;
    const x = this.width * .5 + motion * (pointerX * 22 + Math.sin(time*.42)*7);
    const y = this.height * .5 + motion * pointerY * 13;
    this.drawSpriteTex(fg, Math.round(x), Math.round(y), w, h, 0, [0,0,1,1],
      [exposure,exposure,exposure,1], 0, false);
  }

  public drawParallaxBattlefield(
    scene: SceneId,
    time: number,
    camShakeX: number,
    camShakeY: number,
    pointerX: number,
    pointerY: number,
    zoom = 1.0,
    camOffX = 0,
    camOffY = 0,
    sky?: BattleSky,
  ): void {
    this.worldScale = zoom;
    this.worldX = (1 - zoom) * this.width * 0.5 + camOffX + camShakeX;
    this.worldY = (1 - zoom) * this.height * 0.5 + camOffY + camShakeY;
    this.drawLandscape(scene, time, pointerX, pointerY, zoom,
      camOffX + camShakeX, camOffY + camShakeY, 1, sky);
    if (this.width < this.height * 1.4) {
      this.drawParallaxForeground(scene, time, camShakeX, camShakeY, pointerX, pointerY, zoom, camOffX, camOffY, true);
    }
  }

  public drawParallaxForeground(
    scene: SceneId,
    time: number,
    camShakeX: number,
    camShakeY: number,
    pointerX: number,
    pointerY: number,
    zoom = 1.0,
    camOffX = 0,
    camOffY = 0,
    behindCards = false,
  ): void {
    const narrow = this.width < this.height * 1.4;
    if (narrow !== behindCards) return;
    const fgTex = this.resident(`scene_${scene}_fg`);
    if (!fgTex) return;
    if (this.settings.reducedMotion || this.qualityTier === 'low') time = pointerX = pointerY = 0;
    const drawW = Math.max(this.width, this.height * (16 / 9)) * 1.10 * zoom;
    const drawH = drawW * (9 / 16);
    const dx = camShakeX * 1.25 + camOffX * 1.15 + pointerX * 28 + Math.sin(time * .65) * 3;
    const dy = camShakeY * 1.25 + camOffY * 1.15 + pointerY * 15;
    const cy = Math.round(this.height * .5 + dy);
    if (narrow) {
      // Reframe the two edges independently. A centered crop would entirely
      // lose foreground details in portrait. Keep them behind the combatants.
      const scale = Math.max(.82, Math.min(1, this.width / this.height));
      const crop = drawW * scale * .129 - this.width * .108;
      const size = drawW * scale * .24;
      const left = Math.round(size * .5 - crop + Math.max(-18, Math.min(18, dx)));
      const right = Math.round(this.width - size * .5 + crop + Math.max(-18, Math.min(18, dx)));
      const base = Math.round(cy + drawH * (1-scale) * .5);
      if (scene === 'heaven_gate' || scene === 'sword_array') {
        // Horizontal crops of these upper twigs and prayer ropes would leave
        // them floating across the portal, or on top of the outer swords.
        // Their upper and lower silhouettes are separated by clear rows.
        const edge = Math.min(this.width*.48,drawW*.19);
        for (const side of [-1,1]) {
          const start = side < 0 ? 0 : .76;
          const centre = side < 0 ? edge*.35 : this.width-edge*.35;
          this.drawSpriteTex(fgTex,centre + dx*.29,edge*.26 + dy*.3,edge,edge*.75,0,
            [start,0,start+.24,.32],[.91,.91,.91,.94],0,false,false,REALM[scene],time);
          this.drawSpriteTex(fgTex,side < 0 ? left : right,base+drawH*scale*.16,size,drawH*scale*.68,0,
            [start,.32,start+.24,1],[.76,.76,.76,1],0,false);
        }
        return;
      }
      if (scene === 'east_sea') {
        // A roof cannot be cropped or re-anchored like a lower branch.
        // Split at the transparent gap and keep the eaves joined to the sky.
        const eave = Math.min(this.width*.42, drawW*.27);
        this.drawSpriteTex(fgTex, eave*.39 + dx*.36, eave*.23 + dy*.32, eave, eave*.63, 0,
          [0,0,.32,.3584], [.94,.94,.94,1], 0, false, false, REALM[scene], time);
        this.drawSpriteTex(fgTex, left, base+drawH*scale*.21, size, drawH*scale*.58,
          0, [0,.42,.24,1], [.76,.76,.76,1], 0, false);
      } else {
        this.drawSpriteTex(fgTex, left, base, size, drawH*scale, 0, [0,0,.24,1], [.76,.76,.76,1], 0, false);
      }
      this.drawSpriteTex(fgTex, right, base, size, drawH*scale, 0, [.76,0,1,1], [.76,.76,.76,1], 0, false);
    } else {
      this.drawSpriteTex(fgTex, Math.round(this.width*.5+dx), cy, drawW, drawH, 0,
        [0,0,1,1], [1,1,1,1], 0, false, false, REALM[scene], time);
    }
  }

  /** The crown and its light must be behind the moving card even when it is flipped edge-on. */
  public drawVotive(uv:[number,number,number,number],x:number,y:number,w:number,h:number,turn:number,alpha:number,gleam:number,world=false) {
    const tex=this.resident('votives');
    if(tex)this.drawSpriteTex(tex,x,y,w,h,turn,uv,[1,1,1,alpha],gleam,false,world);
  }

  public drawAureole(kind:'sky'|'lotus'|'dragon'|'tide',x:number,y:number,diameter:number,angle:number,opacity:number,light=false,worldSpace=false) {
    const tex=this.textures.get('aureoles');
    if(!tex || opacity<=0)return;
    // The four motifs are hand-painted. The horizontal gutter is 14px above center.
    const right=kind==='lotus'||kind==='tide', lower=kind==='dragon'||kind==='tide';
    this.drawSpriteTex(tex,x,y,diameter,diameter,angle,
      [right ? .501 : 0, lower ? .488 : 0, right ? 1 : .498, lower ? 1 : .484],[1,1,1,opacity],0,light,worldSpace);
  }

  public drawPanel(key:'ascension'|'skyarchive',x:number,y:number,w:number,h:number,opacity:number,exposure=1):void {
    const tex=this.resident(key);
    if (!this.ready || !tex || opacity<=0 || w<=0 || h<=0) return;
    this.drawSpriteTex(tex,x,y,w,h,0,[0,0,1,1],[exposure,exposure,exposure,Math.min(1,opacity)],0,false);
  }

  /** Back and lip meet at v=.808. Split the gilt frame so the arms can
   * reach in front while the portrait's foot stays behind the lotus. */
  public drawPortal(x:number,y:number,w:number,h:number,turn:number,opacity:number,lip:boolean) {
    const tex=this.resident('portal');
    if(!tex||opacity<=0) return;
    const v0=lip?.808:0, v1=lip?1:.808;
    const shift=h*((v0+v1)*.5-.5);
    this.drawSpriteTex(tex,x-Math.sin(turn)*shift,y+Math.cos(turn)*shift,w,h*(v1-v0),
      turn,[0,v0,1,v1],[1,1,1,opacity],0,false);
  }

  // Only reuse bindings within contiguous, synchronous sprite loops.
  // Other passes (including silk and gallery) own their own GL state.
  private spriteTexture: WebGLTexture | null = null;
  private spriteAdd = false;
  private spriteStrip = false;
  private spritePlateActive = false;
  private spriteWeatherActive = false;
  private inSpriteRun = false;

  public drawSpriteTex(
    tex: WebGLTexture,
    x: number,
    y: number,
    w: number,
    h: number,
    rot: number,
    uvRect: Float32Array | readonly [number, number, number, number],
    tint: Float32Array | readonly [number, number, number, number],
    flash: number,
    additive: boolean,
    worldSpace = false,
    weather = 0,
    weatherTime = 0,
    plate?: Float32Array | readonly [number, number, number, number],
    spline?: Float32Array | readonly [number,number,number,number],
    portrait?: string,
  ): void {
    if (worldSpace) {
      x = x * this.worldScale + this.worldX;
      y = y * this.worldScale + this.worldY;
      w *= this.worldScale;
      h *= this.worldScale;
    }
    const gl = this.gl;
    const u = this.uSprite;
    const strip = plate?.[0] === 6 || plate?.[0] === 7;
    // Half the sum of both sides bounds a rotated quad at every angle. A swept
    // Bezier strip can leave that box. Keep warm-up draws outside runs.
    if (this.inSpriteRun && !strip) {
      const r = (Math.abs(w) + Math.abs(h)) * .5 + 1;
      if (x < -r || y < -r || x > this.width+r || y > this.height+r) return;
    }
    if (!this.spriteTexture) {
      gl.enable(gl.BLEND);
      gl.useProgram(this.progSprite);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(u.u_tex, 0);
      gl.uniform2f(u.u_res, this.width, this.height);
    }
    if (!this.spriteTexture || this.spriteAdd !== additive)
      gl.blendFunc(gl.SRC_ALPHA, additive ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
    if (!this.spriteTexture || this.spriteStrip !== strip)
      gl.bindVertexArray(strip ? this.stripVao : this.quadVao);
    if (this.spriteTexture !== tex) gl.bindTexture(gl.TEXTURE_2D, tex);
    if (this.inSpriteRun) {
      this.spriteTexture = tex;
      this.spriteAdd = additive;
      this.spriteStrip = strip;
    }
    gl.uniform2f(u.u_pos, x, y);
    gl.uniform2f(u.u_size, w, h);
    gl.uniform1f(u.u_rot, rot);
    gl.uniform4fv(u.u_uvRect, uvRect);
    gl.uniform4fv(u.u_tint, tint);
    gl.uniform1f(u.u_flash, flash);
    if (plate) {
      gl.uniform4fv(u.u_plate, plate);
      this.spritePlateActive = true;
    } else if (this.spritePlateActive) {
      gl.uniform4f(u.u_plate, 0, 0, 0, 0);
      this.spritePlateActive = false;
    }
    if (spline) gl.uniform4fv(u.u_spline, spline);
    if (portrait && plate) {
      const eyes=eyeMarks.get(portrait);
      const age=plate[1]<0&&plate[2]===0?0:plate[3];
      const blink=eyes?breathAt(eyes,age):0;
      const other=eyes?.pair?breathAt(eyes,age,.207):0;
      if (eyes && (blink || other)) gl.uniform4fv(u.u_eyes,eyes.points);
      gl.uniform4f(u.u_lids,blink,other,eyes?.height??1,eyes?.offset??0);
    }
    const hasWeather = weatherTime > 0 || weather > 0;
    if (hasWeather) {
      gl.uniform2f(u.u_weather, weather, weatherTime);
      this.spriteWeatherActive = true;
    } else if (this.spriteWeatherActive) {
      gl.uniform2f(u.u_weather, 0, 0);
      this.spriteWeatherActive = false;
    }
    if(strip)gl.drawArrays(gl.TRIANGLE_STRIP,0,50);
    else gl.drawArrays(gl.TRIANGLES, 0, 6);
    if (!this.inSpriteRun) {
      if (this.spritePlateActive) { gl.uniform4f(u.u_plate, 0, 0, 0, 0); this.spritePlateActive = false; }
      if (this.spriteWeatherActive) { gl.uniform2f(u.u_weather, 0, 0); this.spriteWeatherActive = false; }
    }
  }

  /** Opening art runs after the scene resolve at physical display density.
   * It must not inherit a strike's camera offset, shake or low-tier scaling. */
  public openPainting(sheet:BattleSheet,cell:number,west:boolean,tall:boolean,travel:number,opacity:number) {
    this.worldX=this.worldY=0;
    this.worldScale=1;
    const sky=this.resident(sheet,cell);
    if(!sky)return;
    const ratio=this.width/this.height;
    // The painted horizon is on the dividing line between the portrait
    // and its name. Crop a portrait window about that line on narrow screens.
    const northern=sheet==='north-sea';
    const cosmos=sheet==='zenith-sky'&&cell===1?1:0;
    const seam=northern?(tall?.633:.529):sheet==='genesis-sky'?.355:sheet==='omens'?.41:.497;
    const crop=sheet==='genesis-sky'?.739:sheet==='omens'?.846:.967;
    const aspect=(northern||sheet.startsWith('celestial-')||sheet==='zenith-sky')?1.6:16/9;
    const du=Math.min(crop,ratio/aspect*.974)*(1-travel*(northern&&!tall?.067:.024));
    const dv=Math.min(.976,du*aspect/ratio);
    const u=Math.min(1-du-.006,Math.max(.006,seam-du*(.481+(travel-.5)*.031)));
    const v=(1-dv)*(cosmos?.144:northern?.17:.31+.13*travel);
    this.scratchUv[0]=west?u:u+du; this.scratchUv[1]=v; this.scratchUv[2]=west?u+du:u; this.scratchUv[3]=v+dv;
    this.scratchTint[0]=1; this.scratchTint[1]=1; this.scratchTint[2]=1; this.scratchTint[3]=opacity;
    this.scratchPlate[0]=9; this.scratchPlate[1]=cosmos; this.scratchPlate[2]=northern?1:0; this.scratchPlate[3]=travel;
    this.scratchSpline[0]=west?1:0; this.scratchSpline[1]=tall?1:0; this.scratchSpline[2]=0; this.scratchSpline[3]=0;
    this.drawSpriteTex(sky,this.width*.5,this.height*.5,this.width,this.height,0,
      this.scratchUv,this.scratchTint,0,false,false,0,0,this.scratchPlate,this.scratchSpline);
  }

  public paintStudy(id:string,img:HTMLImageElement|ImageBitmap,at:Point,w:number,roll:number,
    opacity:number,sheen:number,light:number,t:number,pins:readonly [number,number,number,number]){
    if(!img.width||opacity<=.004)return;
    const key='oath/'+id;
    const tex=this.resident(key)??this.upload(key,key,img,true);
    // Some source prints include broad transparent margins inside the
    // 720 px square. The actual sleeve edge lies well before the atlas edge.
    const edge = clothEdge[id];
    const material = id==='fuxi_awakened' ? 2 : Number(id.startsWith('xingtian'));
    this.scratchUv[0]=w<0?1:0; this.scratchUv[1]=0; this.scratchUv[2]=w<0?0:1; this.scratchUv[3]=1;
    this.scratchTint[0]=1; this.scratchTint[1]=1; this.scratchTint[2]=1; this.scratchTint[3]=opacity;
    this.scratchPlate[0]=8; this.scratchPlate[1]=sheen; this.scratchPlate[2]=light; this.scratchPlate[3]=t;
    this.drawSpriteTex(tex,at.x,at.y,Math.abs(w),Math.abs(w),roll,
      this.scratchUv,this.scratchTint,material,false,false,
      edge?.[0],edge?.[1],this.scratchPlate,pins,id);
  }

  /** A painted strip follows a cubic centreline with two independently
   * moving controls. The normal comes from the tangent at each vertex. */
  public drawStroke(sheet:'brocade'|'streaks',index:number,a:Point,p:Point,q:Point,b:Point,
    width:number,opacity:number,phase:number,tint:RGB) {
    const texture=this.textures.get(sheet);
    if(!texture || width<.5 || opacity<.008)return;
    const [,rows,mode]=battleSheets[sheet];
    const zoom=this.worldScale;
    this.scratchUv[0]=.003; this.scratchUv[1]=(index+.007)/rows; this.scratchUv[2]=.997; this.scratchUv[3]=(index+.993)/rows;
    this.scratchTint[0]=tint[0]; this.scratchTint[1]=tint[1]; this.scratchTint[2]=tint[2]; this.scratchTint[3]=Math.min(1,opacity);
    this.scratchPlate[0]=mode; this.scratchPlate[1]=0; this.scratchPlate[2]=0; this.scratchPlate[3]=phase;
    this.scratchSpline[0]=(p.x-a.x)*zoom; this.scratchSpline[1]=(p.y-a.y)*zoom;
    this.scratchSpline[2]=(q.x-a.x)*zoom; this.scratchSpline[3]=(q.y-a.y)*zoom;
    this.drawSpriteTex(texture,a.x,a.y,b.x-a.x,b.y-a.y,width*zoom,
      this.scratchUv,this.scratchTint,0,mode===7,true,0,0,this.scratchPlate,this.scratchSpline);
  }

  /** A negative width reflects the entire plate, including its local lighting.
   * Figures use premultiplied mipmaps to preserve thin dark ink.
   * Light maps are black at the border, and use additive blending. */
  public drawPlate(key: BattleSheet, index: number, x: number, y: number, w: number, h: number,
    turn: number, opacity: number, tint: [number,number,number], reveal=1, light=0, phase=0): void {
    if (opacity <= .004 || Math.abs(w)<1 || h<1) return;
    const single = this.sources.has(key);
    const texture = single?this.resident(key,index):this.textures.get(key);
    if (!texture) return;
    const [nx,ny,mode] = battleSheets[key];
    const cols=single?1:nx,rows=single?1:ny;
    const col=single?0:index%cols,row=single?0:Math.floor(index/cols);
    const pad = mode === 3 ? .006 : .002;
    const u=(col+pad)/cols, v=(row+pad)/rows, end=(col+1-pad)/cols;
    this.scratchUv[0]=w<0?end:u; this.scratchUv[1]=v; this.scratchUv[2]=w<0?u:end; this.scratchUv[3]=(row+1-pad)/rows;
    this.scratchTint[0]=tint[0]; this.scratchTint[1]=tint[1]; this.scratchTint[2]=tint[2]; this.scratchTint[3]=Math.min(1,opacity);
    this.scratchPlate[0]=mode; this.scratchPlate[1]=reveal; this.scratchPlate[2]=light; this.scratchPlate[3]=phase;
    this.drawSpriteTex(texture,x,y,Math.abs(w),h,turn,
      this.scratchUv,this.scratchTint,0,mode===4,mode!==3,0,0,this.scratchPlate);
  }

  /** Renders real crisp pixel-art battle weapons, avatars, array sigils, and treasure relics! */
  public drawProps(items: PropDrawItem[]): void {
    const propTex = this.textures.get('props_atlas');
    if (!propTex || items.length === 0) return;
    this.inSpriteRun = true;
    for (const p of items) {
      const fr = this.propFrames[p.propId];
      if (!fr) continue;
      const skin = this.battleShaders?.weaponMount(p.mount ?? p.propId);
      const icon = this.battleShaders?.ceremonialIcons[p.propId];
      if(icon){
        const [sheet,index,size=1,dx=0,dy=0]=icon;
        const tex=this.resident(sheet,index);
        if(tex) {
          const side=p.flipX?-1:1,x=p.w*side*dx,y=p.w*dy;
          const cos=Math.cos(p.rot),sin=Math.sin(p.rot);
          this.drawSpriteTex(tex,p.x+x*cos-y*sin,p.y+x*sin+y*cos,
            p.w*size,(sheet==='tablets'?p.h:p.w)*size,p.rot,p.flipX?[1,0,0,1]:[0,0,1,1],
            p.tint,p.flash??0,p.additive??false,true,0,0,[5,1,0,0]);
          continue;
        }
      }
      const texture = skin && this.textures.get(skin.key);
      if (skin && texture) {
        const side = p.flipX ? -1 : 1;
        const x = side * p.w * skin.dx, y = p.h * skin.dy;
        const cos = Math.cos(p.rot), sin = Math.sin(p.rot);
        this.drawSpriteTex(texture, p.x + x*cos - y*sin, p.y + x*sin + y*cos,
          p.w * skin.sx, p.h * skin.sy, p.rot + side * skin.turn,
          p.flipX ? skin.reflected : skin.uv, p.tint, p.flash ?? 0, p.additive ?? false, true,0,0,[5,1,0,0]);
        continue;
      }
      const uv: [number, number, number, number] = p.flipX
        ? [fr.u1, fr.v0, fr.u0, fr.v1]
        : [fr.u0, fr.v0, fr.u1, fr.v1];
      this.drawSpriteTex(propTex, p.x, p.y, p.w, p.h, p.rot, uv, p.tint, p.flash ?? 0, p.additive ?? false, true);
    }
    this.endSpriteRun();
  }

  /** Renders a treasure relic portrait directly from treasures_atlas during battle activation! */
  public drawTreasureManifest(
    treasureArtId: string,
    x: number,
    y: number,
    w: number,
    h: number,
    rot: number,
    tint: [number, number, number, number],
    flash = 0,
  ): void {
    const tex = this.textures.get('treasures_atlas');
    const fr = this.treasureFrames[treasureArtId];
    if (!tex || !fr) return;
    this.drawSpriteTex(tex, x, y, w, h, rot, [fr.u0, fr.v0, fr.u1, fr.v1], tint, flash, false, true);
  }

  public drawFxClips(clips: FxClipInstance[]): void {
    const fxTex = this.textures.get('fx_atlas');
    if (!fxTex || clips.length === 0) return;
    this.inSpriteRun = clips.length > 1;
    for (const c of clips) {
      const frames = this.fxClips[c.clipId];
      if (!frames || frames.length === 0) continue;
      const fr = frames[Math.max(0, Math.min(frames.length - 1, c.frameIndex))];
      this.drawSpriteTex(fxTex, c.x, c.y, c.w, c.h, c.rot, [fr.u0, fr.v0, fr.u1, fr.v1], c.tint, 0, c.additive, true);
    }
    this.endSpriteRun();
  }

  /** Draw after the painting, before the array, telegraphs and combatants. */
  public shadeBattlefield(cards: CardRenderItem[], scene: SceneId, time: number): void {
    if (!this.ready || !cards.length) return;
    const [sky, floor] = STAGE_SHADE[scene];
    this.beginFxBatch(false);
    for (const card of cards) {
      const a = (card.alpha ?? 1) * (1 - card.dissolve);
      if (a < 0.01 || (card.alpha ?? 1) < 0.8) continue;
      // Limit overlap between adjacent lanes on narrow phones. A lifted
      // attacker crossing another slot should not double its extinction.
      const width = Math.min(card.w * 3.85, this.width * 0.59);
      const density = Math.min(1, width / (3.85 * card.w));
      const y = Math.max(0, Math.min(1, (card.y / this.height - 0.23) / 0.34));
      const strength = (sky + (floor - sky) * y) * a * (0.72 + 0.28 * density);
      const lift = Math.min(1, Math.max(0, card.lift));
      this.pushFxQuad(card.x, card.y, width, card.h * 2.95,
        [0.025, 0.056, 0.092, strength * (1 - lift * 0.44)], 0, 0, 0, -4, false);
    }
    this.flushFxBatch(time, false);
  }

  // Reconstruct the bottom centre with the same Z/Y/X rotation and perspective
  // as CARD_VS. Cards arrive in screen space, including the camera transform.
  private castBattleShadow(card: CardRenderItem, scene: SceneId, lightX: number): void {
    const [r, g, b, reach] = STAGE_LIGHT[scene];
    const yaw = card.flip + card.tiltX;
    const pitch = card.tiltY;
    const halfHeight = card.h * 0.5 * (1 + card.lift * 0.08);
    const dx = -Math.sin(card.roll) * halfHeight;
    const dy = Math.cos(card.roll) * halfHeight;
    const z = -Math.sin(yaw) * dx;
    const depth = dy * Math.sin(pitch) + z * Math.cos(pitch);
    const lens = Math.max(780, card.w * 4.4);
    const scale = lens / Math.max(lens - depth, 60);
    const lift = Math.max(0, Math.min(2, card.lift));
    const x = card.x + dx * Math.cos(yaw) * scale;
    const y = card.y + (dy * Math.cos(pitch) - z * Math.sin(pitch)) * scale + card.h * (0.022 + lift * 0.083);
    const w = Math.max(0.22, Math.abs(Math.cos(yaw))) * card.w * scale;
    const length = card.h * (reach + lift * 0.065);
    const ray = Math.max(-1.15, Math.min(1.15, (x - lightX) * 3.1 / this.width));
    const shear = ray * length - dx * 0.38;
    const width = w * 1.26 + Math.abs(shear);
    const fade = (1 - card.dissolve) * (card.alpha ?? 1);
    this.pushFxQuad(x + shear * 0.5, y + length * 0.39, width, length,
      [0.01, 0.012, 0.053, (0.58 - lift * 0.12) * fade], 0, 0, shear / width, -3, false);
    this.pushFxQuad(x, y, w * 1.6, card.h * (0.16 + lift * 0.04),
      [0.006, 0.01, 0.026, (0.87 - lift * 0.31) * fade], 0, 0, 0, -2, false);
    if (!card.disableLighting) {
      this.pushFxQuad(x, y + card.h * 0.02, w * 1.23, card.h * 0.08,
        [r, g, b, Math.max(0, 0.18 - lift * 0.11) * fade], 0, 0, 0, -2, false);
      if ((scene === 'east_sea' || scene === 'heaven_gate' || scene === 'sword_array') && card.atlasSource !== 'treasure') {
        const fr = this.cardFrames[card.artId];
        if (!fr || Math.cos(yaw) < .1) return;
        const side = card.battleTeam === 'enemy' ? 1 : card.battleTeam === 'player' ? -1 : 0;
        const strength = scene === 'heaven_gate' ? .41 : scene === 'sword_array' ? .56 : .67;
        const power = strength * fade * Math.max(0, 1 - lift * .65) * (1 - card.dim * .81);
        const reflectionH = card.h * (scene === 'heaven_gate' ? .46 : .54);
        const tint: [number,number,number,number] = side > 0 ? [1,.29,.27,power]
          : side < 0 ? [.13,.91,1,power] : [r,g,b,power];
        // Both pages have a positive gutter. Carry the page in the sign
        // of the texel origin so mixed teams keep a single reflection pass.
        this.pushFxQuad(x, y + reflectionH * .5, w*1.05, reflectionH, tint,
          card.roll*.53, ray, fr.sheet ? -fr.x : fr.x, fr.y, true);
      }
    }
  }

  /** Confine the moving foil to the scroll port at the current FBO scale. */
  public drawCardRow(cards:CardRenderItem[],time:number,port:DOMRect):void {
    const gl=this.gl, dx=this.fboW/this.width, dy=this.fboH/this.height;
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(Math.round(port.left*dx),Math.round((this.height-port.bottom)*dy),
      Math.round(port.width*dx),Math.round(port.height*dy));
    try { this.drawCards(cards,time); }
    finally { gl.disable(gl.SCISSOR_TEST); }
  }

  public drawCards(cards: CardRenderItem[], time: number, scene?: SceneId | 'sanctum', poseTime=time): void {
    if (!this.ready || cards.length === 0) return;
    const gl = this.gl;
    const deityAtlas = this.textures.get('cards_atlas');
    const deityMask = this.textures.get('cards_mask_atlas');
    const back = this.textures.get('card_back');
    const backMask = this.textures.get('card_back_mask');
    if (!deityAtlas || !deityMask || !back || !backMask) return;

    const lightX = this.worldX + this.width * 0.5 * this.worldScale;
    this.beginFxBatch(false);
    for (const card of cards) {
      const cardAlpha = card.alpha ?? 1.0;
      if (card.figureOnly || card.dissolve >= 0.92 || cardAlpha < 0.8) continue;
      if (scene && scene !== 'sanctum') {
        this.castBattleShadow(card, scene, lightX);
        continue;
      }
      if (scene === 'sanctum') {
        this.castBattleShadow(card, 'east_sea', lightX);
        continue;
      }
      const sizeRef = Math.max(0.65, Math.min(card.w, card.h) / 140);
      const liftClamped = Math.max(0, Math.min(2.0, card.lift));
      const elev = (4.5 + liftClamped * 10.5 + card.hover * 4.5) * sizeRef;
      const sx = card.x + card.tiltX * 14 * sizeRef + elev * 0.28;
      const sy = card.y + elev + card.tiltY * 10 * sizeRef;
      const flipWidthScale = Math.max(0.08, Math.abs(Math.cos(card.flip + card.tiltX)));
      const tiltHeightScale = Math.max(0.55, Math.abs(Math.cos(card.tiltY)));
      const sScale = Math.max(0.80, 0.98 - liftClamped * 0.055);
      const sw = card.w * sScale * flipWidthScale;
      const sh = card.h * sScale * tiltHeightScale;
      const visFade = (1.0 - card.dissolve) * cardAlpha;
      const penumbraA = Math.max(0.04, (0.18 - liftClamped * 0.03) * visFade);
      const umbraA = Math.max(0.08, (0.34 - liftClamped * 0.06) * visFade);
      this.pushFxQuad(sx, sy + 1.5 * sizeRef, sw * 1.05, sh * 1.04, [0.01, 0.015, 0.04, penumbraA], card.roll, 0, 0, -1, false);
      this.pushFxQuad(sx, sy, sw * 0.97, sh * 0.97, [0.01, 0.015, 0.04, umbraA], card.roll, 0, 0, -1, false);
    }
    this.flushFxBatch(time, false);

    // All reflected portraits share one draw call. The unused additive
    // buffer in the shadow pass already contains their projected geometry.
    if (scene && this.fxCountAdd > 0) {
      const ground = this.resident(`scene_${scene}_ink`);
      if (ground) {
        const u = this.uReflection;
        gl.useProgram(this.progReflection);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, deityAtlas);
        gl.uniform1i(u.u_portraits, 0);
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, this.textures.get('cards_prime_atlas') ?? deityAtlas);
        gl.uniform1i(u.u_primePortraits, 2);
        const art = this.cardFrames.sun_wukong;
        gl.uniform2f(u.u_artSize, art.w, art.h);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, ground);
        gl.uniform1i(u.u_surface, 1);
        gl.uniform4fv(u.u_groundRect, this.groundRect);
        gl.uniform2f(u.u_fbo, this.fboW, this.fboH);
        const still = this.settings.reducedMotion || this.qualityTier === 'low';
        this.submitInstances(still ? 0 : time, true, u);
      }
      this.fxCountAdd = 0;
    }

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(this.quadVao);
    const stageLight = scene ? STAGE_LIGHT[scene === 'sanctum' ? 'east_sea' : scene] : null;
    const reduced = this.settings.reducedMotion ? 1.0 : 0.0;

    let boundKind = -1;
    let boundSource = '';
    let u = this.uCards[0];
    let previous: CardRenderItem | undefined;
    let backBound = false;

    for (const card of cards) {
      const wantTreasure = card.atlasSource === 'treasure' && !!this.treasureFrames[card.artId];
      const fr = wantTreasure
        ? this.treasureFrames[card.artId]
        : this.cardFrames[card.artId] || this.cardFrames.sun_wukong;
      if (!fr) continue;

      const isFigure = !!(card.figureOnly && !wantTreasure);
      const isBack = !isFigure && Math.cos(Math.fround(card.tiltX) + Math.fround(card.flip)) < 0;
      const kind = isFigure ? 3 : isBack ? 2 : (card.cardMode ?? 0) >= 0.5 ? 1 : 0;

      if (boundKind !== kind) {
        boundKind = kind;
        u = this.uCards[kind];
        gl.useProgram(this.progCards[kind]);
        gl.uniform2f(u.u_res, this.width, this.height);
        gl.uniform1f(u.u_time, time);
        gl.uniform1f(u.u_reducedMotion, reduced);
        if (u.u_stageLight) {
          if (stageLight) gl.uniform4f(u.u_stageLight, stageLight[0], stageLight[1], stageLight[2], lightX);
          else gl.uniform4f(u.u_stageLight, 0, 0, 0, 0);
        }
        if (kind === 2) {
          if (!backBound) {
            backBound = true;
            gl.activeTexture(gl.TEXTURE2);
            gl.bindTexture(gl.TEXTURE_2D, back);
            gl.activeTexture(gl.TEXTURE3);
            gl.bindTexture(gl.TEXTURE_2D, backMask);
          }
          gl.uniform1i(u.u_backTex, 2);
          gl.uniform1i(u.u_backMaskTex, 3);
        }
        boundSource = '';
        previous = undefined;
      }

      if (kind !== 2) {
        const srcKey = wantTreasure ? 'treasures' : fr.sheet ?? 'cards';
        if (boundSource !== srcKey) {
          boundSource = srcKey;
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, this.textures.get(srcKey+'_atlas') ?? deityAtlas);
          gl.uniform1i(u.u_atlasTex, 0);
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, this.textures.get(srcKey+'_mask_atlas') ?? deityMask);
          gl.uniform1i(u.u_maskTex, 1);
        }
      }

      if (u.u_pose) {
        const still = wantTreasure || this.settings.reducedMotion || card.disableLighting;
        gl.uniform4fv(u.u_pose, still ? this.atRest : poseAt(this.pose, card.artId, poseTime,
          Math.tanh(card.tiltX*3), Math.tanh(card.tiltY*3), card.effort, Math.min(1, card.hitFlash)));
      }
      gl.uniform2f(u.u_pos, card.x, card.y);
      gl.uniform2f(u.u_size, card.w, card.h);
      gl.uniform2f(u.u_tilt, card.tiltX, card.tiltY);
      gl.uniform1f(u.u_flip, card.flip);
      gl.uniform1f(u.u_roll, card.roll);
      gl.uniform1f(u.u_lift, card.lift);
      if (u.u_uvRect) gl.uniform4f(u.u_uvRect, fr.u0, fr.v0, fr.u1, fr.v1);
      if (u.u_rarity && (!previous || previous.rarity !== card.rarity)) gl.uniform1f(u.u_rarity, card.rarity);
      if (u.u_cardMode && (!previous || previous.cardMode !== card.cardMode)) gl.uniform1f(u.u_cardMode, card.cardMode ?? 0);
      if (u.u_merit && (!previous || previous.isMerit !== card.isMerit)) gl.uniform1f(u.u_merit, card.isMerit ? 1.0 : 0.0);
      if (u.u_anchorGlow && (!previous || previous.anchorGlow !== card.anchorGlow)) gl.uniform1f(u.u_anchorGlow, card.anchorGlow ?? 0.0);
      if (u.u_hover && (!previous || previous.hover !== card.hover)) gl.uniform1f(u.u_hover, card.hover);
      if (u.u_foilLight && (!previous || previous.foilLight !== card.foilLight)) gl.uniform1f(u.u_foilLight, card.foilLight ?? 0);
      if (u.u_seed && (!previous || previous.seed !== card.seed)) gl.uniform1f(u.u_seed, card.seed);
      if (u.u_hitFlash && (!previous || previous.hitFlash !== card.hitFlash)) gl.uniform1f(u.u_hitFlash, card.hitFlash);
      if (u.u_activeGlow && (!previous || previous.activeGlow !== card.activeGlow)) gl.uniform1f(u.u_activeGlow, card.activeGlow);
      if (u.u_telegraph && (!previous || previous.telegraph !== card.telegraph)) gl.uniform1f(u.u_telegraph, card.telegraph);
      if (u.u_dim && (!previous || previous.dim !== card.dim)) gl.uniform1f(u.u_dim, card.dim);
      if (u.u_dissolve && (!previous || previous.dissolve !== card.dissolve)) gl.uniform1f(u.u_dissolve, card.dissolve);
      if (u.u_frameColor && (!previous || previous.frameColor[0] !== card.frameColor[0] || previous.frameColor[1] !== card.frameColor[1] || previous.frameColor[2] !== card.frameColor[2])) {
        gl.uniform3fv(u.u_frameColor, card.frameColor);
      }
      if (u.u_elemColor && (!previous || previous.elemColor[0] !== card.elemColor[0] || previous.elemColor[1] !== card.elemColor[1] || previous.elemColor[2] !== card.elemColor[2])) {
        gl.uniform3fv(u.u_elemColor, card.elemColor);
      }
      if (u.u_elementSeal && (!previous || previous.element !== card.element)) gl.uniform1i(u.u_elementSeal, card.element ? ELEMENT_SEAL[card.element] : 0);
      if (u.u_noLight && (!previous || previous.disableLighting !== card.disableLighting)) gl.uniform1f(u.u_noLight, card.disableLighting ? 1.0 : 0.0);
      if (u.u_alpha && (!previous || previous.alpha !== card.alpha)) gl.uniform1f(u.u_alpha, card.alpha ?? 1.0);
      if (u.u_danger && (!previous || previous.dangerGlow !== card.dangerGlow)) gl.uniform1f(u.u_danger, card.dangerGlow ?? 0.0);
      if (u.u_engraving && (!previous || previous.engraving !== card.engraving)) gl.uniform1f(u.u_engraving, card.engraving ?? 0);
      if (u.u_finish && (!previous || previous.finish !== card.finish)) gl.uniform1i(u.u_finish, card.finish === 'iridescent' ? 1 : card.finish === 'primordial' ? 2 : card.finish === 'gilt' ? 3 : 0);
      previous = card;
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
  }

  public drawPacks(packs: PackRenderItem[], time: number): void {
    if (!this.ready || packs.length === 0) return;
    const gl = this.gl;
    const u = this.uPack;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(this.progPack);
    gl.bindVertexArray(null);
    gl.uniform2f(u.u_res, this.width, this.height);
    gl.uniform1f(u.u_time, time);
    gl.uniform1i(u.u_reducedMotion, this.settings.reducedMotion ? 1 : 0);

    for (const p of packs) {
      const vault=p.tierKey.startsWith('vault_');
      const tex=this.resident(vault?'caskets':'invocations') ?? (p.x < -200 ? this.textures.get('card_back') : undefined);
      if(!tex) continue;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.uniform1i(u.u_packTex,0);
      gl.uniform2f(u.u_pos, p.x, p.y);
      gl.uniform2f(u.u_size, p.w, p.h);
      gl.uniform2f(u.u_tilt, p.tiltX, p.tiltY);
      gl.uniform1f(u.u_roll, p.roll);
      gl.uniform1f(u.u_lift, p.lift);
      gl.uniform1f(u.u_tier, p.tierNum);
      gl.uniform1i(u.u_vault,vault?1:0);
      gl.uniform1f(u.u_rip, p.rip);
      gl.uniform1f(u.u_dissolve, p.dissolve);
      gl.uniform3fv(u.u_glowCol, p.glowCol);
      gl.drawArrays(gl.TRIANGLES,0,CASE_VERTICES);
    }
  }

  // ================= INSTANCED VFX BATCH =================

  public beginFxBatch(worldSpace = true): void {
    this.worldBatch = worldSpace;
    this.fxCountMix = 0;
    this.fxCountAdd = 0;
    this.fxRunMixLen = 0;
    this.fxRunAddLen = 0;
  }

  public pushFxQuad(
    cx: number,
    cy: number,
    w: number,
    h: number,
    col: [number, number, number, number],
    rot: number,
    mode: number,
    seed: number,
    paramW: number,
    additive: boolean,
  ): void {
    if (this.worldBatch) {
      cx = cx * this.worldScale + this.worldX;
      cy = cy * this.worldScale + this.worldY;
      w *= this.worldScale;
      h *= this.worldScale;
    }
    const band = mode < 8.5 ? 0 : mode < 19.5 ? 1 : mode < 30.5 ? 2 : mode < 39.5 ? 3 : mode < 50.5 ? 4 : mode < 61.5 ? 5 : 6;
    if (additive) {
      if (this.fxCountAdd >= MAX_FX_INSTANCES) return;
      const idx = this.fxCountAdd;
      const o = idx * 4;
      this.fxPosAdd[o] = cx;
      this.fxPosAdd[o + 1] = cy;
      this.fxPosAdd[o + 2] = w;
      this.fxPosAdd[o + 3] = h;
      this.fxColAdd[o] = col[0];
      this.fxColAdd[o + 1] = col[1];
      this.fxColAdd[o + 2] = col[2];
      this.fxColAdd[o + 3] = col[3];
      this.fxParAdd[o] = rot;
      this.fxParAdd[o + 1] = mode;
      this.fxParAdd[o + 2] = seed;
      this.fxParAdd[o + 3] = paramW;
      const rl = this.fxRunAddLen;
      if (rl > 0 && this.fxRunsAddBand[rl - 1] === band) {
        this.fxRunsAddCount[rl - 1] += 1;
      } else {
        this.fxRunsAddBand[rl] = band;
        this.fxRunsAddStart[rl] = idx;
        this.fxRunsAddCount[rl] = 1;
        this.fxRunAddLen = rl + 1;
      }
      this.fxCountAdd = idx + 1;
    } else {
      if (this.fxCountMix >= MAX_FX_INSTANCES) return;
      const idx = this.fxCountMix;
      const o = idx * 4;
      this.fxPosData[o] = cx;
      this.fxPosData[o + 1] = cy;
      this.fxPosData[o + 2] = w;
      this.fxPosData[o + 3] = h;
      this.fxColData[o] = col[0];
      this.fxColData[o + 1] = col[1];
      this.fxColData[o + 2] = col[2];
      this.fxColData[o + 3] = col[3];
      this.fxParData[o] = rot;
      this.fxParData[o + 1] = mode;
      this.fxParData[o + 2] = seed;
      this.fxParData[o + 3] = paramW;
      const rl = this.fxRunMixLen;
      if (rl > 0 && this.fxRunsMixBand[rl - 1] === band) {
        this.fxRunsMixCount[rl - 1] += 1;
      } else {
        this.fxRunsMixBand[rl] = band;
        this.fxRunsMixStart[rl] = idx;
        this.fxRunsMixCount[rl] = 1;
        this.fxRunMixLen = rl + 1;
      }
      this.fxCountMix = idx + 1;
    }
  }

  public flushFxBatch(time: number, additive: boolean): void {
    const count = additive ? this.fxCountAdd : this.fxCountMix;
    if (count === 0) return;
    const gl = this.gl;
    gl.enable(gl.BLEND);
    if (additive) gl.blendFunc(gl.ONE, gl.ONE);
    else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const runLen = additive ? this.fxRunAddLen : this.fxRunMixLen;
    const bands = additive ? this.fxRunsAddBand : this.fxRunsMixBand;
    const starts = additive ? this.fxRunsAddStart : this.fxRunsMixStart;
    const counts = additive ? this.fxRunsAddCount : this.fxRunsMixCount;
    if (runLen === 1 && (bands[0] === 0 || !this.battleProgramsReady)) {
      gl.useProgram(this.progFxBatch);
      this.submitInstances(time, additive, this.uFxBatch);
      return;
    }
    gl.bindVertexArray(this.fxVao);
    const posArr = additive ? this.fxPosAdd : this.fxPosData;
    const colArr = additive ? this.fxColAdd : this.fxColData;
    const parArr = additive ? this.fxParAdd : this.fxParData;
    let lastProg: WebGLProgram | null = null;
    for (let r = 0; r < runLen; r++) {
      const band = bands[r];
      const prog = band === 0 || !this.battleProgramsReady
        ? this.progFxBatch
        : (this.fxBattleProgs[band - 1] ?? this.progFxBatch);
      const u = band === 0 || !this.battleProgramsReady
        ? this.uFxBatch
        : (this.uFxBattle[band - 1] ?? this.uFxBatch);
      if (prog !== lastProg) {
        lastProg = prog;
        gl.useProgram(prog);
        gl.uniform2f(u.u_res, this.width, this.height);
        gl.uniform1f(u.u_time, time);
      }
      const start = starts[r];
      const len = counts[r];
      gl.bindBuffer(gl.ARRAY_BUFFER, this.fxInstPosBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, posArr, start * 4, len * 4);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.fxInstColBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, colArr, start * 4, len * 4);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.fxInstParBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, parArr, start * 4, len * 4);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, len);
    }
    gl.bindVertexArray(null);
  }

  private submitInstances(time: number, additive: boolean, u: FxBatchUniforms): void {
    const gl = this.gl;
    const count = additive ? this.fxCountAdd : this.fxCountMix;
    gl.bindVertexArray(this.fxVao);
    gl.uniform2f(u.u_res, this.width, this.height);
    gl.uniform1f(u.u_time, time);

    const posArr = additive ? this.fxPosAdd : this.fxPosData;
    const colArr = additive ? this.fxColAdd : this.fxColData;
    const parArr = additive ? this.fxParAdd : this.fxParData;

    gl.bindBuffer(gl.ARRAY_BUFFER, this.fxInstPosBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, posArr, 0, count * 4);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.fxInstColBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, colArr, 0, count * 4);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.fxInstParBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, parArr, 0, count * 4);

    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, count);
    gl.bindVertexArray(null);
  }

  // ================= POST-PROCESS PASS =================

  public drawPostProcess(
    waves: ShockwaveItem[],
    radialOrigin: [number, number],
    radialStrength: number,
    screenFlash: number,
    flashCol: [number, number, number],
  ): void {
    const gl = this.gl;
    const u = this.uPost;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.disable(gl.BLEND);
    gl.useProgram(this.progPost);

    this.waveVecs.fill(0);
    let activeWaves = 0;
    for (let i = 0; i < Math.min(4, waves.length); i++) {
      const w = waves[i];
      if (w.strength > 0.001 && w.t > 0 && w.t < 1) activeWaves += 1;
      this.waveVecs[i * 4] = (w.x * this.worldScale + this.worldX) / this.width;
      this.waveVecs[i * 4 + 1] = 1.0 - (w.y * this.worldScale + this.worldY) / this.height;
      this.waveVecs[i * 4 + 2] = w.t;
      this.waveVecs[i * 4 + 3] = w.strength;
    }

    const noPostActive = activeWaves === 0 && radialStrength <= 0.005 && screenFlash <= 0.005;

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.sceneTex);
    const wantLinear = !noPostActive;
    if (wantLinear !== this.fboFilterLinear) {
      const mode = wantLinear ? gl.LINEAR : gl.NEAREST;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mode);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mode);
      this.fboFilterLinear = wantLinear;
    }

    gl.uniform1i(u.u_sceneTex, 0);
    gl.uniform2f(u.u_res, this.width, this.height);
    gl.uniform4fv(u.u_waves, this.waveVecs);
    gl.uniform2f(
      u.u_radialOrigin,
      (radialOrigin[0] * this.worldScale + this.worldX) / this.width,
      1.0 - (radialOrigin[1] * this.worldScale + this.worldY) / this.height,
    );
    gl.uniform1f(u.u_radialStrength, radialStrength);
    gl.uniform1f(u.u_screenFlash, screenFlash);
    gl.uniform3fv(u.u_flashCol, flashCol);
    gl.uniform1f(u.u_reducedMotion, this.settings.reducedMotion ? 1.0 : 0.0);
    gl.uniform1f(u.u_noPost, noPostActive ? 1.0 : 0.0);

    gl.bindVertexArray(null);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // ================= PERFGUARD TELEMETRY =================

  public recordFrameMs(dtMs: number): void {
    if (document.hidden || this.contextLost) return;
    if (this.skipInterval) {
      this.skipInterval = false;
      return;
    }
    if (dtMs <= 0 || !Number.isFinite(dtMs)) return;
    this.recentFrames[this.frameCount++ % this.recentFrames.length] = dtMs;

    if (this.settings.quality !== 'auto' || this.qualityTier === 'low') return;
    this.frameTimes.push(dtMs);
    if (this.frameTimes.length >= 90) {
      this.frameTimes.sort((a, b) => a - b);
      const p95 = this.frameTimes[Math.ceil(this.frameTimes.length * 0.95) - 1];
      if (p95 > 26 && this.qualityTier === 'high') {
        this.qualityTier = 'medium';
        this.resize();
      } else if (p95 > 34 && this.qualityTier === 'medium') {
        this.qualityTier = 'low';
        this.resize();
      }
      this.frameTimes.length = 0;
    }
  }

  public resetPerfCounters(): void {
    this.frameCount = 0;
  }

  public getPerfSnapshot(): PerfSnapshot {
    const arr = this.recentFrames.slice(0, this.frameCount).sort();
    let total = 0, longFrames33 = 0, longFrames50 = 0;
    for (const ms of arr) {
      total += ms;
      if (ms > 33.4) longFrames33++;
      if (ms > 50) longFrames50++;
    }
    const avg = total / Math.max(1, arr.length);
    const percentile = (p: number) => arr[Math.ceil(arr.length * p) - 1] ?? 0;
    const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
    return {
      sampleCount: arr.length,
      windowLimit: this.recentFrames.length,
      fps: avg > 0 ? Number((1000 / avg).toFixed(1)) : 0,
      avgMs: Number(avg.toFixed(2)),
      p95Ms: Number(percentile(.95).toFixed(2)),
      p99Ms: Number(percentile(.99).toFixed(2)),
      longFrames33,
      longFrames50,
      qualityTier: this.qualityTier,
      renderer: this.gpuRenderer,
      canvasW: this.canvas.width,
      canvasH: this.canvas.height,
      dpr: Number(this.dpr.toFixed(2)),
      jsHeapMB: mem ? Number((mem.usedJSHeapSize / (1024 * 1024)).toFixed(1)) : null,
      textureMiB: +((this.artworkBytes+this.fboW*this.fboH*4)/1048576).toFixed(2),
      peakTextureMiB: +(this.highWater/1048576).toFixed(2),
      uploads: this.uploads,
    };
  }
}
