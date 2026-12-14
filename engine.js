const inv = Array(36).fill(null);
const craftGrid = Array(4).fill(null);
let craftOutput = null;
let cursorStack = null;
const slotEls = document.querySelectorAll('.slot');
let activeSlot = 0;

const DEFAULT_BINDS = {
  forward: 'KeyW',
  back: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  jump: 'Space',
  sprint: 'ShiftLeft',
  inventory: 'KeyE'
};
const keybinds = Object.assign({}, DEFAULT_BINDS);
let listeningAction = null;

const BIND_LABELS = {
  forward: 'Walk Forwards',
  back: 'Walk Backwards',
  left: 'Strafe Left',
  right: 'Strafe Right',
  jump: 'Jump',
  sprint: 'Sprint',
  inventory: 'Open/Close Inventory'
};

function formatKeyName(code) {
  return code.replace('Key', '').replace('ShiftLeft', 'L-Shift').replace('ControlLeft', 'L-Ctrl');
}

function renderControlsMenu() {
  const list = document.getElementById('controls-list');
  list.innerHTML = '';
  Object.keys(BIND_LABELS).forEach(act => {
    const row = document.createElement('div');
    row.className = 'bind-row';
    const isListening = listeningAction === act;
    row.innerHTML = `<span>${BIND_LABELS[act]}</span>`;
    const btn = document.createElement('button');
    btn.className = 'mc-btn small' + (isListening ? ' listening' : '');
    btn.textContent = isListening ? '> Press Key <' : formatKeyName(keybinds[act]);
    btn.onclick = () => {
      listeningAction = act;
      renderControlsMenu();
    };
    row.appendChild(btn);
    list.appendChild(row);
  });
}

document.getElementById('reset-keys-btn').addEventListener('click', () => {
  Object.assign(keybinds, DEFAULT_BINDS);
  listeningAction = null;
  renderControlsMenu();
});

function evaluateCrafting() {
  const counts = {};
  craftGrid.forEach(s => { if (s) counts[s.id] = (counts[s.id] || 0) + 1; });
  const types = Object.keys(counts);

  if (types.length === 1 && counts.wood === 1) {
    craftOutput = { id: 'planks', count: 4 };
  } else if (types.length === 1 && counts.planks === 4) {
    craftOutput = { id: 'wood_pick', count: 1 };
  } else if (types.length === 2 && counts.stone === 3 && counts.planks === 1) {
    craftOutput = { id: 'stone_pick', count: 1 };
  } else if (types.length === 2 && counts.netherite === 2 && counts.planks === 1) {
    craftOutput = { id: 'netherite_sword', count: 1 };
  } else if (types.length === 2 && counts.core === 1 && counts.netherite === 1) {
    craftOutput = { id: 'mace', count: 1 };
  } else {
    craftOutput = null;
  }
}

function fillIcon(el, stack, countClass) {
  el.innerHTML = '';
  if (!stack) return;
  const ic = document.createElement('canvas');
  ic.width = 16; ic.height = 16;
  const g = ic.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(itemSprites[stack.id], 0, 0);
  if (ITEMS[stack.id].placeable) {
    g.strokeStyle = '#1a1a1a'; g.lineWidth = 1; g.strokeRect(0.5, 0.5, 15, 15);
  }
  el.appendChild(ic);
  if (stack.count > 1) {
    const sc = document.createElement('span');
    sc.className = countClass;
    sc.textContent = stack.count;
    el.appendChild(sc);
  }
}

function renderHotbar() {
  slotEls.forEach((el, idx) => {
    el.classList.toggle('active', idx === activeSlot);
    fillIcon(el, inv[idx], 'slot-count');
  });
  const cur = inv[activeSlot];
  document.getElementById('item-label').textContent = cur ? ITEMS[cur.id].name : '';
}
function handleSlotClick(arr, idx, e) {
  e.preventDefault();
  const slot = arr[idx];
  if (e.button === 2) {
    if (cursorStack) {
      if (!slot) {
        arr[idx] = { id: cursorStack.id, count: 1 };
        cursorStack.count--;
        if (cursorStack.count <= 0) cursorStack = null;
      } else if (slot.id === cursorStack.id && slot.count < 64) {
        slot.count++;
        cursorStack.count--;
        if (cursorStack.count <= 0) cursorStack = null;
      }
    } else if (slot && slot.count > 1) {
      const half = Math.ceil(slot.count / 2);
      cursorStack = { id: slot.id, count: half };
      slot.count -= half;
    }
  } else {
    if (!cursorStack && slot) {
      cursorStack = slot;
      arr[idx] = null;
    } else if (cursorStack && !slot) {
      arr[idx] = cursorStack;
      cursorStack = null;
    } else if (cursorStack && slot) {
      if (slot.id === cursorStack.id && slot.count < 64) {
        const space = 64 - slot.count;
        const move = Math.min(space, cursorStack.count);
        slot.count += move;
        cursorStack.count -= move;
        if (cursorStack.count <= 0) cursorStack = null;
      } else {
        arr[idx] = cursorStack;
        cursorStack = slot;
      }
    }
  }
  evaluateCrafting();
  renderInventoryGUI();
  renderHotbar();
}

function renderInventoryGUI() {
  const cg = document.getElementById('craft-grid');
  cg.innerHTML = '';
  for (let i = 0; i < 4; i++) {
    const d = document.createElement('div');
    d.className = 'gui-slot';
    fillIcon(d, craftGrid[i], 'gui-count');
    d.onmousedown = e => handleSlotClick(craftGrid, i, e);
    cg.appendChild(d);
  }

  const outEl = document.getElementById('craft-out');
  fillIcon(outEl, craftOutput, 'gui-count');
  outEl.onmousedown = e => {
    e.preventDefault();
    if (!craftOutput) return;
    if (!cursorStack) {
      cursorStack = { id: craftOutput.id, count: craftOutput.count };
    } else if (cursorStack.id === craftOutput.id && cursorStack.count + craftOutput.count <= 64) {
      cursorStack.count += craftOutput.count;
    } else return;

    for (let i = 0; i < 4; i++) {
      if (craftGrid[i]) {
        craftGrid[i].count--;
        if (craftGrid[i].count <= 0) craftGrid[i] = null;
      }
    }
    evaluateCrafting();
    renderInventoryGUI();
    renderHotbar();
  };

  const mg = document.getElementById('main-inv-grid');
  mg.innerHTML = '';
  for (let i = 9; i < 36; i++) {
    const d = document.createElement('div');
    d.className = 'gui-slot';
    fillIcon(d, inv[i], 'gui-count');
    d.onmousedown = e => handleSlotClick(inv, i, e);
    mg.appendChild(d);
  }

  const hg = document.getElementById('inv-hotbar-grid');
  hg.innerHTML = '';
  for (let i = 0; i < 9; i++) {
    const d = document.createElement('div');
    d.className = 'gui-slot';
    fillIcon(d, inv[i], 'gui-count');
    d.onmousedown = e => handleSlotClick(inv, i, e);
    hg.appendChild(d);
  }

  const rb = document.getElementById('recipe-bar');
  rb.innerHTML = '';
  const hints = [
    '1 Wood = 4 Planks', '4 Planks = Wood Pick',
    '3 Cobble + 1 Plank = Stone Pick', '2 Netherite + 1 Plank = Sword',
    '1 Core + 1 Netherite = Mace'
  ];
  hints.forEach(txt => {
    const p = document.createElement('span');
    p.className = 'rec-pill';
    p.textContent = txt;
    rb.appendChild(p);
  });

  const curEl = document.getElementById('cursor-item');
  curEl.classList.toggle('hidden', !cursorStack);
  if (cursorStack) fillIcon(curEl, cursorStack, 'gui-count');
}

function giveItem(id, count = 1) {
  for (let i = 0; i < 36; i++) {
    if (inv[i] && inv[i].id === id && inv[i].count < 64) {
      inv[i].count += count; renderHotbar(); return true;
    }
  }
  for (let i = 0; i < 36; i++) {
    if (!inv[i]) { inv[i] = { id, count }; renderHotbar(); return true; }
  }
  return false;
}

function consumeItem(id, amount) {
  let rem = amount;
  for (let i = 0; i < 36 && rem > 0; i++) {
    if (inv[i] && inv[i].id === id) {
      const take = Math.min(inv[i].count, rem);
      inv[i].count -= take; rem -= take;
      if (inv[i].count <= 0) inv[i] = null;
    }
  }
  renderHotbar();
}
const spawnY = getTerrainHeight(0, 4) + 2.5;
const player = { x: 0, y: spawnY, z: 4, vy: 0, yaw: 0, pitch: 0, onGround: false, hp: 10, hunger: 10, fallStart: spawnY };
updateChunks(player.x, player.z, true);
renderHotbar();

function updateStatusHUD() {
  const h = Math.max(0, Math.ceil(player.hp));
  const f = Math.max(0, Math.ceil(player.hunger));
  document.getElementById('hearts').textContent = '❤️'.repeat(h) + '🖤'.repeat(10 - h);
  document.getElementById('hunger').textContent = '🍗'.repeat(f) + '🦴'.repeat(10 - f);
}

const keys = {};
let gameState = 'title';
let swing = 0;
let isMouseDown = false;
let breakTarget = null;
let breakProgress = 0;
let targetedBlock = null;
let maceSafeLanding = false;

function setGameState(state) {
  gameState = state;
  document.getElementById('title-screen').classList.toggle('hidden', state !== 'title');
  document.getElementById('pause-screen').classList.toggle('hidden', state !== 'paused');
    document.getElementById('mp-screen').classList.toggle('hidden', state !== 'mp');
  document.getElementById('controls-screen').classList.toggle('hidden', state !== 'controls');
  document.getElementById('inv-screen').classList.toggle('hidden', state !== 'inventory');
  document.getElementById('hud').classList.toggle('hidden', state !== 'playing');

  if (state === 'inventory') {
    evaluateCrafting();
    renderInventoryGUI();
  } else {
    for (let i = 0; i < 4; i++) {
      if (craftGrid[i]) { giveItem(craftGrid[i].id, craftGrid[i].count); craftGrid[i] = null; }
    }
    if (cursorStack) { giveItem(cursorStack.id, cursorStack.count); cursorStack = null; }
    document.getElementById('cursor-item').classList.add('hidden');
  }

  if (state === 'controls') renderControlsMenu();

  if (state === 'playing' && canvas.requestPointerLock) {
    canvas.requestPointerLock();
  } else if (state !== 'playing' && document.pointerLockElement) {
    document.exitPointerLock();
  }
}

document.getElementById('play-btn').addEventListener('click', () => setGameState('playing'));
document.getElementById('resume-btn').addEventListener('click', () => setGameState('playing'));
document.getElementById('controls-btn').addEventListener('click', () => setGameState('controls'));
document.getElementById('controls-done-btn').addEventListener('click', () => { listeningAction = null; setGameState('paused'); });
document.getElementById('quit-btn').addEventListener('click', () => setGameState('title'));
document.getElementById('mp-btn').addEventListener('click', () => setGameState('mp'));
document.getElementById('mp-back-btn').addEventListener('click', () => setGameState('title'));
document.getElementById('mp-connect-btn').addEventListener('click', () => {
  const url = document.getElementById('mp-url').value.trim();
  const user = document.getElementById('mp-user').value.trim();
  connectEaglerServer(url, user);
  });
  document.getElementById('mp-proto-btn').addEventListener('click', e => {
  if (selectedProtocol === 47) {
    selectedProtocol = 340;
    e.target.textContent = '1.12.2 (Proto 340)';
  } else {
    selectedProtocol = 47;
    e.target.textContent = '1.8.8 (Proto 47)';
  }
});
document.getElementById('fov-slider').addEventListener('input', e => {
  fovDegrees = Number(e.target.value);
  document.getElementById('fov-val').textContent = fovDegrees;
});
document.getElementById('chunk-slider').addEventListener('input', e => {
  loadRadius = Number(e.target.value);
  document.getElementById('chunk-val').textContent = loadRadius;
  updateChunks(player.x, player.z, true);
});

document.addEventListener('pointerlockchange', () => {
  if (gameState === 'playing' && document.pointerLockElement !== canvas) {
    setGameState('paused');
  }
});

function collides(px, py, pz) {
  const r = 0.3;
  const minX = Math.floor(px - r + 0.5), maxX = Math.floor(px + r + 0.5);
  const minY = Math.floor(py - 1.6 + 0.5), maxY = Math.floor(py + 0.15 + 0.5);
  const minZ = Math.floor(pz - r + 0.5), maxZ = Math.floor(pz + r + 0.5);
  for (let x = minX; x <= maxX; x++) {
    for (let y = minY; y <= maxY; y++) {
      for (let z = minZ; z <= maxZ; z++) {
        if (blockMap.has(keyOf(x, y, z))) return true;
      }
    }
  }
  return false;
}

function selectSlot(idx) {
  activeSlot = idx;
  renderHotbar();
}
slotEls.forEach((s, i) => s.addEventListener('click', () => selectSlot(i)));

document.addEventListener('keydown', e => {
  if (listeningAction) {
    e.preventDefault();
    keybinds[listeningAction] = e.code;
    listeningAction = null;
    renderControlsMenu();
    return;
  }

  keys[e.code] = true;
  if (e.code === keybinds.inventory) {
    if (gameState === 'playing') setGameState('inventory');
    else if (gameState === 'inventory') setGameState('playing');
  }
  if (e.code === 'Escape' && gameState === 'inventory') setGameState('playing');
  if (e.code === 'KeyP' && gameState === 'playing') setGameState('paused');
  if (gameState === 'playing' && e.key >= '1' && e.key <= '9') selectSlot(Number(e.key) - 1);
});
document.addEventListener('keyup', e => keys[e.code] = false);
window.addEventListener('wheel', e => {
  if (gameState === 'playing') selectSlot((activeSlot + (e.deltaY > 0 ? 1 : 8)) % 9);
});

document.addEventListener('mousemove', e => {
  if (gameState === 'inventory') {
    const curEl = document.getElementById('cursor-item');
    curEl.style.left = e.clientX + 'px';
    curEl.style.top = e.clientY + 'px';
    return;
  }
  if (gameState !== 'playing') return;
  if (document.pointerLockElement === canvas || e.buttons === 1) {
    player.yaw += e.movementX * 0.003;
    player.pitch = Math.max(-1.45, Math.min(1.45, player.pitch - e.movementY * 0.003));
  }
});

function raycastBlock() {
  const dx = Math.sin(player.yaw) * Math.cos(player.pitch);
  const dy = Math.sin(player.pitch);
  const dz = -Math.cos(player.yaw) * Math.cos(player.pitch);
  let lastEmpty = null;
  for (let d = 0.2; d <= 5.0; d += 0.08) {
    const rx = Math.round(player.x + dx * d);
    const ry = Math.round(player.y + dy * d);
    const rz = Math.round(player.z + dz * d);
    const hit = blockMap.get(keyOf(rx, ry, rz));
    if (hit) return { block: hit, placePos: lastEmpty };
    lastEmpty = { x: rx, y: ry, z: rz };
  }
  return null;
}

canvas.addEventListener('mousedown', e => {
  if (gameState !== 'playing') return;
  if (document.pointerLockElement !== canvas && canvas.requestPointerLock) {
    canvas.requestPointerLock();
    return;
  }
  if (e.button === 0) {
    isMouseDown = true;
    swing = 1;
    const held = inv[activeSlot];
    const hit = raycastBlock();
    if (held && held.id === 'mace' && hit && !player.onGround && player.vy < -1.5) {
      const t = hit.block;
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          for (let oz = -1; oz <= 1; oz++) {
            const b = blockMap.get(keyOf(t.x + ox, t.y + oy, t.z + oz));
            if (b && b.type !== 'bedrock') { collectBlockDrop(b.type); removeBlock(b.x, b.y, b.z); }
          }
        }
      }
      player.vy = 8.5;
      maceSafeLanding = true;
    }
  } else if (e.button === 2) {
    const held = inv[activeSlot];
    const hit = raycastBlock();
    if (held && ITEMS[held.id].placeable && hit && hit.placePos) {
      const p = hit.placePos;
      addBlock(p.x, p.y, p.z, ITEMS[held.id].placeable);
      if (collides(player.x, player.y, player.z)) {
        removeBlock(p.x, p.y, p.z);
      } else {
        consumeItem(held.id, 1);
        swing = 1;
      }
    }
  }
});
window.addEventListener('mouseup', e => { if (e.button === 0) { isMouseDown = false; breakProgress = 0; } });
window.addEventListener('contextmenu', e => e.preventDefault());

function collectBlockDrop(type) {
  if (type === 'grass') giveItem('dirt', 1);
  else if (type === 'leaves') { if (Math.random() < 0.25) giveItem('wood', 1); }
  else if (ITEMS[type]) giveItem(type, 1);
}
let cy = 1, sy = 0, cp = 1, sp = 0, fov = 600, halfW = 400, halfH = 300;
function updateCameraTrig() {
  cy = Math.cos(-player.yaw); sy = Math.sin(-player.yaw);
  cp = Math.cos(-player.pitch); sp = Math.sin(-player.pitch);
  const rad = (fovDegrees * Math.PI) / 180;
  fov = (canvas.height * 0.5) / Math.tan(rad * 0.5);
  halfW = canvas.width * 0.5;
  halfH = canvas.height * 0.5;
}

function project(x, y, z) {
  const dx = x - player.x, dy = y - player.y, dz = z - player.z;
  const rx = dx * cy - dz * sy;
  const rz = dx * sy + dz * cy;
  const ry = dy * cp - rz * sp;
  const fz = dy * sp + rz * cp;
  if (fz >= 0.45) return null;
  const safeZ = Math.max(0.08, -fz);
  const invZ = fov / safeZ;
  return { x: halfW + rx * invZ, y: halfH - ry * invZ };
}

const fIdx = str => str.split(',').map(Number);
const cubeFaces = [
  { idx: fIdx('3,2,6,7'), n: fIdx('0,1,0'), shade: 1.0, top: true },
  { idx: fIdx('0,1,5,4'), n: fIdx('0,-1,0'), shade: 0.5, top: false },
  { idx: fIdx('4,5,6,7'), n: fIdx('0,0,1'), shade: 0.85, top: false },
  { idx: fIdx('1,0,3,2'), n: fIdx('0,0,-1'), shade: 0.85, top: false },
  { idx: fIdx('1,5,6,2'), n: fIdx('1,0,0'), shade: 0.72, top: false },
  { idx: fIdx('0,4,7,3'), n: fIdx('-1,0,0'), shade: 0.72, top: false }
];

function drawTexturedTri(tex, p0, p1, p2, u0, v0, u1, v1, u2, v2) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
  ctx.closePath();
  ctx.clip();
  const denom = (u0 * (v1 - v2) - v0 * (u1 - u2) + (u1 * v2 - u2 * v1));
  if (Math.abs(denom) > 0.001) {
    const a = (p0.x * (v1 - v2) - p1.x * (v0 - v2) + p2.x * (v0 - v1)) / denom;
    const b = (p0.y * (v1 - v2) - p1.y * (v0 - v2) + p2.y * (v0 - v1)) / denom;
    const c = (p0.x * (u2 - u1) - p1.x * (u2 - u0) + p2.x * (u1 - u0)) / denom;
    const d = (p0.y * (u2 - u1) - p1.y * (u2 - u0) + p2.y * (u1 - u0)) / denom;
    const e = (p0.x * (u1 * v2 - u2 * v1) - p1.x * (u0 * v2 - u2 * v0) + p2.x * (u0 * v1 - u1 * v0)) / denom;
    const f = (p0.y * (u1 * v2 - u2 * v1) - p1.y * (u0 * v2 - u2 * v0) + p2.y * (u0 * v1 - u1 * v0)) / denom;
    ctx.transform(a, b, c, d, e, f);
    ctx.drawImage(tex, 0, 0);
  }
  ctx.restore();
}

function drawCube(b, isTarget, dSq) {
  const s = 0.5;
  const p0 = project(b.x - s, b.y - s, b.z - s); if (!p0) return;
  const p1 = project(b.x + s, b.y - s, b.z - s); if (!p1) return;
  const p2 = project(b.x + s, b.y + s, b.z - s); if (!p2) return;
  const p3 = project(b.x - s, b.y + s, b.z - s); if (!p3) return;
  const p4 = project(b.x - s, b.y - s, b.z + s); if (!p4) return;
  const p5 = project(b.x + s, b.y - s, b.z + s); if (!p5) return;
  const p6 = project(b.x + s, b.y + s, b.z + s); if (!p6) return;
  const p7 = project(b.x - s, b.y + s, b.z + s); if (!p7) return;
  const pts = [p0, p1, p2, p3, p4, p5, p6, p7];
  const texKey = b.type === 'grass' ? null : b.type;

  for (let i = 0; i < 6; i++) {
    const face = cubeFaces[i];
    if (blockMap.has(keyOf(b.x + face.n[0], b.y + face.n[1], b.z + face.n[2]))) continue;
    const vx = (b.x + face.n[0] * 0.5) - player.x;
    const vy = (b.y + face.n[1] * 0.5) - player.y;
    const vz = (b.z + face.n[2] * 0.5) - player.z;
    if (vx * face.n[0] + vy * face.n[1] + vz * face.n[2] >= 0) continue;

    const a = pts[face.idx[0]], c = pts[face.idx[1]], d = pts[face.idx[2]], e = pts[face.idx[3]];
    const tex = blockTex[b.type === 'grass' ? (face.top ? 'grassTop' : 'grassSide') : texKey];
    if (tex && dSq < 484) {
      drawTexturedTri(tex, e, d, c, 0, 0, 16, 0, 16, 16);
      drawTexturedTri(tex, e, c, a, 0, 0, 16, 16, 0, 16);
    }
    ctx.beginPath();
    ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.lineTo(e.x, e.y);
    ctx.closePath();
    if (!tex || dSq >= 484) {
      ctx.fillStyle = b.type === 'grass' ? (face.top ? '#59a838' : '#79553a') :
        (b.type === 'stone' ? '#7d7d7d' : (b.type === 'deepslate' ? '#4a4a4f' :
        (b.type === 'bedrock' ? '#222222' : (b.type === 'wood' ? '#6b4c2a' :
        (b.type === 'leaves' ? '#3a7d22' : '#79553a')))));
      ctx.fill();
    }
    if (face.shade < 1) {
      ctx.fillStyle = `rgba(0,0,0,${(1 - face.shade).toFixed(2)})`;
      ctx.fill();
    }
    if (isTarget) {
      if (breakProgress > 0) {
        ctx.fillStyle = `rgba(0,0,0,${(breakProgress * 0.55).toFixed(2)})`;
        ctx.fill();
      }
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

let last = performance.now(), frames = 0, fpsTimer = 0, cloudScroll = 0;
const renderList = [];
const blockHardness = {
  dirt: 0.45, grass: 0.5, leaves: 0.25, planks: 1.0, wood: 1.3,
  stone: 2.2, deepslate: 3.2, core: 3.5, netherite: 4.5, bedrock: Infinity
};

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  cloudScroll = (cloudScroll + dt * 6) % 400;

   if (now - fpsTimer >= 500) {
    document.getElementById('fps').textContent = Math.round(frames * 1000 / (now - fpsTimer)) + ' fps';
    frames = 0; fpsTimer = now;
  }

  if (gameState === 'playing') {
    if (keys['ArrowLeft']) player.yaw -= 2.2 * dt;
    if (keys['ArrowRight']) player.yaw += 2.2 * dt;
    if (keys['ArrowUp']) player.pitch = Math.min(1.45, player.pitch + 1.5 * dt);
    if (keys['ArrowDown']) player.pitch = Math.max(-1.45, player.pitch - 1.5 * dt);

    const fwdX = Math.sin(player.yaw), fwdZ = -Math.cos(player.yaw);
    const rgtX = Math.cos(player.yaw), rgtZ = Math.sin(player.yaw);
    let mx = 0, mz = 0;
    if (keys[keybinds.forward] || keys['KeyW']) { mx += fwdX; mz += fwdZ; }
    if (keys[keybinds.back] || keys['KeyS']) { mx -= fwdX; mz -= fwdZ; }
    if (keys[keybinds.right] || keys['KeyD']) { mx += rgtX; mz += rgtZ; }
    if (keys[keybinds.left] || keys['KeyA']) { mx -= rgtX; mz -= rgtZ; }
    const sprinting = (keys[keybinds.sprint] || keys['ShiftLeft']) && player.hunger > 2;
    const speed = sprinting ? 8.0 : 5.2;
    const len = Math.hypot(mx, mz);
        if (len > 0) {
      const stepX = (mx / len) * speed * dt;
      const stepZ = (mz / len) * speed * dt;
      if (!collides(player.x + stepX, player.y, player.z)) player.x += stepX;
      if (!collides(player.x, player.y, player.z + stepZ)) player.z += stepZ;
      if (sprinting) player.hunger = Math.max(0, player.hunger - dt * 0.15);
    }
    if (player.hunger >= 9 && player.hp < 10) {
      player.hp = Math.min(10, player.hp + dt * 0.25);
    }
    updateStatusHUD();
    updateChunks(player.x, player.z);
if (dirtyMesh) rebuildExposedCache();
player.vy -= 26 * dt;
if (keys[keybinds.jump] && player.onGround) {
player.vy = 7.6;
player.onGround = false;
player.fallStart = player.y;
}
const nextY = player.y + player.vy * dt;
if (collides(player.x, nextY, player.z)) {
if (player.vy < 0) {
const dropDist = player.fallStart - player.y;
if (dropDist > 3.5 && !maceSafeLanding) {
player.hp = Math.max(0, player.hp - Math.floor(dropDist - 3));
}
maceSafeLanding = false;
player.onGround = true;
}
player.vy = 0;
player.fallStart = player.y;
} else {
if (player.vy > 0) player.fallStart = Math.max(player.fallStart, nextY);
player.y = nextY;
player.onGround = false;
}
if (player.hp <= 0) {
player.x = 0; player.z = 4; player.y = getTerrainHeight(0, 4) + 2.5;
player.hp = 10; player.hunger = 10; player.vy = 0; player.fallStart = player.y;
}
targetedBlock = raycastBlock()?.block || null;
if (isMouseDown && targetedBlock && targetedBlock.type !== 'bedrock') {
if (breakTarget !== targetedBlock) { breakTarget = targetedBlock; breakProgress = 0; }
if (swing <= 0.1) swing = 1;
const held = inv[activeSlot];
const toolPower = (held && ITEMS[held.id].tool === 'pick') ? ITEMS[held.id].power : 1.0;
const hard = blockHardness[targetedBlock.type] || 1.0;
breakProgress += (toolPower / hard) * dt;
if (breakProgress >= 1.0) {
collectBlockDrop(targetedBlock.type);
removeBlock(targetedBlock.x, targetedBlock.y, targetedBlock.z);
breakProgress = 0; breakTarget = null;
}
} else {
breakProgress = 0;
}
}
const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
sky.addColorStop(0, '#78a7ff');
sky.addColorStop(1, '#c0d8ff');
ctx.fillStyle = sky;
ctx.fillRect(0, 0, canvas.width, canvas.height);
ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
for (let i = -1; i < 6; i++) {
const cx = i * 320 + cloudScroll - 100;
const cyCloud = 55 + (i % 2) * 28 - player.pitch * 90;
ctx.fillRect(cx, cyCloud, 150, 22);
ctx.fillRect(cx + 25, cyCloud - 10, 95, 10);
}
updateCameraTrig();
const fwdX = Math.sin(player.yaw), fwdZ = -Math.cos(player.yaw);
renderList.length = 0;
const maxDistSq = (CHUNK_SIZE * loadRadius) ** 2;
for (let i = 0; i < exposedBlocks.length; i++) {
const b = exposedBlocks[i];
const dx = b.x - player.x, dy = b.y - player.y, dz = b.z - player.z;
const dSq = dx * dx + dy * dy + dz * dz;
if (dSq > maxDistSq) continue;
if (dSq > 16 && (dx * fwdX + dz * fwdZ) < -0.35 * Math.sqrt(dSq)) continue;
b._d = dSq;
renderList.push(b);
}
renderList.sort((a, b) => b._d - a._d);
for (let i = 0; i < renderList.length; i++) {
drawCube(renderList[i], renderList[i] === targetedBlock, renderList[i]._d);
}
if (swing > 0) swing = Math.max(0, swing - dt * 5.5);
const bob = Math.sin(swing * Math.PI) * 55;
const hx = canvas.width - 190, hy = canvas.height - 190 + bob;
ctx.save();
ctx.translate(hx, hy);
ctx.rotate(-0.15 - Math.sin(swing * Math.PI) * 0.55);
ctx.imageSmoothingEnabled = false;
const held = inv[activeSlot];
if (held) {
ctx.drawImage(itemSprites[held.id], 0, 0, 175, 175);
} else {
ctx.fillStyle = '#c68b59'; ctx.fillRect(65, 55, 48, 125);
ctx.fillStyle = '#b07646'; ctx.fillRect(65, 55, 12, 125);
ctx.strokeStyle = '#6e4728'; ctx.lineWidth = 3; ctx.strokeRect(65, 55, 48, 125);
}
ctx.restore();
const px = player.x.toFixed(1), py = (player.y - 1.6).toFixed(1), pz = player.z.toFixed(1);
document.getElementById('coords').textContent = 'XYZ: ' + px + ' / ' + py + ' / ' + pz;
}
loop(performance.now());
