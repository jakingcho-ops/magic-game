const overlay = document.querySelector('#overlay');
const startButton = document.querySelector('#start');
const errorText = document.querySelector('#error');
const sceneElement = document.querySelector('#scene');
const miniMapCanvas = document.querySelector('#mini-map-canvas');
const worldMapCanvas = document.querySelector('#world-map-canvas');
const mapPanel = document.querySelector('#map-panel');
const settingsPanel = document.querySelector('#settings-panel');
const settingsOpen = document.querySelector('#settings-open');
const settingsClose = document.querySelector('#settings-close');
function openSettings() {
  if (!settingsPanel.hidden) return;
  if (!document.querySelector('#fishing-panel').hidden || !document.querySelector('#witch-panel').hidden) return;
  if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
  if (playing) pause();
  closeInventory(); closeManagement(); closeMerchant();
  mapPanel.hidden = true;
  if (!guidePanel.hidden) hideGuide(true);
  settingsPanel.hidden = false;
  settingsOpen.setAttribute('aria-expanded', 'true');
  settingsClose.focus();
}
function closeSettings() {
  settingsPanel.hidden = true;
  settingsOpen.setAttribute('aria-expanded', 'false');
  settingsOpen.focus();
}
settingsOpen.addEventListener('click', openSettings);
settingsClose.addEventListener('click', closeSettings);
function drawMap(canvas) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const size = canvas.width, scale = size / (groundSize * 2);
  ctx.clearRect(0, 0, size, size);
  for (let x = -groundSize; x < groundSize; x += 1) for (let z = -groundSize; z < groundSize; z += 1) {
    const kind = terrainKind(x, z);
    ctx.fillStyle = { meadow: '#83ad69', forest: '#608c60', sand: '#d1be86', stone: '#9daaa1', autumn: '#b39e62', water: '#4c9db9', ironMountain: '#777f7a', soilMountain: '#956d49' }[kind];
    ctx.fillRect((x + groundSize) * scale, (z + groundSize) * scale, Math.ceil(scale), Math.ceil(scale));
  }
  ctx.fillStyle = '#f7d56f';
  ctx.beginPath();
  ctx.moveTo((player.position.x + groundSize) * scale, (player.position.z + groundSize) * scale - 5);
  ctx.lineTo((player.position.x + groundSize) * scale - 4, (player.position.z + groundSize) * scale + 4);
  ctx.lineTo((player.position.x + groundSize) * scale + 4, (player.position.z + groundSize) * scale + 4);
  ctx.closePath(); ctx.fill();
  if (camp) { ctx.fillStyle = '#ff8c5a'; ctx.fillRect((camp.x + groundSize) * scale - 2, (camp.z + groundSize) * scale - 2, 5, 5); }
}
function toggleMap() {
  if (!mapPanel.hidden) { mapPanel.hidden = true; return; }
  if (document.pointerLockElement === renderer?.domElement) document.exitPointerLock();
  if (playing) pause();
  drawMap(worldMapCanvas); mapPanel.hidden = false;
}

let THREE;
try {
  THREE = await import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js');
} catch {
  errorText.textContent = '게임을 불러오지 못했습니다. 인터넷 연결을 확인한 뒤 새로고침해 주세요.';
  startButton.disabled = true;
  throw new Error('Failed to load Three.js');
}

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xaacfc3);
scene.fog = new THREE.Fog(0xaacfc3, 35, 95);
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 150);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
sceneElement.append(renderer.domElement);

const skyLight = new THREE.HemisphereLight(0xe6f5e5, 0x657a4b, 2);
scene.add(skyLight);
const sun = new THREE.DirectionalLight(0xffedc4, 2.1);
sun.position.set(-20, 35, 15);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -35, right: 35, top: 35, bottom: -35 });
scene.add(sun);

const material = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.88, ...extra });
const inventory = { seeds: 9, crop: 0, carrot: 0, tomato: 0, berry: 0, wildHerb: 0, poisonHerb: 0, potion: 0, meat: 0, birdMeat: 0, grass: 0, wood: 0, leaves: 0, stone: 0, iron: 0, salad: 0, cookedMeat: 0, cookedBird: 0, stew: 0, bandage: 0, charm: 0, tonic: 0, dust: 0, fang: 0, star: 0, water: 0, fish: 0, grilledFish: 0, starLantern: 0, starShield: 0, starWand: 0, starCompass: 0, campItem: 0, potItem: 0, benchItem: 0, scarecrowItem: 0 };
const inventoryElements = Object.fromEntries(Object.keys(inventory).map(item => [item, document.querySelector(`#inventory-${item}`)]));
const inventoryNames = { seeds: '🌱 씨앗', crop: '🌾 밀', carrot: '🥕 당근', tomato: '🍅 토마토', berry: '🫐 열매', wildHerb: '🌼 야생 풀', poisonHerb: '🌿 독초', potion: '🧪 회복 물약', meat: '🍖 고기', birdMeat: '🥩 새고기', grass: '🟩 흙 블록', wood: '🪵 나무', leaves: '🍃 잎', stone: '🪨 돌', iron: '⛓️ 철', salad: '🥗 잎 샐러드', cookedMeat: '🍖 구운 고기', cookedBird: '🍗 새고기 구이', stew: '🍲 채소 수프', bandage: '🩹 잎 붕대', charm: '🛡️ 방한 부적', tonic: '🧴 응급약', dust: '✨ 마력 가루', fang: '🦴 송곳니', star: '💎 별 조각', water: '💧 물', fish: '🐟 물고기', grilledFish: '🍳 구운 생선', starLantern: '🏮 별빛 랜턴', starShield: '🛡️ 별빛 보호막', starWand: '🌟 별빛 지팡이', starCompass: '🧭 별빛 나침반', campItem: '🔥 모닥불', potItem: '🍲 요리 냄비', benchItem: '⚒️ 작업대', scarecrowItem: '🪆 허수아비' };
const inventoryGrid = document.querySelector('#inventory-grid');
const inventoryPanel = document.querySelector('#inventory-panel');
const managementPanel = document.querySelector('#management-panel');
const inventoryToggle = document.querySelector('#inventory-toggle');
const craftingStatus = document.querySelector('#crafting-status');
let selectedTool = 'hands';
const quickSlots = [
  { key: 'hands', icon: '✋', name: '맨손', type: 'tool' },
  null, null, null, null, null, null, null, null
];
const quickItemNames = { hands: '✋ 맨손', wand: '🪄 지팡이', pickaxe: '⛏️ 곡괭이', axe: '🪓 도끼', hoe: '🔨 괭이', basket: '🧺 바구니', shovel: '🪏 삽', rod: '🎣 낚싯대', bucket: '🪣 양동이' };
let assigningQuickItem = null;
let inventoryStacks = Array(36).fill(null);
let heldStack = null;
let quickTrackingReady = false;
const previousInventory = {};
let selectedQuickSlot = 0;
let gold = 20;
const ownedTools = { wand: 0, pickaxe: 0, axe: 0, hoe: 0, basket: 0, shovel: 0, rod: 0, bucket: 0 };
const goldCount = document.querySelector('#gold-count');
const goldHud = document.querySelector('#gold-hud');
const shopStatus = document.querySelector('#shop-status');
const merchantPanel = document.querySelector('#merchant-panel');
const merchantGold = document.querySelector('#merchant-gold');
const merchantStatus = document.querySelector('#merchant-status');
const guidePanel = document.querySelector('#guide-panel');
const guideSeenKey = 'magic-game-guide-seen-v1';
let guideFromInventory = false;
let guideAcknowledged = false;
try { guideAcknowledged = localStorage.getItem(guideSeenKey) === 'yes'; } catch { /* The guide remains available even when storage is blocked. */ }
function showGuide(fromInventory = false) {
  guideFromInventory = fromInventory;
  if (fromInventory) managementPanel.hidden = true;
  guidePanel.hidden = false;
  document.querySelector('#guide-close').focus();
}
function hideGuide(acknowledge = false) {
  guidePanel.hidden = true;
  if (acknowledge) {
    guideAcknowledged = true;
    try { localStorage.setItem(guideSeenKey, 'yes'); } catch { /* Play remains available without saved guide state. */ }
  }
  if (guideFromInventory) { managementPanel.hidden = false; document.querySelector('#guide-open').focus(); }
  else startButton.focus();
}
document.querySelector('#guide-open').addEventListener('click', () => showGuide(true));
document.querySelector('#guide-close').addEventListener('click', () => hideGuide(true));
document.querySelector('#guide-done').addEventListener('click', () => hideGuide(true));
for (const button of document.querySelectorAll('[data-guide-category]')) {
  button.addEventListener('click', () => {
    for (const category of document.querySelectorAll('[data-guide-category]')) category.setAttribute('aria-pressed', String(category === button));
    for (const page of document.querySelectorAll('[data-guide-page]')) page.hidden = page.dataset.guidePage !== button.dataset.guideCategory;
  });
}
const upgradeStatus = document.querySelector('#upgrade-status');
const toolLevels = { wand: 0, pickaxe: 0, axe: 0, hoe: 0, basket: 0, shovel: 0, rod: 0, bucket: 0 };
let workbench = false;
let starShieldUntil = 0;
let starLanternOn = false;
for (const button of document.querySelectorAll('[data-recipe-category]')) {
  button.addEventListener('click', () => {
    const selected = button.dataset.recipeCategory;
    for (const category of document.querySelectorAll('[data-recipe-category]')) category.setAttribute('aria-pressed', String(category === button));
    for (const page of document.querySelectorAll('[data-recipe-page]')) page.hidden = page.dataset.recipePage !== selected;
    craftingStatus.textContent = '';
    document.querySelector('#camp-status').textContent = '';
  });
}
const salePrices = { crop: 8, carrot: 10, tomato: 12, berry: 4, meat: 12, fish: 10 };
const buyPrices = { charm: 100, tonic: 75 };
function stackTotal(key) {
  return inventoryStacks.reduce((sum, slot) => sum + (slot?.key === key ? slot.count : 0), 0) + (heldStack?.key === key ? heldStack.count : 0);
}
function syncInventoryStacks() {
  for (const key of Object.keys(inventory)) {
    let difference = inventory[key] - stackTotal(key);
    if (difference > 0) {
      let slot = inventoryStacks.find(item => item?.key === key);
      if (!slot) { const empty = inventoryStacks.findIndex(item => !item); if (empty < 0) { inventoryStacks.push(null); } const index = inventoryStacks.findIndex(item => !item); slot = inventoryStacks[index] = { key, count: 0 }; }
      slot.count += difference;
    } else if (difference < 0) {
      let remaining = -difference;
      if (heldStack?.key === key) { const take = Math.min(remaining, heldStack.count); heldStack.count -= take; remaining -= take; if (!heldStack.count) heldStack = null; }
      for (let i = inventoryStacks.length - 1; i >= 0 && remaining > 0; i--) {
        const slot = inventoryStacks[i]; if (slot?.key !== key) continue;
        const take = Math.min(remaining, slot.count); slot.count -= take; remaining -= take; if (!slot.count) inventoryStacks[i] = null;
      }
    }
  }
}
function moveInventoryStack(index, rightClick = false) {
  const slot = inventoryStacks[index];
  if (!heldStack) {
    if (!slot) return;
    const amount = rightClick ? Math.ceil(slot.count / 2) : slot.count;
    heldStack = { key: slot.key, count: amount };
    slot.count -= amount;
    if (!slot.count) inventoryStacks[index] = null;
  } else if (!slot) {
    const amount = rightClick ? 1 : heldStack.count;
    inventoryStacks[index] = { key: heldStack.key, count: amount };
    heldStack.count -= amount;
    if (!heldStack.count) heldStack = null;
  } else if (slot.key === heldStack.key) {
    const amount = rightClick ? 1 : heldStack.count;
    slot.count += amount;
    heldStack.count -= amount;
    if (!heldStack.count) heldStack = null;
  } else if (!rightClick) {
    inventoryStacks[index] = heldStack;
    heldStack = slot;
  }
  updateInventory(); saveGame();
}
function updateInventory() {
  syncInventoryStacks();
  for (const item of Object.keys(inventory)) inventoryElements[item].textContent = inventory[item];
  for (let index = 0; index < quickSlots.length; index++) {
    const slot = quickSlots[index];
    if (!slot || slot.key === 'hands') continue;
    const count = slot.type === 'tool' ? ownedTools[slot.key] : inventory[slot.key];
    if (count > 0) continue;
    quickSlots[index] = null;
    if (selectedQuickSlot === index) {
      selectedQuickSlot = -1;
      selectedTool = 'hands';
      document.querySelector('#selected-tool').textContent = '맨손';
      if (quickTrackingReady) for (const model of Object.values(heldTools)) model.visible = false;
      for (const button of document.querySelectorAll('[data-tool]')) button.setAttribute('aria-pressed', String(button.dataset.tool === 'hands'));
    }
  }
  if (quickTrackingReady) for (const item of Object.keys(inventory)) {
    if (inventory[item] > (previousInventory[item] || 0) && !quickSlots.some(slot => slot?.key === item)) {
      const empty = quickSlots.findIndex(slot => slot === null);
      if (empty >= 0) quickSlots[empty] = makeQuickItem(item);
    }
  }
  Object.assign(previousInventory, inventory);
  const toolItems = Object.keys(ownedTools).filter(item => ownedTools[item] > 0).map(item => ({ key: item, count: ownedTools[item], tool: true }));
  const inventoryCells = [...inventoryStacks, ...toolItems];
  while (inventoryCells.length % 9) inventoryCells.push(null);
  inventoryGrid.replaceChildren(...inventoryCells.map((stack, index) => {
    const slot = document.createElement('button');
    slot.type = 'button'; slot.className = 'inventory-item';
    const item = stack?.key;
    if (!item) { slot.classList.add('inventory-empty'); slot.setAttribute('aria-label', '빈 가방 칸'); slot.addEventListener('click', () => moveInventoryStack(index)); slot.addEventListener('contextmenu', event => { event.preventDefault(); moveInventoryStack(index, true); }); attachQuickReturnTarget(slot); return slot; }
    const labelText = Object.hasOwn(ownedTools, item) ? quickItemNames[item] : inventoryNames[item];
    const amount = stack.count;
    slot.dataset.item = item;
    slot.draggable = true;
    slot.setAttribute('aria-label', `${labelText} ${amount}개`);
    const label = document.createElement('span');
    const count = document.createElement('b');
    label.textContent = labelText.split(' ')[0];
    label.className = 'inventory-item-icon';
    count.textContent = amount;
    slot.append(label, count);
    slot.title = labelText;
    slot.addEventListener('click', () => { if (!stack.tool) moveInventoryStack(index); else { assigningQuickItem = item; document.querySelector('#quick-assign-status').textContent = `${labelText}을 넣을 빠른 칸을 선택하세요.`; updateInventorySelection(); } });
    if (!stack.tool) slot.addEventListener('contextmenu', event => { event.preventDefault(); moveInventoryStack(index, true); });
    slot.addEventListener('dragstart', event => { assigningQuickItem = item; event.dataTransfer.setData('text/plain', `inventory:${item}:${stack.tool ? 'tool' : index}`); event.dataTransfer.effectAllowed = 'move'; });
    attachQuickReturnTarget(slot);
    return slot;
  }));
  document.querySelector('#held-stack').textContent = heldStack ? `손에 든 아이템: ${inventoryNames[heldStack.key]} ${heldStack.count}개 · 빈 칸 클릭: 모두 놓기 / 우클릭: 1개 놓기` : '아이템을 우클릭하면 절반을 집습니다.';
  updateInventorySelection();
  updateQuickSlots();
}
function attachQuickReturnTarget(element) {
  element.addEventListener('dragover', event => { if (event.dataTransfer.types.includes('text/plain')) { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; } });
  element.addEventListener('drop', event => {
    const payload = event.dataTransfer.getData('text/plain');
    if (!payload.startsWith('quick:')) return;
    event.preventDefault(); event.stopPropagation();
    const index = Number(payload.slice(6));
    if (!Number.isInteger(index) || index < 0 || index >= quickSlots.length || !quickSlots[index]) return;
    clearQuickSlot(index);
    document.querySelector('#quick-assign-status').textContent = `${index + 1}번 빠른 칸의 연결을 해제했어요. 아이템은 가방에 그대로 있어요.`;
    updateInventory(); saveGame();
  });
}
function clearQuickSlot(index) {
  quickSlots[index] = null;
  if (selectedQuickSlot === index) {
    selectedQuickSlot = -1; selectedTool = 'hands';
    for (const model of Object.values(heldTools)) model.visible = false;
    for (const button of document.querySelectorAll('[data-tool]')) button.setAttribute('aria-pressed', String(button.dataset.tool === 'hands'));
    document.querySelector('#selected-tool').textContent = '맨손';
  }
}
function updateInventorySelection() {
  for (const slot of inventoryGrid.querySelectorAll('[data-item]')) slot.classList.toggle('is-selected', slot.dataset.item === assigningQuickItem);
}
function makeQuickItem(key) {
  const type = key === 'hands' || Object.hasOwn(ownedTools, key) ? 'tool' : 'item';
  const label = type === 'tool' ? quickItemNames[key] : inventoryNames[key];
  const pieces = label.split(' ');
  return { key, type, icon: pieces.shift(), name: pieces.join(' ') };
}
function updateQuickSlots() {
  const bar = document.querySelector('#quick-slots');
  bar.replaceChildren(...quickSlots.map((slot, index) => {
    const count = !slot ? 0 : slot.key === 'hands' ? '∞' : slot.type === 'tool' ? ownedTools[slot.key] : inventory[slot.key];
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'quick-slot'; button.dataset.quickSlot = String(index);
    button.setAttribute('aria-pressed', String(index === selectedQuickSlot));
    button.setAttribute('aria-disabled', String(count === 0));
    button.setAttribute('aria-label', slot ? `${index + 1}번 ${slot.name}, ${count === '∞' ? '항상 사용 가능' : `${count}개`}` : `${index + 1}번 빈 칸`);
    for (const [className, text] of [['quick-key', String(index + 1)], ['quick-icon', slot?.icon || ''], ['quick-count', slot ? String(count) : '']]) {
      const part = document.createElement('span'); part.className = className; part.textContent = text; button.append(part);
    }
    button.addEventListener('click', () => {
      if (!inventoryPanel.hidden && assigningQuickItem) { moveToQuickSlotFromInventory(assigningQuickItem, index); document.querySelector('#quick-assign-status').textContent = `${index + 1}번 빠른 칸에 넣었어요.`; assigningQuickItem = null; updateInventorySelection(); }
      else if (playing) selectQuickSlot(index);
    });
    button.addEventListener('dragover', event => { if (!inventoryPanel.hidden) { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; } });
    button.addEventListener('drop', event => {
      if (inventoryPanel.hidden) return;
      event.preventDefault();
      event.stopPropagation();
      const payload = event.dataTransfer.getData('text/plain');
      const sourceIndex = payload.startsWith('quick:') ? Number(payload.slice(6)) : -1;
      const key = payload.startsWith('inventory:') ? payload.split(':')[1] : sourceIndex >= 0 && sourceIndex < quickSlots.length ? quickSlots[sourceIndex]?.key : payload;
      if (key && (key === 'hands' || Object.hasOwn(ownedTools, key) || Object.hasOwn(inventory, key))) { moveToQuickSlotFromInventory(key, index); assigningQuickItem = null; updateInventorySelection(); document.querySelector('#quick-assign-status').textContent = `${index + 1}번 빠른 칸에 넣었어요.`; }
    });
    if (slot) { button.draggable = true; button.addEventListener('dragstart', event => { if (!inventoryPanel.hidden) { event.dataTransfer.setData('text/plain', `quick:${index}`); event.dataTransfer.effectAllowed = 'move'; } else event.preventDefault(); }); }
    return button;
  }));
}
function moveToQuickSlotFromInventory(itemKey, index) {
  if (index < 0 || index >= quickSlots.length) return;
  const existing = quickSlots.findIndex(slot => slot?.key === itemKey);
  if (existing >= 0 && existing !== index) quickSlots[existing] = quickSlots[index];
  quickSlots[index] = makeQuickItem(itemKey);
  if (selectedQuickSlot === index) {
    selectedQuickSlot = -1;
    selectedTool = 'hands';
    for (const model of Object.values(heldTools)) model.visible = false;
    for (const button of document.querySelectorAll('[data-tool]')) button.setAttribute('aria-pressed', String(button.dataset.tool === 'hands'));
    document.querySelector('#selected-tool').textContent = '맨손';
  }
  updateQuickSlots(); saveGame();
}
const droppedItems = [];
function makeDroppedItem(key) {
  const label = Object.hasOwn(ownedTools, key) ? quickItemNames[key] : inventoryNames[key];
  const canvas = document.createElement('canvas'); canvas.width = 128; canvas.height = 128;
  const ctx = canvas.getContext('2d'); ctx.font = '96px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label.split(' ')[0], 64, 68);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  const object = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
  object.scale.set(0.65, 0.65, 1);
  return object;
}
function discardItem(key) {
  const isTool = Object.hasOwn(ownedTools, key);
  if (isTool ? ownedTools[key] < 1 : !Object.hasOwn(inventory, key) || inventory[key] < 1) return false;
  const droppedLevel = isTool ? toolLevels[key] : 0;
  if (isTool) {
    ownedTools[key]--;
    const button = document.querySelector(`[data-tool="${key}"]`);
    button.querySelector('b').textContent = ownedTools[key];
    button.disabled = ownedTools[key] === 0;
    if (ownedTools[key] === 0) {
      toolLevels[key] = 0;
      if (selectedTool === key) {
        selectedTool = 'hands';
        for (const model of Object.values(heldTools)) model.visible = false;
        for (const toolButton of document.querySelectorAll('[data-tool]')) toolButton.setAttribute('aria-pressed', String(toolButton.dataset.tool === 'hands'));
        document.querySelector('#selected-tool').textContent = '맨손';
      }
      updateToolLevels();
    }
  } else inventory[key]--;
  const level = droppedLevel;
  const object = makeDroppedItem(key);
  const x = THREE.MathUtils.clamp(player.position.x - Math.sin(yaw) * 1.5, -63, 62);
  const z = THREE.MathUtils.clamp(player.position.z - Math.cos(yaw) * 1.5, -63, 62);
  const y = terrainKind(Math.round(x), Math.round(z)) === 'water' ? -0.75 : 0.25;
  object.position.set(x, y, z);
  scene.add(object);
  droppedItems.push({ object, remaining: 30, key, level });
  assigningQuickItem = null;
  if (!isTool && key === 'berry') updateBasketBerries();
  updateInventory();
  document.querySelector('#quick-assign-status').textContent = '아이템 1개를 바닥에 버렸어요. 30초 뒤 사라집니다.';
  saveGame();
  return true;
}
document.addEventListener('dragover', event => {
  if (!inventoryPanel.hidden && !event.target.closest('#inventory-panel') && !event.target.closest('#quick-slots')) event.preventDefault();
});
document.addEventListener('drop', event => {
  if (inventoryPanel.hidden || event.target.closest('#inventory-panel') || event.target.closest('#quick-slots')) return;
  const payload = event.dataTransfer.getData('text/plain');
  if (payload.startsWith('quick:')) {
    const index = Number(payload.slice(6));
    if (!Number.isInteger(index) || index < 0 || index >= quickSlots.length) return;
    const slot = quickSlots[index];
    if (!slot || slot.key === 'hands') { document.querySelector('#quick-assign-status').textContent = '맨손은 버릴 수 없어요.'; return; }
    event.preventDefault();
    discardItem(slot.key);
    return;
  }
  if (!payload.startsWith('inventory:')) return;
  event.preventDefault();
  const [, key, source] = payload.split(':');
  const index = Number(source);
  if (source !== 'tool' && (!Number.isInteger(index) || inventoryStacks[index]?.key !== key || inventoryStacks[index].count < 1)) return;
  if (source !== 'tool') { inventoryStacks[index].count--; if (!inventoryStacks[index].count) inventoryStacks[index] = null; }
  discardItem(key);
});
function selectQuickSlot(index) {
  const slot = quickSlots[index];
  if (!slot) { showFarmMessage('비어 있는 빠른 칸이에요'); return; }
  const count = slot.key === 'hands' ? 1 : slot.type === 'tool' ? ownedTools[slot.key] : inventory[slot.key];
  if (!count) { showFarmMessage(`${slot.name}: 보유한 것이 없어요`); return; }
  selectedQuickSlot = index;
  if (slot.type === 'tool') {
    selectedTool = slot.key;
    for (const [name, model] of Object.entries(heldTools)) model.visible = name === selectedTool;
    for (const item of document.querySelectorAll('[data-tool]')) item.setAttribute('aria-pressed', String(item.dataset.tool === selectedTool));
    document.querySelector('#selected-tool').textContent = selectedTool === 'hands' ? '맨손' : selectedTool === 'wand' ? '마법 지팡이' : selectedTool === 'rod' ? '낚싯대' : tools[selectedTool].name;
  } else {
    for (const model of Object.values(heldTools)) model.visible = false;
    document.querySelector('#selected-tool').textContent = slot.name;
  }
  updateQuickSlots();
  saveGame();
}
function selectRod() {
  if (!ownedTools.rod) return;
  selectedTool = 'rod';
  selectedQuickSlot = -1;
  for (const [name, model] of Object.entries(heldTools)) model.visible = name === 'rod';
  for (const item of document.querySelectorAll('[data-tool]')) item.setAttribute('aria-pressed', String(item.dataset.tool === 'rod'));
  document.querySelector('#selected-tool').textContent = '낚싯대';
  updateQuickSlots(); saveGame();
}
function useQuickItem() {
  const slot = quickSlots[selectedQuickSlot];
  if (!slot) return false;
  if (slot.type !== 'item') return false;
  if (slot.key === 'water') { useWater(); return true; }
  if (slot.key === 'berry') { eatBerry(); return true; }
  if (slot.key === 'wildHerb' || slot.key === 'poisonHerb') { eatWildPlant(slot.key); return true; }
  craftingStatus.textContent = '';
  campStatus.textContent = '';
  if (slot.key === 'potion') usePotion();
  else if (slot.key === 'bandage') eatFood('bandage');
  else if (slot.key === 'tonic') document.querySelector('#use-tonic').click();
  else if (foodRecipes[slot.key]) eatFood(slot.key);
  else if (slot.key === 'starShield') { starShieldUntil = performance.now() + 30000; showFarmMessage('별빛 보호막이 30초 동안 피해를 줄여요'); return true; }
  else if (slot.key === 'starLantern') { starLanternOn = !starLanternOn; playerLight.visible = starLanternOn; showFarmMessage(starLanternOn ? '별빛 랜턴을 켰어요' : '별빛 랜턴을 껐어요'); return true; }
  else if (slot.key === 'starCompass') { const chest = hiddenChests.find(item => !openedChests.has(item.userData.chestId)); if (!chest) showFarmMessage('남은 상자가 없어요'); else { const dx = chest.position.x - player.position.x, dz = chest.position.z - player.position.z; showFarmMessage(`상자 방향: ${dz < 0 ? '북' : '남'}${dx < 0 ? '서' : '동'}`); } return true; }
  else if (slot.key === 'starWand') { cast(); return true; }
  else if (['campItem', 'potItem', 'benchItem', 'scarecrowItem'].includes(slot.key)) { placeCraftedItem(slot.key); return true; }
  else { showFarmMessage(`${slot.name}은 가방에서 사용할 수 있어요`); return true; }
  showFarmMessage(craftingStatus.textContent || campStatus.textContent);
  return true;
}
updateInventory();
function updateGold() { goldCount.textContent = gold; merchantGold.textContent = gold; goldHud.textContent = gold; }
for (const button of document.querySelectorAll('[data-buy]')) {
  button.addEventListener('click', () => {
    const item = button.dataset.buy;
    const price = buyPrices[item];
    if (merchantPanel.hidden) return;
    if (gold < price) { merchantStatus.textContent = `금화가 부족해요. ${inventoryNames[item]}: ${price}금화`; return; }
    gold -= price;
    inventory[item]++;
    updateGold();
    updateInventory();
    merchantStatus.textContent = `${inventoryNames[item]} 1개를 샀어요.`;
    saveGame();
  });
}
for (const button of document.querySelectorAll('[data-sell]')) {
  button.addEventListener('click', () => {
    const item = button.dataset.sell;
    if (inventory[item] < 1) { shopStatus.textContent = `판매할 ${inventoryNames[item]}: 0개`; return; }
    inventory[item]--;
    gold += salePrices[item];
    updateGold();
    updateInventory();
    updateBasketBerries();
    shopStatus.textContent = `${inventoryNames[item]} 1개를 팔았어요.`;
    saveGame();
  });
}

const farmPlots = [];
const dayDuration = 600;
let dayNumber = 1;
let dayTime = 0;
function updateDayDisplay() {
  const night = dayTime >= dayDuration * 0.7;
  document.querySelector('#day-display').textContent = `${night ? '🌙' : '☀️'} ${dayNumber}일차 · ${night ? '밤' : '낮'}`;
  scene.background.setHex(night ? 0x263b58 : 0xaacfc3);
  scene.fog.color.copy(scene.background);
  skyLight.intensity = night ? 0.65 : 2;
  sun.intensity = night ? 0.35 : 2.1;
}
function advanceDay() {
  dayNumber++;
  for (const plot of farmPlots) {
    if (plot.plant && !plot.grown && plot.watered) {
      plot.age = Math.min(plot.cropType.days, plot.age + 1);
      plot.grown = plot.age >= plot.cropType.days;
      plot.crop.visible = plot.grown;
      plot.plant.scale.setScalar(0.38 + 0.62 * plot.age / plot.cropType.days);
    }
    plot.watered = false;
    plot.soil.material = soilMaterial;
  }
  for (const bush of berryBushes) {
    if (bush.userData.hasBerries) continue;
    bush.userData.growthDays = Math.min(4, (bush.userData.growthDays || 0) + 1);
    if (bush.userData.growthDays >= 4) setBushBerries(bush, true);
  }
  showFarmMessage(`${dayNumber}일차가 시작됐어요. 작물에 물을 주세요`);
  updateDayDisplay();
  saveGame();
}
function updateDayCycle(delta) {
  const wasNight = dayTime >= dayDuration * 0.7;
  dayTime += delta;
  if (dayTime >= dayDuration) { dayTime -= dayDuration; advanceDay(); return; }
  if (wasNight !== (dayTime >= dayDuration * 0.7)) updateDayDisplay();
}
const soilMaterial = material(0x79513a);
const wetSoilMaterial = material(0x493226);
const seedlingMaterial = material(0x78ae56);
const crops = [
  { key: 'crop', name: '밀', color: 0xf2bd62, seconds: 10, days: 2 },
  { key: 'carrot', name: '당근', color: 0xf28c3e, seconds: 12, days: 3 },
  { key: 'tomato', name: '토마토', color: 0xd95148, seconds: 15, days: 4 }
];
for (const crop of crops) crop.material = material(crop.color);
let selectedCrop = 0;
const selectedCropText = document.querySelector('#selected-crop');
function selectCrop(index) {
  selectedCrop = index;
  selectedCropText.textContent = crops[index].name;
  showFarmMessage(`${crops[index].name} 선택`);
}
const plotGeometry = new THREE.BoxGeometry(1.1, 0.09, 1.1);
const stemGeometry = new THREE.CylinderGeometry(0.035, 0.045, 0.55, 7);
const leafGeometry = new THREE.SphereGeometry(0.16, 8, 6);
const cropGeometry = new THREE.SphereGeometry(0.19, 10, 8);
function addFarmPlot(x, z, created = false) {
  const soil = new THREE.Mesh(plotGeometry, soilMaterial);
  soil.position.set(x, 0.045, z);
  soil.receiveShadow = true;
  scene.add(soil);
  const plot = { soil, plant: null, age: 0, grown: false, created, watered: false, active: true };
  farmPlots.push(plot);
  return plot;
}
for (let x = 5; x <= 7; x++) {
  for (let z = -3; z <= -1; z++) {
    addFarmPlot(x * 1.2, z * 1.2);
  }
}
const farmStatus = document.querySelector('#farm-status');
let harvestCount = 0;
let farmMessageTime = 0;
function showFarmMessage(message) {
  farmStatus.textContent = `${message} · 수확 ${harvestCount}개`;
  farmMessageTime = 4;
}
function plantCrop(plot, cropType, age = 0) {
  const plant = new THREE.Group();
  const stem = new THREE.Mesh(stemGeometry, seedlingMaterial);
  stem.position.y = 0.32;
  plant.add(stem);
  for (const side of [-1, 1]) {
    const leaf = new THREE.Mesh(leafGeometry, seedlingMaterial);
    leaf.position.set(side * 0.15, 0.35, 0);
    leaf.scale.set(1.2, 0.55, 0.6);
    plant.add(leaf);
  }
  const crop = new THREE.Mesh(cropGeometry, cropType.material);
  crop.position.y = 0.67;
  crop.visible = age >= cropType.days;
  plant.add(crop);
  plant.position.set(plot.soil.position.x, 0.09, plot.soil.position.z);
  plant.scale.setScalar(0.38 + 0.62 * age / cropType.days);
  scene.add(plant);
  Object.assign(plot, { plant, crop, cropType, age, grown: age >= cropType.days, watered: false });
}
function useFarm() {
  let nearest = null;
  let nearestDistance = 2.2;
  for (const plot of farmPlots) {
    if (!plot.active) continue;
    const distance = Math.hypot(player.position.x - plot.soil.position.x, player.position.z - plot.soil.position.z);
    if (distance < nearestDistance) { nearest = plot; nearestDistance = distance; }
  }
  if (!nearest) { showFarmMessage('밭 가까이에서 F를 눌러 주세요'); return; }
  if (!nearest.plant) {
    if (inventory.seeds === 0) { showFarmMessage('씨앗이 없어요'); return; }
    const cropType = crops[selectedCrop];
    plantCrop(nearest, cropType);
    inventory.seeds--;
    updateInventory();
    showFarmMessage(`${cropType.name} 씨앗을 심었어요! 매일 물을 주면 ${cropType.days}일 후 자라요`);
    saveGame();
  } else if (!nearest.grown) {
    showFarmMessage('아직 자라고 있어요');
  } else {
    scene.remove(nearest.plant);
    nearest.plant = null;
    nearest.crop = null;
    nearest.grown = false;
    nearest.watered = false;
    nearest.soil.material = soilMaterial;
    harvestCount++;
    inventory[nearest.cropType.key] += Math.max(1, toolLevels.hoe);
    inventory.seeds++;
    updateInventory();
    showFarmMessage(`${nearest.cropType.name} 수확을 마쳤어요!`);
    saveGame();
  }
}
function useWater() {
  const kind = terrainKind(Math.round(player.position.x), Math.round(player.position.z));
  if (kind === 'water') {
    if (!ownedTools.bucket) { showFarmMessage('물을 길으려면 양동이를 만들어 주세요'); return; }
    inventory.water += 3;
    updateInventory();
    showFarmMessage('물 3개를 길었어요');
    saveGame();
    return;
  }
  let nearest = null, nearestDistance = 2.2;
  for (const plot of farmPlots) {
    if (!plot.active) continue;
    const distance = Math.hypot(player.position.x - plot.soil.position.x, player.position.z - plot.soil.position.z);
    if (distance < nearestDistance) { nearest = plot; nearestDistance = distance; }
  }
  if (!nearest || !nearest.plant) { showFarmMessage('물가나 작물 가까이에서 R을 눌러 주세요'); return; }
  if (nearest.grown) { showFarmMessage('다 자란 작물이에요. F로 수확해 주세요'); return; }
  if (nearest.watered) { showFarmMessage('오늘은 이미 물을 줬어요'); return; }
  if (inventory.water < 1) { showFarmMessage('물이 없어요. 물 지형에서 R로 물을 길어 주세요'); return; }
  inventory.water--;
  nearest.watered = true;
  nearest.soil.material = wetSoilMaterial;
  updateInventory(); showFarmMessage('오늘 물을 줬어요. 다음 날 자랍니다'); saveGame();
}
function fishAtWater() {
  if (selectedTool !== 'rod') return false;
  const x = Math.round(player.position.x), z = Math.round(player.position.z);
  const nearWater = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].some(([dx, dz]) => terrainKind(x + dx, z + dz) === 'water');
  if (!nearWater || player.position.y > 0.5) { showFarmMessage('물 바로 옆 지면에서 낚싯대를 사용해 주세요'); return true; }
  startFishing();
  return true;
}

const fishingPanel = document.querySelector('#fishing-panel');
const fishingZone = document.querySelector('#fishing-zone');
const fishingFish = document.querySelector('#fishing-fish');
const fishingProgressFill = document.querySelector('#fishing-progress-fill');
const fishingHold = document.querySelector('#fishing-hold');
let fishing = null;
let fishingLastFrame = 0;
function startFishing() {
  if (fishing) return;
  fishing = { zone: 0.35, velocity: 0, fish: 0.5, target: Math.random(), changeIn: 1, progress: 0.25, holding: false };
  if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
  if (playing) pause();
  fishingPanel.hidden = false;
  document.querySelector('#fishing-status').textContent = '물고기를 따라가세요!';
  fishingLastFrame = performance.now();
  requestAnimationFrame(updateFishing);
}
function finishFishing(success, cancelled = false) {
  if (!fishing) return;
  fishing = null;
  fishingPanel.hidden = true;
  if (success) { inventory.fish++; updateInventory(); showFarmMessage('물고기를 낚았어요!'); saveGame(); }
  else showFarmMessage(cancelled ? '낚시를 그만뒀어요' : '물고기가 도망갔어요');
}
function updateFishing(now) {
  if (!fishing) return;
  const delta = Math.min((now - fishingLastFrame) / 1000, 0.05);
  fishingLastFrame = now;
  fishing.velocity += (fishing.holding ? 1.8 : -1.4) * delta;
  fishing.velocity *= Math.exp(-2.5 * delta);
  fishing.zone = Math.max(0.125, Math.min(0.875, fishing.zone + fishing.velocity * delta));
  if (fishing.zone === 0.125 || fishing.zone === 0.875) fishing.velocity = 0;
  fishing.changeIn -= delta;
  if (fishing.changeIn <= 0) { fishing.target = 0.1 + Math.random() * 0.8; fishing.changeIn = 0.8 + Math.random() * 1.2; }
  fishing.fish += Math.sign(fishing.target - fishing.fish) * Math.min(Math.abs(fishing.target - fishing.fish), 0.26 * delta);
  const caught = Math.abs(fishing.fish - fishing.zone) <= 0.125;
  fishing.progress = Math.max(0, Math.min(1, fishing.progress + (caught ? 0.22 : -0.13) * delta));
  fishingZone.style.bottom = `${(fishing.zone - 0.125) * 100}%`;
  fishingFish.style.bottom = `${fishing.fish * 100}%`;
  fishingProgressFill.style.width = `${fishing.progress * 100}%`;
  if (fishing.progress >= 1) { finishFishing(true); return; }
  if (fishing.progress <= 0) { finishFishing(false); return; }
  requestAnimationFrame(updateFishing);
}
fishingHold.addEventListener('pointerdown', event => { event.preventDefault(); if (fishing) { fishing.holding = true; fishingHold.setPointerCapture(event.pointerId); } });
fishingHold.addEventListener('pointerup', () => { if (fishing) fishing.holding = false; });
fishingHold.addEventListener('pointercancel', () => { if (fishing) fishing.holding = false; });
fishingHold.addEventListener('lostpointercapture', () => { if (fishing) fishing.holding = false; });
document.querySelector('#fishing-cancel').addEventListener('click', () => finishFishing(false, true));

const blocks = new Map();
const mountainSites = [
  { x: -43, z: 35, kind: 'ironMountain' },
  { x: 43, z: 32, kind: 'soilMountain' }
];
const removedMountainBlocks = new Set();
const mountainMeshes = [];
let mountainCellMap;
function mountainCells() {
  const cells = [];
  for (const site of mountainSites) for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) {
    const height = Math.max(0, 4 - Math.max(Math.abs(dx), Math.abs(dz)));
    for (let y = 0; y < height; y++) cells.push({ x: site.x + dx, y, z: site.z + dz, type: site.kind === 'ironMountain' ? ((dx + dz + y + 30) % 4 === 0 ? 'iron' : 'stone') : 'grass' });
  }
  return cells;
}
function buildMountains() {
  for (const mesh of mountainMeshes) { scene.remove(mesh); mesh.dispose(); }
  mountainMeshes.length = 0;
  if (!mountainCellMap) mountainCellMap = new Map(mountainCells().map(cell => [`${cell.x},${cell.y},${cell.z}`, cell]));
  const cells = [...mountainCellMap.values()].filter(cell => !removedMountainBlocks.has(`${cell.x},${cell.y},${cell.z}`) && !blocks.has(`${cell.x},${cell.y},${cell.z}`));
  for (const type of ['grass', 'stone', 'iron']) {
    const typed = cells.filter(cell => cell.type === type);
    const mesh = new THREE.InstancedMesh(blockGeometry, blockMaterials[type], typed.length);
    mesh.userData.mountain = true; mesh.userData.cells = typed;
    const matrix = new THREE.Matrix4();
    typed.forEach((cell, index) => { matrix.makeTranslation(cell.x, cell.y + 0.5, cell.z); mesh.setMatrixAt(index, matrix); });
    mesh.instanceMatrix.needsUpdate = true; mesh.castShadow = true; mesh.receiveShadow = true;
    scene.add(mesh); mountainMeshes.push(mesh);
  }
}
function mountainSolid(x, y, z) {
  const key = `${x},${y},${z}`;
  return mountainCellMap?.has(key) && !removedMountainBlocks.has(key) && !blocks.has(key);
}
const groundSize = 64;
const removedGround = new Set();
const groundOverrides = new Map();
const groundMaterial = material(0xffffff);
function terrainKind(x, z) {
  if (Math.hypot(x, z) < 16) return 'meadow';
  if (Math.max(Math.abs(x + 43), Math.abs(z - 35)) <= 4) return 'ironMountain';
  if (Math.max(Math.abs(x - 43), Math.abs(z - 32)) <= 4) return 'soilMountain';
  if (Math.hypot(x - 32, z + 22) <= 6) return 'water';
  if (z < -24 && x > 5) return 'sand';
  if (z > 24 && x < -5) return 'stone';
  if (x < -20 && z < 18) return 'forest';
  if (x > 25 && z > 10) return 'autumn';
  return 'meadow';
}
const terrainColors = { meadow: 0x83ad69, forest: 0x608c60, sand: 0xd1be86, stone: 0x9daaa1, autumn: 0xb39e62, water: 0x4c9db9, ironMountain: 0x777f7a, soilMountain: 0x956d49 };
let groundMesh;
function groundKey(x, z) { return `${x},${z}`; }
function groundExists(x, z) { return x >= -groundSize && x < groundSize && z >= -groundSize && z < groundSize && !removedGround.has(groundKey(x, z)); }
function refreshGround() {
  if (groundMesh) { scene.remove(groundMesh); groundMesh.dispose(); }
  groundMesh = new THREE.InstancedMesh(blockGeometry, groundMaterial, groundSize * 2 * groundSize * 2 - removedGround.size);
  groundMesh.userData.ground = true;
  groundMesh.userData.cells = [];
  const matrix = new THREE.Matrix4();
  const color = new THREE.Color();
  let index = 0;
  for (let x = -groundSize; x < groundSize; x++) for (let z = -groundSize; z < groundSize; z++) {
    if (!groundExists(x, z)) continue;
    matrix.makeTranslation(x, terrainKind(x, z) === 'water' ? -1.5 : -0.5, z);
    groundMesh.setMatrixAt(index, matrix);
    const tint = 0.9 + ((Math.abs(x * 31 + z * 17) % 7) / 70);
    groundMesh.setColorAt(index, color.setHex(terrainColors[terrainKind(x, z)]).multiplyScalar(tint));
    groundMesh.userData.cells[index++] = { x, y: terrainKind(x, z) === 'water' ? -2 : -1, z };
  }
  groundMesh.instanceMatrix.needsUpdate = true;
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);
}
const blockGeometry = new THREE.BoxGeometry(1, 1, 1);
const blockMaterials = {
  grass: material(0x83ad69),
  wood: material(0x8b6648),
  leaves: material(0x5d925a),
  stone: material(0xb6bba5),
  iron: material(0x886c5d)
};
const blockKey = (x, y, z) => `${x},${y},${z}`;
refreshGround();
function addBlock(x, y, z, type = 'grass') {
  if (y === -1) {
    const key = groundKey(x, z);
    if (type !== 'grass' || !removedGround.has(key)) return false;
    removedGround.delete(key);
    groundOverrides.delete(key);
    refreshGround();
    return true;
  }
  const key = blockKey(x, y, z);
  if (mountainSolid(x, y, z)) return false;
  if (blocks.has(key)) return false;
  const block = new THREE.Mesh(blockGeometry, blockMaterials[type]);
  block.position.set(x, y + 0.5, z);
  block.userData.cell = { x, y, z };
  block.userData.type = type;
  block.castShadow = true;
  block.receiveShadow = true;
  scene.add(block);
  blocks.set(key, block);
  return true;
}
function removeGround(x, z) {
  if (!groundExists(x, z)) return false;
  if ([0, 1, 2, 3].some(y => mountainSolid(x, y, z))) { showFarmMessage('산 아래 땅은 먼저 산 블록을 캐 주세요'); return false; }
  if (camp && camp.x === x && camp.z === z) { showFarmMessage('모닥불 아래 땅은 부술 수 없어요'); return false; }
  if (farmPlots.some(plot => plot.active && Math.abs(plot.soil.position.x - x) < 0.8 && Math.abs(plot.soil.position.z - z) < 0.8)) { showFarmMessage('밭 아래 블록은 부술 수 없어요'); return false; }
  const key = groundKey(x, z);
  removedGround.add(key);
  groundOverrides.set(key, true);
  refreshGround();
  return true;
}
for (let x = -4; x <= 4; x++) {
  for (let z = -13; z <= -7; z++) addBlock(x, 0, z);
}
for (let y = 1; y <= 3; y++) addBlock(-2, y, -11, 'wood');
for (let x = -3; x <= -1; x++) {
  for (let z = -12; z <= -10; z++) addBlock(x, 4, z, 'leaves');
}
addBlock(2, 1, -10, 'stone');
addBlock(2, 2, -10, 'stone');

const trunkMaterial = material(0x80644c);
const leavesMaterials = [material(0x6d9768), material(0x779f73), material(0x8bae7d)];
const targets = [];
const campSafeRadius = 10;
function insideCampSafeZone(x, z) { return !!camp && Math.hypot(x - camp.x, z - camp.z) <= campSafeRadius; }
const worldWoodGeometry = new THREE.CylinderGeometry(0.22, 0.32, 2.3, 7);
const worldLeavesGeometries = [0, 1, 2].map(i => new THREE.ConeGeometry(1.55 - i * 0.23, 2.2, 8));
function tree(x, z, scale) {
  const group = new THREE.Group();
  const trunk = new THREE.Mesh(worldWoodGeometry, trunkMaterial);
  trunk.position.y = 1.15;
  trunk.castShadow = true;
  group.add(trunk);
  for (let i = 0; i < 3; i++) {
    const leaves = new THREE.Mesh(worldLeavesGeometries[i], leavesMaterials[i]);
    leaves.position.y = 2.1 + i * 0.85;
    leaves.castShadow = true;
    group.add(leaves);
  }
  group.position.set(x, 0, z);
  group.scale.setScalar(scale);
  scene.add(group);
  targets.push({ id: `tree-${targets.length}`, object: group, kind: 'tree', center: new THREE.Vector3(x, 2.1 * scale, z), radius: 1.55 * scale, minY: 0, maxY: 4.9 * scale });
}
let seed = 1289;
function random() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
for (let i = 0; i < 65; i++) {
  const angle = random() * Math.PI * 2;
  const distance = 11 + random() * 43;
  tree(Math.cos(angle) * distance, Math.sin(angle) * distance, 0.7 + random() * 0.8);
}
const rockMaterial = material(0xa0ad98);
const resourceRespawn = [];
for (let i = 0; i < 22; i++) {
  const radius = 0.3 + random() * 0.5;
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(radius, 0), rockMaterial);
  const angle = random() * Math.PI * 2;
  const distance = 7 + random() * 25;
  rock.position.set(Math.cos(angle) * distance, 0.22, Math.sin(angle) * distance);
  rock.scale.y = 0.65;
  rock.castShadow = true;
  scene.add(rock);
  targets.push({ id: `rock-${i}`, object: rock, kind: 'rock', center: rock.position.clone(), radius, minY: 0, maxY: 0.22 + radius * 0.65 });
}
for (let i = 0; i < 90; i++) {
  const angle = random() * Math.PI * 2;
  const distance = 35 + random() * 25;
  tree(Math.cos(angle) * distance, Math.sin(angle) * distance, 0.7 + random() * 0.8);
}
const terrainDecorations = new THREE.Group();
const wildPlants = [];
const flowerColors = [0xffe3a3, 0xf4b5ba, 0xe4dcfa];
const flowerMaterials = flowerColors.map(color => material(color));
const dryPlantMaterial = material(0xa89158);
const frostMaterial = material(0xcdd9d3);
const decorationGeometry = new THREE.BoxGeometry(0.18, 0.18, 0.18);
for (let i = 0; i < 150; i++) {
  const x = Math.round((random() - 0.5) * 120), z = Math.round((random() - 0.5) * 120);
  if (Math.hypot(x, z) < 18) continue;
  const kind = terrainKind(x, z);
  const decoration = new THREE.Mesh(decorationGeometry, kind === 'sand' ? dryPlantMaterial : kind === 'stone' ? frostMaterial : flowerMaterials[i % flowerMaterials.length]);
  decoration.position.set(x + 0.25, 0.11, z + 0.25);
  if (kind === 'sand') decoration.scale.set(0.7, 2.2, 0.7);
  terrainDecorations.add(decoration);
  decoration.userData.plantId = i;
  decoration.userData.poisonous = i % 2 === 0;
  wildPlants.push(decoration);
}
scene.add(terrainDecorations);

const player = new THREE.Group();
const robeMaterial = material(0x526c8d);
const skinMaterial = material(0xf1cba3);
const robe = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.2, 8), robeMaterial);
robe.position.y = 0.65;
robe.castShadow = true;
player.add(robe);
const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), skinMaterial);
head.position.y = 1.42;
head.castShadow = true;
player.add(head);
const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.07, 12), material(0x455978));
brim.position.y = 1.65;
player.add(brim);
const hat = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.85, 12), material(0x455978));
hat.position.y = 2.05;
hat.castShadow = true;
player.add(hat);
function makeArm(side) {
  const arm = new THREE.Group();
  arm.position.set(side * 0.32, 1.04, 0);
  arm.rotation.z = side * 0.38;
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.55, 8), robeMaterial);
  sleeve.position.y = -0.23;
  sleeve.castShadow = true;
  arm.add(sleeve);
  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), skinMaterial);
  hand.position.y = -0.52;
  hand.castShadow = true;
  arm.add(hand);
  player.add(arm);
  return arm;
}
makeArm(-1);
const staffArm = makeArm(1);
const staff = new THREE.Group();
staff.position.set(0.04, -0.52, 0);
staff.rotation.z = -0.38;
const staffWood = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 1.5, 8), material(0x765038));
staffWood.position.y = 0.45;
staffWood.castShadow = true;
staff.add(staffWood);
const staffTip = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), material(0xffc175, { emissive: 0xb55b23, emissiveIntensity: 0.75 }));
staffTip.position.y = 1.24;
staff.add(staffTip);
const staffMuzzle = new THREE.Object3D();
staffMuzzle.position.y = 1.4;
staff.add(staffMuzzle);
staffArm.add(staff);
staff.visible = false;
const toolWoodMaterial = material(0x765038);
const toolMetalMaterial = material(0xbcc8c4, { metalness: 0.45, roughness: 0.45 });
const basketMaterial = material(0xc49a63);
function addToolMesh(group, geometry, toolMaterial, x, y, z, rotation = 0) {
  const part = new THREE.Mesh(geometry, toolMaterial);
  part.position.set(x, y, z);
  part.rotation.z = rotation;
  part.castShadow = true;
  group.add(part);
}
function makeHandTool(kind) {
  const tool = new THREE.Group();
  tool.position.set(0.04, -0.52, 0);
  tool.rotation.z = -0.38;
  if (kind === 'basket') {
    addToolMesh(tool, new THREE.CylinderGeometry(0.3, 0.22, 0.35, 10), basketMaterial, 0, -0.22, 0);
    addToolMesh(tool, new THREE.TorusGeometry(0.23, 0.035, 6, 16, Math.PI), basketMaterial, 0, -0.04, 0);
  } else {
    addToolMesh(tool, new THREE.CylinderGeometry(0.045, 0.055, 1.15, 8), toolWoodMaterial, 0, 0.25, 0);
    if (kind === 'rod') {
      addToolMesh(tool, new THREE.CylinderGeometry(0.015, 0.025, 1.25, 6), toolWoodMaterial, 0, 1.4, 0, -0.2);
    } else if (kind === 'pickaxe') {
      addToolMesh(tool, new THREE.BoxGeometry(0.8, 0.12, 0.16), toolMetalMaterial, 0, 0.83, 0);
      addToolMesh(tool, new THREE.ConeGeometry(0.11, 0.26, 4), toolMetalMaterial, 0.47, 0.82, 0, -Math.PI / 2);
      addToolMesh(tool, new THREE.ConeGeometry(0.11, 0.26, 4), toolMetalMaterial, -0.47, 0.82, 0, Math.PI / 2);
    } else if (kind === 'axe') {
      addToolMesh(tool, new THREE.BoxGeometry(0.38, 0.4, 0.12), toolMetalMaterial, 0.19, 0.76, 0);
    } else if (kind === 'shovel') {
      addToolMesh(tool, new THREE.BoxGeometry(0.28, 0.42, 0.1), toolMetalMaterial, 0, 0.84, 0);
    } else {
      addToolMesh(tool, new THREE.BoxGeometry(0.42, 0.14, 0.28), toolMetalMaterial, 0.17, 0.77, 0);
    }
  }
  tool.visible = false;
  staffArm.add(tool);
  return tool;
}
const heldTools = { wand: staff, pickaxe: makeHandTool('pickaxe'), axe: makeHandTool('axe'), hoe: makeHandTool('hoe'), basket: makeHandTool('basket'), shovel: makeHandTool('shovel'), rod: makeHandTool('rod') };
heldTools.bucket = new THREE.Group();
heldTools.bucket.position.set(0.04, -0.7, 0);
const heldBucket = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.32, 8), toolMetalMaterial); heldTools.bucket.add(heldBucket);
heldTools.bucket.visible = false; staffArm.add(heldTools.bucket);
const basketBerryMaterial = material(0xc74860);
const basketBerryGeometry = new THREE.SphereGeometry(0.12, 10, 8);
const basketBerries = [[-0.14, -0.01, -0.1], [0.13, -0.01, -0.1], [0, 0.02, 0.11]].map(([x, y, z]) => {
  const berry = new THREE.Mesh(basketBerryGeometry, basketBerryMaterial);
  berry.position.set(x, y, z);
  berry.visible = false;
  heldTools.basket.add(berry);
  return berry;
});
function updateBasketBerries() {
  for (let i = 0; i < basketBerries.length; i++) basketBerries[i].visible = i < inventory.berry;
}
updateBasketBerries();
scene.add(player);
const playerLight = new THREE.PointLight(0xffe4a5, 25, 12); playerLight.position.y = 2; playerLight.visible = false; player.add(playerLight);

let playerLevel = 1;
let playerExperience = 0;
let armorLevel = 0;
let armorEquipped = false;
const armorShell = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.55, 0.62, 8, 1, true), material(0x77a866, { side: THREE.DoubleSide }));
armorShell.position.y = 0.76;
armorShell.visible = false;
player.add(armorShell);
function updateProgressDisplay() {
  document.querySelector('#player-level').textContent = `레벨 ${playerLevel} · 경험치 ${playerExperience} / ${playerLevel * 30}`;
  document.querySelector('#armor-display').textContent = armorLevel ? `갑옷 ${armorLevel}단계 · ${armorEquipped ? '착용 중' : '미착용'}` : '갑옷 없음';
  armorShell.visible = armorEquipped && armorLevel > 0;
  armorShell.material.color.setHex([0x77a866, 0x77a866, 0x9aa7a6, 0xe2be68][armorLevel] || 0x77a866);
  document.querySelector('#armor-status').textContent = armorLevel ? `갑옷 ${armorLevel}단계 · ${armorEquipped ? '착용 중' : '미착용'}` : '갑옷이 없어요.';
}
function gainExperience(amount) {
  playerExperience += amount;
  let leveled = false;
  while (playerExperience >= playerLevel * 30 && playerLevel < 100) { playerExperience -= playerLevel * 30; playerLevel++; leveled = true; }
  if (playerLevel === 100) playerExperience = Math.min(playerExperience, 2999);
  if (leveled) { health = 100; updateHealth(); announceEvent(`⭐ 레벨 ${playerLevel}! 체력을 회복했어요.`, 'gift'); }
  updateProgressDisplay();
}
function craftArmor() {
  if (armorLevel) { document.querySelector('#armor-status').textContent = '이미 갑옷을 갖고 있어요.'; return; }
  if (!takeIngredients({ leaves: 5, wood: 2 })) { document.querySelector('#armor-status').textContent = campStatus.textContent; return; }
  armorLevel = 1; armorEquipped = true; updateInventory(); updateProgressDisplay(); saveGame();
}
function upgradeArmor() {
  const status = document.querySelector('#armor-status');
  if (!armorLevel) { status.textContent = '먼저 갑옷을 만들어 주세요.'; return; }
  if (!workbench || !nearStation(benchPosition)) { status.textContent = '작업대 가까이 가 주세요.'; return; }
  if (armorLevel >= 3) { status.textContent = '이미 최고 단계예요.'; return; }
  if (!takeIngredients(armorLevel === 1 ? { stone: 4, fang: 2 } : { stone: 6, star: 1 })) { status.textContent = campStatus.textContent; return; }
  armorLevel++; updateInventory(); updateProgressDisplay(); saveGame();
}
document.querySelector('#craft-armor').addEventListener('click', craftArmor);
document.querySelector('#upgrade-armor').addEventListener('click', upgradeArmor);
document.querySelector('#toggle-armor').addEventListener('click', () => { if (!armorLevel) { document.querySelector('#armor-status').textContent = '먼저 갑옷을 만들어 주세요.'; return; } armorEquipped = !armorEquipped; updateProgressDisplay(); saveGame(); });
updateProgressDisplay();

let health = 100;
let damageCooldown = 0;
let poisonRemaining = 0;
let poisonTick = 0;
function eatWildPlant(key) {
  if (!['wildHerb', 'poisonHerb'].includes(key) || !inventory[key]) { showFarmMessage('먹을 식물이 없어요'); return; }
  if (key === 'wildHerb' && health >= 100) { showFarmMessage('체력이 이미 가득 찼어요'); return; }
  inventory[key]--;
  if (key === 'poisonHerb') { poisonRemaining = 10; poisonTick = 0; showFarmMessage('독초를 먹어 10초 동안 중독됐어요!'); }
  else { health = Math.min(100, health + 3); updateHealth(); showFarmMessage('야생 풀을 먹고 체력 3을 회복했어요'); }
  updateInventory(); saveGame();
}
function updatePoison(delta) {
  if (poisonRemaining <= 0) return;
  poisonRemaining = Math.max(0, poisonRemaining - delta);
  poisonTick += delta;
  if (poisonTick >= 2) { poisonTick -= 2; damagePlayer(2, true); }
  if (poisonRemaining === 0) showFarmMessage('중독이 풀렸어요');
}
const healthFill = document.querySelector('#health-fill');
const healthText = document.querySelector('#health-text');
function updateHealth() {
  healthFill.style.width = `${health}%`;
  healthFill.parentElement.setAttribute('aria-valuenow', health);
  healthText.textContent = `${health} / 100`;
}
function craftPotion() {
  if (inventory.berry < 2) { craftingStatus.textContent = '열매가 2개 필요해요.'; return; }
  inventory.berry -= 2;
  inventory.potion++;
  updateInventory();
  updateBasketBerries();
  craftingStatus.textContent = '회복 물약을 만들었어요!';
  saveGame();
}
function craftTool(tool) {
  const recipes = {
    wand: { name: '마법 지팡이', needs: { wood: 2, stone: 1 } },
    pickaxe: { name: '곡괭이', needs: { wood: 2, stone: 3 } },
    axe: { name: '도끼', needs: { wood: 2, stone: 3 } },
    hoe: { name: '괭이', needs: { wood: 2, stone: 2 } },
    shovel: { name: '삽', needs: { wood: 2, stone: 1 } },
    rod: { name: '낚싯대', needs: { wood: 2, leaves: 2 } },
    bucket: { name: '양동이', needs: { iron: 3 } },
    basket: { name: '채집 바구니', needs: { wood: 1, leaves: 3 } }
  };
  const recipe = recipes[tool];
  if (ownedTools[tool] >= 99) { craftingStatus.textContent = `${recipe.name}은 99개까지 만들 수 있어요.`; return; }
  const lacking = Object.entries(recipe.needs).find(([item, count]) => inventory[item] < count);
  if (lacking) { craftingStatus.textContent = `${inventoryNames[lacking[0]]} ${lacking[1]}개가 필요해요.`; return; }
  for (const [item, count] of Object.entries(recipe.needs)) inventory[item] -= count;
  ownedTools[tool]++;
  if (!toolLevels[tool]) toolLevels[tool] = 1;
  document.querySelector(`[data-tool="${tool}"] b`).textContent = ownedTools[tool];
  document.querySelector(`[data-tool="${tool}"]`).disabled = false;
  updateToolLevels();
  updateInventory();
  craftingStatus.textContent = `${recipe.name} 1개를 만들었어요!`;
  saveGame();
}
function usePotion() {
  if (inventory.potion === 0) { craftingStatus.textContent = '회복 물약이 없어요.'; return; }
  if (health >= 100) { craftingStatus.textContent = '체력이 이미 가득 찼어요.'; return; }
  inventory.potion--;
  health = Math.min(100, health + 40);
  updateInventory();
  updateHealth();
  craftingStatus.textContent = '물약을 마셔 체력을 회복했어요!';
  saveGame();
}
function eatBerry() {
  if (!inventory.berry) { showFarmMessage('먹을 열매가 없어요'); return; }
  if (health >= 100) { showFarmMessage('체력이 이미 가득 찼어요'); return; }
  inventory.berry--; health = Math.min(100, health + 5);
  updateInventory(); updateBasketBerries(); updateHealth();
  showFarmMessage('열매를 먹고 체력 5를 회복했어요'); saveGame();
}
const campStatus = document.querySelector('#camp-status');
let camp = null;
let cookingPot = false;
let campModel = null;
let potPosition = null;
let benchPosition = null;
let potModel = null;
let benchModel = null;
const scarecrows = [];
function addScarecrow(x, z) {
  const model = new THREE.Group();
  const wood = material(0x8b6648), shirt = material(0x9a7754), straw = material(0xe0c485);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.8, 6), wood); post.position.y = 0.9; model.add(post);
  const arms = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.12), wood); arms.position.y = 1.3; model.add(arms);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 0.25), shirt); body.position.y = 1.1; model.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), straw); head.position.y = 1.7; model.add(head);
  model.position.set(x, 0, z); scene.add(model); scarecrows.push({ x, z, model });
}
function craftScarecrow() {
  if (!takeIngredients({ wood: 2, leaves: 3 })) return;
  inventory.scarecrowItem++; updateInventory(); campStatus.textContent = '허수아비를 만들었어요. 빠른 칸에 넣어 빈 땅에 설치하세요.'; saveGame();
}
document.querySelector('#craft-scarecrow').addEventListener('click', craftScarecrow);
function takeIngredients(needs) {
  const lacking = Object.entries(needs).find(([item, count]) => inventory[item] < count);
  if (lacking) { campStatus.textContent = `${inventoryNames[lacking[0]]} ${lacking[1]}개가 필요해요.`; return false; }
  for (const [item, count] of Object.entries(needs)) inventory[item] -= count;
  return true;
}
function showCampModel() {
  if (campModel) scene.remove(campModel);
  if (!camp) return;
  campModel = new THREE.Group();
  const stones = material(0x969e8d), wood = material(0x765038), flame = material(0xffa544, { emissive: 0xb45013, emissiveIntensity: 0.8 });
  for (let i = 0; i < 7; i++) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), stones);
    rock.position.set(Math.cos(i * Math.PI * 2 / 7) * 0.58, 0.15, Math.sin(i * Math.PI * 2 / 7) * 0.58);
    campModel.add(rock);
  }
  const log = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.8, 6), wood);
  log.rotation.z = Math.PI / 2; log.position.y = 0.16; campModel.add(log);
  const fire = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.65, 6), flame);
  fire.position.y = 0.52; campModel.add(fire);
  campModel.position.set(camp.x, camp.y, camp.z);
  scene.add(campModel);
}
function showStationModels() {
  if (potModel) scene.remove(potModel);
  if (benchModel) scene.remove(benchModel);
  potModel = null; benchModel = null;
  if (potPosition) {
    potModel = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.23, 0.45, 8), material(0x444f50));
    potModel.position.set(potPosition.x, 0.25, potPosition.z); scene.add(potModel);
  }
  if (benchPosition) {
    benchModel = new THREE.Group();
    const wood = material(0x9a704c);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1, 0.15, 0.7), wood); top.position.y = 0.8; benchModel.add(top);
    for (const x of [-0.38, 0.38]) for (const z of [-0.25, 0.25]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.8, 0.12), wood); leg.position.set(x, 0.4, z); benchModel.add(leg); }
    benchModel.position.set(benchPosition.x, 0, benchPosition.z); scene.add(benchModel);
  }
}
function nearStation(position) { return position && Math.hypot(player.position.x - position.x, player.position.z - position.z) <= 3 && Math.abs(player.position.y) <= 2; }
function placeCraftedItem(key) {
  if (!inventory[key]) { showFarmMessage('설치할 물건이 없어요'); return; }
  camera.updateMatrixWorld(); scene.updateMatrixWorld(); camera.getWorldDirection(direction); raycaster.set(camera.position, direction);
  const hit = raycaster.intersectObjects([groundMesh, ...mountainMeshes], false).find(item => item.face.normal.y > 0.5 && item.point.distanceTo(player.position.clone().add(new THREE.Vector3(0, 1, 0))) <= 7);
  const cell = hit && groundMesh.userData.cells[hit.instanceId];
  if (!cell || terrainKind(cell.x, cell.z) === 'water' || blocks.has(blockKey(cell.x, 0, cell.z)) || Math.hypot(player.position.x - cell.x, player.position.z - cell.z) < 1 || farmPlots.some(plot => plot.active && Math.hypot(plot.soil.position.x - cell.x, plot.soil.position.z - cell.z) < 1) || [camp, potPosition, benchPosition, ...scarecrows].some(item => item && Math.hypot(item.x - cell.x, item.z - cell.z) < 1)) { showFarmMessage('가까운 빈 땅을 바라봐 주세요'); return; }
  if (key === 'campItem' && camp || key === 'potItem' && potPosition || key === 'benchItem' && benchPosition || key === 'scarecrowItem' && scarecrows.length >= 50) { showFarmMessage('더 설치할 수 없어요'); return; }
  const position = { x: cell.x, y: 0, z: cell.z };
  if (key === 'campItem') { camp = position; showCampModel(); }
  else if (key === 'potItem') { potPosition = position; cookingPot = true; showStationModels(); }
  else if (key === 'benchItem') { benchPosition = position; workbench = true; showStationModels(); updateToolLevels(); }
  else addScarecrow(cell.x, cell.z);
  inventory[key]--; updateInventory(); showFarmMessage(`${inventoryNames[key]}을 설치했어요`); saveGame();
}
function collectStation(tool, root) {
  let key = null;
  if (root === campModel && tool === 'pickaxe') { key = 'campItem'; scene.remove(campModel); campModel = null; camp = null; }
  else if (root === potModel && tool === 'pickaxe') { key = 'potItem'; scene.remove(potModel); potModel = null; potPosition = null; cookingPot = false; }
  else if (root === benchModel && tool === 'axe') { key = 'benchItem'; scene.remove(benchModel); benchModel = null; benchPosition = null; workbench = false; updateToolLevels(); }
  else {
    const index = scarecrows.findIndex(item => item.model === root);
    if (index >= 0 && tool === 'axe') { key = 'scarecrowItem'; scene.remove(scarecrows[index].model); scarecrows.splice(index, 1); }
  }
  if (!key) { showFarmMessage('이 물건은 알맞은 도구로 회수해 주세요'); return; }
  inventory[key]++; updateInventory(); showFarmMessage(`${inventoryNames[key]}을 회수했어요`); saveGame();
}
function nearCamp() { return camp && Math.hypot(player.position.x - camp.x, player.position.z - camp.z) <= 3 && Math.abs(player.position.y - camp.y) <= 2; }
let campHealingElapsed = 0;
let nightColdElapsed = 0;
function updateNightCold(delta) {
  if (dayTime < dayDuration * 0.7 || nearCamp()) { nightColdElapsed = 0; return; }
  nightColdElapsed += delta;
  if (nightColdElapsed < 5) return;
  nightColdElapsed -= 5;
  damagePlayer(2, true);
  showFarmMessage('밤의 추위로 체력이 줄었어요. 모닥불 근처로 가세요');
}
function updateCampHealing(delta) {
  if (!nearCamp() || health >= 100) { campHealingElapsed = 0; return; }
  campHealingElapsed += delta;
  if (campHealingElapsed < 2) return;
  campHealingElapsed -= 2;
  health = Math.min(100, health + 1);
  updateHealth();
}
function craftCamp() {
  if (!takeIngredients({ wood: 2, stone: 2, leaves: 1 })) return;
  inventory.campItem++; updateInventory(); campStatus.textContent = '모닥불을 만들었어요. 빠른 칸에서 빈 땅에 설치하세요.'; saveGame();
}
function craftPot() {
  if (!takeIngredients({ stone: 2, wood: 1 })) return;
  inventory.potItem++; updateInventory(); campStatus.textContent = '요리 냄비를 만들었어요. 빠른 칸에서 설치하세요.'; saveGame();
}
function updateToolLevels() {
  for (const key of Object.keys(toolLevels)) {
    const button = document.querySelector(`[data-upgrade-tool="${key}"]`);
    const labels = { wand: '🪄 지팡이', pickaxe: '⛏️ 곡괭이', axe: '🪓 도끼', hoe: '🔨 괭이', basket: '🧺 바구니', shovel: '🪏 삽' };
    if (button) button.textContent = `${labels[key]} · ${toolLevels[key] ? `${toolLevels[key]}단계` : '없음'}`;
  }
  document.querySelector('#craft-workbench').textContent = workbench ? '⚒️ 작업대 설치 완료' : '⚒️ 작업대 · 나무 3 + 돌 2 + 잎 1';
}
function craftWorkbench() {
  if (!takeIngredients({ wood: 3, stone: 2, leaves: 1 })) { upgradeStatus.textContent = campStatus.textContent; return; }
  inventory.benchItem++; updateInventory();
  upgradeStatus.textContent = '작업대를 만들었어요. 빠른 칸에서 설치하세요.';
  saveGame();
}
function upgradeTool(tool) {
  if (!ownedTools[tool]) { upgradeStatus.textContent = '먼저 해당 기본 도구를 만들어 주세요.'; return; }
  if (!workbench || !nearStation(benchPosition)) { upgradeStatus.textContent = '작업대 가까이 가 주세요.'; return; }
  if (toolLevels[tool] >= 3) { upgradeStatus.textContent = '이미 최고 단계예요.'; return; }
  const needs = toolLevels[tool] === 1 ? { wood: 2, stone: 3, leaves: 1 } : { wood: 4, stone: 5, leaves: 3 };
  if (!takeIngredients(needs)) { upgradeStatus.textContent = campStatus.textContent; return; }
  toolLevels[tool]++;
  updateInventory(); updateToolLevels();
  upgradeStatus.textContent = `${toolLevels[tool]}단계로 강화했어요!`;
  saveGame();
}
document.querySelector('#craft-workbench').addEventListener('click', craftWorkbench);
for (const button of document.querySelectorAll('[data-upgrade-tool]')) button.addEventListener('click', () => upgradeTool(button.dataset.upgradeTool));
updateToolLevels();
const foodRecipes = {
  bandage: { needs: { leaves: 2 }, heal: 20, camp: false, pot: false },
  salad: { needs: { leaves: 2, berry: 1 }, heal: 25, camp: false, pot: false },
  cookedMeat: { needs: { meat: 1, wood: 1 }, heal: 35, camp: true, pot: false },
  cookedBird: { needs: { birdMeat: 1, wood: 1 }, heal: 30, camp: true, pot: false },
  grilledFish: { needs: { fish: 1, wood: 1 }, heal: 30, camp: true, pot: false },
  stew: { needs: { carrot: 1, tomato: 1, leaves: 1 }, heal: 45, camp: true, pot: true }
};
function makeFood(item) {
  const recipe = foodRecipes[item];
  if (recipe.camp && !nearCamp()) { campStatus.textContent = '모닥불 가까이에서 요리해 주세요.'; return; }
  if (recipe.pot && (!cookingPot || !nearStation(potPosition))) { campStatus.textContent = '요리 냄비 가까이 가 주세요.'; return; }
  if (!takeIngredients(recipe.needs)) return;
  inventory[item]++; updateInventory(); updateBasketBerries();
  campStatus.textContent = `${inventoryNames[item]} 1개를 만들었어요.`; saveGame();
}
function eatFood(item) {
  if (!inventory[item]) { campStatus.textContent = `${inventoryNames[item]}이 없어요.`; return; }
  if (health >= 100) { campStatus.textContent = '체력이 이미 가득 찼어요.'; return; }
  inventory[item]--; health = Math.min(100, health + foodRecipes[item].heal);
  updateInventory(); updateHealth(); campStatus.textContent = '사용해서 체력을 회복했어요.'; saveGame();
}
document.querySelector('#craft-camp').addEventListener('click', craftCamp);
document.querySelector('#craft-pot').addEventListener('click', craftPot);
for (const button of document.querySelectorAll('[data-make]')) button.addEventListener('click', () => makeFood(button.dataset.make));
for (const button of document.querySelectorAll('[data-eat]')) button.addEventListener('click', () => eatFood(button.dataset.eat));
document.querySelector('#craft-potion').addEventListener('click', craftPotion);
document.querySelector('#use-potion').addEventListener('click', usePotion);
document.querySelector('#eat-berry').addEventListener('click', eatBerry);
document.querySelector('#use-tonic').addEventListener('click', () => {
  if (!inventory.tonic) { craftingStatus.textContent = '응급약이 없어요.'; return; }
  if (health >= 100) { craftingStatus.textContent = '체력이 이미 가득 찼어요.'; return; }
  inventory.tonic--; health = Math.min(100, health + 70);
  updateInventory(); updateHealth(); craftingStatus.textContent = '응급약으로 체력을 회복했어요!'; saveGame();
});
for (const button of document.querySelectorAll('[data-craft-tool]')) button.addEventListener('click', () => craftTool(button.dataset.craftTool));
function damagePlayer(amount, ignoreCooldown = false) {
  if (damageCooldown > 0 && !ignoreCooldown) return;
  const protection = Math.min(0.8, (armorEquipped ? armorLevel * 0.12 : 0) + (performance.now() < starShieldUntil ? 0.35 : 0));
  health = Math.max(0, health - Math.max(1, Math.round(amount * (1 - protection))));
  damageCooldown = 2;
  if (health === 0) {
    player.position.set(camp && groundExists(camp.x, camp.z) && !blocks.has(blockKey(camp.x, 0, camp.z)) ? camp.x : 0, 0, camp && groundExists(camp.x, camp.z) && !blocks.has(blockKey(camp.x, 0, camp.z)) ? camp.z : 0);
    verticalSpeed = 0;
    grounded = true;
    health = 100;
    showFarmMessage(camp ? '기운을 잃어 베이스캠프로 돌아왔어요' : '기운을 잃어 시작 지점으로 돌아왔어요');
  } else showFarmMessage('야생동물에게 부딪혔어요');
  updateHealth();
  saveGame();
}
updateHealth();

const berryBushes = [];
const bushGeometry = new THREE.BoxGeometry(1.12, 1.12, 1.12);
const berryGeometry = new THREE.BoxGeometry(0.24, 0.24, 0.24);
const bushMaterial = material(0x528b57);
const berryMaterial = material(0xc74860);
for (const [x, z] of [[-5, -2], [-7, 2], [3, 6]]) {
  const bush = new THREE.Group();
  const leaves = new THREE.Mesh(bushGeometry, bushMaterial);
  leaves.scale.set(1, 0.75, 1);
  leaves.position.y = 0.42;
  bush.add(leaves);
  for (const [bx, by, bz] of [[-0.32, 0.55, 0.65], [0.25, 0.64, 0.65], [0.12, 0.48, -0.65], [-0.65, 0.62, -0.2], [0.65, 0.5, 0.1], [0, 1.05, 0]]) {
    const berry = new THREE.Mesh(berryGeometry, berryMaterial);
    berry.position.set(bx, by, bz);
    berry.userData.isBerry = true;
    bush.add(berry);
  }
  bush.position.set(x, 0, z);
  bush.userData.id = `bush-${berryBushes.length}`;
  bush.userData.hasBerries = true;
  bush.userData.growthDays = 4;
  scene.add(bush);
  berryBushes.push(bush);
}
function gatherBerry() {
  let nearest = -1;
  let nearestDistance = 2.2;
  for (let i = 0; i < berryBushes.length; i++) {
    const bush = berryBushes[i];
    const distance = Math.hypot(player.position.x - bush.position.x, player.position.z - bush.position.z);
    if (distance < nearestDistance) { nearest = i; nearestDistance = distance; }
  }
  if (nearest < 0) { showFarmMessage('열매 덤불 가까이에서 G를 눌러 주세요'); return; }
  const bush = berryBushes[nearest];
  if (!bush.userData.hasBerries) { showFarmMessage('아직 열매가 다시 자라고 있어요'); return; }
  setBushBerries(bush, false);
  bush.userData.growthDays = 0;
  inventory.berry += Math.max(1, toolLevels.basket);
  updateInventory();
  updateBasketBerries();
  showFarmMessage('열매를 채집했어요');
  saveGame();
}
function interactNearby() {
  let nearest = null;
  let nearestDistance = 2.2;
  for (let i = 0; i < droppedItems.length; i++) {
    const item = droppedItems[i];
    const distance = Math.hypot(player.position.x - item.object.position.x, player.position.z - item.object.position.z);
    if (distance < nearestDistance && Math.abs(player.position.y - item.object.position.y) < 2) { nearest = { type: 'drop', index: i }; nearestDistance = distance; }
  }
  for (const plot of farmPlots) {
    if (!plot.active) continue;
    const distance = Math.hypot(player.position.x - plot.soil.position.x, player.position.z - plot.soil.position.z);
    if (distance < nearestDistance) { nearest = { type: 'farm' }; nearestDistance = distance; }
  }
  for (const bush of berryBushes) {
    const distance = Math.hypot(player.position.x - bush.position.x, player.position.z - bush.position.z);
    if (distance < nearestDistance) { nearest = { type: 'berry' }; nearestDistance = distance; }
  }
  for (const plant of wildPlants) {
    if (!plant.visible) continue;
    const distance = Math.hypot(player.position.x - plant.position.x, player.position.z - plant.position.z);
    if (distance < nearestDistance) { nearest = { type: 'wildPlant', plant }; nearestDistance = distance; }
  }
  if (!nearest) { showFarmMessage('가까운 아이템이나 밭, 열매 덤불에서 F를 눌러 주세요'); return; }
  if (nearest.type === 'farm') { if (ownedTools.hoe) useFarm(); else showFarmMessage('먼저 괭이를 만들어 주세요'); return; }
  if (nearest.type === 'berry') { if (ownedTools.basket) gatherBerry(); else showFarmMessage('먼저 채집 바구니를 만들어 주세요'); return; }
  if (nearest.type === 'wildPlant') {
    nearest.plant.visible = false;
    const item = nearest.plant.userData.poisonous ? 'poisonHerb' : 'wildHerb';
    inventory[item]++; updateInventory(); showFarmMessage(`${inventoryNames[item]} 1개를 채집했어요`); saveGame(); return;
  }
  const item = droppedItems[nearest.index];
  if (Object.hasOwn(ownedTools, item.key) && ownedTools[item.key] >= 99) { showFarmMessage('도구를 더 이상 들 수 없어요'); return; }
  if (!Object.hasOwn(ownedTools, item.key) && inventory[item.key] >= 1000000) { showFarmMessage('아이템을 더 이상 들 수 없어요'); return; }
  droppedItems.splice(nearest.index, 1);
  scene.remove(item.object); item.object.material.map.dispose(); item.object.material.dispose();
  if (Object.hasOwn(ownedTools, item.key)) {
    ownedTools[item.key]++;
    toolLevels[item.key] = Math.max(toolLevels[item.key], item.level || 1);
    const button = document.querySelector(`[data-tool="${item.key}"]`); button.disabled = false; button.querySelector('b').textContent = ownedTools[item.key]; updateToolLevels();
  } else inventory[item.key]++;
  if (item.key === 'berry') updateBasketBerries();
  updateInventory(); showFarmMessage(`${Object.hasOwn(ownedTools, item.key) ? quickItemNames[item.key] : inventoryNames[item.key]} 1개를 주웠어요`); saveGame();
}
function setBushBerries(bush, available) {
  bush.userData.hasBerries = available;
  for (const child of bush.children) if (child.userData.isBerry) child.visible = available;
}

const animals = [];
const animalMaterial = material(0xb89875);
const animalEarMaterial = material(0xe0b2a7);
const wildlifeSpawns = [
  { x: -7, z: -5, kind: '토끼', color: 0xb89875, reward: 1 },
  { x: -9, z: 1, kind: '토끼', color: 0xb89875, reward: 1 },
  { x: 2, z: -17, kind: '토끼', color: 0xb89875, reward: 1 },
  { x: -12, z: 9, kind: '사슴', color: 0xa87349, reward: 2 },
  { x: 13, z: 7, kind: '사슴', color: 0xa87349, reward: 2 },
  { x: -16, z: -11, kind: '멧돼지', color: 0x6e5548, reward: 2 },
  { x: 16, z: -15, kind: '멧돼지', color: 0x6e5548, reward: 2 }
];
for (const { x, z, kind, color, reward } of wildlifeSpawns) {
  const animal = new THREE.Group();
  const bodyMaterial = kind === '토끼' ? animalMaterial : material(color);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), bodyMaterial);
  body.scale.set(1, 0.8, 0.75);
  body.position.y = 0.55;
  animal.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), bodyMaterial);
  head.position.set(0, 0.75, -0.4);
  animal.add(head);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), animalEarMaterial);
    ear.scale.set(0.65, 1.8, 0.5);
    ear.position.set(side * 0.19, 1.1, -0.38);
    animal.add(ear);
  }
  animal.position.set(x, 0, z);
  if (kind === '사슴') animal.scale.set(1.25, 1.45, 1.15);
  if (kind === '멧돼지') animal.scale.set(1.3, 0.85, 1.4);
  scene.add(animal);
  animals.push(animal);
  animal.userData.resourceId = `animal-${animals.length - 1}`;
  targets.push({ id: animal.userData.resourceId, object: animal, kind: 'animal', animalKind: kind, meatReward: reward, center: new THREE.Vector3(x, 0.6, z), radius: 0.65, minY: 0, maxY: kind === '사슴' ? 1.9 : 1.3 });
}

const merchant = new THREE.Group();
const merchantBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 1.2, 8), material(0x9b714d));
merchantBody.position.y = 0.62;
merchantBody.castShadow = true;
merchant.add(merchantBody);
const merchantHead = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 8), material(0xf1cba3));
merchantHead.position.y = 1.42;
merchant.add(merchantHead);
const merchantHat = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.5, 8), material(0xba8060));
merchantHat.position.y = 1.77;
merchant.add(merchantHat);
const merchantMarker = new THREE.Mesh(new THREE.OctahedronGeometry(0.17), material(0xf6d27a, { emissive: 0xb88422, emissiveIntensity: 0.5 }));
merchantMarker.position.y = 2.25;
merchant.add(merchantMarker);
const merchantLocations = [[-5, 6], [6, 5], [-8, -3], [9, -5], [0, 10]];
let merchantLocation = Math.floor(Math.random() * merchantLocations.length);
function placeMerchant() { const [x, z] = merchantLocations[merchantLocation]; merchant.position.set(x, 0, z); delete merchant.userData.wander; }
placeMerchant();
scene.add(merchant);
const witch = new THREE.Group();
const witchBody = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.3, 8), material(0x5b4776)); witchBody.position.y = 0.65; witch.add(witchBody);
const witchHead = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), material(0xeac39e)); witchHead.position.y = 1.45; witch.add(witchHead);
const witchHat = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.7, 8), material(0x49355f)); witchHat.position.y = 1.95; witch.add(witchHat);
const witchMarker = new THREE.Mesh(new THREE.OctahedronGeometry(0.15), material(0xe0bfff)); witchMarker.position.y = 2.5; witch.add(witchMarker);
const witchLocations = [[-30, -10], [-36, 4], [-42, -18], [-50, 10]];
const witchPosition = witchLocations[Math.floor(Math.random() * witchLocations.length)];
witch.position.set(witchPosition[0], 0, witchPosition[1]);
witch.visible = false; scene.add(witch);
const witchPanel = document.querySelector('#witch-panel');
let witchTimer = 20;
function updateWitch(delta) {
  witchTimer -= delta;
  if (witchTimer <= 0) {
    witch.visible = !witch.visible;
    witchTimer = witch.visible ? 60 : 20 + Math.random() * 20;
  }
}
function openWitch() {
  if (!witch.visible || terrainKind(player.position.x, player.position.z) !== 'forest' || Math.hypot(player.position.x - witch.position.x, player.position.z - witch.position.z) > 2.5) return false;
  if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
  if (playing) pause();
  witchPanel.hidden = false;
  return true;
}
document.querySelector('#witch-close').addEventListener('click', () => { witchPanel.hidden = true; });
for (const button of document.querySelectorAll('[data-witch-craft]')) button.addEventListener('click', () => {
  if (witchPanel.hidden || !witch.visible || terrainKind(player.position.x, player.position.z) !== 'forest' || Math.hypot(player.position.x - witch.position.x, player.position.z - witch.position.z) > 2.5) return;
  const item = button.dataset.witchCraft;
  if (inventory.star < 2 || inventory.dust < 2) { document.querySelector('#witch-status').textContent = '별 조각 2개와 마력 가루 2개가 필요해요.'; return; }
  if (inventory[item] >= 1) { document.querySelector('#witch-status').textContent = '이미 가지고 있어요.'; return; }
  inventory.star -= 2; inventory.dust -= 2; inventory[item]++; updateInventory(); saveGame();
  document.querySelector('#witch-status').textContent = `${inventoryNames[item]} 제작 완료!`;
});
function walkableForWanderer(x, z) {
  if (Math.abs(x) > 62 || Math.abs(z) > 62 || !groundExists(Math.round(x), Math.round(z))) return false;
  if ([...blocks.values()].some(block => Math.abs(x - block.position.x) < 0.9 && Math.abs(z - block.position.z) < 0.9 && block.position.y - 0.5 < 1.5 && block.position.y + 0.5 > 0)) return false;
  if (farmPlots.some(plot => plot.active && Math.hypot(x - plot.soil.position.x, z - plot.soil.position.z) < 0.8)) return false;
  return !camp || Math.hypot(x - camp.x, z - camp.z) > 1.1;
}
function wander(object, delta, speed, radius, avoidPlayer) {
  let state = object.userData.wander;
  if (!state) state = object.userData.wander = { home: object.position.clone(), timer: 0, angle: 0, moving: false };
  state.timer -= delta;
  if (state.timer <= 0) { state.timer = 1.5 + Math.random() * 3; state.angle = Math.random() * Math.PI * 2; state.moving = Math.random() < 0.7; }
  if (!state.moving || (avoidPlayer && Math.hypot(player.position.x - object.position.x, player.position.z - object.position.z) < 2.7)) return;
  const x = object.position.x + Math.sin(state.angle) * speed * delta;
  const z = object.position.z + Math.cos(state.angle) * speed * delta;
  if (Math.hypot(x - state.home.x, z - state.home.z) > radius || !walkableForWanderer(x, z)) { state.timer = 0; return; }
  object.position.x = x; object.position.z = z; object.rotation.y = state.angle + Math.PI;
}
function updateWanderers(delta) {
  wander(merchant, delta, 0.35, 2, true);
  for (const animal of animals) {
    wander(animal, delta, 0.65, 3, false);
    const target = resourceTargets.get(animal.userData.resourceId);
    if (target) target.center.set(animal.position.x, 0.6, animal.position.z);
  }
}
function canPlayerMove(x, z) {
  const radius = 0.32;
  for (let bx = Math.floor(x - radius); bx <= Math.ceil(x + radius); bx++) for (let bz = Math.floor(z - radius); bz <= Math.ceil(z + radius); bz++) for (let y = Math.max(0, Math.floor(player.position.y)); y <= Math.floor(player.position.y + 1.8); y++) {
    if (mountainSolid(bx, y, bz) && Math.abs(x - bx) < 0.5 + radius && Math.abs(z - bz) < 0.5 + radius && player.position.y < y + 1 - 0.01 && player.position.y + 1.8 > y) return false;
  }
  for (const block of blocks.values()) {
    if (Math.abs(x - block.position.x) < 0.5 + radius && Math.abs(z - block.position.z) < 0.5 + radius && player.position.y < block.position.y + 0.5 - 0.01 && player.position.y + 1.8 > block.position.y - 0.5) return false;
  }
  const blockedCircle = (cx, cz, obstacleRadius, height) => player.position.y < height && Math.hypot(x - cx, z - cz) < radius + obstacleRadius && Math.hypot(x - cx, z - cz) < Math.hypot(player.position.x - cx, player.position.z - cz);
  for (const target of targets) {
    if (target.kind === 'tree' && blockedCircle(target.object.position.x, target.object.position.z, 0.32 * target.object.scale.x, 2.3 * target.object.scale.y)) return false;
    if (target.kind === 'rock' && blockedCircle(target.object.position.x, target.object.position.z, target.radius * 0.85, target.maxY)) return false;
  }
  for (const bush of berryBushes) if (blockedCircle(bush.position.x, bush.position.z, 0.52, 0.85)) return false;
  for (const item of [camp, potPosition, benchPosition, ...scarecrows]) if (item && blockedCircle(item.x, item.z, 0.5, 1.2)) return false;
  for (const chest of hiddenChests) if (!openedChests.has(chest.userData.chestId) && blockedCircle(chest.position.x, chest.position.z, 0.45, 0.75)) return false;
  return true;
}
const birds = [];
for (const [x, z] of [[4, -5], [10, -5]]) {
  const bird = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), material(0x45545c));
  bird.add(body);
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.14), material(0x596b72));
    wing.position.x = side * 0.27; bird.add(wing);
  }
  bird.position.set(x, 2.8, z);
  bird.userData = { homeX: x, homeZ: z, timer: 12 + Math.random() * 8, target: null, peck: 0 };
  scene.add(bird); birds.push(bird);
}
function birdsForMagic() { return birds.filter(bird => bird.visible); }
function hitBird(bird) {
  if (!bird.visible) return;
  bird.visible = false;
  bird.userData.target = null;
  bird.userData.peck = 0;
  bird.userData.respawn = 30;
  inventory.birdMeat++;
  updateInventory();
  showFarmMessage('새를 사냥해 새고기 1개를 얻었어요');
  saveGame();
}
function updateBirds(delta) {
  for (const bird of birds) {
    const state = bird.userData;
    if (!bird.visible) {
      state.respawn -= delta;
      if (state.respawn <= 0) { bird.position.set(state.homeX, 2.8, state.homeZ); bird.visible = true; state.timer = 12 + Math.random() * 8; }
      continue;
    }
    if (state.target && scarecrowSafe(state.target.soil.position.x, state.target.soil.position.z)) { state.target = null; state.peck = 0; state.timer = 12; }
    if (state.target && !state.target.plant) { state.target = null; state.peck = 0; state.timer = 12; }
    if (!state.target) {
      state.timer -= delta;
      bird.position.y += (2.8 - bird.position.y) * Math.min(1, delta * 2);
      if (state.timer <= 0) {
        const planted = farmPlots.filter(plot => plot.plant && !scarecrowSafe(plot.soil.position.x, plot.soil.position.z));
        state.target = planted.length ? planted[Math.floor(Math.random() * planted.length)] : null;
        state.timer = state.target ? 0 : 8;
      }
      continue;
    }
    const dx = state.target.soil.position.x - bird.position.x, dz = state.target.soil.position.z - bird.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance > 0.35) {
      bird.position.x += dx / distance * Math.min(distance, 2 * delta);
      bird.position.z += dz / distance * Math.min(distance, 2 * delta);
      bird.rotation.y = Math.atan2(dx, dz);
      continue;
    }
    bird.position.y += (0.8 - bird.position.y) * Math.min(1, delta * 2);
    state.peck += delta;
    if (state.peck < 3) continue;
    const plot = state.target;
    if (!plot.grown) {
      plot.watered = false;
      plot.soil.material = soilMaterial;
      showFarmMessage('새가 밭을 어질렀어요. 오늘 다시 물을 주세요!');
      announceEvent('🐦 새가 밭을 어질렀어요. 다시 물을 주세요!', 'danger', 6);
    } else showFarmMessage('새가 다 자란 작물 주변을 쪼았어요. 수확할 수 있어요');
    state.target = null; state.peck = 0; state.timer = 18 + Math.random() * 8;
    saveGame();
  }
}
function scarecrowSafe(x, z) { return scarecrows.some(scarecrow => Math.hypot(x - scarecrow.x, z - scarecrow.z) <= 6); }
function closeMerchant() { merchantPanel.hidden = true; }
function openMerchant() {
  if (Math.hypot(player.position.x - merchant.position.x, player.position.z - merchant.position.z) > 2.5) {
    showFarmMessage('떠돌이 상인 가까이에서 E를 눌러 주세요');
    return;
  }
  if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
  if (playing) pause();
  closeInventory();
  merchantStatus.textContent = '필요한 물건을 골라 주세요.';
  updateGold();
  merchantPanel.hidden = false;
}
document.querySelector('#merchant-close').addEventListener('click', closeMerchant);

const initialTargetIds = targets.map(target => target.id);
const initialBushIds = berryBushes.map(bush => bush.userData.id);
const openedChests = new Set();
const hiddenChests = [];
const chestPositions = [[-42, -38], [40, -46], [-51, 31], [48, 42], [4, -56], [-58, 8]];
for (let i = 0; i < chestPositions.length; i++) {
  const [x, z] = chestPositions[i];
  const chest = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.65, 0.65), material(0x8b603d));
  base.position.y = 0.35; chest.add(base);
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.68, 0.67), material(0xdcc177));
  band.position.y = 0.35; chest.add(band);
  chest.position.set(x, 0, z); chest.userData.chestId = i;
  scene.add(chest); hiddenChests.push(chest);
}
function openNearbyChest() {
  const chest = hiddenChests.find(item => !openedChests.has(item.userData.chestId) && Math.hypot(item.position.x - player.position.x, item.position.z - player.position.z) < 2);
  if (!chest) return false;
  const id = chest.userData.chestId;
  openedChests.add(id);
  scene.remove(chest);
  const reward = id % 2 ? 'star' : 'fang';
  inventory[reward] += 2;
  inventory.dust += 2;
  updateInventory();
  announceEvent(`🎁 숨겨진 상자 발견! ${inventoryNames[reward]} 2개와 마력 가루 2개를 얻었어요.`, 'gift', 8);
  saveGame();
  return true;
}
const resourceTargets = new Map(targets.filter(target => ['rock', 'animal'].includes(target.kind)).map(target => [target.id, target]));
const resourceBushes = new Map(berryBushes.map(bush => [bush.userData.id, bush]));
const respawnTimes = { rock: 25, animal: 30, bush: 20 };
function scheduleRespawn(id, kind, seconds = respawnTimes[kind]) {
  const existing = resourceRespawn.find(entry => entry.id === id);
  if (existing) { existing.remaining = seconds; return; }
  resourceRespawn.push({ id, kind, remaining: seconds });
}
function restoreResource(entry) {
  if (entry.kind === 'bush') {
    const bush = resourceBushes.get(entry.id);
    if (!bush) return;
    setBushBerries(bush, true);
    if (!berryBushes.includes(bush)) { berryBushes.push(bush); scene.add(bush); }
  } else {
    const target = resourceTargets.get(entry.id);
    if (!target || targets.includes(target)) return;
    if (entry.kind === 'animal') {
      target.object.position.copy(target.spawnPosition);
      delete target.object.userData.wander;
      target.center.set(target.spawnPosition.x, 0.6, target.spawnPosition.z);
      animals.push(target.object);
    }
    targets.push(target); scene.add(target.object);
  }
}
function updateRespawns(delta) {
  for (let i = resourceRespawn.length - 1; i >= 0; i--) {
    const entry = resourceRespawn[i];
    entry.remaining -= delta;
    if (entry.remaining <= 0) { restoreResource(entry); resourceRespawn.splice(i, 1); }
  }
}
for (const target of resourceTargets.values()) if (target.kind === 'animal') target.spawnPosition = target.object.position.clone();
const saveKey = 'magic-game-save-v1';
const saveStatus = document.querySelector('#save-status');
let saveEnabled = false;
function saveGame() {
  if (!saveEnabled) return;
  const existingTargets = new Set(targets.map(target => target.id));
  const existingBushes = new Set(berryBushes.filter(bush => bush.userData.hasBerries).map(bush => bush.userData.id));
  const data = {
    version: 23, inventory: { ...inventory }, inventoryStacks: inventoryStacks.map(slot => slot ? { ...slot } : null), heldStack: heldStack ? { ...heldStack } : null, ownedTools: { ...ownedTools }, toolLevels: { ...toolLevels }, workbench, gold, health, harvestCount, merchantLocation, camp, cookingPot, potPosition, benchPosition, playerLevel, playerExperience, armorLevel, armorEquipped, openedChests: [...openedChests], scarecrows: scarecrows.map(({ x, z }) => ({ x, z })), quickSlotKeys: quickSlots.map(slot => slot?.key ?? null), dayNumber, dayTime, berryGrowth: berryBushes.map(bush => ({ id: bush.userData.id, days: bush.userData.growthDays })), removedMountainBlocks: [...removedMountainBlocks], gatheredPlants: wildPlants.filter(plant => !plant.visible).map(plant => plant.userData.plantId), poisonRemaining, poisonTick,
    position: player.position.toArray(), selectedCrop, selectedTool,
    blocks: [...blocks.values()].map(block => ({ ...block.userData.cell, type: block.userData.type })),
    removedGround: [...groundOverrides.keys()],
    plots: farmPlots.map(plot => plot.created ? { x: plot.soil.position.x, z: plot.soil.position.z, key: plot.plant ? plot.cropType.key : null, age: plot.plant ? plot.age : 0, watered: plot.plant ? plot.watered : false, active: plot.active } : plot.plant ? { key: plot.cropType.key, age: plot.age, watered: plot.watered } : null),
    inactivePlots: farmPlots.map((plot, index) => !plot.active ? index : -1).filter(index => index >= 0),
    removedTargets: initialTargetIds.filter(id => !existingTargets.has(id)),
    removedBushes: initialBushIds.filter(id => !existingBushes.has(id)),
    respawns: resourceRespawn.map(entry => ({ ...entry }))
  };
  try {
    localStorage.setItem(saveKey, JSON.stringify(data));
    saveStatus.textContent = '이 브라우저에 자동 저장됐어요.';
  } catch {
    saveStatus.textContent = '자동 저장에 실패했어요. 브라우저 저장 공간을 확인해 주세요.';
    saveEnabled = false;
  }
}
function loadGame() {
  let data;
  try {
    const saved = localStorage.getItem(saveKey);
    if (!saved) { buildMountains(); return true; }
    data = JSON.parse(saved);
    const validCount = value => Number.isSafeInteger(value) && value >= 0 && value <= 1000000;
  const validBlock = block => block && ['grass', 'wood', 'leaves', 'stone', 'iron'].includes(block.type) && Number.isInteger(block.x) && Math.abs(block.x) <= 63 && Number.isInteger(block.z) && Math.abs(block.z) <= 63 && Number.isInteger(block.y) && block.y >= 0 && block.y <= 15;
    if (!data || ![1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23].includes(data.version) || !data.inventory || !Object.keys(inventory).every(key => ((data.version < 4 && ['salad', 'cookedMeat', 'stew', 'bandage'].includes(key) || data.version < 5 && ['charm', 'tonic'].includes(key) || data.version < 8 && ['dust', 'fang', 'star'].includes(key) || data.version < 10 && key === 'water' || data.version < 11 && key === 'fish' || data.version < 14 && ['grilledFish', 'starLantern', 'starShield', 'starWand', 'starCompass'].includes(key) || data.version < 16 && key === 'birdMeat' || data.version < 18 && key === 'cookedBird' || data.version < 20 && ['campItem','potItem','benchItem','scarecrowItem'].includes(key) || data.version < 22 && key === 'iron' || data.version < 23 && ['wildHerb','poisonHerb'].includes(key)) && data.inventory[key] === undefined) || validCount(data.inventory[key])) || (data.ownedTools !== undefined && (!data.ownedTools || !Object.keys(ownedTools).every(key => ((data.version === 1 && key === 'wand' || data.version < 7 && key === 'shovel' || data.version < 11 && key === 'rod' || data.version < 22 && key === 'bucket') && data.ownedTools[key] === undefined) || (Number.isInteger(data.ownedTools[key]) && data.ownedTools[key] >= (data.version === 1 ? 1 : 0) && data.ownedTools[key] <= 99)))) || !validCount(data.gold) || !validCount(data.harvestCount) || !Number.isFinite(data.health) || data.health <= 0 || data.health > 100 || !Array.isArray(data.position) || data.position.length !== 3 || !data.position.every(Number.isFinite) || Math.abs(data.position[0]) > 63 || data.position[1] < -1 || data.position[1] > 100 || Math.abs(data.position[2]) > 63 || !Array.isArray(data.blocks) || data.blocks.length > 10000 || !data.blocks.every(validBlock) || new Set(data.blocks.map(block => blockKey(block.x, block.y, block.z))).size !== data.blocks.length || !Array.isArray(data.plots) || data.plots.length < farmPlots.length || data.plots.length > 1000 || !data.plots.every((plot, index) => { if (index < farmPlots.length && plot === null) return true; if (!plot || (index >= farmPlots.length && (!Number.isInteger(plot.x) || !Number.isInteger(plot.z) || Math.abs(plot.x) > 63 || Math.abs(plot.z) > 63))) return false; return (index >= farmPlots.length && plot.key === null && plot.age === 0) || crops.some(crop => crop.key === plot.key && Number.isFinite(plot.age) && plot.age >= 0 && plot.age <= (data.version >= 17 ? crop.days : crop.seconds) && (data.version < 17 || Number.isInteger(plot.age) && typeof plot.watered === "boolean")); }) || !Array.isArray(data.removedTargets) || !data.removedTargets.every(id => initialTargetIds.includes(id)) || !Array.isArray(data.removedBushes) || !data.removedBushes.every(id => initialBushIds.includes(id)) || !Number.isInteger(data.selectedCrop) || data.selectedCrop < 0 || data.selectedCrop >= crops.length || ![null, 'hands', 'wand', 'pickaxe', 'axe', 'hoe', 'basket', 'shovel', 'rod', 'bucket'].includes(data.selectedTool) || ((data.version >= 2) && (!Array.isArray(data.removedGround) || data.removedGround.length > 16384 || !data.removedGround.every(key => { if (typeof key !== 'string' || !/^-?\d+,-?\d+$/.test(key)) return false; const [x, z] = key.split(',').map(Number); return x >= -groundSize && x < groundSize && z >= -groundSize && z < groundSize; }) || new Set(data.removedGround).size !== data.removedGround.length || !data.ownedTools || (data.selectedTool !== 'hands' && !data.ownedTools[data.selectedTool])) || (data.version >= 3 && (!Number.isInteger(data.merchantLocation) || data.merchantLocation < 0 || data.merchantLocation >= merchantLocations.length))) || (data.version >= 4 && ((data.camp !== null && (!data.camp || !Number.isInteger(data.camp.x) || !Number.isInteger(data.camp.z) || Math.abs(data.camp.x) > 63 || Math.abs(data.camp.z) > 63 || data.camp.y !== 0)) || typeof data.cookingPot !== 'boolean' || (data.version < 20 && data.cookingPot && !data.camp)))) throw new Error('Invalid save');
  } catch {
    saveStatus.textContent = '저장된 게임을 읽지 못했어요. 기존 저장을 덮어쓰지 않습니다.';
    return false;
  }
  if (data.version >= 5 && (typeof data.workbench !== 'boolean' || (data.version < 20 && data.workbench && !data.camp) || !data.toolLevels || !Object.keys(toolLevels).every(key => ((data.version < 7 && key === 'shovel' || data.version < 11 && key === 'rod' || key === 'bucket' && !data.ownedTools[key]) && data.toolLevels[key] === undefined || Number.isInteger(data.toolLevels[key]) && data.toolLevels[key] >= 0 && data.toolLevels[key] <= 3 && (data.ownedTools[key] > 0 ? data.toolLevels[key] >= 1 : data.toolLevels[key] === 0))))) { saveStatus.textContent = '저장된 게임을 읽지 못했어요. 기존 저장을 덮어쓰지 않습니다.'; return false; }
  if (data.version >= 8 && (!Number.isInteger(data.playerLevel) || data.playerLevel < 1 || data.playerLevel > 100 || !Number.isInteger(data.playerExperience) || data.playerExperience < 0 || data.playerExperience > 3000 || !Number.isInteger(data.armorLevel) || data.armorLevel < 0 || data.armorLevel > 3 || typeof data.armorEquipped !== 'boolean' || !Array.isArray(data.openedChests) || !data.openedChests.every(id => Number.isInteger(id) && id >= 0 && id < chestPositions.length) || new Set(data.openedChests).size !== data.openedChests.length)) { saveStatus.textContent = '저장된 게임을 읽지 못했어요. 기존 저장을 덮어쓰지 않습니다.'; return false; }
  if (data.version >= 12 && (!Array.isArray(data.scarecrows) || data.scarecrows.length > 50 || !data.scarecrows.every(item => item && Number.isInteger(item.x) && Number.isInteger(item.z) && Math.abs(item.x) <= 63 && Math.abs(item.z) <= 63) || new Set(data.scarecrows.map(item => `${item.x},${item.z}`)).size !== data.scarecrows.length)) { saveStatus.textContent = '저장된 게임을 읽지 못했어요. 기존 저장을 덮어쓰지 않습니다.'; return false; }
  if (data.version >= 17 && (!Number.isSafeInteger(data.dayNumber) || data.dayNumber < 1 || data.dayNumber > 1000000 || !Number.isFinite(data.dayTime) || data.dayTime < 0 || data.dayTime >= dayDuration)) { saveStatus.textContent = '저장된 게임을 읽지 못했어요. 기존 저장을 덮어쓰지 않습니다.'; return false; }
  if (data.version >= 21 && (!Array.isArray(data.berryGrowth) || data.berryGrowth.length !== initialBushIds.length || !data.berryGrowth.every(item => item && initialBushIds.includes(item.id) && Number.isInteger(item.days) && item.days >= 0 && item.days <= 4 && (item.days < 4) === data.removedBushes.includes(item.id)) || new Set(data.berryGrowth.map(item => item.id)).size !== initialBushIds.length || data.respawns.some(item => item.kind === 'bush'))) { saveStatus.textContent = '저장된 게임을 읽지 못했어요. 기존 저장을 덮어쓰지 않습니다.'; return false; }
  if (data.version >= 23 && (!Array.isArray(data.gatheredPlants) || !data.gatheredPlants.every(id => Number.isInteger(id) && wildPlants.some(plant => plant.userData.plantId === id)) || new Set(data.gatheredPlants).size !== data.gatheredPlants.length || !Number.isFinite(data.poisonRemaining) || data.poisonRemaining < 0 || data.poisonRemaining > 10 || !Number.isFinite(data.poisonTick) || data.poisonTick < 0 || data.poisonTick >= 2)) { saveStatus.textContent = '저장된 게임을 읽지 못했어요. 기존 저장을 덮어쓰지 않습니다.'; return false; }
  if (data.version >= 22) {
    const validMountainKeys = new Set(mountainCells().map(cell => `${cell.x},${cell.y},${cell.z}`));
    if (!Array.isArray(data.removedMountainBlocks) || data.removedMountainBlocks.length > validMountainKeys.size || !data.removedMountainBlocks.every(key => typeof key === 'string' && validMountainKeys.has(key)) || new Set(data.removedMountainBlocks).size !== data.removedMountainBlocks.length) { saveStatus.textContent = '저장된 게임을 읽지 못했어요. 기존 저장을 덮어쓰지 않습니다.'; return false; }
  }
  if (data.inactivePlots !== undefined && (!Array.isArray(data.inactivePlots) || !data.inactivePlots.every(index => Number.isInteger(index) && index >= 0 && index < data.plots.length && (!data.plots[index] || !data.plots[index].key)) || new Set(data.inactivePlots).size !== data.inactivePlots.length)) { saveStatus.textContent = '저장된 게임을 읽지 못했어요. 기존 저장을 덮어쓰지 않습니다.'; return false; }
  if (data.version >= 19) {
    const validStack = slot => slot === null || (slot && Object.hasOwn(inventory, slot.key) && Number.isSafeInteger(slot.count) && slot.count > 0 && slot.count <= 1000000);
    if (!Array.isArray(data.inventoryStacks) || data.inventoryStacks.length < 36 || data.inventoryStacks.length > 1000 || !data.inventoryStacks.every(validStack) || !validStack(data.heldStack) || !Object.keys(inventory).every(key => data.inventoryStacks.reduce((sum, slot) => sum + (slot?.key === key ? slot.count : 0), 0) + (data.heldStack?.key === key ? data.heldStack.count : 0) === (data.inventory[key] ?? 0))) { saveStatus.textContent = '저장된 게임을 읽지 못했어요. 기존 저장을 덮어쓰지 않습니다.'; return false; }
  }
  if (data.version >= 20) {
    const validPosition = pos => pos === null || (pos && Number.isInteger(pos.x) && Number.isInteger(pos.z) && Math.abs(pos.x) <= 63 && Math.abs(pos.z) <= 63 && pos.y === 0);
    if (!validPosition(data.potPosition) || !validPosition(data.benchPosition) || data.cookingPot !== !!data.potPosition || data.workbench !== !!data.benchPosition) { saveStatus.textContent = '저장된 게임을 읽지 못했어요. 기존 저장을 덮어쓰지 않습니다.'; return false; }
  }
  if (data.version >= 13 && (!Array.isArray(data.quickSlotKeys) || data.quickSlotKeys.length !== 9 || !data.quickSlotKeys.every(key => key === null || key === 'hands' || Object.hasOwn(inventory, key) || Object.hasOwn(ownedTools, key)) || new Set(data.quickSlotKeys.filter(Boolean)).size !== data.quickSlotKeys.filter(Boolean).length)) { saveStatus.textContent = '저장된 게임을 읽지 못했어요. 기존 저장을 덮어쓰지 않습니다.'; return false; }
  if (data.version >= 6 && (!Array.isArray(data.respawns) || !data.respawns.every(entry => entry && ['rock', 'animal', 'bush'].includes(entry.kind) && typeof entry.id === 'string' && Number.isFinite(entry.remaining) && entry.remaining > 0 && entry.remaining <= respawnTimes[entry.kind] && (entry.kind === 'bush' ? resourceBushes.has(entry.id) && data.removedBushes.includes(entry.id) : resourceTargets.get(entry.id)?.kind === entry.kind && data.removedTargets.includes(entry.id))) || new Set(data.respawns.map(entry => entry.id)).size !== data.respawns.length)) { saveStatus.textContent = '저장된 게임을 읽지 못했어요. 기존 저장을 덮어쓰지 않습니다.'; return false; }
  for (const key of Object.keys(inventory)) inventory[key] = data.inventory[key] ?? 0;
  if (data.version >= 23) { for (const plant of wildPlants) if (data.gatheredPlants.includes(plant.userData.plantId)) plant.visible = false; poisonRemaining = data.poisonRemaining; poisonTick = data.poisonTick; }
  if (data.version >= 19) {
    inventoryStacks = data.inventoryStacks.map(slot => slot ? { ...slot } : null);
    heldStack = data.heldStack ? { ...data.heldStack } : null;
    if (heldStack) { const empty = inventoryStacks.findIndex(slot => !slot); if (empty >= 0) inventoryStacks[empty] = heldStack; else inventoryStacks.push(heldStack); heldStack = null; }
  }
  if (data.version >= 8) {
    playerLevel = data.playerLevel;
    playerExperience = data.playerExperience;
    armorLevel = data.armorLevel;
    armorEquipped = data.armorEquipped && armorLevel > 0;
    for (const id of data.openedChests) { openedChests.add(id); scene.remove(hiddenChests[id]); }
  }
  if (data.version >= 12) for (const item of data.scarecrows) addScarecrow(item.x, item.z);
  updateProgressDisplay();
  if (data.version >= 3) for (const key of Object.keys(ownedTools)) ownedTools[key] = data.ownedTools[key] ?? 0;
  if (data.version >= 13) data.quickSlotKeys.forEach((key, index) => { quickSlots[index] = key ? makeQuickItem(key) : null; });
  else {
    const starting = ['hands', 'wand', 'pickaxe', 'axe', 'hoe', 'basket', 'shovel', 'potion', 'bandage'];
    starting.forEach((key, index) => { quickSlots[index] = key === 'hands' || (Object.hasOwn(ownedTools, key) ? ownedTools[key] : inventory[key]) ? makeQuickItem(key) : null; });
  }
  for (const key of Object.keys(ownedTools)) {
    const button = document.querySelector(`[data-tool="${key}"]`);
    button.querySelector('b').textContent = ownedTools[key];
    button.disabled = ownedTools[key] === 0;
  }
  for (const key of Object.keys(toolLevels)) toolLevels[key] = data.version >= 5 ? (data.toolLevels[key] ?? 0) : ownedTools[key] ? 1 : 0;
  workbench = data.version >= 5 && data.workbench;
  updateToolLevels();
  gold = data.gold;
  health = data.health;
  harvestCount = data.harvestCount;
  player.position.fromArray(data.position);
  player.position.x = THREE.MathUtils.clamp(player.position.x, -63, 62);
  player.position.z = THREE.MathUtils.clamp(player.position.z, -63, 62);
  selectedCrop = data.selectedCrop;
  selectedCropText.textContent = crops[selectedCrop].name;
  selectedTool = data.version >= 3 ? data.selectedTool : 'hands';
  selectedQuickSlot = quickSlots.findIndex(slot => slot?.key === selectedTool);
  const held = selectedTool;
  for (const [name, model] of Object.entries(heldTools)) model.visible = name === held;
  for (const button of document.querySelectorAll('[data-tool]')) button.setAttribute('aria-pressed', String(button.dataset.tool === held));
  document.querySelector('#selected-tool').textContent = selectedTool === 'hands' ? '맨손' : selectedTool === 'wand' ? '마법 지팡이' : selectedTool === 'rod' ? '낚싯대' : tools[selectedTool].name;
  if (data.version >= 2) {
    for (const key of data.removedGround) { removedGround.add(key); groundOverrides.set(key, true); }
    refreshGround();
  }
  if (data.version >= 3) { merchantLocation = data.merchantLocation; placeMerchant(); }
  if (data.version >= 4 && data.camp && Number.isFinite(data.camp.x) && Number.isFinite(data.camp.z) && Math.abs(data.camp.x) <= 63 && Math.abs(data.camp.z) <= 63) { camp = { x: data.camp.x, y: 0, z: data.camp.z }; cookingPot = data.cookingPot === true; showCampModel(); }
  if (data.version >= 20) { potPosition = data.potPosition; benchPosition = data.benchPosition; }
  else if (camp) { if (cookingPot) potPosition = { x: camp.x + 1, y: 0, z: camp.z }; if (workbench) benchPosition = { x: camp.x - 1, y: 0, z: camp.z }; }
  showStationModels();
  if (data.version >= 4 && Array.isArray(data.plots) && data.plots.length > farmPlots.length) {
    const originalPlotCount = farmPlots.length;
    for (let i = originalPlotCount; i < data.plots.length; i++) {
      const savedPlot = data.plots[i];
      if (!savedPlot || !Number.isFinite(savedPlot.x) || !Number.isFinite(savedPlot.z) || Math.abs(savedPlot.x) > 63 || Math.abs(savedPlot.z) > 63) continue;
      addFarmPlot(savedPlot.x, savedPlot.z, true);
    }
  }
  if (data.version >= 6) for (const entry of data.respawns) { if (entry.kind !== 'bush') resourceRespawn.push({ ...entry }); }
  for (const block of blocks.values()) scene.remove(block);
  blocks.clear();
  for (const block of data.blocks) addBlock(block.x, block.y, block.z, block.type);
  if (data.version >= 22) for (const key of data.removedMountainBlocks) removedMountainBlocks.add(key);
  else for (const cell of mountainCells()) {
    const occupied = (data.position[1] < cell.y + 1 && data.position[1] + 1.8 > cell.y && Math.abs(data.position[0] - cell.x) < 0.82 && Math.abs(data.position[2] - cell.z) < 0.82) || [camp, potPosition, benchPosition, ...scarecrows].some(item => item && Math.abs(item.x - cell.x) < 1 && Math.abs(item.z - cell.z) < 1) || farmPlots.some(plot => plot.active && Math.abs(plot.soil.position.x - cell.x) < 0.8 && Math.abs(plot.soil.position.z - cell.z) < 0.8);
    if (occupied) removedMountainBlocks.add(blockKey(cell.x, cell.y, cell.z));
  }
  buildMountains();
  data.plots.forEach((plot, index) => {
    if (!plot || !plot.key) return;
    const cropType = crops.find(crop => crop.key === plot.key);
    const age = data.version >= 17 ? plot.age : plot.age >= cropType.seconds ? cropType.days : Math.floor(plot.age / cropType.seconds * cropType.days);
    plantCrop(farmPlots[index], cropType, age);
    farmPlots[index].watered = data.version >= 17 && plot.watered;
    farmPlots[index].soil.material = farmPlots[index].watered ? wetSoilMaterial : soilMaterial;
  });
  for (const index of data.inactivePlots || []) { farmPlots[index].active = false; farmPlots[index].soil.visible = false; }
  if (data.version >= 17) { dayNumber = data.dayNumber; dayTime = data.dayTime; }
  updateDayDisplay();
  for (let i = targets.length - 1; i >= 0; i--) {
    if (!data.removedTargets.includes(targets[i].id)) continue;
    const target = targets[i];
    scene.remove(target.object);
    const animalIndex = animals.indexOf(target.object);
    if (animalIndex !== -1) animals.splice(animalIndex, 1);
    targets.splice(i, 1);
  }
  for (const bush of berryBushes) {
    const savedGrowth = data.version >= 21 ? data.berryGrowth.find(item => item.id === bush.userData.id).days : data.removedBushes.includes(bush.userData.id) ? 0 : 4;
    bush.userData.growthDays = savedGrowth;
    setBushBerries(bush, savedGrowth >= 4);
  }
  if (data.version < 6) {
    for (const id of data.removedTargets) { const target = resourceTargets.get(id); if (target) scheduleRespawn(id, target.kind); }
  }
  updateInventory();
  updateGold();
  updateHealth();
  updateBasketBerries();
  farmStatus.textContent = `밭에 가까이 가서 F · 수확 ${harvestCount}개`;
  saveStatus.textContent = '저장된 게임을 불러왔어요.';
  return true;
}

const keys = new Set();
const shots = [];
const shotGeometry = new THREE.SphereGeometry(0.18, 12, 10);
const shotMaterial = new THREE.MeshBasicMaterial({ color: 0xffb85d });
const fragments = [];
let nextWorldEvent = 45 + Math.random() * 30;
let worldEventWarning = 0;
const eventAlert = document.querySelector('#event-alert');
const eventTint = document.querySelector('#event-tint');
let eventAlertTime = 0;
let monsterWave = false;
let nextMonsterId = 0;
const monsters = [];
const monsterKinds = [
  { name: '풀 슬라임', temperament: 'neutral', color: 0x7bbd7d, shape: 'round', drop: { leaves: 2, dust: 1 } },
  { name: '버섯 요정', temperament: 'neutral', color: 0xdca77b, shape: 'mushroom', drop: { berry: 1, dust: 1 } },
  { name: '돌 뿔짐승', temperament: 'neutral', color: 0xaab4a0, shape: 'horn', drop: { stone: 2, fang: 1 } },
  { name: '어둠 슬라임', temperament: 'hostile', color: 0x744e8e, shape: 'round', drop: { dust: 1 } }
];
function announceEvent(message, kind = 'danger', seconds = 6) {
  eventAlert.textContent = message;
  eventAlert.dataset.kind = kind;
  eventAlert.hidden = false;
  eventAlertTime = seconds;
}
function spawnMonsterWave() {
  monsterWave = true;
  const spawnOffsets = [[5, 0], [-5, 0], [0, 5], [0, -5], [4, 4], [-4, -4], [4, -4], [-4, 4]];
  const available = spawnOffsets.map(([x, z]) => ({ x: Math.round(player.position.x + x), z: Math.round(player.position.z + z) })).filter(pos => !insideCampSafeZone(pos.x, pos.z) && walkableForWanderer(pos.x, pos.z));
  for (const pos of available.slice(0, 2)) {
    const monster = new THREE.Group();
    const tier = Math.min(3, 1 + Math.floor(Math.hypot(pos.x, pos.z) / 35));
    const kind = monsterKinds[Math.floor(Math.random() * (tier === 1 ? 4 : 2)) + (tier === 1 ? 0 : 2)];
    const geometry = kind.shape === 'round' ? new THREE.SphereGeometry(0.65 + tier * 0.1, 10, 8) : kind.shape === 'mushroom' ? new THREE.ConeGeometry(0.7 + tier * 0.1, 1.2, 7) : new THREE.DodecahedronGeometry(0.65 + tier * 0.1, 0);
    const body = new THREE.Mesh(geometry, material(kind.color));
    body.position.y = 0.7; body.castShadow = true; monster.add(body);
    for (const x of [-0.22, 0.22]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), material(0xffcf7b, { emissive: 0xb85d16, emissiveIntensity: 1 }));
      eye.position.set(x, 0.8, 0.59); monster.add(eye);
    }
    monster.position.set(pos.x, 0, pos.z);
    scene.add(monster); monsters.push(monster);
    const hostile = kind.temperament === 'hostile';
    const maxHp = hostile ? Math.ceil((tier + 1) * 1.25) : tier + 1;
    const damage = hostile ? Math.ceil((8 + tier * 5) * 1.25) : 8 + tier * 5;
    targets.push({ id: `monster-${nextMonsterId++}`, object: monster, kind: 'monster', name: kind.name, temperament: kind.temperament, provoked: false, tier, hp: maxHp, maxHp, damage, experience: tier * 15, drop: tier === 1 ? { ...kind.drop } : tier === 2 ? { ...kind.drop, fang: 1 } : { ...kind.drop, fang: 2, star: 1 }, center: new THREE.Vector3(pos.x, 0.7, pos.z), radius: 0.7 + tier * 0.1, minY: 0, maxY: 1.8 });
  }
  if (!monsters.length) { monsterWave = false; announceEvent('몬스터가 나타날 자리를 찾지 못했어요.', 'gift'); return; }
  const hostileCount = targets.filter(target => target.kind === 'monster' && target.temperament === 'hostile').length;
  announceEvent(`몬스터 ${monsters.length}마리 출현! 적대형 ${hostileCount}마리, 나머지는 중립이에요.`, 'danger', 10);
}
function updateMonsters(delta) {
  for (const monster of monsters) {
    const target = targets.find(item => item.object === monster);
    const hostile = target && (target.temperament === 'hostile' || target.provoked);
    const dx = player.position.x - monster.position.x, dz = player.position.z - monster.position.z;
    const distance = Math.hypot(dx, dz);
    if (hostile && distance > 1 && distance < 18) {
      const speed = target.temperament === 'hostile' ? 0.85 * 1.25 : 0.85;
      const x = monster.position.x + dx / distance * speed * delta;
      const z = monster.position.z + dz / distance * speed * delta;
      if (walkableForWanderer(x, z)) { monster.position.x = x; monster.position.z = z; }
      monster.rotation.y = Math.atan2(dx, dz);
    }
    if (target) target.center.set(monster.position.x, 0.7, monster.position.z);
    if (hostile && distance < 1.1 && player.position.y < 1.5) damagePlayer(target?.damage || 15);
  }
}
let nextExplorationMonster = 12;
function updateExplorationMonsters(delta) {
  nextExplorationMonster -= delta;
  if (nextExplorationMonster > 0 || monsters.length >= 5) return;
  nextExplorationMonster = 18;
  const distance = Math.hypot(player.position.x, player.position.z);
  if (distance < 20 || monsterWave) return;
  spawnMonsterWave();
}
function hitMonster(index, impact, damage = 1) {
  const target = targets[index];
  if (!target || target.kind !== 'monster') return;
  target.provoked = true;
  target.hp = (target.hp ?? 1) - damage;
  if (target.hp <= 0) destroyTarget(index, impact);
  else {
    if (!target.healthBar) {
      const canvas = document.createElement('canvas'); canvas.width = 160; canvas.height = 24;
      const texture = new THREE.CanvasTexture(canvas);
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
      sprite.scale.set(1.7, 0.26, 1); sprite.position.set(0, target.maxY + 0.45, 0); sprite.renderOrder = 10;
      target.object.add(sprite);
      target.healthBar = { sprite, canvas, texture };
    }
    const { canvas, texture } = target.healthBar;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#352928'; ctx.fillRect(0, 3, 160, 18);
    ctx.fillStyle = '#e16b5d'; ctx.fillRect(3, 6, 154 * Math.max(0, target.hp / target.maxHp), 12);
    texture.needsUpdate = true;
    target.healthBar.sprite.visible = true;
    showFarmMessage(`몬스터 체력 ${target.hp} / ${target.maxHp}`);
  }
}
function updateWorldEvents(delta) {
  if (eventAlertTime > 0) { eventAlertTime -= delta; if (eventAlertTime <= 0) eventAlert.hidden = true; }
  if (worldEventWarning > 0) {
    worldEventWarning -= delta;
    if (worldEventWarning <= 0) {
      eventTint.hidden = true;
      if (nearCamp()) { showFarmMessage('모닥불 근처에서 찬바람을 피했어요!'); announceEvent('🔥 모닥불 덕분에 찬바람을 피했어요!', 'gift'); }
      else if (inventory.charm > 0) { inventory.charm--; updateInventory(); showFarmMessage('방한 부적이 찬바람을 막았어요!'); announceEvent('🛡️ 방한 부적이 찬바람을 막았어요!', 'gift'); saveGame(); }
      else { damagePlayer(10, true); showFarmMessage('찬바람에 체력이 10 줄었어요. 모닥불 근처는 안전해요'); announceEvent('❄ 찬바람에 체력이 10 줄었어요!'); }
      nextWorldEvent = 60 + Math.random() * 30;
    }
    return;
  }
  nextWorldEvent -= delta;
  if (nextWorldEvent > 0) return;
  const event = Math.random();
  if (event < 0.34) {
    inventory.leaves += 2; updateInventory(); showFarmMessage('바람이 잎 2개를 가져왔어요!'); saveGame();
    announceEvent('🍃 바람이 잎 2개를 가져왔어요!', 'gift');
    nextWorldEvent = 60 + Math.random() * 30;
  } else if (event < 0.67) {
    worldEventWarning = 10;
    eventTint.hidden = false;
    announceEvent('❄ 찬바람이 불어와요! 10초 안에 모닥불로 피하세요!', 'danger', 10);
    showFarmMessage('찬바람이 불어와요! 10초 안에 모닥불로 피하세요');
    farmMessageTime = 10;
  } else {
    if (!monsterWave) spawnMonsterWave();
    nextWorldEvent = 60 + Math.random() * 30;
  }
}
const fragmentGeometry = new THREE.DodecahedronGeometry(0.18, 0);
const raycaster = new THREE.Raycaster();
let yaw = 0;
let pitch = 0.22;
let verticalSpeed = 0;
let grounded = true;
let lastShot = 0;
let playing = false;
const clock = new THREE.Clock();
const direction = new THREE.Vector3();
const cameraTarget = new THREE.Vector3();

function cast() {
  const now = performance.now();
  if (now - lastShot < Math.max(120, 280 - (toolLevels.wand - 1) * 70)) return;
  lastShot = now;
  const sphere = new THREE.Mesh(shotGeometry, shotMaterial);
  player.rotation.y = yaw + Math.PI;
  player.updateMatrixWorld(true);
  staffMuzzle.getWorldPosition(sphere.position);
  camera.getWorldDirection(direction);
  raycaster.set(camera.position, direction);
  const hit = raycaster.intersectObjects([...targets.map(target => target.object), ...birdsForMagic()], true)[0];
  const groundDistance = direction.y < 0 ? -camera.position.y / direction.y : Infinity;
  const aimDistance = Math.min(hit ? hit.distance : Infinity, groundDistance, 100);
  const aimPoint = camera.position.clone().addScaledVector(direction, aimDistance);
  direction.subVectors(aimPoint, sphere.position).normalize();
  const light = new THREE.PointLight(0xff9148, 8, 4);
  sphere.add(light);
  scene.add(sphere);
  shots.push({ sphere, velocity: direction.clone().multiplyScalar(15 + Math.max(0, toolLevels.wand - 1) * 3), life: 2.5 });
}

function destroyTarget(index, impact) {
  const target = targets[index];
  targets.splice(index, 1);
  scene.remove(target.object);
  if (target.kind === 'monster') {
    const monsterIndex = monsters.indexOf(target.object);
    if (monsterIndex !== -1) monsters.splice(monsterIndex, 1);
    if (target.healthBar) { target.healthBar.texture.dispose(); target.healthBar.sprite.material.dispose(); target.object.remove(target.healthBar.sprite); }
    target.object.traverse(child => { if (child.isMesh) { child.geometry.dispose(); child.material.dispose(); } });
    const drops = target.drop || { dust: 1 };
    for (const [item, count] of Object.entries(drops)) inventory[item] += count;
    gainExperience(target.experience || 10);
    updateInventory();
    showFarmMessage(`몬스터를 물리쳤어요! 경험치 +${target.experience || 10}`);
    if (!monsters.length && monsterWave) { monsterWave = false; announceEvent('✨ 몬스터를 모두 물리쳤어요!', 'gift'); }
    return;
  }
  if (target.kind === 'rock' || target.kind === 'animal') scheduleRespawn(target.id, target.kind);
  if (target.kind === 'animal') {
    const animalIndex = animals.indexOf(target.object);
    if (animalIndex !== -1) animals.splice(animalIndex, 1);
    inventory.meat += target.meatReward || 1;
    updateInventory();
    showFarmMessage('야생동물을 사냥해 고기를 얻었어요');
    saveGame();
    return;
  }
  if (target.kind !== 'rock') target.object.traverse(child => { if (child.isMesh && child.geometry !== worldWoodGeometry && !worldLeavesGeometries.includes(child.geometry)) child.geometry.dispose(); });
  for (let i = 0; i < 12; i++) {
    const color = i % 3 === 0 ? shotMaterial : target.kind === 'tree' ? leavesMaterials[i % leavesMaterials.length] : rockMaterial;
    const piece = new THREE.Mesh(fragmentGeometry, color);
    piece.position.copy(impact);
    piece.scale.setScalar(0.5 + Math.random());
    scene.add(piece);
    fragments.push({ piece, velocity: new THREE.Vector3((Math.random() - 0.5) * 5, 2 + Math.random() * 4, (Math.random() - 0.5) * 5), life: 0.7 + Math.random() * 0.6 });
  }
  saveGame();
}

function findHit(start, end) {
  const line = new THREE.Vector2(end.x - start.x, end.z - start.z);
  const lengthSquared = line.lengthSq();
  let nearest = -1;
  let nearestTime = Infinity;
  for (let i = 0; i < targets.length; i++) {
    const target = targets[i];
    const offset = new THREE.Vector2(target.center.x - start.x, target.center.z - start.z);
    const t = lengthSquared ? THREE.MathUtils.clamp(offset.dot(line) / lengthSquared, 0, 1) : 0;
    const x = start.x + line.x * t - target.center.x;
    const z = start.z + line.y * t - target.center.z;
    const y = THREE.MathUtils.lerp(start.y, end.y, t);
    if (x * x + z * z <= (target.radius + 0.18) ** 2 && y >= target.minY - 0.18 && y <= target.maxY + 0.18 && t < nearestTime) {
      nearest = i;
      nearestTime = t;
    }
  }
  return nearest;
}
function findBirdHit(start, end) {
  const segment = end.clone().sub(start);
  const lengthSquared = segment.lengthSq();
  let closest = null;
  let nearestTime = Infinity;
  for (const bird of birdsForMagic()) {
    const t = lengthSquared ? THREE.MathUtils.clamp(bird.position.clone().sub(start).dot(segment) / lengthSquared, 0, 1) : 0;
    const point = start.clone().addScaledVector(segment, t);
    if (point.distanceToSquared(bird.position) <= 0.6 ** 2 && t < nearestTime) { closest = bird; nearestTime = t; }
  }
  return closest;
}

function editBlock(place) {
  if (!place) { useSelectedTool(); return; }
  camera.updateMatrixWorld();
  scene.updateMatrixWorld();
  camera.getWorldDirection(direction);
  raycaster.set(camera.position, direction);
  const hit = raycaster.intersectObjects([...blocks.values(), groundMesh], false).find(candidate => candidate.point.distanceTo(player.position.clone().add(new THREE.Vector3(0, 1, 0))) <= 7);
  if (!hit) return;
  if (hit.object.userData.ground) {
    const cell = hit.object.userData.cells[hit.instanceId];
    if (!place && cell && removeGround(cell.x, cell.z)) { inventory.grass++; updateInventory(); saveGame(); }
    if (place && cell) {
      const normal = hit.face.normal;
      const x = cell.x + (Math.abs(normal.y) < 0.5 ? Math.round(normal.x) : 0);
      const z = cell.z + (Math.abs(normal.y) < 0.5 ? Math.round(normal.z) : 0);
      const y = Math.abs(normal.y) < 0.5 ? -1 : 0;
      if (y < -1 || y > 15 || Math.abs(x) > 63 || Math.abs(z) > 63 || (Math.abs(player.position.x - x) < 0.85 && Math.abs(player.position.z - z) < 0.85 && player.position.y < y + 1 && player.position.y + 2 > y)) return;
      if (inventory.grass === 0) { showFarmMessage('놓을 흙 블록이 없어요. 먼저 흙 블록을 부숴 주세요'); return; }
      if (addBlock(x, y, z)) { inventory.grass--; updateInventory(); saveGame(); }
    }
    return;
  }
  const cell = hit.object.userData.cell;
  if (!place) {
    blocks.delete(blockKey(cell.x, cell.y, cell.z));
    scene.remove(hit.object);
    inventory[hit.object.userData.type]++;
    updateInventory();
    saveGame();
    return;
  }
  const normal = hit.face.normal;
  const x = cell.x + Math.round(normal.x);
  const y = cell.y + Math.round(normal.y);
  const z = cell.z + Math.round(normal.z);
  if (y < -1 || y > 15 || Math.abs(x) > 63 || Math.abs(z) > 63) return;
  if (Math.abs(player.position.x - x) < 0.85 && Math.abs(player.position.z - z) < 0.85 && player.position.y < y + 1 && player.position.y + 2 > y) return;
  if (inventory.grass === 0) { showFarmMessage('놓을 흙 블록이 없어요. 먼저 흙 블록을 부숴 주세요'); return; }
  if (addBlock(x, y, z)) { inventory.grass--; updateInventory(); saveGame(); }
}

const tools = {
  pickaxe: { name: '곡괭이', kinds: ['rock'], blocks: ['stone', 'iron'], reward: 'stone' },
  axe: { name: '도끼', kinds: ['tree'], blocks: ['wood', 'leaves'], reward: 'wood' },
  hoe: { name: '괭이', kinds: [], blocks: [] },
  shovel: { name: '삽', kinds: [], blocks: ['grass'] },
  bucket: { name: '양동이', kinds: [], blocks: [] },
  basket: { name: '채집 바구니' }
};
let handTarget = '';
let handHits = 0;
function handProgress(target) {
  if (handTarget !== target) { handTarget = target; handHits = 0; }
  handHits++;
  if (handHits < 3) { showFarmMessage(`맨손 채집 ${handHits} / 3회`); return false; }
  handTarget = ''; handHits = 0;
  return true;
}
function useSelectedTool() {
  if (selectedTool === 'rod') { fishAtWater(); return; }
  if (selectedTool === 'bucket') { useWater(); return; }
  if (selectedTool === 'hands') {
    camera.updateMatrixWorld();
    scene.updateMatrixWorld();
    camera.getWorldDirection(direction);
    raycaster.set(camera.position, direction);
    const hit = raycaster.intersectObjects([...blocks.values(), groundMesh, ...targets.map(target => target.object)], true).find(candidate => candidate.point.distanceTo(player.position.clone().add(new THREE.Vector3(0, 1, 0))) <= 7);
    if (!hit) { showFarmMessage('나무나 돌, 땅을 가까이서 바라보고 클릭해 주세요'); return; }
    if (hit.object === groundMesh) {
      const cell = groundMesh.userData.cells[hit.instanceId];
      if (cell && terrainKind(cell.x, cell.z) === 'water') { showFarmMessage('물가에서는 R로 물을 길을 수 있어요'); return; }
      if (cell && handProgress(`ground:${cell.x},${cell.z}`) && removeGround(cell.x, cell.z)) { const item = terrainKind(cell.x, cell.z) === 'stone' ? 'stone' : 'grass'; inventory[item]++; updateInventory(); showFarmMessage(`${item === 'stone' ? '돌' : '흙'}을 얻었어요`); saveGame(); }
      return;
    }
    let root = hit.object;
    while (root.parent && root.parent !== scene) root = root.parent;
    if (root.userData.cell && ['wood', 'stone', 'leaves'].includes(root.userData.type)) {
      const cell = root.userData.cell;
      if (!handProgress(`block:${cell.x},${cell.y},${cell.z}`)) return;
      blocks.delete(blockKey(cell.x, cell.y, cell.z));
      scene.remove(root);
      inventory[root.userData.type]++;
    } else {
      const monsterIndex = targets.findIndex(target => target.object === root && target.kind === 'monster');
      if (monsterIndex >= 0) { hitMonster(monsterIndex, hit.point, 1); return; }
      const index = targets.findIndex(target => target.object === root && ['tree', 'rock'].includes(target.kind));
      if (index < 0) { showFarmMessage('맨손으로 나무와 돌을 모을 수 있어요'); return; }
      if (!handProgress(`target:${targets[index].id}`)) return;
      const reward = targets[index].kind === 'tree' ? 'wood' : 'stone';
      destroyTarget(index, hit.point);
      inventory[reward]++;
    }
    updateInventory();
    showFarmMessage('재료를 얻었어요. I를 눌러 도구를 만들어 보세요');
    saveGame();
    return;
  }
  if (selectedTool === 'wand') { cast(); return; }
  if (selectedTool === 'basket') { gatherBerry(); return; }
  camera.updateMatrixWorld();
  scene.updateMatrixWorld();
  camera.getWorldDirection(direction);
  raycaster.set(camera.position, direction);
  if (selectedTool === 'hoe') {
    const hitPlot = raycaster.intersectObjects(farmPlots.filter(plot => plot.active).map(plot => plot.soil), false).find(hit => hit.point.distanceTo(player.position.clone().add(new THREE.Vector3(0, 1, 0))) <= 7);
    if (hitPlot) {
      const plot = farmPlots.find(item => item.soil === hitPlot.object);
      if (plot.plant) { showFarmMessage('작물이 있는 밭은 수확한 뒤 흙으로 바꿔 주세요'); return; }
      plot.active = false; plot.watered = false; plot.soil.visible = false; plot.soil.material = soilMaterial;
      showFarmMessage('밭을 다시 흙으로 바꿨어요'); saveGame(); return;
    }
  }
  const objects = [...targets.map(target => target.object), ...blocks.values(), groundMesh, ...mountainMeshes, ...[campModel, potModel, benchModel, ...scarecrows.map(item => item.model)].filter(Boolean)];
  const hit = raycaster.intersectObjects(objects, true).find(candidate => candidate.point.distanceTo(player.position.clone().add(new THREE.Vector3(0, 1, 0))) <= 7);
  if (!hit) { showFarmMessage(`${tools[selectedTool].name}을 쓸 곳을 가까이서 바라봐 주세요`); return; }
  if (hit.object.userData.mountain) {
    const cell = hit.object.userData.cells[hit.instanceId];
    if (!cell || (cell.type === 'grass' ? selectedTool !== 'shovel' : selectedTool !== 'pickaxe')) { showFarmMessage('흙은 삽으로, 돌과 철은 곡괭이로 캐세요'); return; }
    removedMountainBlocks.add(blockKey(cell.x, cell.y, cell.z));
    inventory[cell.type] += 1 + Math.max(1, toolLevels[selectedTool]);
    buildMountains(); updateInventory(); showFarmMessage(`${inventoryNames[cell.type]}을 얻었어요`); saveGame(); return;
  }
  if (hit.object === groundMesh) {
    const groundCell = groundMesh.userData.cells[hit.instanceId];
    if (groundCell && terrainKind(groundCell.x, groundCell.z) === 'water') { showFarmMessage('물가에서는 R로 물을 길을 수 있어요'); return; }
    if (groundCell && terrainKind(groundCell.x, groundCell.z) === 'stone' && selectedTool === 'pickaxe') {
      if (removeGround(groundCell.x, groundCell.z)) { inventory.stone += 1 + Math.max(1, toolLevels.pickaxe); updateInventory(); showFarmMessage('돌 지대에서 돌을 얻었어요'); saveGame(); }
      return;
    }
    if (groundCell && terrainKind(groundCell.x, groundCell.z) === 'stone') { showFarmMessage('돌 지대는 곡괭이로 캘 수 있어요'); return; }
    if (selectedTool === 'hoe') {
      const cell = groundMesh.userData.cells[hit.instanceId];
      if (cell && hit.face.normal.y >= 0.5) {
        if (blocks.has(blockKey(cell.x, 0, cell.z)) || (camp && camp.x === cell.x && camp.z === cell.z) || farmPlots.some(plot => plot.active && Math.abs(plot.soil.position.x - cell.x) < 1 && Math.abs(plot.soil.position.z - cell.z) < 1)) { showFarmMessage('여기에는 밭을 만들 수 없어요'); return; }
        const inactive = farmPlots.find(plot => !plot.active && Math.hypot(plot.soil.position.x - cell.x, plot.soil.position.z - cell.z) < 0.5);
        if (inactive) { inactive.active = true; inactive.soil.visible = true; }
        else if (farmPlots.length < 1000) addFarmPlot(cell.x, cell.z, true);
        else { showFarmMessage('밭을 더 만들 수 없어요'); return; }
        showFarmMessage('괭이로 밭을 만들었어요! F로 씨앗을 심으세요'); saveGame(); return;
      }
    }
    if (selectedTool !== 'shovel') { showFarmMessage('삽으로 땅을 파거나 괭이로 밭을 만들어 보세요'); return; }
    const cell = groundMesh.userData.cells[hit.instanceId];
    if (cell && removeGround(cell.x, cell.z)) { inventory.grass += 1 + Math.max(1, toolLevels.shovel); updateInventory(); showFarmMessage('삽으로 흙을 얻었어요'); saveGame(); }
    return;
  }
  let root = hit.object;
  while (root.parent && root.parent !== scene) root = root.parent;
  if ([campModel, potModel, benchModel, ...scarecrows.map(item => item.model)].includes(root)) { collectStation(selectedTool, root); return; }
  if (root.userData.cell) {
    if (!tools[selectedTool].blocks.includes(root.userData.type)) { showFarmMessage(`${tools[selectedTool].name}은 ${selectedTool === 'pickaxe' ? '돌' : selectedTool === 'shovel' ? '흙' : '알맞은 블록'}만 다룰 수 있어요`); return; }
    const cell = root.userData.cell;
    blocks.delete(blockKey(cell.x, cell.y, cell.z));
    scene.remove(root);
    inventory[root.userData.type] += 1 + Math.max(1, toolLevels[selectedTool]);
    saveGame();
  } else {
    const targetIndex = targets.findIndex(target => target.object === root);
    if (targetIndex < 0 || !tools[selectedTool].kinds.includes(targets[targetIndex].kind)) { showFarmMessage(`${tools[selectedTool].name}에 맞는 대상이 아니에요`); return; }
    destroyTarget(targetIndex, hit.point);
    inventory[tools[selectedTool].reward] += 1 + Math.max(1, toolLevels[selectedTool]);
  }
  updateInventory();
  showFarmMessage(`${tools[selectedTool].name}으로 재료를 얻었어요`);
  saveGame();
}

function closeInventory() {
  if (heldStack) {
    const empty = inventoryStacks.findIndex(slot => !slot);
    if (empty >= 0) inventoryStacks[empty] = heldStack;
    else inventoryStacks.push(heldStack);
    heldStack = null;
    updateInventory(); saveGame();
  }
  inventoryPanel.hidden = true;
  inventoryToggle.setAttribute('aria-expanded', 'false');
  inventoryToggle.textContent = '열기';
}
function openInventory() {
  if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
  if (playing) pause();
  closeMerchant();
  managementPanel.hidden = true;
  inventoryPanel.hidden = false;
  inventoryToggle.setAttribute('aria-expanded', 'true');
  inventoryToggle.textContent = '닫기';
}
function closeManagement() { managementPanel.hidden = true; }
function openManagement() {
  if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
  if (playing) pause();
  closeInventory(); closeMerchant();
  managementPanel.hidden = false;
}
document.querySelector('#management-close').addEventListener('click', closeManagement);
inventoryToggle.addEventListener('click', () => { if (inventoryPanel.hidden) openInventory(); else closeInventory(); });
document.querySelector('#inventory-close').addEventListener('click', closeInventory);
for (const button of document.querySelectorAll('[data-tool]')) {
  button.addEventListener('click', () => {
    const chosen = button.dataset.tool;
    if (chosen !== 'hands' && !ownedTools[chosen]) return;
    assigningQuickItem = chosen;
    managementPanel.hidden = true;
    inventoryPanel.hidden = false;
    inventoryToggle.setAttribute('aria-expanded', 'true');
    inventoryToggle.textContent = '닫기';
    document.querySelector('#quick-assign-status').textContent = `${quickItemNames[chosen]}: 넣을 빠른 칸을 선택하세요.`;
    updateInventorySelection();
  });
}

function pause() {
  playing = false;
  keys.clear();
  overlay.hidden = false;
  startButton.firstChild.textContent = '마법 연습 계속하기 ';
  saveGame();
}
startButton.addEventListener('click', () => {
  if (!settingsPanel.hidden) closeSettings();
  closeInventory();
  closeManagement();
  closeMerchant();
  playing = true;
  overlay.hidden = true;
  errorText.textContent = '';
  if (renderer.domElement.requestPointerLock) {
    const request = renderer.domElement.requestPointerLock();
    if (request && typeof request.catch === 'function') request.catch(() => {});
  }
});
document.addEventListener('pointerlockchange', () => {
  if (playing && document.pointerLockElement !== renderer.domElement) pause();
});
let lastMouse = null;
document.addEventListener('mousemove', event => {
  if (!playing) return;
  const locked = document.pointerLockElement === renderer.domElement;
  const dx = locked ? event.movementX : lastMouse ? event.clientX - lastMouse.x : 0;
  const dy = locked ? event.movementY : lastMouse ? event.clientY - lastMouse.y : 0;
  lastMouse = { x: event.clientX, y: event.clientY };
  yaw -= dx * 0.0025;
  pitch = THREE.MathUtils.clamp(pitch + dy * 0.002, -0.55, 0.65);
});
document.addEventListener('mousedown', event => {
  if (!playing || (document.pointerLockElement !== renderer.domElement && event.target !== renderer.domElement)) return;
  if (event.button === 0) {
    if (event.shiftKey) editBlock(false);
    else if (!useQuickItem()) useSelectedTool();
  } else if (event.button === 2) {
    editBlock(true);
  }
});
renderer.domElement.addEventListener('contextmenu', event => event.preventDefault());
document.addEventListener('keydown', event => {
  if (!settingsPanel.hidden) {
    if (event.code === 'Escape') { event.preventDefault(); closeSettings(); }
    return;
  }
  if (event.code === 'KeyE' && !event.repeat && playing && openWitch()) return;
  if (event.code === 'KeyT' && !event.repeat && !guidePanel.hidden) { hideGuide(true); return; }
  if (event.code === 'KeyT' && !event.repeat && !managementPanel.hidden) { closeManagement(); return; }
  if (event.code === 'KeyT' && !event.repeat && (playing || !inventoryPanel.hidden)) { event.preventDefault(); openManagement(); return; }
  if (event.code === 'KeyI' && !event.repeat && !inventoryPanel.hidden) { closeInventory(); return; }
  if (fishing) {
    if (event.code === 'Space') { event.preventDefault(); fishing.holding = true; }
    if (event.code === 'Escape') { event.preventDefault(); finishFishing(false, true); }
    return;
  }
  if (event.code === 'KeyM' && !event.repeat && (playing || !mapPanel.hidden)) { event.preventDefault(); toggleMap(); return; }
  if (event.code === 'Escape' && !mapPanel.hidden) { mapPanel.hidden = true; return; }
  if (event.code === 'Escape' && !guidePanel.hidden) { event.preventDefault(); hideGuide(true); return; }
  if (event.code === 'Escape' && !managementPanel.hidden) { closeManagement(); return; }
  if (event.code === 'Escape' && !merchantPanel.hidden) { closeMerchant(); return; }
  if (event.code === 'KeyI' && !event.repeat && overlay.hidden) { openInventory(); return; }
  if (event.code === 'KeyI' && !event.repeat && !inventoryPanel.hidden) { closeInventory(); return; }
  if (!playing) return;
  if (event.code === 'KeyE' && !event.repeat) { if (!openNearbyChest()) openMerchant(); return; }
  if (event.code === 'Escape') {
    if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
    pause();
    return;
  }
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'].includes(event.code)) event.preventDefault();
  keys.add(event.code);
  if (event.code === 'Space' && !event.repeat && grounded) { verticalSpeed = 7; grounded = false; }
  if (['KeyF', 'KeyG'].includes(event.code) && !event.repeat) interactNearby();
  if (event.code === 'KeyR' && !event.repeat) useWater();
  if (event.code === 'KeyC' && !event.repeat) { selectCrop((selectedCrop + 1) % crops.length); saveGame(); }
  if (!event.repeat && /^Digit[1-9]$/.test(event.code)) { event.preventDefault(); selectQuickSlot(Number(event.code.slice(-1)) - 1); }
});
document.addEventListener('keyup', event => { if (fishing && event.code === 'Space') { event.preventDefault(); fishing.holding = false; } keys.delete(event.code); });
window.addEventListener('blur', () => { if (fishing) fishing.holding = false; if (playing) pause(); });
window.addEventListener('pagehide', saveGame);
function fitScreen() {
  const box = renderer.domElement.parentElement;
  const width = Math.max(1, box.clientWidth || innerWidth);
  const height = Math.max(1, box.clientHeight || innerHeight);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(width, height, false);
}
window.addEventListener('resize', fitScreen);
if (window.ResizeObserver) new ResizeObserver(fitScreen).observe(renderer.domElement.parentElement);
fitScreen();

saveEnabled = loadGame();
updateDayDisplay();
Object.assign(previousInventory, inventory);
quickTrackingReady = true;
if (!guideAcknowledged) showGuide();
let saveElapsed = 0;
let mapElapsed = 0;
document.querySelector('#map-close').addEventListener('click', () => { mapPanel.hidden = true; });
function animate() {
  const delta = Math.min(clock.getDelta(), 0.05);
  if (playing) {
    updatePoison(delta);
    updateNightCold(delta);
    updateCampHealing(delta);
    for (let i = droppedItems.length - 1; i >= 0; i--) {
      const item = droppedItems[i];
      item.remaining -= delta;
      item.object.rotation.y += delta * 2;
      if (item.remaining <= 0) { scene.remove(item.object); item.object.material.map.dispose(); item.object.material.dispose(); droppedItems.splice(i, 1); }
    }
    updateRespawns(delta);
    updateWanderers(delta);
    updateWitch(delta);
    updateBirds(delta);
    updateMonsters(delta);
    updateExplorationMonsters(delta);
    updateWorldEvents(delta);
    saveElapsed += delta;
    if (farmMessageTime > 0) {
      farmMessageTime -= delta;
      if (farmMessageTime <= 0) farmStatus.textContent = `밭에 가까이 가서 F · 수확 ${harvestCount}개`;
    }
    updateDayCycle(delta);
    const forward = Number(keys.has('KeyW')) - Number(keys.has('KeyS'));
    const sideways = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
    if (forward || sideways) {
      const angle = Math.atan2(sideways, forward);
      const moveYaw = yaw - angle;
      const moveX = -Math.sin(moveYaw) * 5 * delta;
      const moveZ = -Math.cos(moveYaw) * 5 * delta;
      const nextX = THREE.MathUtils.clamp(player.position.x + moveX, -63, 62);
      const nextZ = THREE.MathUtils.clamp(player.position.z + moveZ, -63, 62);
      if (canPlayerMove(nextX, player.position.z)) player.position.x = nextX;
      if (canPlayerMove(player.position.x, nextZ)) player.position.z = nextZ;
      player.rotation.y = moveYaw + Math.PI;
    }
    const previousY = player.position.y;
    verticalSpeed -= 18 * delta;
    player.position.y += verticalSpeed * delta;
    grounded = false;
    if (verticalSpeed <= 0) {
      const gx = Math.round(player.position.x), gz = Math.round(player.position.z);
      let floor = groundExists(gx, gz) ? (terrainKind(gx, gz) === 'water' ? -1 : 0) : -1;
      for (const block of blocks.values()) {
        const top = block.position.y + 0.5;
        if (Math.abs(player.position.x - block.position.x) < 0.8 && Math.abs(player.position.z - block.position.z) < 0.8 && top <= previousY + 0.01 && top >= player.position.y) floor = Math.max(floor, top);
      }
      for (let y = 0; y < 4; y++) {
        const top = y + 1;
        if (mountainSolid(gx, y, gz) && top <= previousY + 0.01 && top >= player.position.y) floor = Math.max(floor, top);
      }
      if (player.position.y <= floor) { player.position.y = floor; verticalSpeed = 0; grounded = true; }
    }
    damageCooldown = Math.max(0, damageCooldown - delta);
    for (const animal of animals) {
      if (Math.hypot(player.position.x - animal.position.x, player.position.z - animal.position.z) < 1 && player.position.y < 1.3) damagePlayer(20);
    }
    for (let i = shots.length - 1; i >= 0; i--) {
      const shot = shots[i];
      const previous = shot.sphere.position.clone();
      shot.sphere.position.addScaledVector(shot.velocity, delta);
      shot.life -= delta;
      const hit = findHit(previous, shot.sphere.position);
      const birdHit = findBirdHit(previous, shot.sphere.position);
      if (birdHit) hitBird(birdHit);
      if (hit !== -1) {
        if (targets[hit].kind === 'monster') hitMonster(hit, shot.sphere.position, Math.max(1, toolLevels.wand));
        else destroyTarget(hit, shot.sphere.position);
      }
      if (hit !== -1 || birdHit || shot.life <= 0 || shot.sphere.position.y < -1) { scene.remove(shot.sphere); shots.splice(i, 1); }
    }
    for (let i = fragments.length - 1; i >= 0; i--) {
      const fragment = fragments[i];
      fragment.velocity.y -= 12 * delta;
      fragment.piece.position.addScaledVector(fragment.velocity, delta);
      fragment.piece.rotation.x += delta * 5;
      fragment.piece.rotation.z += delta * 4;
      fragment.life -= delta;
      fragment.piece.scale.multiplyScalar(Math.max(0, 1 - delta));
      if (fragment.life <= 0 || fragment.piece.position.y < 0) { scene.remove(fragment.piece); fragments.splice(i, 1); }
    }
  }
  cameraTarget.set(player.position.x, player.position.y + 1.4, player.position.z);
  mapElapsed += delta;
  if (mapElapsed >= 0.5) { mapElapsed = 0; drawMap(miniMapCanvas); }
  const terrainNames = { meadow: '🌿 초원 · 흙', forest: '🌲 숲 · 흙', sand: '🏜️ 모래 지대 · 흙', stone: '🪨 돌 지대 · 돌', autumn: '🍂 가을 들판 · 흙', water: '💧 물가 · 양동이로 물 길기', ironMountain: '⛓️ 철이 있는 돌산', soilMountain: '🟫 흙산' };
  document.querySelector('#terrain-display').textContent = terrainNames[terrainKind(player.position.x, player.position.z)];
  const distance = 5.6;
  camera.position.set(cameraTarget.x + Math.sin(yaw) * Math.cos(pitch) * distance, cameraTarget.y + Math.sin(pitch) * distance + 0.8, cameraTarget.z + Math.cos(yaw) * Math.cos(pitch) * distance);
  camera.lookAt(cameraTarget);
  if (playing && saveElapsed >= 2) { saveElapsed = 0; saveGame(); }
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();