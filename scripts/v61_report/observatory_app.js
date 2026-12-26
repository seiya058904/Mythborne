(function () {
  'use strict';
  const D = window.OBS_DATA;
  if (!D) return;

  const ROLE_CN = { tank: '守御', warrior: '战将', assassin: '奇袭', mage: '术士', support: '辅助' };
  const PATH_CN = { martial: '武道', immortal: '仙法', mystic: '玄道' };
  const ELEM_CN = { metal: '金', wood: '木', water: '水', fire: '火', earth: '土', thunder: '雷' };
  const ELEM_COL = { metal: '#f6d87e', wood: '#7ae3a4', water: '#79ccff', fire: '#ff9473', earth: '#e5b47c', thunder: '#b8d4ff' };
  const FACTION_CN = { primordial: '太初创世', chan: '阐教玉虚', jie: '截教碧游', west: '西游取经' };
  const TIER_CLS = { '太初': 'b-origin', '天曜': 'b-prism', '神品': 'b-gold' };
  const TREAS_TIER_CN = { chaos: '混沌至宝', supreme: '先天至宝', innate: '先天灵宝', postnatal: '后天灵宝' };
  const SCROLL_CAT_CN = { art: '神通', array: '阵法', guardian: '护法' };
  const POS_NAMES = ['前左', '前中', '前右', '后左', '后中', '后右'];

  const heroMap = Object.create(null);
  D.heroes.forEach(h => { heroMap[h.id] = h; });
  const treasMap = Object.create(null);
  D.loadout.treasures.forEach(t => { treasMap[t.id] = t; });

  const state = {
    portraitMode: 'awakened',
    heroTier: 'all',
    heroRole: 'all',
    heroPath: 'all',
    heroChangedOnly: false,
    heroSearch: '',
    heroSort: 'v61_wr',
    lineupDataset: 'v61',
    lineupArch: 'all',
    lineupSort: 'wr',
    synVersion: 'v61',
    synMetric: 'lift',
    heatMode: 'boss',
    scatterShowArrows: true,
    dumbbellMetric: 'mcWr',
    loadoutTab: 'treasures',
    recProfileIdx: 6,
    recMetaIdx: 0,
    recSubSlot: 0,
    copyTab: 'all',
    bugSev: 'all',
    bugCat: 'all',
    bugSearch: '',
    visIdx: 0,
    baSplit: 50,
    perfMetric: 'bootWallMs',
  };

  // ---------- Helpers ----------
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtInt = n => Math.round(Number(n) || 0).toLocaleString('en-US');
  const pct = (v, d = 1) => (v == null || isNaN(v)) ? '—' : `${(v * 100).toFixed(d)}%`;
  const pp = (v, d = 1) => (v == null || isNaN(v)) ? '—' : `${v >= 0 ? '+' : ''}${(v * 100).toFixed(d)}%`;
  const heroImg = (id, mode) => {
    const rec = D.assets.heroes[id];
    if (!rec) return '';
    return (mode || state.portraitMode) === 'initial' ? (rec.initial || rec.awakened) : (rec.awakened || rec.initial);
  };
  const treasImg = id => D.assets.treasures[id] || '';
  const bossImg = id => D.assets.bosses[id] || '';
  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));

  // ---------- Global Floating Tooltip ----------
  const tipEl = $('#obs-tooltip');
  function showTip(ev, html) {
    if (!tipEl) return;
    tipEl.innerHTML = html;
    tipEl.style.display = 'block';
    moveTip(ev);
  }
  function moveTip(ev) {
    if (!tipEl || tipEl.style.display === 'none') return;
    const pad = 14;
    const w = tipEl.offsetWidth || 240;
    const h = tipEl.offsetHeight || 100;
    let x = ev.clientX + pad;
    let y = ev.clientY + pad;
    if (x + w > window.innerWidth - 10) x = Math.max(10, ev.clientX - w - pad);
    if (y + h > window.innerHeight - 10) y = Math.max(10, ev.clientY - h - pad);
    tipEl.style.left = `${x}px`;
    tipEl.style.top = `${y}px`;
  }
  function hideTip() {
    if (tipEl) tipEl.style.display = 'none';
  }

  // ---------- Authentic V6.1 richText.ts Tokenizer ----------
  const RICH_RE = new RegExp([
    '(?<note>[（(][^）)\\n]{1,48}[）)])',
    '(?<scale>[+-]?\\d+(?:\\.\\d+)?%)',
    '(?<fire>真火熔甲|灼烧|火伤)',
    '(?<water>潮湿|水伤)',
    '(?<thunder>水雷感电|感电|雷伤)',
    '(?<metal>剑印|金伤)',
    '(?<wood>灵木滋养|木伤)',
    '(?<earth>震岳崩岩|土伤)',
    '(?<trueDmg>真实伤害|真伤)',
    '(?<aid>补天契|护盾|治疗|恢复|净化|复活|不屈|造化|蓄势)',
    '(?<ctrl>削减(?:至多|最多|敌方|目标|其)?\\d*点?怒气|窃取(?:至多|最多)?\\d+点怒气|眩晕|封法|破甲|破绽|降攻|减速|缓速|降速|迟缓|驱散|破阵|嘲讽)',
  ].join('|'), 'g');
  const RICH_GROUPS = [
    ['note', 'kw-note'], ['fire', 'kw-elem-fire'], ['water', 'kw-elem-water'],
    ['thunder', 'kw-elem-thunder'], ['metal', 'kw-elem-metal'], ['wood', 'kw-elem-wood'],
    ['earth', 'kw-elem-earth'], ['trueDmg', 'kw-true'], ['aid', 'kw-aid'], ['ctrl', 'kw-ctrl'],
  ];
  function formatSkillText(raw, scaled = true) {
    if (!raw) return '';
    const scaleCls = scaled ? 'kw-scale' : 'kw-num';
    return esc(raw).replace(RICH_RE, (...args) => {
      const m = args[0];
      const g = args[args.length - 1];
      if (!g) return m;
      if (g.scale) return `<span class="${scaleCls}">${m}</span>`;
      for (const [k, cls] of RICH_GROUPS) if (g[k]) return `<span class="${cls}">${m}</span>`;
      return m;
    }).replace(/\n/g, '<br>');
  }

  // ---------- SECTION 1: Executive Overview ----------
  function renderOverview() {
    const bc = D.meta.battleCounts;
    const conv = D.convergence.stages;
    const v60s = conv[0], fin = conv[2];
    const b60 = D.perf.v60Bundle, b61 = D.perf.v61Bundle;
    const warmBoot60 = medianOf(D.perf.v60Summary.slice(1).map(x => x.bootWallMs));
    const warmBoot61 = medianOf(D.perf.v61Summary.slice(1).map(x => x.bootWallMs));

    $('#sec-overview-mount').innerHTML = `
      <div class="hero-banner">
        <div class="hero-top">
          <div>
            <h1 class="hero-h1">洪荒演武录 · Mythborne V6.1 实证观测台</h1>
            <p class="hero-lead">面向数值平衡、实证推荐、全游文案体验、代码缺陷修复、实机视觉精修与 WebGL 性能主包的商业级离线验收总鉴。所有指标与图谱 100% 源自真实战斗引擎与实机浏览器测量产物。</p>
          </div>
          <div class="hero-seal-box">
            <div class="hero-total-num num">${fmtInt(bc.grandTotal)}</div>
            <div class="hero-total-sub">真实战斗引擎累计实测总场次（零外推估算）</div>
          </div>
        </div>
        <div class="battle-tier-bar">
          <div class="tier-item">
            <div class="tier-item-label">三阶段核心精准仿真 (autoPlanner)</div>
            <div class="tier-item-val num" style="color:var(--gilt)">${fmtInt(bc.coreExact)} 场</div>
            <div class="tier-item-note">V6.0 ${fmtInt(bc.v60Exact)} + Pass-1 ${fmtInt(bc.p1Exact)} + Final ${fmtInt(bc.finExact)}</div>
          </div>
          <div class="tier-item">
            <div class="tier-item-label">真实引擎快速预筛 (进化搜索层)</div>
            <div class="tier-item-val num" style="color:var(--prism)">${fmtInt(bc.coreFast)} 场</div>
            <div class="tier-item-note">11 赛道进化预筛 · 与精准策略逐局一致率 97.9%</div>
          </div>
          <div class="tier-item">
            <div class="tier-item-label">推荐系统 A/B 实测 (Exp6)</div>
            <div class="tier-item-val num" style="color:var(--jade)">${fmtInt(bc.recExact)} 场</div>
            <div class="tier-item-note">8 玩家画像 × 3 推荐法 · 100% autoPlanner</div>
          </div>
          <div class="tier-item">
            <div class="tier-item-label">代码审计 Fuzz 与回归验证</div>
            <div class="tier-item-val num" style="color:var(--parchment)">${fmtInt(bc.fuzzExact)} 场 + ${D.meta.vitestTotal} 单测</div>
            <div class="tier-item-note">含 ${fmtInt(D.meta.fuzzSaveChecks)} 项存档/养成不变量压力校验</div>
          </div>
        </div>
      </div>

      <div class="kpi-ledger" style="margin-top:16px">
        ${kpiCell('26 将 MC 胜率极差', pct(fin.wrRange, 2), `${pct(v60s.wrRange, 2)} → ${pct(fin.wrRange, 2)}`, `${pp(fin.wrRange - v60s.wrRange, 2)} 收窄 36.7%`, 'delta-good')}
        ${kpiCell('战力-胜率 Pearson r', fin.powerR.toFixed(3), `${v60s.powerR.toFixed(3)} → ${fin.powerR.toFixed(3)}`, `+${(fin.powerR - v60s.powerR).toFixed(3)} · 神品 r -0.49→0.00`, 'delta-good')}
        ${kpiCell('实证推荐系统胜率', pct(D.recommender.overall.v61_best_owned.wr, 1), `${pct(D.recommender.overall.v60_legacy.wr, 1)} → ${pct(D.recommender.overall.v61_best_owned.wr, 1)}`, `${pp(D.recommender.overall.deltaBestVsV60, 1)} · 耗时 0.26 ms`, 'delta-good')}
        ${kpiCell('首屏主包 JS / CSS', `${(b61.entryJsRawBytes / 1024).toFixed(0)} / ${(b61.entryCssRawBytes / 1024).toFixed(0)} KiB`, `${(b60.entryJsRawBytes / 1024).toFixed(0)} → ${(b61.entryJsRawBytes / 1024).toFixed(0)} KiB JS`, `JS -${(100 - b61.entryJsRawBytes / b60.entryJsRawBytes * 100).toFixed(1)}% · 0 Vite 警告`, 'delta-good')}
        ${kpiCell('暖启进入速度 (中位)', `${Math.round(warmBoot61)} ms`, `${Math.round(warmBoot60)} ms → ${Math.round(warmBoot61)} ms`, `-${(100 - warmBoot61 / warmBoot60 * 100).toFixed(0)}% · 24 块按需分包`, 'delta-good')}
        ${kpiCell('共鸣极差 (211 vs 400)', `${(fin.resSpread * 100).toFixed(1)} pp`, `${(v60s.resSpread * 100).toFixed(1)} → ${(fin.resSpread * 100).toFixed(1)} pp`, `-${((v60s.resSpread - fin.resSpread) * 100).toFixed(1)} pp 极道补强`, 'delta-good')}
        ${kpiCell('Top20 极境上限 F96–120', pct(fin.f96Max, 1), `${pct(v60s.f96Max, 1)} → ${pct(fin.f96Max, 1)}`, '终结 F120 百分百速通', 'delta-good')}
        ${kpiCell('Vitest 回归门禁', `${D.meta.vitestTotal} / ${D.meta.vitestTotal}`, `${D.meta.vitestBaseline} → ${D.meta.vitestTotal} 用例`, `+${D.meta.vitestTotal - D.meta.vitestBaseline} 新增回归保护`, 'delta-info')}
        ${kpiCell('代码逻辑缺陷闭环', `${D.bugs.length} / ${D.bugs.length}`, '0 P0 · 7 P1 · 8 P2', '100% 源码修复并回归', 'delta-good')}
        ${kpiCell('视觉与文案精修', `14 视觉 + ${D.copy.totalIssues} 文案`, '全 6 视口实机审计', '术语统一 + richText 高亮', 'delta-info')}
      </div>

      <div class="grid-12-8" style="margin-top:16px">
        <div class="panel panel-gilt">
          <div class="panel-head">
            <div>
              <h3 class="panel-title">V6.0 基线 → V6.1 Pass-1 → V6.1 Final 三阶段平衡收敛轨迹</h3>
              <p class="panel-sub">同种子对照实测（每阶段 34,448–607,328 场），悬停数据节点查看精确读数</p>
            </div>
          </div>
          <div class="chart-box" id="conv-chart-box"></div>
        </div>
        <div class="panel">
          <div class="panel-head">
            <div>
              <h3 class="panel-title">V6.1 Final 核心验收红线审计</h3>
              <p class="panel-sub">基于 607,328 场 Final 全量复验 + 实机浏览器安静窗口</p>
            </div>
          </div>
          <div class="table-wrap">
            <table class="obs-table">
              <thead><tr><th>验收指标</th><th class="num">V6.0</th><th class="num">Pass-1</th><th class="num">Final</th><th>判定</th></tr></thead>
              <tbody>
                <tr><td>单将最高 MC 胜率 (红孩儿)</td><td class="num">71.1%</td><td class="num">64.2%</td><td class="num" style="color:var(--jade);font-weight:700">60.0%</td><td><span class="badge b-jade">达标 ≤64%</span></td></tr>
                <tr><td>26 将 MC 胜率极差</td><td class="num">23.2%</td><td class="num">15.0%</td><td class="num" style="color:var(--jade);font-weight:700">14.7%</td><td><span class="badge b-jade">收窄 37%</span></td></tr>
                <tr><td>红孩儿 Top20 出场占比</td><td class="num">20/20</td><td class="num">18/20</td><td class="num" style="color:var(--jade);font-weight:700">12/20</td><td><span class="badge b-jade">垄断解除</span></td></tr>
                <tr><td>聚仙风火旗 Top20 出场</td><td class="num">20/20</td><td class="num">3/20</td><td class="num" style="color:var(--jade);font-weight:700">4/20</td><td><span class="badge b-jade">回归后天</span></td></tr>
                <tr><td>V6.0 #1 退化队 F96–120</td><td class="num">100.0%</td><td class="num">60.4%</td><td class="num" style="color:var(--jade);font-weight:700">47.9%</td><td><span class="badge b-jade">退化打破</span></td></tr>
                <tr><td>造化玉碟单宝 / Top20 出场</td><td class="num">45.8% / 20</td><td class="num">32.3% / 20</td><td class="num" style="color:var(--gilt);font-weight:700">24.0% / 20</td><td><span class="badge b-origin">轻度关注</span></td></tr>
                <tr><td>推荐器平均胜率 (8 画像)</td><td class="num">52.9%</td><td class="num">—</td><td class="num" style="color:var(--jade);font-weight:700">97.0%</td><td><span class="badge b-jade">+44.1 pp</span></td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
    renderConvergenceSvg();
  }

  function kpiCell(label, val, flow, delta, cls) {
    return `<div class="kpi-cell"><div class="kpi-label">${esc(label)}</div><div class="kpi-val num">${esc(val)}</div><div class="kpi-flow num">${esc(flow)}</div><span class="kpi-delta ${cls}">${esc(delta)}</span></div>`;
  }
  function medianOf(arr) {
    const a = arr.filter(x => typeof x === 'number' && !isNaN(x)).sort((x, y) => x - y);
    if (!a.length) return 0;
    const m = Math.floor(a.length / 2);
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  }

  function renderConvergenceSvg() {
    const stages = D.convergence.stages;
    const series = [
      { key: 'maxWr', label: '最高单将 MC 胜率', color: '#e85d4a', fmt: v => pct(v, 1), norm: v => v },
      { key: 'f96Max', label: 'Top20 最高 F96–120', color: '#e5b961', fmt: v => pct(v, 1), norm: v => v },
      { key: 'powerR', label: '战力相关 Pearson r', color: '#4fd4b5', fmt: v => v.toFixed(3), norm: v => v },
      { key: 'wrRange', label: '26 将胜率极差', color: '#7ce8ff', fmt: v => pct(v, 2), norm: v => v * 2.5 },
      { key: 'resSpread', label: '共鸣结构极差 (×2.5)', color: '#c4a6ff', fmt: v => `${(v * 100).toFixed(1)}pp`, norm: v => v * 2.5 },
    ];
    const W = 680, H = 282, padL = 52, padR = 135, padT = 26, padB = 40;
    const xs = [padL + 36, (padL + W - padR) / 2, W - padR - 24];
    const yOf = val => padT + (1 - Math.max(0, Math.min(1.05, val)) / 1.05) * (H - padT - padB);

    let grid = '';
    [0, 0.25, 0.5, 0.75, 1.0].forEach(g => {
      const y = yOf(g);
      grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="rgba(240,230,210,0.09)" stroke-dasharray="${g === 0 ? '' : '3,4'}"/>`;
      grid += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="#6f868f" font-size="10.5">${Math.round(g * 100)}%</text>`;
    });

    let paths = '', dots = '', legend = '';
    series.forEach((s, si) => {
      const pts = stages.map((st, i) => [xs[i], yOf(s.norm(st[s.key])), st[s.key], st.label]);
      paths += `<polyline fill="none" stroke="${s.color}" stroke-width="2.4" points="${pts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')}" opacity="0.9"/>`;
      pts.forEach((p, i) => {
        const dy = (si % 2 === 0 ? -9 : 14);
        dots += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4.8" fill="#0b1215" stroke="${s.color}" stroke-width="2.2" class="conv-pt" data-tip="${esc(s.label)} · ${esc(p[3])}: <strong>${esc(s.fmt(p[2]))}</strong>"/>`;
        if (i === 0 || i === 2) {
          dots += `<text x="${(p[0] + (i === 0 ? -6 : 6)).toFixed(1)}" y="${(p[1] + dy).toFixed(1)}" text-anchor="${i === 0 ? 'end' : 'start'}" fill="${s.color}" font-size="10.5" font-weight="600">${esc(s.fmt(p[2]))}</text>`;
        }
      });
      const ly = padT + 14 + si * 34;
      legend += `<g transform="translate(${W - padR + 14}, ${ly})">
        <rect width="10" height="10" rx="2" fill="${s.color}"/>
        <text x="15" y="9" fill="#d2c6b0" font-size="11">${esc(s.label)}</text>
        <text x="15" y="22" fill="#6f868f" font-size="10">${esc(s.fmt(stages[0][s.key]))} → ${esc(s.fmt(stages[2][s.key]))}</text>
      </g>`;
    });

    const xLabels = stages.map((st, i) => `<text x="${xs[i]}" y="${H - 12}" text-anchor="middle" fill="#f0e6d2" font-size="12" font-weight="600">${esc(st.label)}</text>`).join('');
    $('#conv-chart-box').innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="chart-svg">${grid}${paths}${dots}${xLabels}${legend}</svg>`;
    $$('.conv-pt').forEach(el => {
      el.addEventListener('mouseenter', e => showTip(e, el.dataset.tip));
      el.addEventListener('mousemove', moveTip);
      el.addEventListener('mouseleave', hideTip);
    });
  }

  // ---------- SECTION 2: 26-Hero Interactive Codex ----------
  function renderCodexControls() {
    $('#codex-controls').innerHTML = `
      <div class="seg-group" id="hero-tier-seg">
        ${['all', '太初', '天曜', '神品'].map(t => `<button class="seg-btn ${state.heroTier === t ? 'active' : ''}" data-tier="${t}">${t === 'all' ? '全部品阶 (26)' : t}</button>`).join('')}
      </div>
      <div class="seg-group" id="hero-role-seg">
        ${['all', 'tank', 'warrior', 'assassin', 'mage', 'support'].map(r => `<button class="seg-btn ${state.heroRole === r ? 'active' : ''}" data-role="${r}">${r === 'all' ? '全定位' : ROLE_CN[r]}</button>`).join('')}
      </div>
      <div class="seg-group" id="hero-path-seg">
        ${['all', 'martial', 'immortal', 'mystic'].map(p => `<button class="seg-btn ${state.heroPath === p ? 'active' : ''}" data-path="${p}">${p === 'all' ? '全道途' : PATH_CN[p]}</button>`).join('')}
      </div>
      <button class="pill-btn ${state.heroChangedOnly ? 'active' : ''}" id="hero-changed-btn">仅看 V6.1 调整/修复</button>
      <button class="pill-btn active" id="hero-portrait-btn">${state.portraitMode === 'awakened' ? '当前：证道神相（点击切初相）' : '当前：初相立绘（点击切证道神相）'}</button>
      <input type="search" class="input-ctrl" id="hero-search-input" placeholder="搜索神将名 / 称号…" value="${esc(state.heroSearch)}" style="width:155px">
      <select class="select-ctrl" id="hero-sort-select" aria-label="排序方式">
        <option value="v61_wr" ${state.heroSort === 'v61_wr' ? 'selected' : ''}>按 V6.1 MC 胜率</option>
        <option value="delta_wr" ${state.heroSort === 'delta_wr' ? 'selected' : ''}>按 ΔMC 胜率变化</option>
        <option value="loo" ${state.heroSort === 'loo' ? 'selected' : ''}>按 LOO 净贡献</option>
        <option value="power" ${state.heroSort === 'power' ? 'selected' : ''}>按 Lv50 觉战力</option>
        <option value="dealt" ${state.heroSort === 'dealt' ? 'selected' : ''}>按场均伤害</option>
        <option value="guarded" ${state.heroSort === 'guarded' ? 'selected' : ''}>按场均挡伤</option>
        <option value="assist" ${state.heroSort === 'assist' ? 'selected' : ''}>按场均增伤</option>
        <option value="surv50" ${state.heroSort === 'surv50' ? 'selected' : ''}>按单宝生存 Lv50</option>
        <option value="residual" ${state.heroSort === 'residual' ? 'selected' : ''}>按战力残差</option>
      </select>
    `;

    $$('#hero-tier-seg .seg-btn').forEach(b => b.addEventListener('click', () => { state.heroTier = b.dataset.tier; renderCodexControls(); renderCodexGrid(); }));
    $$('#hero-role-seg .seg-btn').forEach(b => b.addEventListener('click', () => { state.heroRole = b.dataset.role; renderCodexControls(); renderCodexGrid(); }));
    $$('#hero-path-seg .seg-btn').forEach(b => b.addEventListener('click', () => { state.heroPath = b.dataset.path; renderCodexControls(); renderCodexGrid(); }));
    $('#hero-changed-btn').addEventListener('click', () => { state.heroChangedOnly = !state.heroChangedOnly; renderCodexControls(); renderCodexGrid(); });
    $('#hero-portrait-btn').addEventListener('click', () => {
      state.portraitMode = state.portraitMode === 'awakened' ? 'initial' : 'awakened';
      renderCodexControls();
      renderCodexGrid();
      renderLineups();
    });
    $('#hero-search-input').addEventListener('input', e => { state.heroSearch = e.target.value.trim(); renderCodexGrid(); });
    $('#hero-sort-select').addEventListener('change', e => { state.heroSort = e.target.value; renderCodexGrid(); });
  }

  function renderCodexGrid() {
    let list = D.heroes.filter(h => {
      if (state.heroTier !== 'all' && h.tier !== state.heroTier) return false;
      if (state.heroRole !== 'all' && h.role !== state.heroRole) return false;
      if (state.heroPath !== 'all' && h.path !== state.heroPath) return false;
      if (state.heroChangedOnly && !h.changed) return false;
      if (state.heroSearch) {
        const q = state.heroSearch.toLowerCase();
        if (!`${h.name} ${h.id} ${h.title} ${h.awakenedTitle}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    const sortFns = {
      v61_wr: (a, b) => b.v61.mcWr - a.v61.mcWr,
      delta_wr: (a, b) => b.deltaWr - a.deltaWr,
      loo: (a, b) => b.v61.loo - a.v61.loo,
      power: (a, b) => b.v61.power - a.v61.power,
      dealt: (a, b) => b.v61.dealt - a.v61.dealt,
      guarded: (a, b) => b.v61.guarded - a.v61.guarded,
      assist: (a, b) => b.v61.assist - a.v61.assist,
      surv50: (a, b) => b.v61.surv50 - a.v61.surv50,
      residual: (a, b) => b.v61.residual - a.v61.residual,
    };
    list.sort(sortFns[state.heroSort] || sortFns.v61_wr);

    $('#codex-count-note').textContent = `当前筛选 ${list.length} / 26 位神将 · 点击任意神将打开五维雷达、三阶段对比、改动详情与协同伙伴抽屉`;
    $('#codex-grid').innerHTML = list.map(h => {
      const wrNorm = Math.max(8, Math.min(100, (h.v61.mcWr - 0.40) / 0.25 * 100));
      const wrCol = h.v61.mcWr >= 0.54 ? 'var(--gilt)' : h.v61.mcWr >= 0.50 ? 'var(--jade)' : 'var(--prism)';
      const dCol = h.deltaWr >= -0.025 ? 'var(--jade)' : h.deltaWr <= -0.06 ? 'var(--cinnabar)' : 'var(--silk)';
      const titleShow = state.portraitMode === 'awakened' ? h.awakenedTitle : h.title;
      return `
        <button class="hero-plate ${h.changed ? 'changed' : ''}" data-hid="${h.id}">
          <div class="hero-plate-top">
            <img class="hero-thumb" src="${heroImg(h.id)}" alt="${esc(h.name)}">
            <div style="min-width:0">
              <div class="hero-name-row">
                <span class="hero-name">${esc(h.name)}</span>
                <span class="hero-rank num">#${h.rank}</span>
              </div>
              <div class="hero-subtitle">${esc(titleShow)}</div>
              <div class="hero-tags">
                <span class="badge ${TIER_CLS[h.tier] || 'b-muted'}">${esc(h.tier)}</span>
                <span class="badge b-muted">${ROLE_CN[h.role]}</span>
                <span class="badge b-muted" style="color:${ELEM_COL[h.element]}">${ELEM_CN[h.element]} · ${PATH_CN[h.path]}</span>
                ${h.changed ? `<span class="badge ${h.changeInfo.direction === 'nerf' ? 'b-cinnabar' : h.changeInfo.direction === 'buff' ? 'b-jade' : 'b-origin'}">${h.changeInfo.direction === 'nerf' ? '回调' : h.changeInfo.direction === 'buff' ? '补强' : h.changeInfo.direction === 'rework' ? '校准' : '修复'}</span>` : ''}
              </div>
            </div>
          </div>
          <div class="hero-plate-metrics">
            <div class="wr-bar-row">
              <span style="color:var(--silk)">Final MC</span>
              <span class="num"><strong style="color:${wrCol}">${pct(h.v61.mcWr, 2)}</strong> <span style="color:${dCol};font-size:11px">(${pp(h.deltaWr, 1)})</span></span>
            </div>
            <div class="bar-track"><div class="bar-fill" style="width:${wrNorm.toFixed(1)}%;background:${wrCol}"></div></div>
            <div class="hero-mini-stats num">
              <span>LOO ${pp(h.v61.loo, 1)}</span>
              <span>战力 ${fmtInt(h.v61.power)}</span>
              <span>生存 ${pct(h.v61.surv50, 0)}</span>
            </div>
          </div>
        </button>
      `;
    }).join('');

    $$('#codex-grid .hero-plate').forEach(btn => {
      btn.addEventListener('click', () => openHeroDrawer(btn.dataset.hid));
    });
  }

  // ---------- Hero Detail Drawer + 5-Axis Power Radar SVG ----------
  function buildRadarSvg(p60, p61) {
    const axes = [
      { k: 'strike', lbl: '攻势' },
      { k: 'guard', lbl: '生存' },
      { k: 'aid', lbl: '援护' },
      { k: 'control', lbl: '控场' },
      { k: 'cycle', lbl: '周转' },
    ];
    const maxV = Math.max(22000, ...axes.map(a => Math.max(p60[a.k] || 0, p61[a.k] || 0))) * 1.06;
    const cx = 148, cy = 128, R = 84;
    const pt = (i, r) => {
      const ang = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
      return [cx + Math.cos(ang) * r, cy + Math.sin(ang) * r];
    };
    let rings = '', spokes = '', labels = '';
    [0.25, 0.5, 0.75, 1].forEach(f => {
      const pts = axes.map((_, i) => pt(i, R * f).map(n => n.toFixed(1)).join(',')).join(' ');
      rings += `<polygon points="${pts}" fill="none" stroke="rgba(240,230,210,0.12)" stroke-width="1"/>`;
    });
    axes.forEach((a, i) => {
      const [x, y] = pt(i, R);
      const [lx, ly] = pt(i, R + 22);
      spokes += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="rgba(240,230,210,0.12)"/>`;
      const v61 = Math.round(p61[a.k] || 0);
      labels += `<text x="${lx.toFixed(1)}" y="${(ly - 2).toFixed(1)}" text-anchor="middle" fill="#f0e6d2" font-size="11.5" font-weight="600">${a.lbl}</text>`;
      labels += `<text x="${lx.toFixed(1)}" y="${(ly + 11).toFixed(1)}" text-anchor="middle" fill="#7ce8ff" font-size="10">${fmtInt(v61)}</text>`;
    });
    const poly60 = axes.map((a, i) => pt(i, R * Math.min(1, (p60[a.k] || 0) / maxV)).map(n => n.toFixed(1)).join(',')).join(' ');
    const poly61 = axes.map((a, i) => pt(i, R * Math.min(1, (p61[a.k] || 0) / maxV)).map(n => n.toFixed(1)).join(',')).join(' ');
    return `<svg viewBox="0 0 296 260" class="chart-svg" style="max-width:300px;margin:0 auto">
      ${rings}${spokes}
      <polygon points="${poly60}" fill="rgba(232,93,74,0.14)" stroke="#e85d4a" stroke-width="1.8" stroke-dasharray="4,3"/>
      <polygon points="${poly61}" fill="rgba(79,212,181,0.24)" stroke="#4fd4b5" stroke-width="2.2"/>
      ${labels}
    </svg>`;
  }

  function openHeroDrawer(hid) {
    const h = heroMap[hid];
    if (!h) return;
    const bd = $('#hero-drawer-backdrop');
    const body = $('#hero-drawer-body');
    const cInfo = h.changeInfo;
    const renderMode = state.portraitMode;
    body.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px">
        <div style="display:flex;align-items:center;gap:8px">
          <span class="badge ${TIER_CLS[h.tier]}">${esc(h.tier)} · #${h.rank}</span>
          <span class="badge b-muted">${ROLE_CN[h.role]} · ${PATH_CN[h.path]} · ${ELEM_CN[h.element]} · ${FACTION_CN[h.faction] || h.faction}</span>
        </div>
        <button class="drawer-close" id="drawer-close-btn">关闭 ✕</button>
      </div>
      <div style="display:grid;grid-template-columns:126px minmax(0,1fr);gap:14px;align-items:center;margin-bottom:16px">
        <div style="text-align:center">
          <img id="drawer-portrait" src="${heroImg(h.id, renderMode)}" alt="${esc(h.name)}" style="width:126px;height:147px;border-radius:8px;object-fit:cover;border:1px solid var(--gilt)">
          <button class="pill-btn" id="drawer-flip-btn" style="margin-top:6px;font-size:11px;width:100%">切换 ${renderMode === 'awakened' ? '初相' : '证道神相'}</button>
        </div>
        <div>
          <h3 style="margin:0;font-family:var(--font-display);font-size:32px;font-weight:400;color:var(--gilt);line-height:1.1">${esc(h.name)}</h3>
          <div style="color:var(--silk);font-size:12.5px;margin-top:4px">初相：${esc(h.title)} &nbsp;|&nbsp; 证道：${esc(h.awakenedTitle)}</div>
          <div style="margin-top:10px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">
            <div class="tier-item"><div class="tier-item-label">V6.1 Final MC 胜率</div><div class="tier-item-val num" style="color:var(--jade)">${pct(h.v61.mcWr, 2)}</div><div class="tier-item-note">95% CI ${pct(h.v61.mcCi[0], 1)}–${pct(h.v61.mcCi[1], 1)}</div></div>
            <div class="tier-item"><div class="tier-item-label">Lv50 证道战力</div><div class="tier-item-val num" style="color:var(--gilt)">${fmtInt(h.v61.power)}</div><div class="tier-item-note">较 V6.0 ${h.deltaPower >= 0 ? '+' : ''}${fmtInt(h.deltaPower)}</div></div>
          </div>
        </div>
      </div>

      <div class="panel" style="margin-bottom:14px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <strong style="font-size:13.5px">五维战力画像雷达（V6.0 红虚线 vs V6.1 碧玉实线）</strong>
          <span style="font-size:11px;color:var(--silk)">Lv50 满觉模型</span>
        </div>
        ${buildRadarSvg(h.v60.profile, h.v61.profile)}
        ${h.id === 'nuwa' ? '<p class="panel-sub" style="margin-top:6px;color:var(--jade)">★ 保持零攻势（strike = 0）纯援护定位，援护轴 48,000+ 全游独一档；V6.1 实测场均增伤 36k → 96k（+165%）。</p>' : ''}
        ${h.id === 'zhu_bajie' ? '<p class="panel-sub" style="margin-top:6px;color:var(--gilt)">★ V6.1 彻底修复 skillValue 二次方膨胀 Bug：生存轴大幅校准，战力 68,173 → 54,119，回归真实神品梯度。</p>' : ''}
      </div>

      <div class="panel" style="margin-bottom:14px">
        <strong style="font-size:13.5px;display:block;margin-bottom:8px">V6.0 → Pass-1 → V6.1 Final 完整实战指标</strong>
        <div class="table-wrap">
          <table class="obs-table">
            <thead><tr><th>维度</th><th class="num">V6.0 基线</th><th class="num">Pass-1</th><th class="num">V6.1 Final</th></tr></thead>
            <tbody>
              <tr><td>MC 胜率 (n≈6,000)</td><td class="num">${pct(h.v60.mcWr, 2)}</td><td class="num">${pct(h.p1.mcWr, 2)}</td><td class="num" style="color:var(--jade);font-weight:700">${pct(h.v61.mcWr, 2)}</td></tr>
              <tr><td>LOO 替换净贡献</td><td class="num">${pp(h.v60.loo, 1)}</td><td class="num">${pp(h.p1.loo, 1)}</td><td class="num">${pp(h.v61.loo, 1)}</td></tr>
              <tr><td>25 轮超时率</td><td class="num">${pct(h.v60.timeout, 1)}</td><td class="num">—</td><td class="num">${pct(h.v61.timeout, 1)}</td></tr>
              <tr><td>单宝高压生存 Lv45 / Lv50</td><td class="num">${pct(h.v60.surv45, 1)} / ${pct(h.v60.surv50, 1)}</td><td class="num">—</td><td class="num" style="color:var(--prism)">${pct(h.v61.surv45, 1)} / ${pct(h.v61.surv50, 1)}</td></tr>
              <tr><td>中前期胜率 (Lv25–35)</td><td class="num">${pct(h.v60.midWr, 1)}</td><td class="num">—</td><td class="num">${pct(h.v61.midWr, 1)}</td></tr>
              <tr><td>场均伤害 / 挡伤</td><td class="num">${fmtInt(h.v60.dealt)} / ${fmtInt(h.v60.guarded)}</td><td class="num">—</td><td class="num">${fmtInt(h.v61.dealt)} / ${fmtInt(h.v61.guarded)}</td></tr>
              <tr><td>场均增伤 (Assist) / 控场</td><td class="num">${fmtInt(h.v60.assist)} / ${h.v60.control.toFixed(1)}</td><td class="num">—</td><td class="num" style="color:var(--gilt)">${fmtInt(h.v61.assist)} / ${h.v61.control.toFixed(1)}</td></tr>
              <tr><td>战力残差 (实战 - 预期)</td><td class="num">${pp(h.v60.residual, 2)}</td><td class="num">—</td><td class="num">${pp(h.v61.residual, 2)}</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel" style="margin-bottom:14px">
        <strong style="font-size:13.5px;display:block;margin-bottom:6px">V6.1 平衡与代码改动记录</strong>
        ${cInfo ? `
          <div style="color:var(--gilt);font-size:12.5px;margin-bottom:6px">${esc(cInfo.summary)}</div>
          <ul style="margin:0;padding-left:18px;font-size:12.5px;color:var(--parchment-dim);display:grid;gap:5px">
            ${cInfo.changes.map(c => `<li>${esc(c)}</li>`).join('')}
          </ul>
        ` : `<div style="color:var(--jade);font-size:12.5px">保留原设定 — 经 34,448 场同种子对照验证，该神将在 V6.1 生态下数值定位健康，无需改动。</div>`}
      </div>

      <div class="grid-2">
        <div class="panel">
          <strong style="font-size:13px;color:var(--jade);display:block;margin-bottom:8px">最佳协同伙伴 Top 3 (52k 矩阵)</strong>
          <div class="stack" style="gap:7px">
            ${h.topPartners.map(p => `
              <button class="seat-slot drawer-jump" data-hid="${p.id}">
                <img src="${heroImg(p.id)}" alt="${esc(p.name)}">
                <div style="min-width:0;flex:1">
                  <div class="seat-name">${esc(p.name)}</div>
                  <div class="seat-pos num" style="color:var(--jade)">协同 ${pp(p.lift, 2)} · z=${p.z.toFixed(2)}</div>
                </div>
              </button>
            `).join('')}
          </div>
        </div>
        <div class="panel">
          <strong style="font-size:13px;color:var(--cinnabar);display:block;margin-bottom:8px">互斥规避警示 Top 2</strong>
          <div class="stack" style="gap:7px">
            ${h.worstPartners.map(p => `
              <button class="seat-slot drawer-jump" data-hid="${p.id}">
                <img src="${heroImg(p.id)}" alt="${esc(p.name)}">
                <div style="min-width:0;flex:1">
                  <div class="seat-name">${esc(p.name)}</div>
                  <div class="seat-pos num" style="color:var(--cinnabar)">互斥 ${pp(p.lift, 2)} · z=${p.z.toFixed(2)}</div>
                </div>
              </button>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    let localMode = renderMode;
    $('#drawer-close-btn').addEventListener('click', closeHeroDrawer);
    $('#drawer-flip-btn').addEventListener('click', () => {
      localMode = localMode === 'awakened' ? 'initial' : 'awakened';
      $('#drawer-portrait').src = heroImg(h.id, localMode);
      $('#drawer-flip-btn').textContent = `切换 ${localMode === 'awakened' ? '初相' : '证道神相'}`;
    });
    $$('#hero-drawer-body .drawer-jump').forEach(btn => btn.addEventListener('click', () => openHeroDrawer(btn.dataset.hid)));
    bd.classList.add('open');
  }
  function closeHeroDrawer() { $('#hero-drawer-backdrop').classList.remove('open'); }

  // ---------- SECTION 3: Top 20 Lineup Leaderboard ----------
  function renderLineups() {
    const srcList = state.lineupDataset === 'v61'
      ? D.lineups.v61Top20
      : state.lineupDataset === 'v60'
        ? D.lineups.v60Top20
        : [D.lineups.v60BrokenRef, ...D.lineups.presetsV61];

    const archs = ['all', ...Array.from(new Set(srcList.map(x => x.archetypeCn)))];
    if (!archs.includes(state.lineupArch)) state.lineupArch = 'all';

    $('#lineup-controls').innerHTML = `
      <div class="seg-group" id="lineup-ds-seg">
        <button class="seg-btn ${state.lineupDataset === 'v61' ? 'active' : ''}" data-ds="v61">V6.1 Final 终版 Top 20（600场）</button>
        <button class="seg-btn ${state.lineupDataset === 'v60' ? 'active' : ''}" data-ds="v60">V6.0 基线 Top 20（400场）</button>
        <button class="seg-btn ${state.lineupDataset === 'presets' ? 'active' : ''}" data-ds="presets">官方 3 预设 & V6.0 #1 退化队复测</button>
      </div>
      <select class="select-ctrl" id="lineup-sort-sel">
        <option value="wr" ${state.lineupSort === 'wr' ? 'selected' : ''}>按全层 Held-Out 胜率</option>
        <option value="f96" ${state.lineupSort === 'f96' ? 'selected' : ''}>按 F96–120 极境胜率</option>
        <option value="rounds" ${state.lineupSort === 'rounds' ? 'selected' : ''}>按均轮数（最快推图）</option>
        <option value="power" ${state.lineupSort === 'power' ? 'selected' : ''}>按全阵战力</option>
      </select>
      <div style="width:100%;display:flex;gap:6px;flex-wrap:wrap;margin-top:4px" id="lineup-arch-pills">
        ${archs.map(a => `<button class="pill-btn ${state.lineupArch === a ? 'active' : ''}" data-arch="${esc(a)}">${a === 'all' ? '全部流派' : esc(a)}</button>`).join('')}
      </div>
    `;
    $$('#lineup-ds-seg .seg-btn').forEach(b => b.addEventListener('click', () => { state.lineupDataset = b.dataset.ds; state.lineupArch = 'all'; renderLineups(); }));
    $('#lineup-sort-sel').addEventListener('change', e => { state.lineupSort = e.target.value; renderLineups(); });
    $$('#lineup-arch-pills .pill-btn').forEach(b => b.addEventListener('click', () => { state.lineupArch = b.dataset.arch; renderLineups(); }));

    let items = srcList.filter(x => state.lineupArch === 'all' || x.archetypeCn === state.lineupArch);
    const sorters = {
      wr: (a, b) => b.overallWr - a.overallWr,
      f96: (a, b) => b.f96_120 - a.f96_120,
      rounds: (a, b) => a.avgRounds - b.avgRounds,
      power: (a, b) => b.formationPower - a.formationPower,
    };
    items = items.slice().sort(sorters[state.lineupSort] || sorters.wr);

    const ha = D.lineups.v61HealthAudit;
    $('#lineup-audit-strip').innerHTML = state.lineupDataset === 'v61'
      ? `V6.1 Final 多样性审计：Top 20 覆盖 <strong>${ha.uniqueHeroesInTop20}/26 神将</strong> · <strong>${ha.uniqueRelicsInTop20}/24 灵宝</strong> · <strong>${ha.uniqueScrollsInTop20}/18 秘卷</strong> · 共鸣分布 2-1-1(${ha.resonanceDistribution['2-1-1'] || 0}) / 3-1-0(${ha.resonanceDistribution['3-1-0'] || 0}) / 2-2-0(${ha.resonanceDistribution['2-2-0'] || 0}) · 全部采用 400 V6.0 同种子 + 200 全新 V6.1 种子双盲 Held-Out 精准验证`
      : state.lineupDataset === 'v60'
        ? `V6.0 基线警示：Top 20 全员收敛至单一退化引擎（红孩儿 20/20 · 聚仙风火旗 20/20 · 造化玉碟 20/20），#1 达成 F120 100.0% 胜率`
        : `同种子对照：V6.0 #1 退化队在 V6.1 Final 下 F96–120 由 100.0% 降至 47.2%（仍具备 89.3% 综合胜率）；三套官方预设保持 F62–F75 清晰成长阶梯`;

    $('#lineup-list').innerHTML = items.map((lu, idx) => {
      const rankTxt = state.lineupDataset === 'presets' ? (idx === 0 ? '对照' : `预设 ${idx}`) : `#${lu.rank}`;
      const brackets = [
        ['F20–35', lu.f20_35], ['F40–55', lu.f40_55], ['F60–75', lu.f60_75],
        ['F80–95', lu.f80_95], ['F96–120', lu.f96_120],
      ];
      return `
        <article class="lineup-card ${lu.rank && lu.rank <= 3 ? 'rank-top3' : ''}">
          <div class="lineup-head">
            <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
              <span class="lineup-rank-badge">${rankTxt}</span>
              <div>
                <div style="font-size:15.5px;font-weight:700;color:var(--parchment)">${esc(lu.archetypeCn)} <span style="font-size:12px;font-weight:400;color:var(--silk)">· ${esc(lu.name)}</span></div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">
                  <span class="badge b-origin">共鸣 ${esc(lu.resonance.pattern)}</span>
                  ${lu.factions.map(f => `<span class="badge b-prism">${esc(f.name)} ×${f.count}</span>`).join('')}
                  ${lu.detectedLinks.map(lk => `<span class="badge b-jade">${esc(lk)}</span>`).join('')}
                </div>
              </div>
            </div>
            <div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap" class="num">
              <div style="text-align:right"><div style="font-size:11px;color:var(--silk)">Held-Out 综合胜率</div><div style="font-size:21px;font-weight:700;color:var(--jade)">${pct(lu.overallWr, 1)}</div></div>
              <div style="text-align:right"><div style="font-size:11px;color:var(--silk)">50% 最高层</div><div style="font-size:16px;font-weight:700;color:var(--gilt)">F${lu.maxFloor50}</div></div>
              <div style="text-align:right"><div style="font-size:11px;color:var(--silk)">均轮 / 战力</div><div style="font-size:13.5px;color:var(--parchment-dim)">${lu.avgRounds.toFixed(2)} 轮 · ${fmtInt(lu.formationPower)}</div></div>
            </div>
          </div>

          <div class="sandtable">
            <div class="sand-row">
              <div class="sand-row-lbl">前排</div>
              ${lu.formation.slice(0, 3).map((hid, i) => seatBtn(hid, POS_NAMES[i])).join('')}
            </div>
            <div class="sand-row">
              <div class="sand-row-lbl">后排</div>
              ${lu.formation.slice(3, 6).map((hid, i) => seatBtn(hid, POS_NAMES[i + 3])).join('')}
            </div>
            <div class="loadout-strip">
              ${lu.treasures.map((tid, i) => `<span class="relic-chip"><img src="${treasImg(tid)}" alt="${esc(lu.treasureNames[i])}">${esc(lu.treasureNames[i])}</span>`).join('')}
            </div>
            <div class="loadout-strip" style="margin-top:4px">
              ${lu.scrollNames.map(sn => `<span class="scroll-chip">${esc(sn)}</span>`).join('')}
            </div>
          </div>

          <div style="display:flex;flex-direction:column;justify-content:space-between;gap:10px">
            <div>
              <div style="font-size:12px;color:var(--silk);margin-bottom:4px">五难度区间双盲 Held-Out 胜率分布 ${lu.v60BaselineWr != null ? `（V6.0 同400场原为 ${pct(lu.v60BaselineWr, 1)}）` : ''}</div>
              <div class="bracket-bars">
                ${brackets.map(([lbl, v]) => {
                  const col = v >= 0.85 ? 'var(--jade)' : v >= 0.5 ? 'var(--gilt)' : 'var(--cinnabar)';
                  return `<div class="bracket-cell"><div class="bracket-lbl">${lbl}</div><div class="bracket-val num" style="color:${col}">${pct(v, 1)}</div><div class="bar-track"><div class="bar-fill" style="width:${(v * 100).toFixed(0)}%;background:${col}"></div></div></div>`;
                }).join('')}
              </div>
            </div>
            <div style="font-size:12px;color:var(--parchment-dim);display:grid;gap:4px">
              ${lu.strengths.length ? `<div><span style="color:var(--jade);font-weight:600">核心优势：</span>${esc(lu.strengths.join('；'))}</div>` : ''}
              ${lu.weaknesses.length ? `<div><span style="color:var(--gilt);font-weight:600">薄弱环节：</span>${esc(lu.weaknesses.join('；'))}</div>` : ''}
              ${lu.counters.length ? `<div><span style="color:var(--cinnabar);font-weight:600">主要克制军阵：</span>${esc(lu.counters.join('、'))}</div>` : ''}
            </div>
          </div>
        </article>
      `;
    }).join('');

    $$('#lineup-list .seat-slot').forEach(b => b.addEventListener('click', () => openHeroDrawer(b.dataset.hid)));
  }

  function seatBtn(hid, pos) {
    const h = heroMap[hid];
    const name = h ? h.name : hid;
    return `<button class="seat-slot" data-hid="${hid}"><img src="${heroImg(hid)}" alt="${esc(name)}"><div style="min-width:0"><div class="seat-pos">${pos}</div><div class="seat-name">${esc(name)}</div></div></button>`;
  }

  // ---------- SECTION 4: Meta Ecology, 26x26 Synergy & Matchup Heatmap ----------
  function renderEcology() {
    renderSynergyMatrix();
    renderMatchupHeatmap();
    renderAblationAndGems();
  }

  function synColor(val, metric) {
    if (metric === 'lift') {
      const t = Math.max(-1, Math.min(1, val / 0.065));
      if (t >= 0) return `rgba(79, 212, 181, ${(0.14 + t * 0.72).toFixed(2)})`;
      return `rgba(232, 93, 74, ${(0.14 + Math.abs(t) * 0.72).toFixed(2)})`;
    }
    const t = Math.max(0, Math.min(1, (val - 0.35) / 0.35));
    return `rgba(229, 185, 97, ${(0.12 + t * 0.76).toFixed(2)})`;
  }

  function renderSynergyMatrix() {
    const mat = state.synVersion === 'v61' ? D.matrix.v61 : D.matrix.v60;
    $('#syn-controls').innerHTML = `
      <div class="seg-group" id="syn-ver-seg">
        <button class="seg-btn ${state.synVersion === 'v61' ? 'active' : ''}" data-v="v61">V6.1 Final 52k 矩阵</button>
        <button class="seg-btn ${state.synVersion === 'v60' ? 'active' : ''}" data-v="v60">V6.0 基线 52k 矩阵</button>
      </div>
      <div class="seg-group" id="syn-met-seg">
        <button class="seg-btn ${state.synMetric === 'lift' ? 'active' : ''}" data-m="lift">净协同增幅 Δ%（碧玉正 / 朱砂负）</button>
        <button class="seg-btn ${state.synMetric === 'wr' ? 'active' : ''}" data-m="wr">绝对配对胜率 %</button>
      </div>
      <span style="font-size:11.5px;color:var(--silk)">全部 325 对神将样本量 n ≈ 2,280–2,515 场/对 · 悬停查看期望值、z 检验与样本数</span>
    `;
    $$('#syn-ver-seg .seg-btn').forEach(b => b.addEventListener('click', () => { state.synVersion = b.dataset.v; renderSynergyMatrix(); }));
    $$('#syn-met-seg .seg-btn').forEach(b => b.addEventListener('click', () => { state.synMetric = b.dataset.m; renderSynergyMatrix(); }));

    const order = mat.heroOrder;
    const names = mat.heroNames;
    let head = '<tr><th></th>' + order.map((id, j) => `<th class="col-hdr" data-c="${j}">${esc(names[j].slice(0, 3))}</th>`).join('') + '</tr>';
    let rows = '';
    for (let i = 0; i < order.length; i++) {
      let tds = `<th style="text-align:right;padding-right:6px" data-r="${i}">${esc(names[i])}</th>`;
      for (let j = 0; j < order.length; j++) {
        if (i === j) {
          tds += `<td class="syn-cell diag">—</td>`;
        } else {
          const lift = mat.lift[i][j];
          const pwr = mat.pairWr[i][j];
          const n = mat.counts[i][j];
          const val = state.synMetric === 'lift' ? lift : pwr;
          const txt = state.synMetric === 'lift' ? (lift >= 0 ? `+${(lift * 100).toFixed(0)}` : `${(lift * 100).toFixed(0)}`) : `${(pwr * 100).toFixed(0)}`;
          tds += `<td class="syn-cell" data-i="${i}" data-j="${j}" style="background:${synColor(val, state.synMetric)}">${txt}</td>`;
        }
      }
      rows += `<tr>${tds}</tr>`;
    }
    $('#syn-matrix-mount').innerHTML = `<table class="syn-grid"><thead>${head}</thead><tbody>${rows}</tbody></table>`;

    $$('#syn-matrix-mount .syn-cell:not(.diag)').forEach(td => {
      td.addEventListener('mouseenter', e => {
        const i = +td.dataset.i, j = +td.dataset.j;
        const lift = mat.lift[i][j], pwr = mat.pairWr[i][j], n = mat.counts[i][j];
        const expWr = pwr - lift;
        const se = Math.sqrt(Math.max(1e-6, expWr * (1 - expWr) / Math.max(1, n)));
        const z = lift / se;
        showTip(e, `
          <div style="font-weight:700;color:var(--gilt);margin-bottom:4px">${esc(names[i])} + ${esc(names[j])}</div>
          <div class="num">实测配对胜率：<strong>${pct(pwr, 2)}</strong>（n = ${fmtInt(n)}）</div>
          <div class="num">独立期望胜率：${pct(expWr, 2)}</div>
          <div class="num" style="color:${lift >= 0 ? 'var(--jade)' : 'var(--cinnabar)'}">协同净增幅：<strong>${pp(lift, 2)}</strong>（z ≈ ${z.toFixed(2)}）</div>
        `);
      });
      td.addEventListener('mousemove', moveTip);
      td.addEventListener('mouseleave', hideTip);
    });

    $('#syn-top-bottom').innerHTML = `
      <div class="panel">
        <strong style="color:var(--jade);font-size:13.5px;display:block;margin-bottom:8px">最强正向协同 Top 6 (${state.synVersion === 'v61' ? 'V6.1 Final' : 'V6.0'})</strong>
        <table class="obs-table">
          <thead><tr><th>神将组合</th><th class="num">配对胜率</th><th class="num">净协同</th><th class="num">z 值</th></tr></thead>
          <tbody>${mat.topPairs.slice(0, 6).map(p => `<tr><td>${esc(p.aName)} + ${esc(p.bName)}</td><td class="num">${pct(p.pairWr, 1)}</td><td class="num" style="color:var(--jade);font-weight:700">${pp(p.synergyLift, 2)}</td><td class="num">${p.zScore.toFixed(2)}</td></tr>`).join('')}</tbody>
        </table>
      </div>
      <div class="panel">
        <strong style="color:var(--cinnabar);font-size:13.5px;display:block;margin-bottom:8px">最强互斥规避 Top 6（推荐引擎自动惩罚）</strong>
        <table class="obs-table">
          <thead><tr><th>互斥组合</th><th class="num">配对胜率</th><th class="num">净协同</th><th class="num">z 值</th></tr></thead>
          <tbody>${mat.bottomPairs.slice(0, 6).map(p => `<tr><td>${esc(p.aName)} + ${esc(p.bName)}</td><td class="num">${pct(p.pairWr, 1)}</td><td class="num" style="color:var(--cinnabar);font-weight:700">${pp(p.synergyLift, 2)}</td><td class="num">${p.zScore.toFixed(2)}</td></tr>`).join('')}</tbody>
        </table>
      </div>
    `;
  }

  function heatCol(wr) {
    if (wr >= 0.95) return 'rgba(79,212,181,0.52)';
    if (wr >= 0.85) return 'rgba(79,212,181,0.32)';
    if (wr >= 0.72) return 'rgba(229,185,97,0.30)';
    if (wr >= 0.55) return 'rgba(232,140,74,0.36)';
    return 'rgba(232,93,74,0.50)';
  }

  function renderMatchupHeatmap() {
    const hm = D.matrix.heatmap;
    const bosses = hm.bossDifficultyRanking || hm.bossRanking || [];
    const comps = hm.companyDifficultyRanking || hm.companyRanking || [];
    $('#heat-controls').innerHTML = `
      <div class="seg-group" id="heat-mode-seg">
        <button class="seg-btn ${state.heatMode === 'boss' ? 'active' : ''}" data-m="boss">五大首领 × 12 主流流派 (F46–F85)</button>
        <button class="seg-btn ${state.heatMode === 'company' ? 'active' : ''}" data-m="company">十六无尽军阵 × 12 主流流派 (F46–F85)</button>
      </div>
      <span style="font-size:11.5px;color:var(--silk)">最难首领：${esc(bosses[0].name)} (${pct(bosses[0].avgPlayerWr, 1)}) · 最难军阵：${esc(comps[0].company)} (${pct(comps[0].avgPlayerWr, 1)})</span>
    `;
    $$('#heat-mode-seg .seg-btn').forEach(b => b.addEventListener('click', () => { state.heatMode = b.dataset.m; renderMatchupHeatmap(); }));

    if (state.heatMode === 'boss') {
      const head = `<tr><th class="row-lbl">玩家流派（均胜率）</th>${bosses.map(b => `<th><div style="display:flex;flex-direction:column;align-items:center;gap:4px"><img src="${bossImg(b.bossId)}" alt="${esc(b.name)}" style="width:32px;height:38px;border-radius:4px;object-fit:cover;border:1px solid var(--gilt-line)"><span>${esc(b.name)}</span><span style="font-size:10px;color:var(--gilt)">均 ${pct(b.avgPlayerWr, 1)}</span></div></th>`).join('')}</tr>`;
      const rows = hm.teams.map(t => `<tr><th class="row-lbl">${esc(t.label)} <span style="color:var(--jade)" class="num">${pct(t.overallWrF46to85, 1)}</span></th>${bosses.map(b => {
        const c = t.vsBosses[b.bossId];
        return `<td class="heat-td" style="background:${heatCol(c.wr)}" data-tip="<strong>${esc(t.label)}</strong> vs <strong>${esc(b.name)}</strong><br>胜率：${pct(c.wr, 1)} (n=${c.n})<br>均轮：${c.avgRounds.toFixed(1)} 轮 · 超时率：${pct(c.timeoutRate, 1)}">${pct(c.wr, 0)}</td>`;
      }).join('')}</tr>`).join('');
      $('#heat-table-mount').innerHTML = `<table class="heat-table"><thead>${head}</thead><tbody>${rows}</tbody></table>`;
    } else {
      const head = `<tr><th class="row-lbl">玩家流派</th>${comps.map(c => `<th style="writing-mode:vertical-rl;height:78px;vertical-align:bottom;font-size:11px">${esc(c.company)} (${pct(c.avgPlayerWr, 0)})</th>`).join('')}</tr>`;
      const rows = hm.teams.map(t => `<tr><th class="row-lbl">${esc(t.label)}</th>${comps.map(c => {
        const cell = t.vsCompanies[c.company];
        return `<td class="heat-td" style="background:${heatCol(cell.wr)};font-size:10.5px" data-tip="<strong>${esc(t.label)}</strong> vs <strong>${esc(c.company)}</strong><br>胜率：${pct(cell.wr, 1)} (n=${cell.n})<br>均轮：${cell.avgRounds.toFixed(1)} 轮 · 超时率：${pct(cell.timeoutRate, 1)}">${pct(cell.wr, 0)}</td>`;
      }).join('')}</tr>`).join('');
      $('#heat-table-mount').innerHTML = `<table class="heat-table"><thead>${head}</thead><tbody>${rows}</tbody></table>`;
    }
    $$('#heat-table-mount .heat-td').forEach(el => {
      el.addEventListener('mouseenter', e => showTip(e, el.dataset.tip));
      el.addEventListener('mousemove', moveTip);
      el.addEventListener('mouseleave', hideTip);
    });
  }

  function renderAblationAndGems() {
    const cells = D.ablation.cells;
    $('#ablation-mount').innerHTML = `
      <div class="table-wrap">
        <table class="obs-table">
          <thead><tr><th>因子组合 (红孩儿 × 风火旗 × 玉碟)</th><th class="num">全 400 胜率</th><th class="num">F80–95</th><th class="num">F96–120</th><th class="num">50% 层</th><th class="num">均轮</th></tr></thead>
          <tbody>
            ${cells.map(c => {
              const tags = [
                `<span class="badge ${c.hasHH ? 'b-cinnabar' : 'b-muted'}">红孩儿 ${c.hasHH ? '开' : '关'}</span>`,
                `<span class="badge ${c.hasFHB ? 'b-p1' : 'b-muted'}">风火旗 ${c.hasFHB ? '开' : '关'}</span>`,
                `<span class="badge ${c.hasJade ? 'b-origin' : 'b-muted'}">玉碟 ${c.hasJade ? '开' : '关'}</span>`,
              ].join(' ');
              const f96 = c.byBracket.F96_120.wr;
              return `<tr>
                <td>${tags}</td>
                <td class="num" style="font-weight:700;color:${c.overallWr >= 0.95 ? 'var(--cinnabar)' : 'var(--parchment)'}">${pct(c.overallWr, 1)}</td>
                <td class="num">${pct(c.byBracket.F80_95.wr, 1)}</td>
                <td class="num"><div style="display:flex;align-items:center;justify-content:flex-end;gap:6px"><div class="bar-track" style="width:62px"><div class="bar-fill" style="width:${(f96 * 100).toFixed(0)}%;background:${f96 >= 0.8 ? 'var(--cinnabar)' : f96 >= 0.25 ? 'var(--gilt)' : 'var(--jade)'}"></div></div><span style="min-width:42px">${pct(f96, 1)}</span></div></td>
                <td class="num">F${c.maxFloorGe50Wr}</td>
                <td class="num">${c.overallAvgRounds.toFixed(2)}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;

    const gems = [
      { id: 'baize', tag: '全游最高团队增伤辅助', note: `V6.1 Final 场均增伤 ${fmtInt(heroMap.baize.v61.assist)}（全游第 1），单宝生存 Lv50 ${pct(heroMap.baize.v61.surv50, 1)}，破绽必暴兼顾破超时与团队续航。` },
      { id: 'zhao_gongming', tag: 'Top 20 登场王 (14/20)', note: `面板战力仅 ${fmtInt(heroMap.zhao_gongming.v61.power)}，但实战 LOO 高达 ${pp(heroMap.zhao_gongming.v61.loo, 1)}，与闻仲构成 +5.62% 水雷控怒发动机。` },
      { id: 'wen_zhong', tag: 'Top 20 并列第一 (14/20)', note: `控场与感电核心，Final MC 排名 #${heroMap.wen_zhong.rank} (${pct(heroMap.wen_zhong.v61.mcWr, 2)})，与云霄 (+4.75%) 及赵公明 (+5.62%) 形成双核共振。` },
      { id: 'jiang_ziya', tag: '神品战神 · 越阶封神', note: `神品面板战力仅 ${fmtInt(heroMap.jiang_ziya.v61.power)}，场均增伤高达 ${fmtInt(heroMap.jiang_ziya.v61.assist)}，入选平民 89.2% 极境王牌阵（#4）。` },
      { id: 'nuwa', tag: '女娲 + 通天 (+4.10% 黄金灵契)', note: `修复择主权重后，女娲精准绑定通天/红孩儿大核，单宝生存 Lv50 达 ${pct(heroMap.nuwa.v61.surv50, 1)}（#1），均增伤跃升至 ${fmtInt(heroMap.nuwa.v61.assist)}。` },
    ];
    $('#hidden-gems-mount').innerHTML = gems.map(g => {
      const h = heroMap[g.id];
      return `
        <button class="seat-slot gem-btn" data-hid="${g.id}" style="padding:10px 12px;align-items:flex-start;width:100%">
          <img src="${heroImg(g.id)}" alt="${esc(h.name)}" style="width:46px;height:54px">
          <div style="min-width:0;flex:1">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><span class="seat-name" style="font-size:13.5px">${esc(h.name)}</span><span class="badge b-origin">${esc(g.tag)}</span></div>
            <div style="font-size:12px;color:var(--silk);margin-top:4px;line-height:1.5">${esc(g.note)}</div>
          </div>
        </button>
      `;
    }).join('');
    $$('.gem-btn').forEach(b => b.addEventListener('click', () => openHeroDrawer(b.dataset.hid)));
  }

  // ---------- SECTION 5: Interactive Balance Analytics ----------
  function renderBalanceAnalytics() {
    renderScatterPlot();
    renderDumbbellChart();
    renderLoadoutLab();
    renderParamDiffTable();
  }

  function renderScatterPlot() {
    const W = 720, H = 370, padL = 56, padR = 26, padT = 22, padB = 42;
    const minP = 50000, maxP = 74500, minW = 0.44, maxW = 0.73;
    const xOf = p => padL + ((p - minP) / (maxP - minP)) * (W - padL - padR);
    const yOf = w => padT + (1 - (w - minW) / (maxW - minW)) * (H - padT - padB);
    const tierCol = { '太初': '#e5b961', '天曜': '#7ce8ff', '神品': '#4fd4b5' };

    let grid = '';
    [52000, 56000, 60000, 64000, 68000, 72000].forEach(p => {
      const x = xOf(p);
      grid += `<line x1="${x}" y1="${padT}" x2="${x}" y2="${H - padB}" stroke="rgba(240,230,210,0.07)"/>`;
      grid += `<text x="${x}" y="${H - 18}" text-anchor="middle" fill="#6f868f" font-size="10.5">${(p / 1000).toFixed(0)}k</text>`;
    });
    [0.45, 0.50, 0.55, 0.60, 0.65, 0.70].forEach(w => {
      const y = yOf(w);
      grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="rgba(240,230,210,0.08)" stroke-dasharray="${w === 0.5 ? '' : '3,4'}"/>`;
      grid += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="#6f868f" font-size="10.5">${Math.round(w * 100)}%</text>`;
    });

    // Regression line for V6.1 Final
    const xs = D.heroes.map(h => h.v61.power), ys = D.heroes.map(h => h.v61.mcWr);
    const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
    const my = ys.reduce((a, b) => a + b, 0) / ys.length;
    const slope = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / xs.reduce((s, x) => s + (x - mx) ** 2, 0);
    const intercept = my - slope * mx;
    const regLine = `<line x1="${xOf(minP)}" y1="${yOf(slope * minP + intercept)}" x2="${xOf(maxP)}" y2="${yOf(slope * maxP + intercept)}" stroke="rgba(79,212,181,0.45)" stroke-width="1.6" stroke-dasharray="6,4"/>`;

    let arrows = '', dots = '';
    const highlightLabels = new Set(['hong_haier', 'tongtian', 'zhu_bajie', 'nuwa', 'fuxi', 'wen_zhong', 'zhao_gongming', 'sun_wukong', 'jiang_ziya', 'tang_sanzang', 'pangu']);
    D.heroes.forEach(h => {
      const x0 = xOf(h.v60.power), y0 = yOf(h.v60.mcWr);
      const x1 = xOf(h.v61.power), y1 = yOf(h.v61.mcWr);
      const col = tierCol[h.tier] || '#9ab0b8';
      const dist = Math.hypot(x1 - x0, y1 - y0);
      if (state.scatterShowArrows && dist > 6) {
        arrows += `<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="${h.id === 'zhu_bajie' || h.id === 'hong_haier' ? '#e85d4a' : 'rgba(240,230,210,0.24)'}" stroke-width="${h.id === 'zhu_bajie' || h.id === 'hong_haier' ? '1.8' : '1.1'}" marker-end="url(#arr-head)"/>`;
        arrows += `<circle cx="${x0.toFixed(1)}" cy="${y0.toFixed(1)}" r="3.2" fill="none" stroke="rgba(232,93,74,0.65)" stroke-width="1.2"/>`;
      }
      dots += `<circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="5.6" fill="${col}" stroke="#0b1215" stroke-width="1.4" class="scat-pt" data-hid="${h.id}" style="cursor:pointer"/>`;
      if (highlightLabels.has(h.id)) {
        const dx = h.id === 'tongtian' || h.id === 'pangu' ? -7 : 7;
        const anc = dx < 0 ? 'end' : 'start';
        dots += `<text x="${(x1 + dx).toFixed(1)}" y="${(y1 + 3).toFixed(1)}" text-anchor="${anc}" fill="#f0e6d2" font-size="10.5" pointer-events="none">${esc(h.name)}</text>`;
      }
    });

    $('#scatter-box').innerHTML = `
      <div class="toolbar" style="margin-bottom:8px">
        <button class="pill-btn ${state.scatterShowArrows ? 'active' : ''}" id="scat-arrow-btn">${state.scatterShowArrows ? '已开启 V6.0→V6.1 迁移矢量（含猪八戒 68k→54k 校准）' : '显示 V6.0→V6.1 迁移矢量'}</button>
        <span style="font-size:11.5px;color:var(--silk)">图例：<span style="color:#e5b961">● 太初</span> &nbsp;<span style="color:#7ce8ff">● 天曜</span> &nbsp;<span style="color:#4fd4b5">● 神品</span> · 点击任意圆点打开详情抽屉</span>
      </div>
      <svg viewBox="0 0 ${W} ${H}" class="chart-svg">
        <defs><marker id="arr-head" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="rgba(232,93,74,0.8)"/></marker></defs>
        ${grid}${regLine}${arrows}${dots}
        <text x="${W / 2}" y="${H - 2}" text-anchor="middle" fill="#9ab0b8" font-size="11">Lv50 证道显示战力（Pearson r: 0.429 → 0.532 · 神品 r: -0.494 → +0.001）</text>
        <text x="14" y="${H / 2}" text-anchor="middle" fill="#9ab0b8" font-size="11" transform="rotate(-90 14 ${H / 2})">MC 实测胜率 (%)</text>
      </svg>
    `;
    $('#scat-arrow-btn').addEventListener('click', () => { state.scatterShowArrows = !state.scatterShowArrows; renderScatterPlot(); });
    $$('.scat-pt').forEach(el => {
      const h = heroMap[el.dataset.hid];
      el.addEventListener('mouseenter', e => showTip(e, `
        <strong style="color:var(--gilt)">${esc(h.name)} (${esc(h.tier)})</strong><br>
        战力：${fmtInt(h.v60.power)} → <strong>${fmtInt(h.v61.power)}</strong><br>
        MC 胜率：${pct(h.v60.mcWr, 2)} → <strong style="color:var(--jade)">${pct(h.v61.mcWr, 2)}</strong><br>
        战力残差：${pp(h.v60.residual, 2)} → ${pp(h.v61.residual, 2)}
      `));
      el.addEventListener('mousemove', moveTip);
      el.addEventListener('mouseleave', hideTip);
      el.addEventListener('click', () => openHeroDrawer(h.id));
    });
  }

  function renderDumbbellChart() {
    const metrics = {
      mcWr: { label: 'MC 胜率', fmt: v => pct(v, 1), min: 0.42, max: 0.74 },
      loo: { label: 'LOO 净贡献', fmt: v => pp(v, 1), min: -0.28, max: 0.40 },
      assist: { label: '场均增伤 (Assist)', fmt: v => fmtInt(v), min: 0, max: 190000 },
      surv50: { label: '单宝生存 Lv50', fmt: v => pct(v, 1), min: 0.18, max: 0.58 },
      timeout: { label: '25 轮超时率', fmt: v => pct(v, 1), min: 0.10, max: 0.50 },
    };
    const m = metrics[state.dumbbellMetric];
    const sorted = D.heroes.slice().sort((a, b) => b.v61[state.dumbbellMetric] - a.v61[state.dumbbellMetric]);
    const W = 680, rowH = 22, padL = 78, padR = 72, padT = 18, padB = 22;
    const H = padT + sorted.length * rowH + padB;
    const xOf = v => padL + Math.max(0, Math.min(1, (v - m.min) / (m.max - m.min))) * (W - padL - padR);

    let body = '';
    sorted.forEach((h, i) => {
      const y = padT + i * rowH + 11;
      const v0 = h.v60[state.dumbbellMetric], v1 = h.v61[state.dumbbellMetric];
      const x0 = xOf(v0), x1 = xOf(v1);
      const up = state.dumbbellMetric === 'timeout' ? v1 < v0 : v1 >= v0;
      const col = up ? '#4fd4b5' : '#e85d4a';
      body += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="rgba(240,230,210,0.05)"/>`;
      body += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="#d2c6b0" font-size="11">${esc(h.name)}</text>`;
      body += `<line x1="${x0.toFixed(1)}" y1="${y}" x2="${x1.toFixed(1)}" y2="${y}" stroke="${col}" stroke-width="2.2" opacity="0.82"/>`;
      body += `<circle cx="${x0.toFixed(1)}" cy="${y}" r="3.6" fill="#0b1215" stroke="#9ab0b8" stroke-width="1.5"/>`;
      body += `<circle cx="${x1.toFixed(1)}" cy="${y}" r="4.4" fill="${col}"/>`;
      body += `<text x="${W - padR + 8}" y="${y + 4}" fill="${col}" font-size="10.5" class="num">${esc(m.fmt(v1))}</text>`;
    });

    $('#dumbbell-box').innerHTML = `
      <div class="seg-group" id="dumb-seg" style="margin-bottom:10px">
        ${Object.entries(metrics).map(([k, cfg]) => `<button class="seg-btn ${state.dumbbellMetric === k ? 'active' : ''}" data-k="${k}">${cfg.label}</button>`).join('')}
      </div>
      <div style="font-size:11px;color:var(--silk);margin-bottom:6px">空心灰点 = V6.0 基线 · 实心彩点 = V6.1 Final（碧玉=正向改善 / 朱砂=回调）</div>
      <svg viewBox="0 0 ${W} ${H}" class="chart-svg">${body}</svg>
    `;
    $$('#dumb-seg .seg-btn').forEach(b => b.addEventListener('click', () => { state.dumbbellMetric = b.dataset.k; renderDumbbellChart(); }));
  }

  function renderLoadoutLab() {
    $('#loadout-tabs').innerHTML = `
      <button class="seg-btn ${state.loadoutTab === 'treasures' ? 'active' : ''}" data-t="treasures">24 件灵宝 V6.0 vs V6.1</button>
      <button class="seg-btn ${state.loadoutTab === 'resonances' ? 'active' : ''}" data-t="resonances">4 类共鸣结构收敛 (23.1→9.2 pp)</button>
      <button class="seg-btn ${state.loadoutTab === 'scrolls' ? 'active' : ''}" data-t="scrolls">18 张秘卷效用对照</button>
    `;
    $$('#loadout-tabs .seg-btn').forEach(b => b.addEventListener('click', () => { state.loadoutTab = b.dataset.t; renderLoadoutLab(); }));

    if (state.loadoutTab === 'treasures') {
      const list = D.loadout.treasures.slice().sort((a, b) => b.v61.soloWr - a.v61.soloWr);
      $('#loadout-body').innerHTML = `<div class="table-wrap"><table class="obs-table">
        <thead><tr><th>灵宝</th><th>品阶 / 道途</th><th class="num">战力 (V6.0→V6.1)</th><th class="num">单宝胜率 V6.0</th><th class="num">单宝胜率 V6.1</th><th class="num">Δ</th><th class="num">26k MC 净提升</th></tr></thead>
        <tbody>${list.map(t => {
          const d = t.v61.soloWr - t.v60.soloWr;
          return `<tr>
            <td><div style="display:flex;align-items:center;gap:7px"><img src="${treasImg(t.id)}" alt="${esc(t.name)}" style="width:24px;height:24px;object-fit:contain"><strong>${esc(t.name)}</strong></div></td>
            <td><span class="badge ${t.tier === 'chaos' ? 'b-origin' : t.tier === 'supreme' ? 'b-prism' : 'b-muted'}">${TREAS_TIER_CN[t.tier] || t.tier}</span> <span style="color:var(--silk);font-size:11.5px">${PATH_CN[t.path]}</span></td>
            <td class="num">${fmtInt(t.v60.power)} → <strong style="color:${t.v61.power !== t.v60.power ? 'var(--gilt)' : 'inherit'}">${fmtInt(t.v61.power)}</strong></td>
            <td class="num">${pct(t.v60.soloWr, 1)}</td>
            <td class="num" style="font-weight:700;color:var(--jade)">${pct(t.v61.soloWr, 1)}</td>
            <td class="num" style="color:${d > 0.01 ? 'var(--jade)' : d < -0.05 ? 'var(--cinnabar)' : 'var(--silk)'}">${pp(d, 1)}</td>
            <td class="num">${pp(t.v61.mcLift, 2)}</td>
          </tr>`;
        }).join('')}</tbody>
      </table></div>`;
    } else if (state.loadoutTab === 'resonances') {
      const rs = D.loadout.resonances;
      $('#loadout-body').innerHTML = `
        <div class="grid-2">
          <div class="table-wrap"><table class="obs-table">
            <thead><tr><th>共鸣结构</th><th class="num">V6.0 均胜率</th><th class="num">Pass-1 均胜率</th><th class="num">Final 均胜率</th><th class="num">V6.0→Final</th></tr></thead>
            <tbody>${rs.map(r => `<tr>
              <td><strong>${esc(r.structure)}</strong></td>
              <td class="num">${pct(r.v60Wr, 1)}</td>
              <td class="num">${pct(r.p1Wr, 1)}</td>
              <td class="num" style="color:var(--jade);font-weight:700">${pct(r.v61Wr, 1)}</td>
              <td class="num" style="color:${r.v61Wr - r.v60Wr >= 0 ? 'var(--jade)' : 'var(--gilt)'}">${pp(r.v61Wr - r.v60Wr, 1)}</td>
            </tr>`).join('')}</tbody>
          </table></div>
          <div class="panel" style="display:flex;flex-direction:column;justify-content:center;gap:10px">
            <strong style="color:var(--gilt)">共鸣极差收敛解析（2,400 场受控对照）</strong>
            <p style="margin:0;font-size:12.5px;color:var(--parchment-dim)">V6.0 中 4-0-0 极道圆满因错失跨系核心宝物，均胜率比 2-1-1 三才归元低 <strong>23.1 个百分点</strong>。V6.1 强化 4-0-0 极道至 132% 共鸣（额外 +10% 增伤 / +6% 减伤 + 开场灵力 +1）并回调造化玉碟后，结构极差压缩至 <strong>9.2 个百分点</strong>（降幅 60.2%），Top 20 呈现 2-1-1 (11) / 3-1-0 (6) / 2-2-0 (3) 多元共荣。</p>
          </div>
        </div>
      `;
    } else {
      const sc = D.loadout.scrolls.slice().sort((a, b) => b.v61.deckDelta - a.v61.deckDelta);
      $('#loadout-body').innerHTML = `<div class="table-wrap"><table class="obs-table">
        <thead><tr><th>秘卷</th><th>类别</th><th class="num">灵力</th><th class="num">V6.0 14卡牌库 ΔWR</th><th class="num">V6.1 14卡牌库 ΔWR</th><th class="num">V6.1 单卷 ΔWR</th></tr></thead>
        <tbody>${sc.map(s => `<tr>
          <td><strong>${esc(s.name)}</strong> ${s.reusable ? '<span class="badge b-prism">循环</span>' : ''}</td>
          <td><span class="badge b-muted">${SCROLL_CAT_CN[s.category] || s.category}</span></td>
          <td class="num">${s.cost}</td>
          <td class="num">${pp(s.v60.deckDelta, 1)}</td>
          <td class="num" style="font-weight:700;color:${s.v61.deckDelta >= 0 ? 'var(--jade)' : 'var(--cinnabar)'}">${pp(s.v61.deckDelta, 1)}</td>
          <td class="num">${pp(s.v61.soloDelta, 1)}</td>
        </tr>`).join('')}</tbody>
      </table></div>`;
    }
  }

  function renderParamDiffTable() {
    $('#param-diff-mount').innerHTML = `<div class="table-wrap"><table class="obs-table">
      <thead><tr><th>类别</th><th>对象</th><th>调整参数</th><th>V6.0 基线</th><th>V6.1 Final 终版</th><th>实测效果</th></tr></thead>
      <tbody>${D.loadout.paramDiffs.map(r => `<tr>
        <td><span class="badge ${r.group === '神将' ? 'b-prism' : r.group === '灵宝' ? 'b-origin' : 'b-jade'}">${esc(r.group)}</span></td>
        <td style="font-weight:600;white-space:nowrap">${esc(r.target)}</td>
        <td>${esc(r.param)}</td>
        <td style="color:#d9a69f">${esc(r.v60)}</td>
        <td style="color:#97ecd5">${esc(r.v61)}</td>
        <td style="color:var(--silk)">${esc(r.impact)}</td>
      </tr>`).join('')}</tbody>
    </table></div>`;
  }

  // ---------- SECTION 6: Empirical Recommender Upgrade ----------
  function renderRecommender() {
    const ov = D.recommender.overall;
    const lat = D.recommender.latencyMs;
    const profs = D.recommender.profiles;

    // 8-profile grouped horizontal SVG bar chart
    const W = 740, rowH = 44, padL = 225, padR = 54, padT = 22, padB = 26;
    const H = padT + profs.length * rowH + padB;
    const xW = W - padL - padR;

    let bars = '';
    profs.forEach((p, i) => {
      const y = padT + i * rowH;
      const sel = i === state.recProfileIdx;
      const w60 = p.v60_legacy.wr * xW;
      const wBest = p.v61_best_owned.wr * xW;
      const wCnt = p.v61_stage_counter.wr * xW;
      bars += `<g class="rec-row" data-idx="${i}" style="cursor:pointer">
        <rect x="0" y="${y - 2}" width="${W}" height="${rowH - 4}" rx="4" fill="${sel ? 'rgba(229,185,97,0.10)' : 'transparent'}" stroke="${sel ? 'rgba(229,185,97,0.45)' : 'none'}"/>
        <text x="${padL - 10}" y="${y + 15}" text-anchor="end" fill="${sel ? '#e5b961' : '#f0e6d2'}" font-size="11.5" font-weight="${sel ? '700' : '500'}">${esc(p.label.split('(')[0].trim())}</text>
        <text x="${padL - 10}" y="${y + 29}" text-anchor="end" fill="#6f868f" font-size="10">${esc((p.label.match(/\((.*)\)/) || ['', ''])[1])}</text>
        <rect x="${padL}" y="${y + 4}" width="${Math.max(2, w60).toFixed(1)}" height="9" rx="2" fill="#e85d4a" opacity="0.82"/>
        <text x="${(padL + w60 + 5).toFixed(1)}" y="${y + 12}" fill="#e85d4a" font-size="10" class="num">${pct(p.v60_legacy.wr, 1)}</text>
        <rect x="${padL}" y="${y + 16}" width="${Math.max(2, wBest).toFixed(1)}" height="9" rx="2" fill="#4fd4b5"/>
        <text x="${(padL + wBest + 5).toFixed(1)}" y="${y + 24}" fill="#4fd4b5" font-size="10" font-weight="700" class="num">${pct(p.v61_best_owned.wr, 1)}</text>
        <rect x="${padL}" y="${y + 27}" width="${Math.max(2, wCnt).toFixed(1)}" height="6" rx="2" fill="#7ce8ff" opacity="0.88"/>
      </g>`;
    });

    const pSel = profs[state.recProfileIdx];
    const samp = pSel.sampleLineups;

    $('#sec-recommender-mount').innerHTML = `
      <div class="kpi-ledger kpi-ledger-4" style="margin-bottom:16px">
        ${kpiCell('8 画像综合胜率', pct(ov.v61_best_owned.wr, 1), `V6.0 ${pct(ov.v60_legacy.wr, 1)} → V6.1 ${pct(ov.v61_best_owned.wr, 1)}`, `${pp(ov.deltaBestVsV60, 1)} 跨越式跃升`, 'delta-good')}
        ${kpiCell('25 轮超时率', pct(ov.v61_best_owned.timeoutRate, 1), `V6.0 ${pct(ov.v60_legacy.timeoutRate, 1)} → V6.1 ${pct(ov.v61_best_owned.timeoutRate, 1)}`, '-40.9 pp 彻底告别拖超时', 'delta-good')}
        ${kpiCell('平均通关轮数', `${ov.v61_best_owned.avgRounds.toFixed(2)} 轮`, `V6.0 ${ov.v60_legacy.avgRounds.toFixed(2)} → V6.1 ${ov.v61_best_owned.avgRounds.toFixed(2)} 轮`, '提速 2.18×', 'delta-good')}
        ${kpiCell('实机计算耗时', `${lat.best_owned.avgMs.toFixed(2)} ms`, `针对 ${lat.stage_counter.avgMs.toFixed(2)} ms · 巅峰 ${lat.meta_top.avgMs.toFixed(3)} ms`, '亚毫秒纯离线零卡顿', 'delta-info')}
      </div>

      <div class="grid-12-8">
        <div class="panel panel-gilt">
          <div class="panel-head">
            <div>
              <h3 class="panel-title">全生命周期 8 玩家画像 A/B 实测对照（3,312 场精准引擎）</h3>
              <p class="panel-sub">红 = V6.0 旧推荐 · 碧玉 = V6.1 当前最优 (best_owned) · 青 = V6.1 关卡针对 (stage_counter) · 点击任意画像查看实测样本阵容</p>
            </div>
          </div>
          <div class="chart-box"><svg viewBox="0 0 ${W} ${H}" class="chart-svg">${bars}</svg></div>
        </div>
        <div class="panel">
          <div class="panel-head">
            <div>
              <h3 class="panel-title">选中画像实测样本对照：${esc(pSel.label)}</h3>
              <p class="panel-sub">测试关卡：${esc(samp.stageName)} (${esc(samp.stage)}) · V6.0 均 ${pSel.v60_legacy.avgRounds.toFixed(1)} 轮 vs V6.1 均 ${pSel.v61_best_owned.avgRounds.toFixed(1)} 轮</p>
            </div>
          </div>
          <div class="stack" style="gap:10px">
            ${miniRecTeam('V6.0 旧推荐（盲堆面板战力）', samp.v60_legacy, 'b-cinnabar', pSel.v60_legacy.wr, pSel.v60_legacy.timeoutRate)}
            ${miniRecTeam('V6.1 当前最优 (best_owned)', samp.v61_best_owned, 'b-jade', pSel.v61_best_owned.wr, pSel.v61_best_owned.timeoutRate)}
            ${miniRecTeam('V6.1 关卡针对 (stage_counter)', samp.v61_stage_counter, 'b-prism', pSel.v61_stage_counter.wr, pSel.v61_stage_counter.timeoutRate)}
          </div>
        </div>
      </div>

      <div class="panel" style="margin-top:16px">
        <div class="panel-head">
          <div>
            <h3 class="panel-title">V6.1 三模式推荐交互体验 · 全图鉴巅峰 6 大 T0 流派与缺卡平替选择器</h3>
            <p class="panel-sub">数据源于 recommender_data_v61_final.json（607,328 场实证）· 点击下方 6 个槽位任意神将，实时查看该位置 Top-3 实证平替（fitScore + 队内平均协同 Δ%）</p>
          </div>
        </div>
        <div class="toolbar" id="rec-meta-pills">
          ${D.recommender.curatedMeta.map((m, i) => `<button class="pill-btn ${i === state.recMetaIdx ? 'active' : ''}" data-mi="${i}">${esc(m.name)} (${pct(m.heldOutMetrics.battles600Wr, 1)})</button>`).join('')}
        </div>
        <div id="rec-meta-detail"></div>
      </div>
    `;

    $$('.rec-row').forEach(r => r.addEventListener('click', () => { state.recProfileIdx = +r.dataset.idx; renderRecommender(); }));
    $$('#rec-meta-pills .pill-btn').forEach(b => b.addEventListener('click', () => { state.recMetaIdx = +b.dataset.mi; state.recSubSlot = 0; renderRecMetaDetail(); $$('#rec-meta-pills .pill-btn').forEach(x => x.classList.toggle('active', +x.dataset.mi === state.recMetaIdx)); }));
    renderRecMetaDetail();
  }

  function miniRecTeam(title, t, badgeCls, wr, to) {
    return `
      <div style="padding:10px 12px;border-radius:6px;background:rgba(11,18,21,0.58);border:1px solid var(--hair)">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:7px;flex-wrap:wrap">
          <span class="badge ${badgeCls}">${esc(title)}</span>
          <span class="num" style="font-size:12px;color:var(--parchment)">胜率 <strong>${pct(wr, 1)}</strong> · 超时 ${pct(to, 1)}</span>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:6px">
          ${t.formation.map((id, i) => `<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 6px 2px 2px;background:var(--slate);border-radius:4px;font-size:11px"><img src="${heroImg(id)}" style="width:20px;height:24px;border-radius:3px;object-fit:cover">${POS_NAMES[i]}·${esc(heroMap[id] ? heroMap[id].name : id)}</span>`).join('')}
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap">
          ${t.equippedTreasures.map(tid => `<span class="relic-chip" style="font-size:10.5px;padding:2px 6px 2px 3px"><img src="${treasImg(tid)}" style="width:16px;height:16px">${esc(treasMap[tid] ? treasMap[tid].name : tid)}</span>`).join('')}
        </div>
      </div>
    `;
  }

  function renderRecMetaDetail() {
    const m = D.recommender.curatedMeta[state.recMetaIdx];
    const subInfo = m.substitutes[String(state.recSubSlot)];
    const fs = D.assets.featureShots || {};
    const recGallery = [fs.rec_best, fs.rec_counter, fs.rec_meta].filter(Boolean);

    $('#rec-meta-detail').innerHTML = `
      <div class="grid-12-8">
        <div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px">
            <span class="badge b-origin">${esc(m.tier)}</span>
            <strong style="font-size:16px">${esc(m.name)}</strong>
            <span class="badge b-jade num">600场 ${pct(m.heldOutMetrics.battles600Wr, 1)}</span>
            <span class="badge b-prism num">F96–120 ${pct(m.heldOutMetrics.f96_120Wr, 1)} · 50%线 F${m.heldOutMetrics.maxFloorGe50Wr}</span>
          </div>
          <p style="margin:0 0 10px;font-size:12.5px;color:var(--silk)">${esc(m.coreStrategy)} · 适用：${esc(m.applicableScenarios.join(' / '))}</p>
          <div class="sandtable">
            <div class="sand-row">
              <div class="sand-row-lbl">前排</div>
              ${m.formation.slice(0, 3).map((hid, i) => metaSeatBtn(hid, i)).join('')}
            </div>
            <div class="sand-row">
              <div class="sand-row-lbl">后排</div>
              ${m.formation.slice(3, 6).map((hid, i) => metaSeatBtn(hid, i + 3)).join('')}
            </div>
          </div>
          <div class="loadout-strip" style="margin-top:10px">
            ${m.treasures.map((tid, i) => `<span class="relic-chip"><img src="${treasImg(tid)}" alt="">${esc(m.treasureNames[i])}</span>`).join('')}
          </div>
          <div class="loadout-strip" style="margin-top:5px">
            ${m.scrollNames.map(s => `<span class="scroll-chip">${esc(s)}</span>`).join('')}
          </div>
        </div>
        <div class="panel" style="background:rgba(11,18,21,0.65)">
          <strong style="color:var(--gilt);font-size:13.5px;display:block;margin-bottom:8px">缺卡平替实时测算：若缺少【${POS_NAMES[state.recSubSlot]} · ${esc(subInfo.replacedName)}】</strong>
          <div class="stack" style="gap:8px">
            ${subInfo.top3Substitutes.map((s, k) => `
              <button class="seat-slot rec-sub-jump" data-hid="${s.id}" style="padding:8px 10px">
                <img src="${heroImg(s.id)}" alt="${esc(s.name)}" style="width:40px;height:46px">
                <div style="flex:1;min-width:0">
                  <div class="seat-name">#${k + 1} ${esc(s.name)} <span class="badge b-muted">${ROLE_CN[s.role] || s.role}</span></div>
                  <div class="seat-pos num" style="margin-top:3px;color:var(--jade)">适配分 ${s.fitScore.toFixed(1)} · 与其余 5 将平均协同 ${pp(s.avgPairLift, 2)}</div>
                </div>
              </button>
            `).join('')}
          </div>
        </div>
      </div>
      ${recGallery.length ? `
        <div style="margin-top:14px;padding-top:14px;border-top:1px solid var(--hair)">
          <div style="font-size:12.5px;color:var(--gilt);font-weight:600;margin-bottom:8px">V6.1 实机推荐界面三模式截图实证（点击任意图片全屏放大）</div>
          <div class="grid-3">
            ${recGallery.map(sh => `
              <figure style="margin:0;background:#0a1013;border:1px solid var(--hair-strong);border-radius:6px;overflow:hidden">
                <img src="${sh.uri}" alt="${esc(sh.label)}" class="zoomable-img" data-caption="${esc(sh.label)}" style="width:100%;display:block;cursor:zoom-in">
                <figcaption style="padding:6px 9px;font-size:11.5px;color:var(--silk)">${esc(sh.label)}</figcaption>
              </figure>
            `).join('')}
          </div>
        </div>
      ` : ''}
    `;
    $$('#rec-meta-detail .meta-seat').forEach(b => b.addEventListener('click', () => { state.recSubSlot = +b.dataset.slot; renderRecMetaDetail(); }));
    $$('#rec-meta-detail .rec-sub-jump').forEach(b => b.addEventListener('click', () => openHeroDrawer(b.dataset.hid)));
    bindZoomables();
  }

  function metaSeatBtn(hid, slot) {
    const h = heroMap[hid];
    const active = slot === state.recSubSlot;
    return `<button class="seat-slot meta-seat" data-slot="${slot}" style="${active ? 'border-color:var(--gilt);background:rgba(229,185,97,0.14)' : ''}"><img src="${heroImg(hid)}" alt=""><div style="min-width:0"><div class="seat-pos">${POS_NAMES[slot]}${active ? ' · 平替中' : ''}</div><div class="seat-name">${esc(h ? h.name : hid)}</div></div></button>`;
  }

  // ---------- SECTION 7: Copy & Information UX Showcase ----------
  function renderCopySection() {
    const presets = [
      { label: '女娲 · 造化生机 (V6.1)', text: '【造化】每轮初为气血比例最低的队友恢复10%气血、净化1个减益并叠加1层造化（最多5层）：持有即减直伤8%，满3层轮末回血6%，满5层可耗尽全部层数抵挡致命伤并回30%气血。\n【补天契】自动与己方核心输出结契，每轮叠加1层（最多3层，每层直伤+9%）；满层受击存活且气血≤35%时，消耗2层为其净化1个减益并恢复18%气血。女娲离场则断契。' },
      { label: '赵公明 · 定海神珠 (V6.1)', text: '若有至少2层财气，先消耗2层为气血比例最低且无不屈的队友赋予2轮不屈。穿透前排打击单体，造成240%水伤、眩晕1轮并窃取至多35点怒气；同时全队获得自身攻击力125%护盾并增攻18%，持续2轮。' },
      { label: '通天教主 · 诛仙剑阵 (V6.1)', text: '万剑齐发横扫全体，造成210%金伤并引爆全部剑印（每层额外造成42%真实伤害）；若目标身带灼烧则触发真火熔甲并施加22%破甲（每将对每敌每轮限1次）。' },
      { label: '闻仲 · 九霄神雷 (V6.1)', text: '引动九霄神雷打击全体，造成185%雷伤并施加感电2轮；命中潮湿目标触发水雷感电并削减30点怒气，封法主目标1轮。' },
    ];
    const tabs = [
      ['all', `全部精修样例 (${D.copy.beforeAfter.length})`],
      ['display', '实机显示与证道'],
      ['skills', '神将技能与被动'],
      ['loadout', '灵宝与秘卷'],
      ['stages', '战役无尽与敌情'],
      ['ux', '局外养成与战力'],
    ];

    $('#sec-copy-mount').innerHTML = `
      <div class="panel panel-gilt" style="margin-bottom:16px">
        <div class="panel-head">
          <div>
            <h3 class="panel-title">V6.1 语义高亮引擎实时演练台（复刻 src/ui/richText.ts 单遍转义分词器）</h3>
            <p class="panel-sub">青字动态倍率 (.kw-scale) · 碧玉援护 (.kw-aid) · 朱砂控场 (.kw-ctrl) · 六行元素色 · 弱化上限括号 (.kw-note)，零改图大幅提速扫读</p>
          </div>
        </div>
        <div class="toolbar" id="rt-presets">
          ${presets.map((p, i) => `<button class="pill-btn ${i === 0 ? 'active' : ''}" data-pi="${i}">${esc(p.label)}</button>`).join('')}
        </div>
        <div class="grid-2">
          <div>
            <div style="font-size:11.5px;color:var(--silk);margin-bottom:5px">原始纯文本输入（可自由编辑测试任意技能文案）</div>
            <textarea id="rt-input" class="input-ctrl" style="width:100%;min-height:118px;resize:vertical;line-height:1.6">${esc(presets[0].text)}</textarea>
          </div>
          <div>
            <div style="font-size:11.5px;color:var(--jade);margin-bottom:5px">V6.1 实机渲染效果（WCAG AA ≥4.5:1 玄松漆底）</div>
            <div class="richtext-stage" id="rt-output"></div>
          </div>
        </div>
      </div>

      <div class="panel" style="margin-bottom:16px">
        <div class="panel-head">
          <div>
            <h3 class="panel-title">精选 Before (V6.0) → After (V6.1) 文案与信息体验改造卡片</h3>
            <p class="panel-sub">全游累计审计 ${D.copy.totalIssues} 项问题（${D.copy.bySev.P0} P0 + ${D.copy.bySev.P1} P1 + ${D.copy.bySev.P2} P2），全部源码闭环</p>
          </div>
        </div>
        <div class="seg-group" id="copy-tab-seg" style="margin-bottom:12px">
          ${tabs.map(([k, lbl]) => `<button class="seg-btn ${state.copyTab === k ? 'active' : ''}" data-ct="${k}">${lbl}</button>`).join('')}
        </div>
        <div class="stack" id="copy-cards-list"></div>
      </div>

      <div class="grid-2">
        <div class="panel">
          <div class="panel-head"><h3 class="panel-title">全游 12 项核心术语统一标准表</h3></div>
          <div class="table-wrap"><table class="obs-table">
            <thead><tr><th>概念</th><th>V6.1 唯一标准</th><th>V6.0 分裂变体</th></tr></thead>
            <tbody>${D.copy.terminology.map(t => `<tr><td style="font-weight:600">${esc(t.concept)}</td><td style="color:var(--jade);font-weight:700">${esc(t.standard)}</td><td style="color:var(--silk);font-size:11.5px">${esc(t.before)}</td></tr>`).join('')}</tbody>
          </table></div>
        </div>
        <div class="panel">
          <div class="panel-head"><h3 class="panel-title">战斗 HUD 全部 22 种状态精准悬停提示矩阵 (statusDetail)</h3></div>
          <div class="table-wrap" style="max-height:430px;overflow-y:auto"><table class="obs-table">
            <thead><tr><th>状态名</th><th>分类</th><th>V6.1 完整机制提示</th></tr></thead>
            <tbody>${D.copy.statuses22.map(s => `<tr><td style="font-weight:700;color:var(--gilt);white-space:nowrap">${esc(s[1])}</td><td><span class="badge b-muted">${esc(s[2])}</span></td><td>${formatSkillText(s[3], false)}</td></tr>`).join('')}</tbody>
          </table></div>
        </div>
      </div>
      ${(() => {
        const fs = D.assets.featureShots || {};
        const shots = [fs.copy_nuwa, fs.copy_inspect, fs.copy_power].filter(Boolean);
        return shots.length ? `
          <div class="panel" style="margin-top:16px">
            <div class="panel-head"><h3 class="panel-title">V6.1 实机文案与语义高亮界面截图实证（点击全屏放大）</h3></div>
            <div class="grid-3">
              ${shots.map(sh => `
                <figure style="margin:0;background:#0a1013;border:1px solid var(--hair-strong);border-radius:6px;overflow:hidden">
                  <img src="${sh.uri}" alt="${esc(sh.label)}" class="zoomable-img" data-caption="${esc(sh.label)}" style="width:100%;display:block;cursor:zoom-in">
                  <figcaption style="padding:6px 9px;font-size:11.5px;color:var(--silk)">${esc(sh.label)}</figcaption>
                </figure>
              `).join('')}
            </div>
          </div>
        ` : '';
      })()}
    `;

    const updateRt = () => { $('#rt-output').innerHTML = formatSkillText($('#rt-input').value, true); };
    $('#rt-input').addEventListener('input', updateRt);
    $$('#rt-presets .pill-btn').forEach(b => b.addEventListener('click', () => {
      $$('#rt-presets .pill-btn').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      $('#rt-input').value = presets[+b.dataset.pi].text;
      updateRt();
    }));
    updateRt();

    $$('#copy-tab-seg .seg-btn').forEach(b => b.addEventListener('click', () => { state.copyTab = b.dataset.ct; renderCopyCards(); $$('#copy-tab-seg .seg-btn').forEach(x => x.classList.toggle('active', x.dataset.ct === state.copyTab)); }));
    renderCopyCards();
  }

  function renderCopyCards() {
    const items = D.copy.beforeAfter.filter(x => state.copyTab === 'all' || x.tab === state.copyTab);
    $('#copy-cards-list').innerHTML = items.map(c => `
      <div style="padding:12px 14px;border:1px solid var(--hair);border-radius:6px;background:rgba(11,18,21,0.52)">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div><span class="badge ${c.severity === 'P0' ? 'b-p0' : 'b-p1'}">${c.severity}</span> <strong style="margin-left:6px">${esc(c.title)}</strong></div>
          <code style="font-size:11px;color:var(--silk-dim)">${esc(c.file)}</code>
        </div>
        <div class="copy-diff-grid">
          <div class="copy-box copy-before"><div style="font-size:11px;color:var(--cinnabar);font-weight:700;margin-bottom:4px">V6.0 修改前</div>${esc(c.before)}</div>
          <div class="copy-box copy-after"><div style="font-size:11px;color:var(--jade);font-weight:700;margin-bottom:4px">V6.1 精修后（含语义高亮）</div>${formatSkillText(c.after, true)}</div>
        </div>
      </div>
    `).join('');
  }

  // ---------- SECTION 8: Bug Audit & Visual Before/After Lab ----------
  function renderAuditVisual() {
    renderBugList();
    renderVisualLab();
    renderVisualLedger();
  }

  function renderBugList() {
    const cats = ['all', ...Array.from(new Set(D.bugs.map(b => b.category)))];
    $('#bug-controls').innerHTML = `
      <div class="seg-group" id="bug-sev-seg">
        ${['all', 'P1', 'P2'].map(s => `<button class="seg-btn ${state.bugSev === s ? 'active' : ''}" data-s="${s}">${s === 'all' ? `全部 (${D.bugs.length})` : s}</button>`).join('')}
      </div>
      <select class="select-ctrl" id="bug-cat-sel">${cats.map(c => `<option value="${c}" ${state.bugCat === c ? 'selected' : ''}>${c === 'all' ? '全部分类' : c}</option>`).join('')}</select>
      <input type="search" class="input-ctrl" id="bug-search" placeholder="搜索 Bug ID / 文件 / 关键词…" value="${esc(state.bugSearch)}" style="width:200px">
      <span class="badge b-jade">0 P0 · 15/15 已修复并纳入 Vitest 回归</span>
    `;
    $$('#bug-sev-seg .seg-btn').forEach(b => b.addEventListener('click', () => { state.bugSev = b.dataset.s; renderBugList(); }));
    $('#bug-cat-sel').addEventListener('change', e => { state.bugCat = e.target.value; renderBugList(); });
    $('#bug-search').addEventListener('input', e => { state.bugSearch = e.target.value.trim(); renderBugList(); });

    const list = D.bugs.filter(b => {
      if (state.bugSev !== 'all' && b.severity !== state.bugSev) return false;
      if (state.bugCat !== 'all' && b.category !== state.bugCat) return false;
      if (state.bugSearch && !`${b.id} ${b.file} ${b.summary} ${b.fixSummary}`.toLowerCase().includes(state.bugSearch.toLowerCase())) return false;
      return true;
    });

    $('#bug-list').innerHTML = list.map((b, idx) => `
      <details class="bug-row" ${idx === 0 ? 'open' : ''}>
        <summary>
          <span class="badge ${b.severity === 'P1' ? 'b-p1' : 'b-p2'}">${b.severity}</span>
          <strong style="color:var(--gilt)" class="num">${esc(b.id)}</strong>
          <span style="flex:1;min-width:220px;font-weight:600">${esc(b.summary)}</span>
          <code style="font-size:11px;color:var(--silk-dim)">${esc(b.file)}:${esc(b.lines)}</code>
          <span class="badge b-jade">已修复</span>
        </summary>
        <div class="bug-body">
          <div><strong style="color:var(--cinnabar)">根因定位：</strong>${esc(b.rootCause)}</div>
          <div><strong style="color:var(--jade)">V6.1 修复实现：</strong>${esc(b.fixSummary)} <span class="badge b-prism" style="margin-left:6px">${esc(b.test)}</span></div>
          <div><strong style="color:var(--silk)">自动化复现：</strong><code>${esc(b.repro)}</code></div>
        </div>
      </details>
    `).join('');
  }

  function renderVisualLab() {
    const comps = D.visual.comparisons;
    if (!comps.length) return;
    if (state.visIdx >= comps.length) state.visIdx = 0;
    const cur = comps[state.visIdx];
    const hasPair = Boolean(cur.afterUri);

    $('#vis-lab-mount').innerHTML = `
      <div class="toolbar" style="margin-bottom:10px">
        ${comps.map((c, i) => `<button class="pill-btn ${i === state.visIdx ? 'active' : ''}" data-vi="${i}">${esc(c.issueId)} · ${esc(c.viewport)}</button>`).join('')}
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:10px">
        <div>
          <strong style="font-size:14.5px;color:var(--gilt)">${esc(cur.issueId)} · ${esc(cur.title)}</strong>
          <div style="font-size:12px;color:var(--silk);margin-top:2px">视口：${esc(cur.viewport)} · 修复方案：${esc(D.visual.fixMap[cur.issueId] || '')}</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          ${hasPair ? '<span class="badge b-jade">已载入 V6.0 / V6.1 实机对照 · 拖动中线对比</span>' : '<span class="badge b-origin">当前展示 V6.0 实机基线 · V6.1 After 截屏落盘后重跑 build_report.mjs 自动启用对比滑块</span>'}
          <button class="copy-btn" id="ba-zoom-btn">全屏放大检视</button>
        </div>
      </div>

      <div class="ba-stage" id="ba-stage" tabindex="0" aria-label="视觉前后对比画布">
        <img class="ba-img" src="${cur.beforeUri}" alt="V6.0 基线">
        <span class="ba-tag left">V6.0 基线 (${esc(cur.viewport)})</span>
        ${hasPair ? `
          <div class="ba-after-wrap" id="ba-after-wrap" style="clip-path:inset(0 0 0 ${state.baSplit}%)">
            <img class="ba-img" src="${cur.afterUri}" alt="V6.1 修复后">
          </div>
          <span class="ba-tag right">V6.1 修复后</span>
          <div class="ba-handle" id="ba-handle" style="left:${state.baSplit}%"><div class="ba-knob">⇄</div></div>
        ` : ''}
      </div>
    `;

    $$('#vis-lab-mount .pill-btn').forEach(b => b.addEventListener('click', () => { state.visIdx = +b.dataset.vi; renderVisualLab(); }));
    $('#ba-zoom-btn').addEventListener('click', () => openLightbox(hasPair ? cur.afterUri : cur.beforeUri, `${cur.issueId} · ${cur.title} (${hasPair ? 'V6.1 修复后' : 'V6.0 基线'})`));

    if (hasPair) {
      const stage = $('#ba-stage');
      const wrap = $('#ba-after-wrap');
      const handle = $('#ba-handle');
      let dragging = false;
      const setSplit = pctVal => {
        state.baSplit = Math.max(2, Math.min(98, pctVal));
        wrap.style.clipPath = `inset(0 0 0 ${state.baSplit}%)`;
        handle.style.left = `${state.baSplit}%`;
      };
      const onMove = clientX => {
        const rect = stage.getBoundingClientRect();
        setSplit(((clientX - rect.left) / rect.width) * 100);
      };
      stage.addEventListener('pointerdown', e => { dragging = true; stage.setPointerCapture(e.pointerId); onMove(e.clientX); });
      stage.addEventListener('pointermove', e => { if (dragging) onMove(e.clientX); });
      stage.addEventListener('pointerup', () => { dragging = false; });
      stage.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft') setSplit(state.baSplit - 4);
        if (e.key === 'ArrowRight') setSplit(state.baSplit + 4);
      });
    }
  }

  function renderVisualLedger() {
    $('#vis-ledger-mount').innerHTML = `<div class="table-wrap"><table class="obs-table">
      <thead><tr><th>编号</th><th>级别</th><th>影响视口</th><th>页面/场景</th><th>V6.0 视觉缺陷与 V6.1 修复说明</th><th>源码模块</th></tr></thead>
      <tbody>${D.visual.issues.map(v => `<tr>
        <td class="num" style="font-weight:700;color:var(--gilt);white-space:nowrap">${esc(v.id)}</td>
        <td><span class="badge ${v.severity === 'P1' ? 'b-p1' : 'b-p2'}">${v.severity}</span></td>
        <td style="font-size:11.5px;color:var(--prism)">${esc(v.viewport)}</td>
        <td style="font-weight:600">${esc(v.screenOrHero)}</td>
        <td style="font-size:12px"><div style="color:var(--silk);margin-bottom:4px">${esc(v.description.slice(0, 145))}${v.description.length > 145 ? '…' : ''}</div><div style="color:var(--jade)">✓ V6.1：${esc(v.fixSummary)}</div></td>
        <td style="font-size:11px;color:var(--silk-dim)"><code>${esc(v.likelySourceFiles.join('\n'))}</code></td>
      </tr>`).join('')}</tbody>
    </table></div>`;
  }

  // ---------- SECTION 9: Perf, Bundle, Soak & Compatibility ----------
  function renderPerfSection() {
    const metrics = {
      bootWallMs: { lbl: '启动进入耗时 (ms)', lowerBetter: true, fmt: v => `${v.toFixed(0)} ms` },
      startBattleMs: { lbl: '开战挂载 startBattle (ms)', lowerBetter: true, fmt: v => `${v.toFixed(1)} ms` },
      frame0RafMs: { lbl: '首帧 Frame 0 rAF (ms)', lowerBetter: true, fmt: v => `${v.toFixed(1)} ms` },
      steadyMaxRafMs: { lbl: '稳态峰值 Steady Max (ms)', lowerBetter: true, fmt: v => `${v.toFixed(1)} ms` },
      midBattleUploads: { lbl: '局中纹理上传次数', lowerBetter: true, fmt: v => `${v}` },
      evictions: { lbl: 'LRU 驱逐抖动次数', lowerBetter: true, fmt: v => `${v}` },
      peakTextureMiB: { lbl: '峰值显存 Peak MiB', lowerBetter: true, fmt: v => `${v.toFixed(1)} MiB` },
    };
    const m = metrics[state.perfMetric];
    const cases = D.perf.v60Summary;
    const v61Map = Object.create(null);
    D.perf.v61Summary.forEach(c => { v61Map[c.case] = c; });
    const maxVal = Math.max(1, ...cases.map(c => Math.max(c[state.perfMetric] || 0, (v61Map[c.case] && v61Map[c.case][state.perfMetric]) || 0))) * 1.16;

    const W = 720, rowH = 42, padL = 112, padR = 86, padT = 18, padB = 18;
    const H = padT + cases.length * rowH + padB;
    const xW = W - padL - padR;

    const perfSvg = cases.map((c, i) => {
      const y = padT + i * rowH;
      const v0 = c[state.perfMetric] || 0;
      const v1 = v61Map[c.case] ? (v61Map[c.case][state.perfMetric] || 0) : 0;
      const w0 = (v0 / maxVal) * xW, w1 = (v1 / maxVal) * xW;
      const better = v1 <= v0;
      return `
        <text x="${padL - 10}" y="${y + 20}" text-anchor="end" fill="#f0e6d2" font-size="11.5" font-weight="600">${esc(c.case)}</text>
        <rect x="${padL}" y="${y + 4}" width="${Math.max(2, w0).toFixed(1)}" height="11" rx="2" fill="#9ab0b8" opacity="0.65"/>
        <text x="${(padL + w0 + 6).toFixed(1)}" y="${y + 13}" fill="#9ab0b8" font-size="10.5" class="num">V6.0: ${m.fmt(v0)}</text>
        <rect x="${padL}" y="${y + 18}" width="${Math.max(2, w1).toFixed(1)}" height="11" rx="2" fill="${better ? '#4fd4b5' : '#e5b961'}"/>
        <text x="${(padL + w1 + 6).toFixed(1)}" y="${y + 27}" fill="${better ? '#4fd4b5' : '#e5b961'}" font-size="10.5" font-weight="700" class="num">V6.1: ${m.fmt(v1)}</text>
      `;
    }).join('');

    const b60 = D.perf.v60Bundle, b61 = D.perf.v61Bundle;
    const topChunks = b61.jsFiles.slice().sort((a, b) => b.rawBytes - a.rawBytes).slice(0, 10);

    // Soak SVG
    const s60 = D.perf.v60Soak || [], s61 = D.perf.v61Soak || [];
    const sW = 540, sH = 190, spL = 46, spR = 20, spT = 18, spB = 30;
    const sMaxY = 14;
    const sx = i => spL + (i / Math.max(1, Math.max(s60.length, s61.length) - 1)) * (sW - spL - spR);
    const sy = v => spT + (1 - v / sMaxY) * (sH - spT - spB);
    const soakSvg = `<svg viewBox="0 0 ${sW} ${sH}" class="chart-svg">
      ${[0, 4, 8, 12].map(g => `<line x1="${spL}" y1="${sy(g)}" x2="${sW - spR}" y2="${sy(g)}" stroke="rgba(240,230,210,0.08)"/><text x="${spL - 6}" y="${sy(g) + 4}" text-anchor="end" fill="#6f868f" font-size="10">${g} MB</text>`).join('')}
      ${s60.length ? `<polyline fill="none" stroke="#9ab0b8" stroke-width="2" stroke-dasharray="4,3" points="${s60.map((p, i) => `${sx(i).toFixed(1)},${sy(p.heapMB).toFixed(1)}`).join(' ')}"/>` : ''}
      ${s61.length ? `<polyline fill="none" stroke="#4fd4b5" stroke-width="2.4" points="${s61.map((p, i) => `${sx(i).toFixed(1)},${sy(p.heapMB).toFixed(1)}`).join(' ')}"/>` : ''}
      ${s61.map((p, i) => `<circle cx="${sx(i).toFixed(1)}" cy="${sy(p.heapMB).toFixed(1)}" r="4" fill="#4fd4b5"/><text x="${sx(i).toFixed(1)}" y="${(sy(p.heapMB) - 8).toFixed(1)}" text-anchor="middle" fill="#4fd4b5" font-size="10">${p.heapMB.toFixed(2)}</text><text x="${sx(i).toFixed(1)}" y="${sH - 8}" text-anchor="middle" fill="#9ab0b8" font-size="10">第${p.battle}战</text>`).join('')}
    </svg>`;

    const soakSpan = s61.length >= 2 ? `${s61[0].heapMB.toFixed(2)}→${s61[s61.length - 1].heapMB.toFixed(2)} MB` : '持平';

    $('#sec-perf-mount').innerHTML = `
      <div class="panel panel-gilt" style="margin-bottom:16px">
        <div class="panel-head">
          <div>
            <h3 class="panel-title">安静窗口 6 视口/倍速 V6.0 vs V6.1 实机性能 A/B 对比</h3>
            <p class="panel-sub">数据源：V6.0 <code>bench_v60_quiet.json</code> vs V6.1 <code>${esc(D.meta.benchSource)}</code>（每项 2 轮重复均值；首行 1366×768 1× 含 r0 冷启着色器首次编译，r1 暖启 Boot 为 1,274→286 ms、Frame0 为 74.9→71.9 ms）</p>
          </div>
          <span class="badge b-jade">已动态读取实机 JSON</span>
        </div>
        <div class="seg-group" id="perf-met-seg" style="margin-bottom:12px">
          ${Object.entries(metrics).map(([k, cfg]) => `<button class="seg-btn ${state.perfMetric === k ? 'active' : ''}" data-pm="${k}">${cfg.lbl}</button>`).join('')}
        </div>
        <div class="chart-box"><svg viewBox="0 0 ${W} ${H}" class="chart-svg">${perfSvg}</svg></div>
        <div class="table-wrap" style="margin-top:12px">
          <table class="obs-table">
            <thead><tr><th>视口/倍速</th><th class="num">Boot (V6.0→V6.1)</th><th class="num">startBattle</th><th class="num">Frame0 rAF</th><th class="num">稳态 P99</th><th class="num">Evictions</th><th class="num">Peak VRAM</th></tr></thead>
            <tbody>${cases.map((c, ci) => {
              const v1 = v61Map[c.case] || {};
              const coldTag = ci === 0 ? ' <small style="color:var(--parchment-dim)">(含r0冷启)</small>' : '';
              return `<tr>
                <td style="font-weight:600">${esc(c.case)}${coldTag}</td>
                <td class="num">${c.bootWallMs.toFixed(0)} → <strong style="color:var(--jade)">${(v1.bootWallMs || 0).toFixed(0)} ms</strong></td>
                <td class="num">${c.startBattleMs.toFixed(1)} → <strong style="color:var(--jade)">${(v1.startBattleMs || 0).toFixed(1)} ms</strong></td>
                <td class="num">${c.frame0RafMs.toFixed(1)} → ${(v1.frame0RafMs || 0).toFixed(1)} ms</td>
                <td class="num">${c.rafP99Ms.toFixed(2)} → ${(v1.rafP99Ms || 0).toFixed(2)} ms</td>
                <td class="num">${c.evictions} → <strong style="color:var(--jade)">${v1.evictions}</strong></td>
                <td class="num">${c.peakTextureMiB.toFixed(1)} → ${(v1.peakTextureMiB || 0).toFixed(1)} MiB</td>
              </tr>`;
            }).join('')}</tbody>
          </table>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:16px">
        <div class="panel">
          <div class="panel-head">
            <div>
              <h3 class="panel-title">主包体积瘦身与 24 块按需分包图谱</h3>
              <p class="panel-sub">首屏入口 JS 1,064 → 466 KiB（-56.2%，消除 Vite >500KB 警告）；首屏 CSS 305 → 53 KiB（-82.6%）</p>
            </div>
          </div>
          <div class="stack" style="gap:10px;margin-bottom:12px">
            ${bundleCompareBar('首屏入口 JS (Raw)', b60.entryJsRawBytes / 1024, b61.entryJsRawBytes / 1024, 1100)}
            ${bundleCompareBar('首屏入口 JS (Gzip)', b60.entryJsGzipBytes / 1024, b61.entryJsGzipBytes / 1024, 420)}
            ${bundleCompareBar('首屏入口 CSS (Raw)', b60.entryCssRawBytes / 1024, b61.entryCssRawBytes / 1024, 320)}
          </div>
          <div class="table-wrap"><table class="obs-table">
            <thead><tr><th>V6.1 核心/懒加载 JS 分块 (Top 10 / 共 ${b61.jsChunkCount} 块)</th><th class="num">Raw KiB</th><th class="num">Gzip KiB</th></tr></thead>
            <tbody>${topChunks.map(f => `<tr><td><code>${esc(f.name)}</code></td><td class="num">${(f.rawBytes / 1024).toFixed(1)}</td><td class="num">${(f.gzipBytes / 1024).toFixed(1)}</td></tr>`).join('')}</tbody>
          </table></div>
        </div>
        <div class="panel">
          <div class="panel-head">
            <div>
              <h3 class="panel-title">连战压力浸泡稳定性（0 内存泄漏 · 0 WebGL 错误）</h3>
              <p class="panel-sub">连续 5 战安静窗口浸泡（V6.1 碧玉 ${soakSpan} 持平）+ 10 战全界面循环 GC 浸泡（10.7→11.55 MB）</p>
            </div>
          </div>
          ${soakSvg}
          <div class="tier-item" style="margin-top:10px">
            <div class="tier-item-label">10 战深度浸泡验收指标（profile_trace_v60 & bench_v61）</div>
            <div style="font-size:12px;color:var(--parchment-dim);margin-top:4px">Post-GC 堆内存：<strong>10.70 → 11.55 MB</strong>（零增长趋势） · 活跃 DOM 节点：<strong>458–470</strong> · 音频通道严格封顶 <strong>≤ 6 路</strong> · WebGL 错误：<strong>0</strong> · 离线单文件 Blob-URL 动态分块已在 Chrome + Firefox <code>file://</code> 双通。</div>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div>
            <h3 class="panel-title">跨浏览器、视口与离线单文件兼容性矩阵（${D.perf.compatCases.filter(c => c.ok).length} / ${D.perf.compatCases.length} 全通）</h3>
            <p class="panel-sub">数据源：<code>${esc(D.perf.compatSource)}</code> · 覆盖 HTTP 与 file:// 离线包、WebGL2、WebAudio 24 SFX、持久化存档与减弱动态效果</p>
          </div>
          <span class="badge b-origin">诚实边界：本机未装 Edge / WebKit / 实机手机</span>
        </div>
        <div class="table-wrap"><table class="obs-table">
          <thead><tr><th>浏览器引擎</th><th>模式</th><th>视口</th><th>特性</th><th class="num">就绪耗时</th><th>WebGL2 / 音频</th><th>持久化 / 溢出</th><th>结论</th></tr></thead>
          <tbody>${D.perf.compatCases.map(c => `<tr>
            <td style="font-weight:600">${esc(c.engine)}</td>
            <td><span class="badge ${c.mode === 'offline' ? 'b-origin' : 'b-muted'}">${c.mode === 'offline' ? 'file:// 离线' : 'HTTP'}</span></td>
            <td class="num">${esc(c.viewport)}</td>
            <td style="font-size:11.5px;color:var(--silk)">${c.touch ? '触控' : '桌面'}${c.reducedMotion ? ' · 减动效' : ''}</td>
            <td class="num">${(c.readyMs / 1000).toFixed(2)} s</td>
            <td style="font-size:11.5px">${esc(c.env.qualityTier)} / err:${c.env.glError} · SFX ${c.audio.sfxLoaded}</td>
            <td style="font-size:11.5px">${c.persistenceOk === true ? '重载一致' : '—'} · 0 溢出 · ${c.externalRequests.length} 外链</td>
            <td><span class="badge ${c.ok ? 'b-jade' : 'b-cinnabar'}">${c.ok ? 'PASS' : 'FAIL'}</span></td>
          </tr>`).join('')}</tbody>
        </table></div>
      </div>
    `;
    $$('#perf-met-seg .seg-btn').forEach(b => b.addEventListener('click', () => { state.perfMetric = b.dataset.pm; renderPerfSection(); }));
  }

  function bundleCompareBar(label, v60, v61, max) {
    const pctDrop = ((1 - v61 / v60) * 100).toFixed(1);
    return `<div>
      <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px"><span>${esc(label)}</span><span class="num">${v60.toFixed(1)} → <strong style="color:var(--jade)">${v61.toFixed(1)} KiB</strong> (-${pctDrop}%)</span></div>
      <div class="bar-track" style="height:7px;margin-bottom:3px"><div class="bar-fill" style="width:${(v60 / max * 100).toFixed(1)}%;background:#7c939c"></div></div>
      <div class="bar-track" style="height:7px"><div class="bar-fill" style="width:${(v61 / max * 100).toFixed(1)}%;background:var(--jade)"></div></div>
    </div>`;
  }

  // ---------- SECTION 10: Methodology, Seeds & Reproducibility ----------
  function renderMethodology() {
    const bc = D.meta.battleCounts;
    $('#sec-method-mount').innerHTML = `
      <div class="grid-2" style="margin-bottom:16px">
        <div class="panel panel-gilt">
          <div class="panel-head"><h3 class="panel-title">${fmtInt(bc.grandTotal)} 场实测明细账本（精准策略 vs 快速预筛严格分层）</h3></div>
          <div class="table-wrap"><table class="obs-table">
            <thead><tr><th>实验模块</th><th class="num">精准 autoPlanner</th><th class="num">快速引擎预筛</th><th class="num">小计</th></tr></thead>
            <tbody>
              ${bc.items.map(it => `<tr><td>${esc(it.label)}</td><td class="num">${fmtInt(it.exact)}</td><td class="num">${fmtInt(it.fast)}</td><td class="num" style="font-weight:700">${fmtInt(it.exact + it.fast)}</td></tr>`).join('')}
              <tr style="background:rgba(229,185,97,0.10)"><td><strong>全研究总计</strong></td><td class="num" style="color:var(--gilt);font-weight:700">${fmtInt(bc.coreExact + bc.recExact + bc.fuzzExact)}</td><td class="num" style="color:var(--prism);font-weight:700">${fmtInt(bc.coreFast)}</td><td class="num" style="color:var(--jade);font-weight:700">${fmtInt(bc.grandTotal)}</td></tr>
            </tbody>
          </table></div>
        </div>
        <div class="panel">
          <div class="panel-head"><h3 class="panel-title">防泄漏种子隔离协议 & 自动化质量门禁</h3></div>
          <div class="table-wrap"><table class="obs-table">
            <thead><tr><th>实验环节</th><th>确定性种子集合</th><th>防泄漏保障</th></tr></thead>
            <tbody>
              <tr><td>Exp1 全 26 将 MC / LOO</td><td class="num"><code>60100001</code> / <code>[317,1297,3201,7589]</code></td><td>V6.0 / Pass-1 / Final 100% 同种子对照</td></tr>
              <tr><td>Exp3 进化搜索训练池</td><td class="num"><code>101..1601</code> & <code>2111..4211</code></td><td>严格隔离于 Held-Out 评估集</td></tr>
              <tr><td>Exp3 双盲 V6.0 对照 Held-Out</td><td class="num"><code>90011..90617</code> (400 场/队)</td><td>进化阶段从未见过的独立验证种子</td></tr>
              <tr><td>Exp3 全新 V6.1 独立 Held-Out</td><td class="num"><code>91009..91381</code> (200 场/队)</td><td>彻底排除超参过拟合风险</td></tr>
              <tr><td>Exp4 52k 矩阵 & 首领热力图</td><td class="num"><code>60400001</code> / <code>80111..80513</code></td><td>全 325 对神将均达 2,280–2,515 场</td></tr>
              <tr><td>Vitest & Fuzz 确定性</td><td class="num"><strong>${D.meta.vitestTotal}/${D.meta.vitestTotal}</strong> 单测 · <strong>200/200</strong> 确定性</td><td><strong>500/500</strong> autoPlanner 零状态污染</td></tr>
            </tbody>
          </table></div>
        </div>
      </div>

      <div class="panel" style="margin-bottom:16px">
        <div class="panel-head">
          <div>
            <h3 class="panel-title">一键复制复现指令清单 (Windows PowerShell / Node / Python)</h3>
            <p class="panel-sub">在项目根目录直接执行即可逐项复现本观测台全部实验与产物</p>
          </div>
        </div>
        <div class="stack" style="gap:8px">
          ${D.repro.map((r, i) => `
            <div class="cmd-card">
              <div style="min-width:0;flex:1">
                <div style="font-size:11.5px;color:var(--silk);margin-bottom:3px"><span class="badge b-muted">${esc(r.group)}</span> ${esc(r.label)}</div>
                <div class="cmd-code">${esc(r.cmd)}</div>
              </div>
              <button class="copy-btn cmd-copy-btn" data-ci="${i}">复制命令</button>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="panel" style="border-color:rgba(229,185,97,0.34)">
        <h3 class="panel-title" style="color:var(--gilt);margin-bottom:8px">诚实局限说明与 V6.2 演进建议</h3>
        <ul style="margin:0;padding-left:18px;font-size:12.5px;color:var(--parchment-dim);display:grid;gap:6px">
          <li><strong>造化玉碟高层出场率轻度提醒（20/20）：</strong>虽然单宝胜率已由 45.8% 大幅回调至 24.0% 且不屈永动机彻底打破，但在极限满配 4 宝位中，「可循环抽 1 牌 + 回 1 灵 + 全维光环」依然是通用润滑最优解。V6.2 可为其余 5 件混沌至宝（尤其开天斧、混沌钟、鸿蒙尺）增设独特过牌/节奏词条以进一步分流。</li>
          <li><strong>跨端兼容性覆盖边界：</strong>本轮已在 Chrome 159、Playwright Chromium 1254 与 Firefox 1572 上验证 16/16 项 HTTP + <code>file://</code> 离线全通；因宿主机未安装 Microsoft Edge、WebKit/Safari 且未连接物理手机，V6.2 发布前建议在真实 iOS Safari 与 Android Chrome 上补做一次触控与地址栏 <code>100dvh</code> 手测。</li>
          <li><strong>首帧 Frame 0 性能持续精进：</strong>入口主包已砍半（1,064→466 KiB）且暖启提速 4.4×，后续可继续针对 1×/2× 首次挂载复杂战斗特效表（<code>bench_v61_quiet_v2.json</code>）与离线单文件预解码管线做增量优化。</li>
        </ul>
      </div>
    `;

    $$('.cmd-copy-btn').forEach(btn => btn.addEventListener('click', () => {
      const cmd = D.repro[+btn.dataset.ci].cmd;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(cmd).then(() => { btn.textContent = '已复制 ✓'; setTimeout(() => { btn.textContent = '复制命令'; }, 1600); });
      } else {
        const ta = document.createElement('textarea');
        ta.value = cmd;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        btn.textContent = '已复制 ✓';
        setTimeout(() => { btn.textContent = '复制命令'; }, 1600);
      }
    }));
  }

  // ---------- Lightbox & Scroll Spy ----------
  function openLightbox(src, caption) {
    const lb = $('#obs-lightbox');
    $('#lb-img').src = src;
    $('#lb-caption').textContent = caption || '';
    lb.classList.add('open');
  }
  function closeLightbox() { $('#obs-lightbox').classList.remove('open'); }
  function bindZoomables() {
    $$('.zoomable-img').forEach(img => {
      if (img.dataset.bound) return;
      img.dataset.bound = '1';
      img.addEventListener('click', () => openLightbox(img.src, img.dataset.caption || img.alt));
    });
  }

  function initScrollSpy() {
    const links = $$('.rail-link');
    const sections = links.map(l => $(l.getAttribute('href'))).filter(Boolean);
    const onScroll = () => {
      const y = window.scrollY + 130;
      let cur = sections[0];
      for (const s of sections) if (s.offsetTop <= y) cur = s;
      links.forEach(l => l.classList.toggle('active', cur && l.getAttribute('href') === `#${cur.id}`));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // ---------- Boot ----------
  $('#hero-drawer-backdrop').addEventListener('click', e => { if (e.target.id === 'hero-drawer-backdrop') closeHeroDrawer(); });
  $('#obs-lightbox').addEventListener('click', e => { if (e.target.id === 'obs-lightbox' || e.target.id === 'lb-close') closeLightbox(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeHeroDrawer(); closeLightbox(); }
  });

  renderOverview();
  renderCodexControls();
  renderCodexGrid();
  renderLineups();
  renderEcology();
  renderBalanceAnalytics();
  renderRecommender();
  renderCopySection();
  renderAuditVisual();
  renderPerfSection();
  renderMethodology();
  bindZoomables();
  initScrollSpy();
})();
