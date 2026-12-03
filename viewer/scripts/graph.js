// Force-directed graph on canvas.
// Exposes window.Graph with init, focusNode(id), selectEdge(id), setPhysics(bool),
// getNodeById, getEdgesForNode, etc.

(function () {
  // Clusters: the five sectors around the Solution hub. 2026-12-03 (decision
  // U13, option B): a cluster is shown by position and an ink ring around
  // its sector, no longer by color, so that color can mean type. These
  // colors survive only for getClusterColor, kept for callers outside this
  // repository; the viewer itself does not draw them.
  const CLUSTER_COLORS = {
    'Solution': '#D7263D',
    'Risk':     '#6B4C9A',
    'Context':  '#2E7D4F',
    'Programs': '#1E4DD8',
    'Finance':  '#6B6B6B',
    'Outcomes': '#D4900A',
  };

  // Type colors: one color per kind of thing, the same on every AdaptBase
  // site (solution purple, hazard red, ...). The values are the site tokens
  // --jur ... --other in styles/tokens.css, read from there when the page
  // defines them; the hex here is the fallback. The type -> group table
  // mirrors adaptbase-core packages/search/src/lib/taxonomy.ts (its "place"
  // family is --jur, "risk" is --hazard, "barrier" is --other).
  const TYPE_GROUPS = ['jur', 'plan', 'action', 'solution', 'hazard', 'outcome', 'actor', 'system', 'money', 'other'];
  const TYPE_GROUP_FALLBACK = {
    jur:      '#2E7D4F',
    plan:     '#E08A0B',
    action:   '#1E4DD8',
    solution: '#7A4FB3',
    hazard:   '#E4002B',
    outcome:  '#1C7A73',
    actor:    '#8F5500',
    system:   '#5B6C8F',
    money:    '#B5179E',
    other:    '#8A8F98',
  };
  // The sites' own names for the groups (adaptbase-core ColorKey.astro).
  const TYPE_GROUP_LABELS = {
    jur: 'Place', plan: 'Plan', action: 'Action', solution: 'Solution',
    hazard: 'Hazard', outcome: 'Outcome', actor: 'Organization',
    system: 'Urban system', money: 'Money', other: 'Other',
  };
  const TYPE_GROUP_OF = {
    Jurisdiction: 'jur',
    Location: 'jur',            // pre-v0.5.0 name for Jurisdiction
    Place: 'jur',
    UrbanSystem: 'system',
    Plan: 'plan',
    PlanningData: 'plan',
    Action: 'action',
    CapitalProject: 'action',
    Solution: 'solution',
    Mechanism: 'solution',
    Hazard: 'hazard',
    ExposureUnit: 'hazard',
    Vulnerability: 'hazard',
    Barrier: 'other',
    EnablingCondition: 'other',
    Stakeholder: 'actor',
    Supplier: 'actor',
    GovernanceStructure: 'actor', // pre-v1.0 type, folded into Stakeholder
    FinancialInstrument: 'money',
    FinancingSource: 'money',   // <= v1.0
    FundingStream: 'money',
    FundingAllocation: 'money',
    FundingTotal: 'money',
    Outcome: 'outcome',
    Indicator: 'outcome',
    ResilienceGoal: 'outcome',
  };
  let typeGroupColors = null;
  function groupColors() {
    if (typeGroupColors) return typeGroupColors;
    const css = getComputedStyle(document.documentElement);
    typeGroupColors = {};
    for (const g of TYPE_GROUPS) {
      typeGroupColors[g] = css.getPropertyValue(`--${g}`).trim() || TYPE_GROUP_FALLBACK[g];
    }
    return typeGroupColors;
  }
  // A type not in the table is "other": a new ontology type should look
  // unclassified rather than borrow another group's meaning.
  function typeGroupOf(type) { return TYPE_GROUP_OF[type] || 'other'; }
  // Accepts a type id ("Hazard") or a node ({ id: "Hazard", ... }).
  function typeColorFor(type) {
    const id = type && typeof type === 'object' ? type.id : type;
    return groupColors()[typeGroupOf(id)];
  }

  // Ink and the page ground, for the canvas (it cannot read CSS variables).
  const INK = '#111111';
  const PAPER_RGB = '255, 255, 255';
  const LABEL_FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';

  // Two-ring layout: high-degree inner, low-degree outer
  const LAYOUT_CONFIG = {
    ringCount: 2,
    innerRadius: 280,
    outerRadius: 460,
  };

  // Semantic sector order, clockwise with Risk centered at 12 o'clock.
  // This keeps the graph shape stable while still computing node positions.
  const SECTOR_ORDER = ['Risk', 'Finance', 'Outcomes', 'Programs', 'Context'];

  // No hard ring assignments — radius is computed continuously from node degree

  let canvas, ctx, dpr;
  let W = 0, H = 0;
  let nodes = [], links = [], nodeById = {}, linksByNode = {};
  let simulation = null;
  let transform = { x: 0, y: 0, k: 1 };
  let hoverNode = null, hoverEdge = null;
  let selectedNode = null, selectedEdge = null;
  let dimmed = new Set(); // cluster ids that are off
  let dragNode = null, dragStart = null;
  let isPanning = false, panStart = null;
  let pinchState = null;
  let tapState = null;

  // Focus mode state
  let focusMode = false;
  let focusProgress = 0;
  let stashedPositions = null;
  let stashedTransform = null;
  let focusAnimFrame = null;
  // Node ids visible in the current focus subgraph (focused node + its neighbors).
  // Used to restrict hit-testing so only the zoomed subgraph is interactive.
  let focusSubgraphIds = new Set();

  function colorFor(cluster) { return CLUSTER_COLORS[cluster] || '#4A4F57'; }

  function radiusFor(d) {
    const deg = d.degree || 1;
    return 22 + Math.min(58, Math.sqrt(deg) * 13);
  }

  function seededRandom(seedText) {
    let seed = 2166136261;
    for (let i = 0; i < seedText.length; i++) {
      seed ^= seedText.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }
    return () => {
      seed = Math.imul(seed ^ (seed >>> 15), 2246822507);
      seed = Math.imul(seed ^ (seed >>> 13), 3266489909);
      seed ^= seed >>> 16;
      return (seed >>> 0) / 4294967296;
    };
  }

  // Per-node sector constraints (populated during layout)
  let nodeSectorBounds = new Map();
  // Sector geometry for drawing separators
  let sectorBoundaries = [];

  function applyConcentricLayout() {
    const hub = nodes.find(n => n.id === 'Solution');
    if (!hub) return;
    hub.x = 0;
    hub.y = 0;

    nodeSectorBounds = new Map();
    sectorBoundaries = [];

    // Group non-hub nodes by cluster
    const clusterBuckets = new Map();
    for (const n of nodes) {
      if (n === hub) continue;
      if (!clusterBuckets.has(n.cluster)) clusterBuckets.set(n.cluster, []);
      clusterBuckets.get(n.cluster).push(n);
    }

    const unknownClusters = [...clusterBuckets.keys()]
      .filter(cluster => !SECTOR_ORDER.includes(cluster))
      .sort();
    const sectorNames = [
      ...SECTOR_ORDER.filter(cluster => clusterBuckets.has(cluster)),
      ...unknownClusters,
    ];
    const totalGap = sectorNames.length * 0.04;
    const availableArc = 2 * Math.PI - totalGap;
    const gapArc = totalGap / sectorNames.length;

    const weights = sectorNames.map(cluster => {
      const arr = clusterBuckets.get(cluster) || [];
      const nodeIds = new Set(arr.map(n => n.id));
      let intraLinks = 0;
      for (const l of links) {
        if (nodeIds.has(l.source.id) && nodeIds.has(l.target.id)) intraLinks++;
      }
      return arr.length + intraLinks * 0.5;
    });
    const totalWeight = weights.reduce((s, w) => s + w, 0);
    const sectorArcs = weights.map(w => (w / totalWeight) * availableArc);

    // Compute evenly-spaced ring radii
    const { ringCount, innerRadius, outerRadius } = LAYOUT_CONFIG;
    const ringRadii = [];
    for (let r = 0; r < ringCount; r++) {
      ringRadii.push(innerRadius + (outerRadius - innerRadius) * (r / (ringCount - 1)));
    }

    let cursor = -Math.PI / 2 - sectorArcs[0] / 2;

    for (let si = 0; si < sectorNames.length; si++) {
      const cluster = sectorNames[si];
      const usableArc = sectorArcs[si];
      const arr = clusterBuckets.get(cluster);
      if (!arr || arr.length === 0) { cursor += usableArc + gapArc; continue; }

      const startAngle = cursor;
      const endAngle = cursor + usableArc;

      // Leaf nodes not directly linked to Solution/Plan always go outer
      const vips = new Set(['Solution', 'Plan']);
      const forceOuter = new Set();
      for (const n of arr) {
        if ((n.degree || 1) > 1) continue;
        const hasVipLink = (linksByNode[n.id] || []).some(l =>
          vips.has(l.source.id) || vips.has(l.target.id)
        );
        if (!hasVipLink) forceOuter.add(n.id);
      }

      // Split remaining nodes evenly by degree, then append forced-outer
      const eligible = arr.filter(n => !forceOuter.has(n.id));
      eligible.sort((a, b) => (b.degree || 1) - (a.degree || 1));
      const half = Math.ceil(eligible.length / 2);
      const ringBuckets = [eligible.slice(0, half), [...eligible.slice(half), ...arr.filter(n => forceOuter.has(n.id))]];

      // Place nodes: even angular spacing within each ring
      for (let ri = 0; ri < ringCount; ri++) {
        const ringNodes = ringBuckets[ri];
        if (!ringNodes.length) continue;
        const radius = ringRadii[ri];

        // Sort by degree within ring for consistent ordering
        ringNodes.sort((a, b) => (b.degree || 1) - (a.degree || 1));

        for (let i = 0; i < ringNodes.length; i++) {
          const n = ringNodes[i];
          const angle = ringNodes.length === 1
            ? (startAngle + endAngle) / 2
            : startAngle + (usableArc / (ringNodes.length + 1)) * (i + 1);

          n.x = Math.cos(angle) * radius;
          n.y = Math.sin(angle) * radius;

          nodeSectorBounds.set(n.id, {
            minAngle: startAngle,
            maxAngle: endAngle,
            minR: radius * 0.85,
            maxR: radius * 1.15,
          });
        }
      }

      sectorBoundaries.push({ cluster, startAngle, endAngle });
      cursor = endAngle + gapArc;
    }
  }

  function clampToSector() {
    for (const n of nodes) {
      const bounds = nodeSectorBounds.get(n.id);
      if (!bounds) continue;

      let angle = Math.atan2(n.y, n.x);
      let r = Math.sqrt(n.x * n.x + n.y * n.y);

      // Normalize angle to match sector range (sectors can exceed π)
      let min = bounds.minAngle, max = bounds.maxAngle;
      // Shift angle into the same revolution as the sector
      while (angle < min - Math.PI) angle += 2 * Math.PI;
      while (angle > max + Math.PI) angle -= 2 * Math.PI;
      angle = Math.max(min, Math.min(max, angle));

      // Clamp radius
      r = Math.max(bounds.minR, Math.min(bounds.maxR, r));

      n.x = Math.cos(angle) * r;
      n.y = Math.sin(angle) * r;
    }
  }

  function setup(data) {
    // Nodes - initial positions will be set by layout algorithm
    nodes = data.nodes.map(n => ({
      ...n,
      x: 0,
      y: 0,
    }));
    nodeById = {};
    for (const n of nodes) nodeById[n.id] = n;

    // Links — drop self-loops; they add visual noise and don't help layout
    links = data.edges.map(e => ({
      ...e,
      source: nodeById[e.source],
      target: nodeById[e.target],
      _sourceId: e.source,
      _targetId: e.target,
    })).filter(l => l.source && l.target && l.source !== l.target);

    linksByNode = {};
    for (const n of nodes) linksByNode[n.id] = [];
    for (const l of links) {
      linksByNode[l.source.id].push(l);
      if (l.source.id !== l.target.id) linksByNode[l.target.id].push(l);
    }

    // Detect reciprocal pairs and assign curve directions
    const pairMap = {};
    for (const l of links) {
      const k = [l.source.id, l.target.id].sort().join('::');
      if (!pairMap[k]) pairMap[k] = [];
      pairMap[k].push(l);
    }
    for (const k in pairMap) {
      if (pairMap[k].length > 1) {
        pairMap[k][0]._curveDir = 1;
        pairMap[k][1]._curveDir = -1;
      }
    }

    // Deterministic concentric ring layout
    applyConcentricLayout();

    // Build cluster counts and populate legend
    const counts = {};
    for (const n of nodes) counts[n.cluster] = (counts[n.cluster] || 0) + 1;

    const legend = document.getElementById('legend');
    if (legend) {
      // Clear any rows from a previous load
      legend.querySelectorAll('.legend-row, .legend-types').forEach(r => r.remove());
      // Clusters: hollow ink rings, as the sectors are drawn.
      Object.keys(CLUSTER_COLORS).forEach(c => {
        if (!counts[c] || c === 'Solution') return;
        const row = document.createElement('div');
        row.className = 'legend-row';
        row.dataset.cluster = c;
        if (dimmed.has(c)) row.classList.add('off');
        row.innerHTML = `
          <span class="dot ring" aria-hidden="true"></span>
          <span>${c}</span>
          <span class="count">${counts[c]}</span>
        `;
        row.addEventListener('click', () => {
          if (dimmed.has(c)) dimmed.delete(c); else dimmed.add(c);
          row.classList.toggle('off');
          draw();
        });
        legend.appendChild(row);
      });

      // Types: one swatch per color group present in this version.
      const members = {};
      for (const n of nodes) (members[typeGroupOf(n.id)] ||= []).push(n.label || n.id);
      const key = document.createElement('div');
      key.className = 'legend-types';
      key.innerHTML = `
        <h4>Types</h4>
        <ul>
          ${TYPE_GROUPS.filter(g => members[g]).map(g => `
            <li title="${members[g].sort().join(', ')}">
              <span class="dot" style="background:${groupColors()[g]}" aria-hidden="true"></span>
              <span>${TYPE_GROUP_LABELS[g]}</span>
            </li>`).join('')}
        </ul>
      `;
      legend.appendChild(key);
    }
  }

  // Preferred radius per node (matches ring assignment from layout)
  let nodeTargetRadius = new Map();

  function initDiffusionSim() {
    // Target radius = actual placed radius from layout
    nodeTargetRadius = new Map();
    for (const n of nodes) {
      if (n.id === 'Solution') { nodeTargetRadius.set(n.id, 0); continue; }
      nodeTargetRadius.set(n.id, Math.sqrt(n.x * n.x + n.y * n.y));
    }

    const sim = d3.forceSimulation(nodes)
      .randomSource(seededRandom('adaptbase-ontology-layout-v1'))
      .force('charge', d3.forceManyBody().strength(-200).distanceMax(400))
      .force('collide', d3.forceCollide().radius(d => radiusFor(d) + 16).strength(1).iterations(3))
      .force('radial', d3.forceRadial(
        d => nodeTargetRadius.get(d.id) || 0,
        0, 0
      ).strength(0.8))
      .alpha(0.6)
      .alphaDecay(0.04)
      .on('tick', () => {
        if (focusMode) return;
        const hub = nodes.find(n => n.id === 'Solution');
        if (hub) { hub.x = 0; hub.y = 0; }
        clampToSector();
        draw();
      })
      .on('end', () => {
        for (const n of nodes) { n.fx = n.x; n.fy = n.y; }
        fitToView();
        draw();
      });

    return sim;
  }

  function resize() {
    const pane = document.getElementById('graph-pane');
    const rect = pane.getBoundingClientRect();
    W = rect.width; H = rect.height;
    dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (transform.x === 0 && transform.y === 0 && transform.k === 1) {
      fitToView();
    }
    draw();
  }

  function fitToView() {
    if (!nodes.length || !W || !H) {
      transform = { x: W / 2, y: H / 2, k: 1 };
      return;
    }

    // Compute bounding box including node radii and labels
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const n of nodes) {
      const r = radiusFor(n);
      const labelHeight = 28; // approx height of label below node
      minX = Math.min(minX, n.x - r);
      maxX = Math.max(maxX, n.x + r);
      minY = Math.min(minY, n.y - r);
      maxY = Math.max(maxY, n.y + r + labelHeight);
    }

    // Leave room for the cluster rings and their names (drawn out to
    // CLUSTER_RING.labelRadius plus the label's width).
    const ringPad = CLUSTER_RING.labelRadius + 40;
    minX = Math.min(minX, -ringPad - 60); maxX = Math.max(maxX, ringPad + 60);
    minY = Math.min(minY, -ringPad); maxY = Math.max(maxY, ringPad);

    const graphW = maxX - minX;
    const graphH = maxY - minY;
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;

    const toolbar = document.querySelector('.graph-toolbar');
    const legend = document.querySelector('.graph-legend');
    const logo = document.querySelector('.jacobs-float');
    const toolbarHeight = toolbar && getComputedStyle(toolbar).display !== 'none'
      ? toolbar.getBoundingClientRect().height
      : 0;
    const legendVisible = legend && getComputedStyle(legend).display !== 'none';
    const logoVisible = logo && getComputedStyle(logo).display !== 'none';
    const sideInset = legendVisible ? 48 : 28;
    // The legend floats over the graph's right edge: keep the graph (and the
    // Finance ring's name, which sits at 3 o'clock) clear of it.
    const legendInset = legendVisible
      ? canvas.getBoundingClientRect().right - legend.getBoundingClientRect().left + 16
      : sideInset;

    const insets = {
      top: Math.min(H * 0.24, toolbarHeight + 24),
      right: Math.max(sideInset, legendInset),
      bottom: logoVisible ? 52 : 32,
      left: sideInset,
    };
    const viewW = Math.max(280, W - insets.left - insets.right);
    const viewH = Math.max(240, H - insets.top - insets.bottom);
    const viewCX = insets.left + viewW / 2;
    const viewCY = insets.top + viewH / 2;

    const padding = 0.9;
    const scaleX = (viewW * padding) / graphW;
    const scaleY = (viewH * padding) / graphH;
    const k = Math.min(scaleX, scaleY, 1.2);

    transform = {
      k: k,
      x: viewCX - cx * k,
      y: viewCY - cy * k,
    };
  }

  // screen → world coordinates
  function toWorld(sx, sy) {
    return { x: (sx - transform.x) / transform.k, y: (sy - transform.y) / transform.k };
  }
  function toScreen(wx, wy) {
    return { x: wx * transform.k + transform.x, y: wy * transform.k + transform.y };
  }

  function isClusterOn(c) { return !dimmed.has(c); }

  function nodeIsDim(n) {
    if (!isClusterOn(n.cluster)) return true;
    if (selectedNode) {
      if (n === selectedNode) return false;
      const neighbors = new Set();
      for (const l of linksByNode[selectedNode.id]) {
        neighbors.add(l.source.id); neighbors.add(l.target.id);
      }
      if (!neighbors.has(n.id)) return true;
    } else if (hoverNode) {
      if (n === hoverNode) return false;
      const neighbors = new Set();
      for (const l of linksByNode[hoverNode.id]) {
        neighbors.add(l.source.id); neighbors.add(l.target.id);
      }
      if (!neighbors.has(n.id)) return true;
    } else if (selectedEdge) {
      if (n === selectedEdge.source || n === selectedEdge.target) return false;
      return true;
    }
    return false;
  }

  function linkIsDim(l) {
    if (!isClusterOn(l.source.cluster) || !isClusterOn(l.target.cluster)) return true;
    if (selectedNode) {
      return l.source !== selectedNode && l.target !== selectedNode;
    } else if (hoverNode) {
      return l.source !== hoverNode && l.target !== hoverNode;
    } else if (selectedEdge) {
      return l !== selectedEdge;
    }
    return false;
  }

  // The cluster ring: radius of the arc and of its label, in world units.
  const CLUSTER_RING = {
    radius: LAYOUT_CONFIG.outerRadius + 92,
    labelRadius: LAYOUT_CONFIG.outerRadius + 116,
  };

  function drawClusterRing(sec, fade) {
    const off = dimmed.has(sec.cluster);
    const alpha = fade * (off ? 0.25 : 1);
    ctx.save();
    ctx.strokeStyle = `rgba(17,17,17,${0.5 * alpha})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, CLUSTER_RING.radius, sec.startAngle + 0.02, sec.endAngle - 0.02);
    ctx.stroke();
    // End ticks, so each arc reads as a bracket around its sector.
    for (const a of [sec.startAngle + 0.02, sec.endAngle - 0.02]) {
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (CLUSTER_RING.radius - 9), Math.sin(a) * (CLUSTER_RING.radius - 9));
      ctx.lineTo(Math.cos(a) * CLUSTER_RING.radius, Math.sin(a) * CLUSTER_RING.radius);
      ctx.stroke();
    }
    // The name, outside the arc's midpoint, aligned away from the center.
    const mid = (sec.startAngle + sec.endAngle) / 2;
    const cx = Math.cos(mid), cy = Math.sin(mid);
    ctx.font = `700 24px ${LABEL_FONT}`;
    ctx.fillStyle = `rgba(17,17,17,${0.72 * alpha})`;
    ctx.textAlign = cx > 0.35 ? 'left' : cx < -0.35 ? 'right' : 'center';
    ctx.textBaseline = cy > 0.35 ? 'top' : cy < -0.35 ? 'bottom' : 'middle';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '2px';
    ctx.fillText(sec.cluster.toUpperCase(), cx * CLUSTER_RING.labelRadius, cy * CLUSTER_RING.labelRadius);
    ctx.restore();
  }

  function draw() {
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);

    ctx.save();
    ctx.translate(transform.x, transform.y);
    ctx.scale(transform.k, transform.k);

    // --- draw sector separators and cluster rings (fade out in focus mode) ---
    // A cluster is shown by position: dashed ink separators between sectors
    // and a thin ink arc outside each one, with the cluster's name. No fill
    // color — color means type.
    const pieFade = 1 - focusProgress;
    if (pieFade > 0.01) {
      const sepRadius = LAYOUT_CONFIG.outerRadius + 80;
      for (const sec of sectorBoundaries) {
        ctx.save();
        ctx.strokeStyle = `rgba(17,17,17,${0.12 * pieFade})`;
        ctx.lineWidth = 0.8;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(sec.startAngle) * sepRadius, Math.sin(sec.startAngle) * sepRadius);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      for (const sec of sectorBoundaries) drawClusterRing(sec, pieFade);
    }

    // --- draw links ---
    const dimAlpha = focusProgress < 0.01 ? 1 : (1 - focusProgress);
    for (const pass of ['dim', 'bright']) {
      for (const l of links) {
        const isDim = linkIsDim(l);
        if (pass === 'dim' && !isDim) continue;
        if (pass === 'bright' && isDim) continue;
        if (isDim && dimAlpha < 0.01) continue;
        if (isDim && focusProgress > 0) { ctx.save(); ctx.globalAlpha = dimAlpha; }
        drawLink(l, isDim);
        if (isDim && focusProgress > 0) { ctx.restore(); }
      }
    }

    // --- draw nodes ---
    for (const pass of ['dim', 'bright']) {
      for (const n of nodes) {
        const isDim = nodeIsDim(n);
        if (pass === 'dim' && !isDim) continue;
        if (pass === 'bright' && isDim) continue;
        if (isDim && dimAlpha < 0.01) continue;
        if (isDim && focusProgress > 0) { ctx.save(); ctx.globalAlpha = dimAlpha; }
        drawNode(n, isDim);
        if (isDim && focusProgress > 0) { ctx.restore(); }
      }
    }

    // --- labels (on top) ---
    for (const n of nodes) {
      if (nodeIsDim(n)) continue;
      drawLabel(n);
    }

    // Edge labels: show on hover OR select of a node, otherwise hover/selected edge
    const activeNode = selectedNode || hoverNode;
    if (activeNode) {
      const edgesToDraw = (linksByNode[activeNode.id] || []).filter(l => l.source !== l.target);
      for (const l of edgesToDraw) drawEdgeLabel(l);
    } else if (selectedEdge) {
      drawEdgeLabel(selectedEdge);
    } else if (hoverEdge) {
      drawEdgeLabel(hoverEdge);
    }

    ctx.restore();
  }

  // Compute quadratic bezier control point for curved reciprocal edges
  // Only curves when the edge is connected to the active (hovered/selected) node
  function getCurveControl(l) {
    if (!l._curveDir) return null;
    const activeNode = selectedNode || hoverNode;
    if (!activeNode) return null;
    if (l.source !== activeNode && l.target !== activeNode) return null;
    const mx = (l.source.x + l.target.x) / 2;
    const my = (l.source.y + l.target.y) / 2;
    // Use canonical direction (sorted node IDs) so reciprocal pairs get genuinely opposite curves
    const [id1, id2] = [l.source.id, l.target.id].sort();
    const n1 = nodeById[id1], n2 = nodeById[id2];
    const dx = n2.x - n1.x;
    const dy = n2.y - n1.y;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const perpX = -dy / len;
    const perpY = dx / len;
    const bow = Math.min(len * 0.25, 60);
    return { x: mx + perpX * bow * l._curveDir, y: my + perpY * bow * l._curveDir };
  }

  function drawLink(l, isDim) {
    const sx = l.source.x, sy = l.source.y;
    const tx = l.target.x, ty = l.target.y;

    ctx.save();

    const dx = tx - sx, dy = ty - sy;
    const len = Math.sqrt(dx*dx + dy*dy) || 1;
    const ux = dx / len, uy = dy / len;
    const rs = radiusFor(l.source), rt = radiusFor(l.target);
    const x1 = sx + ux * rs, y1 = sy + uy * rs;
    const x2 = tx - ux * rt, y2 = ty - uy * rt;

    const isHighlight = l === selectedEdge || l === hoverEdge ||
      (selectedNode && (l.source === selectedNode || l.target === selectedNode)) ||
      (hoverNode && (l.source === hoverNode || l.target === hoverNode));

    // Ink hairlines; a highlighted edge is ink at full strength.
    if (isDim) {
      ctx.strokeStyle = 'rgba(17,17,17,0.03)';
      ctx.lineWidth = 0.6;
    } else if (isHighlight) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
    } else {
      ctx.strokeStyle = 'rgba(17,17,17,0.12)';
      ctx.lineWidth = 0.7;
    }

    const cp = getCurveControl(l);

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    if (cp) {
      ctx.quadraticCurveTo(cp.x, cp.y, x2, y2);
    } else {
      ctx.lineTo(x2, y2);
    }
    ctx.stroke();

    // Arrowheads at both ends
    const arrSize = isHighlight ? 13 : 8;
    ctx.fillStyle = isHighlight ? ctx.strokeStyle : 'rgba(17,17,17,0.08)';

    // Target-end arrow — angle matches curve tangent at endpoint
    let targetAngle;
    if (cp) {
      targetAngle = Math.atan2(y2 - cp.y, x2 - cp.x);
    } else {
      targetAngle = Math.atan2(dy, dx);
    }
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - arrSize * Math.cos(targetAngle - Math.PI / 7),
               y2 - arrSize * Math.sin(targetAngle - Math.PI / 7));
    ctx.lineTo(x2 - arrSize * Math.cos(targetAngle + Math.PI / 7),
               y2 - arrSize * Math.sin(targetAngle + Math.PI / 7));
    ctx.closePath();
    ctx.fill();

    // Source-end arrow — tangent at start, offset inward along curve
    let sourceAngle;
    if (cp) {
      sourceAngle = Math.atan2(cp.y - y1, cp.x - x1);
    } else {
      sourceAngle = Math.atan2(dy, dx);
    }
    const srcOffset = arrSize * 2;
    const srcAx = x1 + Math.cos(sourceAngle) * srcOffset;
    const srcAy = y1 + Math.sin(sourceAngle) * srcOffset;
    ctx.beginPath();
    ctx.moveTo(srcAx, srcAy);
    ctx.lineTo(srcAx - arrSize * Math.cos(sourceAngle - Math.PI / 7),
               srcAy - arrSize * Math.sin(sourceAngle - Math.PI / 7));
    ctx.lineTo(srcAx - arrSize * Math.cos(sourceAngle + Math.PI / 7),
               srcAy - arrSize * Math.sin(sourceAngle + Math.PI / 7));
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawNode(n, isDim) {
    const r = radiusFor(n);
    const isSel = n === selectedNode;
    const isHov = n === hoverNode;

    ctx.save();

    if (isDim) {
      ctx.globalAlpha = 0.15;
    }

    const color = typeColorFor(n);

    // Outer ring: ink, marking the selection (and, lighter, the hover).
    if (isSel || isHov) {
      ctx.strokeStyle = isSel ? INK : 'rgba(17,17,17,0.45)';
      ctx.lineWidth = isSel ? 2 : 1.4;
      ctx.beginPath();
      ctx.arc(n.x, n.y, r + 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    // A flat disc in the type's color (search.adaptbase.us's node style).
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawLabel(n) {
    const r = radiusFor(n);
    const isSel = n === selectedNode;
    const isHov = n === hoverNode;

    ctx.save();
    ctx.font = `${isSel ? 700 : 600} ${isSel ? 22 : 20}px ${LABEL_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    const label = n.label;
    const metrics = ctx.measureText(label);
    const padX = 7, padY = 4;
    const lw = metrics.width + padX * 2;
    const lh = 19 + padY * 2;
    const ly = n.y + r + 6;

    // white backdrop for label legibility
    ctx.fillStyle = `rgba(${PAPER_RGB}, 0.88)`;
    ctx.fillRect(n.x - lw / 2, ly - padY, lw, lh);

    ctx.fillStyle = INK;
    ctx.fillText(label, n.x, ly);
    ctx.restore();
  }

  function drawEdgeLabel(l) {
    if (l.source === l.target) return;

    // Position at curve midpoint (t=0.5 on quadratic bezier) or line midpoint
    const cp = getCurveControl(l);
    let lx, ly;
    if (cp) {
      lx = 0.25 * l.source.x + 0.5 * cp.x + 0.25 * l.target.x;
      ly = 0.25 * l.source.y + 0.5 * cp.y + 0.25 * l.target.y;
    } else {
      lx = (l.source.x + l.target.x) / 2;
      ly = (l.source.y + l.target.y) / 2;
    }

    // Offset reciprocal edge labels so they don't overlap
    if (l._curveDir) {
      const vOffset = 16 * l._curveDir;
      ly += vOffset;
    }

    // The predicate in small caps on a white tag, as the deck labels its
    // edges (it was red italic serif in a red box).
    ctx.save();
    ctx.font = `600 15px ${LABEL_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const text = String(l.label).toUpperCase();
    if ('letterSpacing' in ctx) ctx.letterSpacing = '1px';

    const metrics = ctx.measureText(text);
    const padX = 10, padY = 5;
    const w = metrics.width + padX * 2;
    const h = 22 + padY;

    ctx.fillStyle = `rgba(${PAPER_RGB}, 0.96)`;
    ctx.strokeStyle = 'rgba(17,17,17,0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.rect(lx - w / 2, ly - h / 2, w, h);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.fillText(text, lx, ly + 1);
    ctx.restore();
  }

  // --- hit testing ---
  function nodeAt(wx, wy) {
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n = nodes[i];
      if (!isClusterOn(n.cluster)) continue;
      // In focus mode only the zoomed subgraph is interactive; ignore the
      // faded-out nodes still parked at their overview positions.
      if (focusMode && !focusSubgraphIds.has(n.id)) continue;
      const r = radiusFor(n);
      const dx = wx - n.x, dy = wy - n.y;
      if (dx*dx + dy*dy <= (r + 2) * (r + 2)) return n;
    }
    return null;
  }

  const EDGE_HIT_TOLERANCE_PX = 14; // screen-space, independent of zoom

  function edgeAt(wx, wy) {
    let best = null, bestDist = EDGE_HIT_TOLERANCE_PX / transform.k;
    for (const l of links) {
      if (l.source === l.target) continue;
      if (!isClusterOn(l.source.cluster) || !isClusterOn(l.target.cluster)) continue;
      // In focus mode only edges incident to the focused node are drawn; limit
      // hit-testing to those so faded background edges aren't clickable.
      if (focusMode && selectedNode &&
          l.source.id !== selectedNode.id && l.target.id !== selectedNode.id) continue;
      const cp = getCurveControl(l);
      let d;
      if (cp) {
        d = distToBezier(wx, wy, l.source.x, l.source.y, cp.x, cp.y, l.target.x, l.target.y);
      } else {
        d = distToSegment(wx, wy, l.source.x, l.source.y, l.target.x, l.target.y);
      }
      if (d < bestDist) { bestDist = d; best = l; }
    }
    return best;
  }

  function distToBezier(px, py, x0, y0, cx, cy, x1, y1) {
    // Sample the quadratic bezier at intervals and find closest point
    let minD = Infinity;
    for (let t = 0; t <= 1; t += 0.05) {
      const it = 1 - t;
      const bx = it * it * x0 + 2 * it * t * cx + t * t * x1;
      const by = it * it * y0 + 2 * it * t * cy + t * t * y1;
      const d = Math.hypot(px - bx, py - by);
      if (d < minD) minD = d;
    }
    return minD;
  }

  function distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1;
    const l2 = dx*dx + dy*dy;
    if (l2 === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / l2;
    t = Math.max(0, Math.min(1, t));
    const x = x1 + t * dx, y = y1 + t * dy;
    return Math.hypot(px - x, py - y);
  }

  // --- interaction ---
  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
    const { x: wx, y: wy } = toWorld(sx, sy);

    if (dragNode) {
      dragNode.x = wx; dragNode.y = wy;
      dragNode.fx = wx; dragNode.fy = wy;
      if (simulation && !focusMode) simulation.alphaTarget(0.1).restart();
      draw();
      return;
    }
    if (isPanning) {
      transform.x = panStart.tx + (e.clientX - panStart.mx);
      transform.y = panStart.ty + (e.clientY - panStart.my);
      draw();
      return;
    }

    const prevHover = hoverNode, prevEdge = hoverEdge;
    hoverNode = nodeAt(wx, wy);
    hoverEdge = hoverNode ? null : edgeAt(wx, wy);

    canvas.style.cursor = hoverNode ? 'pointer' : (hoverEdge ? 'pointer' : 'grab');
    if (prevHover !== hoverNode || prevEdge !== hoverEdge) draw();
  }

  function onMouseDown(e) {
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
    const { x: wx, y: wy } = toWorld(sx, sy);
    const hit = nodeAt(wx, wy);
    if (hit) {
      dragNode = hit;
      dragStart = { mx: e.clientX, my: e.clientY, moved: false };
      hit.fx = hit.x; hit.fy = hit.y;
      if (simulation && !focusMode) simulation.alphaTarget(0.1).restart();
    } else {
      isPanning = true;
      panStart = { mx: e.clientX, my: e.clientY, tx: transform.x, ty: transform.y };
    }
  }

  function onMouseUp(e) {
    if (dragNode) {
      const moved = dragStart && (Math.abs(e.clientX - dragStart.mx) + Math.abs(e.clientY - dragStart.my) > 3);
      if (!moved) {
        // treat as click
        selectNode(dragNode);
      }
      if (simulation && !focusMode) simulation.alphaTarget(0);
      dragNode.fx = dragNode.x; dragNode.fy = dragNode.y;
      dragNode = null;
      draw();
      return;
    }
    if (isPanning) {
      const moved = Math.abs(e.clientX - panStart.mx) + Math.abs(e.clientY - panStart.my) > 3;
      isPanning = false;
      if (!moved) {
        // clicked empty: try edge, else deselect
        const rect = canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
        const { x: wx, y: wy } = toWorld(sx, sy);
        const edge = edgeAt(wx, wy);
        if (edge) selectEdge(edge);
        else deselect();
      }
    }
  }

  function onWheel(e) {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.1 : 1/1.1;
    zoomAt(sx, sy, factor);
  }

  function zoomAt(sx, sy, factor) {
    const before = toWorld(sx, sy);
    transform.k = Math.max(0.3, Math.min(3, transform.k * factor));
    const after = toWorld(sx, sy);
    transform.x += (after.x - before.x) * transform.k;
    transform.y += (after.y - before.y) * transform.k;
    draw();
  }

  // --- touch interaction ---
  function touchPoint(touch) {
    const rect = canvas.getBoundingClientRect();
    return { x: touch.clientX - rect.left, y: touch.clientY - rect.top };
  }

  function touchDistance(t1, t2) {
    return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
  }

  function onTouchStart(e) {
    if (e.touches.length === 1) {
      const t = e.touches[0];
      const p = touchPoint(t);
      isPanning = true;
      panStart = { mx: t.clientX, my: t.clientY, tx: transform.x, ty: transform.y };
      tapState = { x: p.x, y: p.y, startTime: performance.now(), moved: false };
      pinchState = null;
    } else if (e.touches.length === 2) {
      isPanning = false;
      tapState = null;
      const p1 = touchPoint(e.touches[0]);
      const p2 = touchPoint(e.touches[1]);
      pinchState = {
        startDist: touchDistance(e.touches[0], e.touches[1]),
        startK: transform.k,
        centerX: (p1.x + p2.x) / 2,
        centerY: (p1.y + p2.y) / 2,
      };
    }
  }

  function onTouchMove(e) {
    if (e.touches.length === 2 && pinchState) {
      e.preventDefault();
      const currDist = touchDistance(e.touches[0], e.touches[1]);
      if (currDist <= 0 || pinchState.startDist <= 0) return;
      const targetK = Math.max(0.3, Math.min(3, pinchState.startK * (currDist / pinchState.startDist)));
      const before = toWorld(pinchState.centerX, pinchState.centerY);
      transform.k = targetK;
      const after = toWorld(pinchState.centerX, pinchState.centerY);
      transform.x += (after.x - before.x) * transform.k;
      transform.y += (after.y - before.y) * transform.k;
      draw();
    } else if (e.touches.length === 1 && isPanning) {
      e.preventDefault();
      const t = e.touches[0];
      const dx = t.clientX - panStart.mx;
      const dy = t.clientY - panStart.my;
      transform.x = panStart.tx + dx;
      transform.y = panStart.ty + dy;
      if (tapState && (Math.abs(dx) + Math.abs(dy) > 8)) tapState.moved = true;
      draw();
    }
  }

  function onTouchEnd(e) {
    if (e.touches.length === 0) {
      const wasPanning = isPanning;
      if (tapState && !tapState.moved && (performance.now() - tapState.startTime) < 400) {
        e.preventDefault(); // suppress synthetic mouse events after tap
        const { x: wx, y: wy } = toWorld(tapState.x, tapState.y);
        const node = nodeAt(wx, wy);
        if (node) {
          selectNode(node);
        } else {
          const edge = edgeAt(wx, wy);
          if (edge) selectEdge(edge);
          else deselect();
        }
      } else if (wasPanning) {
        e.preventDefault(); // suppress synthetic mouse events after pan
      }
      isPanning = false;
      pinchState = null;
      tapState = null;
    } else if (e.touches.length === 1 && pinchState) {
      const t = e.touches[0];
      pinchState = null;
      isPanning = true;
      panStart = { mx: t.clientX, my: t.clientY, tx: transform.x, ty: transform.y };
      tapState = null;
    }
  }

  // --- mobile inspector toggle ---
  let mobileInspectorToggle = null;
  let graphPane = null;
  let fullscreenToggle = null;

  function setMobileToggleUI(open) {
    if (!mobileInspectorToggle) return;
    mobileInspectorToggle.setAttribute('aria-expanded', String(open));
    mobileInspectorToggle.textContent = open ? 'Close details' : 'Details';
  }

  function openMobileInspector() {
    if (!document.body.classList.contains('mobile-inspector-open')) {
      document.body.classList.add('mobile-inspector-open');
      setMobileToggleUI(true);
    }
  }

  function closeMobileInspector() {
    if (document.body.classList.contains('mobile-inspector-open')) {
      document.body.classList.remove('mobile-inspector-open');
      setMobileToggleUI(false);
    }
  }

  function onResizeMobileToggle() {
    if (window.innerWidth > 767) closeMobileInspector();
  }

  function resetZoom() {
    fitToView();
    draw();
  }

  function currentFullscreenElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  function isGraphFullscreen() {
    return currentFullscreenElement() === graphPane || graphPane?.classList.contains('graph-pane-fullscreen');
  }

  function setFullscreenUI(open) {
    if (!fullscreenToggle || !graphPane) return;
    fullscreenToggle.setAttribute('aria-label', open ? 'Exit graph fullscreen' : 'Enter graph fullscreen');
    fullscreenToggle.setAttribute('title', open ? 'Exit fullscreen' : 'Enter fullscreen');
    fullscreenToggle.textContent = open ? '×' : '⛶';
    document.body.classList.toggle('graph-fullscreen-open', open);
    if (!open) graphPane.classList.remove('graph-pane-fullscreen');
    requestAnimationFrame(() => {
      resize();
      fitToView();
      draw();
    });
  }

  async function toggleGraphFullscreen() {
    if (!graphPane) return;

    if (isGraphFullscreen()) {
      if (currentFullscreenElement()) {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (exit) await exit.call(document);
        else setFullscreenUI(false);
      } else {
        setFullscreenUI(false);
      }
      return;
    }

    const enter = graphPane.requestFullscreen || graphPane.webkitRequestFullscreen;
    if (enter) {
      try {
        await enter.call(graphPane);
        setFullscreenUI(true);
      } catch {
        graphPane.classList.add('graph-pane-fullscreen');
        setFullscreenUI(true);
      }
    } else {
      graphPane.classList.add('graph-pane-fullscreen');
      setFullscreenUI(true);
    }
  }

  function animateTransition(duration, onTick, onDone) {
    if (focusAnimFrame) cancelAnimationFrame(focusAnimFrame);
    const startTime = performance.now();
    function tick(now) {
      const t = Math.min(1, (now - startTime) / duration);
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      onTick(ease);
      draw();
      if (t < 1) { focusAnimFrame = requestAnimationFrame(tick); }
      else { focusAnimFrame = null; if (onDone) onDone(); }
    }
    focusAnimFrame = requestAnimationFrame(tick);
  }

  function selectNode(n) {
    // Clicking the already-focused center node toggles focus off (spring back).
    if (focusMode && n === selectedNode) {
      deselect();
      return;
    }

    // Stop simulation so it doesn't fight the focus layout
    if (simulation) simulation.stop();

    const wasFocused = focusMode;
    selectedEdge = null;
    selectedNode = n;

    // Stash overview positions only on first entry, so navigating between
    // neighbors keeps the original graph to spring back to on exit.
    if (!wasFocused) {
      stashedPositions = new Map();
      for (const nd of nodes) stashedPositions.set(nd.id, { x: nd.x, y: nd.y });
      stashedTransform = { ...transform };
    }

    // Compute 1-hop subgraph
    const neighborIds = new Set();
    for (const l of linksByNode[n.id]) {
      neighborIds.add(l.source.id);
      neighborIds.add(l.target.id);
    }
    neighborIds.delete(n.id);
    focusSubgraphIds = new Set([n.id, ...neighborIds]);

    // Compute target positions: focused node at (0,0), neighbors on a ring
    const neighbors = [...neighborIds].map(id => nodeById[id]).filter(Boolean);
    neighbors.sort((a, b) => (b.degree || 1) - (a.degree || 1));
    // Ring radius accounts for largest nodes to prevent overlap
    const maxNeighborR = neighbors.length ? Math.max(...neighbors.map(nd => radiusFor(nd))) : 0;
    const ringRadius = Math.max(300, radiusFor(n) + maxNeighborR + 120);
    const targetPositions = new Map();
    targetPositions.set(n.id, { x: 0, y: 0 });
    for (let i = 0; i < neighbors.length; i++) {
      const angle = -Math.PI / 2 + (2 * Math.PI / neighbors.length) * i;
      targetPositions.set(neighbors[i].id, {
        x: Math.cos(angle) * ringRadius,
        y: Math.sin(angle) * ringRadius,
      });
    }
    // Non-subgraph nodes: keep at their current position (they'll be invisible)
    for (const nd of nodes) {
      if (!targetPositions.has(nd.id)) {
        targetPositions.set(nd.id, { x: nd.x, y: nd.y });
      }
    }

    // Target transform: center (0,0) in viewport
    const targetTransform = {
      k: transform.k,
      x: W / 2,
      y: H / 2,
    };

    focusMode = true;
    // Animate from wherever nodes currently are — works for a fresh focus and
    // for re-focusing on a neighbor while already zoomed in.
    const startPositions = new Map();
    for (const nd of nodes) startPositions.set(nd.id, { x: nd.x, y: nd.y });
    const startTransform = { ...transform };
    const startProgress = focusProgress;

    animateTransition(400, (ease) => {
      focusProgress = startProgress + (1 - startProgress) * ease;
      for (const nd of nodes) {
        const from = startPositions.get(nd.id);
        const to = targetPositions.get(nd.id);
        nd.x = from.x + (to.x - from.x) * ease;
        nd.y = from.y + (to.y - from.y) * ease;
        nd.fx = nd.x;
        nd.fy = nd.y;
      }
      transform.x = startTransform.x + (targetTransform.x - startTransform.x) * ease;
      transform.y = startTransform.y + (targetTransform.y - startTransform.y) * ease;
      transform.k = startTransform.k + (targetTransform.k - startTransform.k) * ease;
    });

    window.Inspector && window.Inspector.showNode(n);
    if (window.innerWidth <= 767) openMobileInspector();
  }

  function selectEdge(l) {
    // In focus mode, inspect the edge without leaving the zoomed subgraph —
    // keep selectedNode so the focus layout and dimming stay intact.
    if (focusMode) {
      selectedEdge = l;
      draw();
      window.Inspector && window.Inspector.showEdge(l);
      if (window.innerWidth <= 767) openMobileInspector();
      return;
    }
    selectedEdge = l;
    selectedNode = null;
    draw();
    window.Inspector && window.Inspector.showEdge(l);
    if (window.innerWidth <= 767) openMobileInspector();
  }

  function deselect() {
    if (!focusMode) {
      selectedNode = null;
      selectedEdge = null;
      focusSubgraphIds = new Set();
      draw();
      window.Inspector && window.Inspector.showEmpty();
      return;
    }

    // Animate back to stashed positions
    const startPositions = new Map();
    for (const nd of nodes) startPositions.set(nd.id, { x: nd.x, y: nd.y });
    const startTransform = { ...transform };
    const targetPositions = stashedPositions;
    const targetTransform = stashedTransform;

    selectedNode = null;
    selectedEdge = null;

    animateTransition(350, (ease) => {
      focusProgress = 1 - ease;
      for (const nd of nodes) {
        const from = startPositions.get(nd.id);
        const to = targetPositions.get(nd.id);
        nd.x = from.x + (to.x - from.x) * ease;
        nd.y = from.y + (to.y - from.y) * ease;
        nd.fx = nd.x;
        nd.fy = nd.y;
      }
      transform.x = startTransform.x + (targetTransform.x - startTransform.x) * ease;
      transform.y = startTransform.y + (targetTransform.y - startTransform.y) * ease;
      transform.k = startTransform.k + (targetTransform.k - startTransform.k) * ease;
    }, () => {
      focusMode = false;
      focusProgress = 0;
      stashedPositions = null;
      stashedTransform = null;
      focusSubgraphIds = new Set();
    });

    window.Inspector && window.Inspector.showEmpty();
  }

  function focusNode(id) {
    const n = nodeById[id];
    if (n) selectNode(n);
  }


  function init() {
    graphPane = document.getElementById('graph-pane');
    canvas = document.getElementById('graph');

    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    canvas.addEventListener('touchstart', onTouchStart, { passive: true });
    canvas.addEventListener('touchmove', onTouchMove, { passive: false });
    canvas.addEventListener('touchend', onTouchEnd, { passive: false });
    canvas.addEventListener('touchcancel', () => {
      isPanning = false;
      pinchState = null;
      tapState = null;
    }, { passive: true });

    window.addEventListener('resize', resize);
    window.addEventListener('resize', onResizeMobileToggle);

    document.getElementById('zoom-in').onclick = () => zoomAt(W/2, H/2, 1.25);
    document.getElementById('zoom-out').onclick = () => zoomAt(W/2, H/2, 1/1.25);
    document.getElementById('zoom-reset').onclick = resetZoom;
    fullscreenToggle = document.getElementById('graph-fullscreen');
    if (fullscreenToggle) fullscreenToggle.addEventListener('click', toggleGraphFullscreen);
    document.addEventListener('fullscreenchange', () => setFullscreenUI(currentFullscreenElement() === graphPane));
    document.addEventListener('webkitfullscreenchange', () => setFullscreenUI(currentFullscreenElement() === graphPane));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && graphPane?.classList.contains('graph-pane-fullscreen')) {
        setFullscreenUI(false);
      }
    });

    mobileInspectorToggle = document.getElementById('mobile-inspector-toggle');
    if (mobileInspectorToggle) {
      mobileInspectorToggle.addEventListener('click', () => {
        if (document.body.classList.contains('mobile-inspector-open')) {
          closeMobileInspector();
        } else {
          openMobileInspector();
        }
      });
    }
  }

  function load(graphData) {
    window.ONTOLOGY = graphData;
    if (simulation) simulation.stop();
    if (focusAnimFrame) { cancelAnimationFrame(focusAnimFrame); focusAnimFrame = null; }

    // Selection/focus state references nodes and links from the previous
    // version's data. Entity ids can be added, removed, or renamed between
    // versions (e.g. GovernanceStructure removed in v0.7), so a stale
    // reference left over from before a version switch can point at
    // something that no longer exists — reset everything up front.
    hoverNode = null; hoverEdge = null;
    selectedNode = null; selectedEdge = null;
    dragNode = null; dragStart = null;
    isPanning = false; panStart = null;
    focusMode = false;
    focusProgress = 0;
    stashedPositions = null;
    stashedTransform = null;
    focusSubgraphIds = new Set();

    transform = { x: 0, y: 0, k: 1 };
    setup(graphData);
    resize();
    fitToView();
    simulation = initDiffusionSim();
    draw();
    window.Inspector && window.Inspector.showEmpty();
  }

  window.Graph = {
    init, load, focusNode, selectNode, selectEdge, deselect,
    getNodeById: id => nodeById[id],
    getNodes: () => nodes,
    getLinks: () => links,
    getLinksForNode: id => linksByNode[id] || [],
    getClusterColor: colorFor,
    getTypeColor: typeColorFor,
    getTypeGroup: typeGroupOf,
    layoutConfig: LAYOUT_CONFIG,
  };
})();
