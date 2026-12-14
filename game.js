const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

function createTex(drawFn) {
  const c = document.createElement('canvas');
  c.width = 16; c.height = 16;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  drawFn(g);
  return c;
}

function noiseBlock(base, shades) {
  return createTex(g => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const h = ((x * 37 + y * 91) ^ (x * 13)) & 15;
        g.fillStyle = h < 4 ? shades[0] : (h > 11 ? shades[1] : base);
        g.fillRect(x, y, 1, 1);
      }
    }
  });
}

const blockTex = {
  grassTop: noiseBlock('#59a838', ['#498f2c', '#69bf45']),
  dirt: noiseBlock('#79553a', ['#5e412c', '#8c6446']),
  stone: noiseBlock('#7d7d7d', ['#636363', '#969696']),
  deepslate: noiseBlock('#4a4a4f', ['#36363b', '#5d5d63']),
  bedrock: noiseBlock('#222222', ['#0d0d0d', '#3b3b3b']),
  netherite: noiseBlock('#3b3740', ['#262329', '#524d59']),
  leaves: noiseBlock('#3a7d22', ['#275915', '#4c9c30']),
  core: createTex(g => {
    g.fillStyle = '#475569'; g.fillRect(0, 0, 16, 16);
    g.fillStyle = '#94a3b8'; g.fillRect(2, 2, 12, 12);
    g.fillStyle = '#1e293b'; g.fillRect(5, 5, 6, 6);
    g.fillStyle = '#38bdf8'; g.fillRect(7, 7, 2, 2);
  })
};
blockTex.grassSide = createTex(g => {
  g.drawImage(noiseBlock('#79553a', ['#5e412c', '#8c6446']), 0, 0);
  g.fillStyle = '#59a838'; g.fillRect(0, 0, 16, 3);
  for (let x = 0; x < 16; x++) {
    if ((x * 7) % 3 === 0) g.fillRect(x, 3, 1, 2);
    if ((x * 5) % 4 === 0) { g.fillStyle = '#498f2c'; g.fillRect(x, 2, 1, 2); g.fillStyle = '#59a838'; }
  }
});

blockTex.wood = createTex(g => {
  g.fillStyle = '#6b4c2a'; g.fillRect(0, 0, 16, 16);
  for (let x = 0; x < 16; x += 3) {
    g.fillStyle = x % 2 === 0 ? '#4d351c' : '#805c35';
    g.fillRect(x, 0, 1, 16);
  }
});

blockTex.planks = createTex(g => {
  g.fillStyle = '#b88c4f'; g.fillRect(0, 0, 16, 16);
  g.fillStyle = '#8c6632';
  g.fillRect(0, 3, 16, 1); g.fillRect(0, 7, 16, 1); g.fillRect(0, 11, 16, 1); g.fillRect(0, 15, 16, 1);
  g.fillRect(6, 0, 1, 3); g.fillRect(12, 4, 1, 3); g.fillRect(3, 8, 1, 3); g.fillRect(10, 12, 1, 3);
});

const ITEMS = {
  wood: { name: 'Oak Log', placeable: 'wood' },
  planks: { name: 'Oak Planks', placeable: 'planks' },
  dirt: { name: 'Dirt', placeable: 'dirt' },
  stone: { name: 'Cobblestone', placeable: 'stone' },
  deepslate: { name: 'Cobbled Deepslate', placeable: 'deepslate' },
  netherite: { name: 'Block of Netherite', placeable: 'netherite' },
  core: { name: 'Heavy Core', placeable: 'core' },
  wood_pick: { name: 'Wooden Pickaxe', tool: 'pick', power: 2.5 },
  stone_pick: { name: 'Stone Pickaxe', tool: 'pick', power: 4.5 },
  netherite_sword: { name: 'Netherite Sword', tool: 'sword', power: 2.0 },
  mace: { name: 'Mace', tool: 'mace', power: 3.0 }
};

const itemSprites = {
  wood: blockTex.wood, planks: blockTex.planks, dirt: blockTex.dirt,
  stone: blockTex.stone, deepslate: blockTex.deepslate,
  netherite: blockTex.netherite, core: blockTex.core,
  wood_pick: createTex(g => {
    g.fillStyle = '#6b4c2a';
    for (let i = 0; i < 9; i++) g.fillRect(2 + i, 13 - i, 1, 1);
    g.fillStyle = '#b88c4f'; g.fillRect(5, 2, 7, 2); g.fillRect(11, 3, 2, 7);
  }),
  stone_pick: createTex(g => {
    g.fillStyle = '#6b4c2a';
    for (let i = 0; i < 9; i++) g.fillRect(2 + i, 13 - i, 1, 1);
    g.fillStyle = '#94a3b8'; g.fillRect(5, 2, 7, 2); g.fillRect(11, 3, 2, 7);
  }),
  netherite_sword: createTex(g => {
    for (let i = 0; i < 9; i++) {
      g.fillStyle = '#595263'; g.fillRect(13 - i, 2 + i, 1, 1);
      g.fillStyle = '#3f3a47'; g.fillRect(12 - i, 2 + i, 1, 1);
    }
    g.fillStyle = '#28242e'; g.fillRect(3, 9, 4, 3);
    g.fillStyle = '#5c3a21'; g.fillRect(2, 12, 2, 2);
  }),
  mace: createTex(g => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 === 0 ? '#e5a93b' : '#b87d1e';
      g.fillRect(2 + i, 13 - i, 1, 1);
    }
    g.fillStyle = '#334155'; g.fillRect(8, 2, 6, 6);
    g.fillStyle = '#94a3b8'; g.fillRect(9, 3, 4, 4);
  })
};
const CHUNK_SIZE = 20;
let loadRadius = 3;
let fovDegrees = 80;
const SEED = 1337;
const BEDROCK_Y = -10;

const savedChunks = new Map();
const loadedChunks = new Map();
const blockMap = new Map();
let exposedBlocks = [];
let dirtyMesh = true;

const keyOf = (x, y, z) => `${x},${y},${z}`;
const chunkKey = (cx, cz) => `${cx},${cz}`;

function getTerrainHeight(x, z) {
  const n1 = Math.sin((x + SEED) * 0.08) * Math.cos((z - SEED) * 0.08) * 3.0;
  const n2 = Math.sin((x * 0.19) + (z * 0.16) + SEED) * 1.2;
  return Math.floor(n1 + n2);
}

function hash2D(x, z) {
  const h = Math.sin(x * 127.1 + z * 311.7 + SEED) * 43758.5453;
  return h - Math.floor(h);
}

function generateChunkData(cx, cz) {
  const data = new Map();
  const startX = cx * CHUNK_SIZE, startZ = cz * CHUNK_SIZE;
  for (let lx = 0; lx < CHUNK_SIZE; lx++) {
    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      const wx = startX + lx, wz = startZ + lz;
      const h = getTerrainHeight(wx, wz);

      data.set(keyOf(wx, h, wz), { x: wx, y: h, z: wz, type: 'grass' });
      data.set(keyOf(wx, h - 1, wz), { x: wx, y: h - 1, z: wz, type: 'dirt' });
      data.set(keyOf(wx, h - 2, wz), { x: wx, y: h - 2, z: wz, type: 'dirt' });

      for (let y = h - 3; y > BEDROCK_Y; y--) {
        let bType = y < -5 ? 'deepslate' : 'stone';
        const r = hash2D(wx + y * 17, wz - y * 31);
        if (y <= -6 && r > 0.96) bType = 'core';
        else if (y <= -4 && r > 0.88) bType = 'netherite';
        data.set(keyOf(wx, y, wz), { x: wx, y, z: wz, type: bType });
      }
      data.set(keyOf(wx, BEDROCK_Y, wz), { x: wx, y: BEDROCK_Y, z: wz, type: 'bedrock' });
    }
  }
  const tx = startX + 4 + Math.floor(hash2D(cx, cz) * 10);
  const tz = startZ + 4 + Math.floor(hash2D(cz, cx) * 10);
  if (Math.abs(tx) > 2 || Math.abs(tz - 4) > 2) {
    const th = getTerrainHeight(tx, tz);
    for (let y = 1; y <= 3; y++) data.set(keyOf(tx, th + y, tz), { x: tx, y: th + y, z: tz, type: 'wood' });
    for (let ox = -1; ox <= 1; ox++) {
      for (let oz = -1; oz <= 1; oz++) {
        for (let oy = 3; oy <= 4; oy++) {
          if (ox === 0 && oz === 0 && oy === 3) continue;
          data.set(keyOf(tx + ox, th + oy, tz + oz), { x: tx + ox, y: th + oy, z: tz + oz, type: 'leaves' });
        }
      }
    }
  }
  return data;
}

let lastChunkX = null, lastChunkZ = null;
function updateChunks(px, pz, force = false) {
  const pcx = Math.floor(px / CHUNK_SIZE), pcz = Math.floor(pz / CHUNK_SIZE);
  if (!force && pcx === lastChunkX && pcz === lastChunkZ) return;
  lastChunkX = pcx; lastChunkZ = pcz;
  const needed = new Set();
  for (let dx = -loadRadius; dx <= loadRadius; dx++) {
    for (let dz = -loadRadius; dz <= loadRadius; dz++) {
      const cx = pcx + dx, cz = pcz + dz, ck = chunkKey(cx, cz);
      needed.add(ck);
      if (!loadedChunks.has(ck)) {
        if (!savedChunks.has(ck)) savedChunks.set(ck, generateChunkData(cx, cz));
        const chunkData = savedChunks.get(ck);
        loadedChunks.set(ck, chunkData);
        chunkData.forEach((b, bk) => blockMap.set(bk, b));
        dirtyMesh = true;
      }
    }
  }
  for (const [ck, chunkData] of loadedChunks.entries()) {
    if (!needed.has(ck)) {
      chunkData.forEach((_, bk) => blockMap.delete(bk));
      loadedChunks.delete(ck);
      dirtyMesh = true;
    }
  }
}

function rebuildExposedCache() {
  exposedBlocks = [];
  blockMap.forEach(b => {
    if (
      !blockMap.has(keyOf(b.x, b.y + 1, b.z)) || !blockMap.has(keyOf(b.x, b.y - 1, b.z)) ||
      !blockMap.has(keyOf(b.x + 1, b.y, b.z)) || !blockMap.has(keyOf(b.x - 1, b.y, b.z)) ||
      !blockMap.has(keyOf(b.x, b.y, b.z + 1)) || !blockMap.has(keyOf(b.x, b.y, b.z - 1))
    ) exposedBlocks.push(b);
  });
  dirtyMesh = false;
}

function addBlock(x, y, z, type) {
  const bk = keyOf(x, y, z);
  if (blockMap.has(bk)) return;
  const cx = Math.floor(x / CHUNK_SIZE), cz = Math.floor(z / CHUNK_SIZE), ck = chunkKey(cx, cz);
  if (!savedChunks.has(ck)) savedChunks.set(ck, generateChunkData(cx, cz));
  const b = { x, y, z, type };
  savedChunks.get(ck).set(bk, b);
  if (loadedChunks.has(ck)) { blockMap.set(bk, b); dirtyMesh = true; }
}

function removeBlock(x, y, z) {
  const bk = keyOf(x, y, z);
  const b = blockMap.get(bk);
  if (!b || b.type === 'bedrock') return;
  const cx = Math.floor(x / CHUNK_SIZE), cz = Math.floor(z / CHUNK_SIZE), ck = chunkKey(cx, cz);
  if (savedChunks.has(ck)) savedChunks.get(ck).delete(bk);
  blockMap.delete(bk);
  dirtyMesh = true;
}
// Minecraft Binary VarInt & WebSocket Protocol Client (Protocol 47 / 1.8.8)
let netSocket = null;
let isMultiplayer = false;
let selectedProtocol = 47;
function writeVarInt(val) {
  const bytes = [];
  do {
    let temp = val & 0b01111111;
    val >>>= 7;
    if (val !== 0) temp |= 0b10000000;
    bytes.push(temp);
  } while (val !== 0);
  return bytes;
}

function writeMCString(str) {
  const encoded = new TextEncoder().encode(str);
  return [...writeVarInt(encoded.length), ...encoded];
}

function buildPacket(packetId, payloadBytes) {
  const idBytes = writeVarInt(packetId);
  const lengthBytes = writeVarInt(idBytes.length + payloadBytes.length);
  return new Uint8Array([...lengthBytes, ...idBytes, ...payloadBytes]);
}

function readVarInt(view, offset = 0) {
  let numRead = 0, result = 0, read;
  do {
    if (offset + numRead >= view.byteLength) return null;
    read = view.getUint8(offset + numRead);
    result |= (read & 0b01111111) << (7 * numRead);
    numRead++;
    if (numRead > 5) return null;
  } while ((read & 0b10000000) !== 0);
  return { value: result, size: numRead };
}
const RELAY_URL = '';
function connectEaglerServer(wssUrl, username) {
  const statusEl = document.getElementById('mp-status');
  if (!wssUrl.startsWith('ws://') && !wssUrl.startsWith('wss://')) {
    statusEl.textContent = 'Error: Address must start with wss:// or ws://';
    return;
  }
  if (netSocket) netSocket.close();
  statusEl.textContent = 'Connecting to ' + wssUrl + '...';
    const finalUrl = RELAY_URL
    ? `${RELAY_URL}?target=${encodeURIComponent(wssUrl)}`
    : wssUrl;

  try {
    netSocket = new WebSocket(finalUrl);
    netSocket.binaryType = 'arraybuffer';
  } catch (err) {
    statusEl.textContent = 'Invalid WebSocket URL.';
    return;
  }
   const writeShort = n => [(n >> 8) & 0xff, n & 0xff];
  const writeByteStr = s => {
    const b = new TextEncoder().encode(s);
    return [b.length, ...b];
  };
    netSocket.onopen = () => {
    statusEl.textContent = 'Connected! Sending EaglerX 0x01 Handshake...';
    const step1 = new Uint8Array([
      0x01,
      0x02,
      0x00, 0x02, 0x00, 0x02, 0x00, 0x03,
      0x00, 0x01, ...writeShort(selectedProtocol),
      ...writeByteStr('EaglercraftX'),
      ...writeByteStr(selectedProtocol === 340 ? '1.12.2' : '1.8.8'),
      0x00
    ]);
    netSocket.send(step1);
  };
  netSocket.onmessage = event => {
    if (typeof event.data === 'string') {
      statusEl.textContent = event.data;
      return;
    }
    if (!(event.data instanceof ArrayBuffer)) return;

    const bytes = new Uint8Array(event.data);
    const hexPreview = Array.from(bytes.slice(0, 10)).map(b => b.toString(16).padStart(2, '0')).join(' ');
    statusEl.textContent = 'Server replied (' + bytes.length + 'B): ' + hexPreview;

    // Step 2: Server accepted 0x01 -> Now send 0x02 with Username!
    if (bytes[0] === 0x01 && !isMultiplayer) {
      statusEl.textContent = 'Step 2: Server accepted 0x01! Sending Login (0x02)...';
      const step2 = new Uint8Array([
        0x02,
        ...writeByteStr(username || 'NetherPlayer'),
        ...writeByteStr('default'), // Requested server/world
        0x00 // Offline UUID flag
      ]);
      netSocket.send(step2);
      return;
    }

    // Step 3: Server accepted Login (0x04 or 0x05) -> Enter World!
    if (bytes[0] === 0x04 || bytes[0] === 0x05) {
      isMultiplayer = true;
      statusEl.textContent = 'Joined Server!';
      setGameState('playing');
      return;
    }

    const readable = new TextDecoder('utf-8', { fatal: false }).decode(bytes).replace(/[^\x20-\x7E]/g, '');
    if (readable.length > 4) {
      statusEl.textContent = 'Server Kick: ' + readable;
    }
  };
  netSocket.onerror = () => {
    statusEl.textContent = 'Connection failed (Server offline or blocks CodePen origin).';
  };

  netSocket.onclose = e => {
    isMultiplayer = false;
    statusEl.textContent = 'Disconnected (Code ' + e.code + ').';
  };
  netSocket.onclose = e => {
    isMultiplayer = false;
    if (!statusEl.textContent.startsWith('Server Kick:')) {
      statusEl.textContent = 'Closed (' + e.code + '): ' + (e.reason || 'No reason');
    }
  };
}
