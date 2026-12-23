import {
  DEVICE_CATEGORIES,
  DEVICE_PRESETS,
  clampViewportSize,
  getDeviceById,
  getDevicesByCategory,
  normalizeUrl,
  resolveViewport,
  type DeviceCategory,
  type DevicePreset,
  type PreviewState,
} from '../devices';

interface VsCodeApi {
  postMessage(message: unknown): void;
  getState(): PreviewState | undefined;
  setState(state: PreviewState): void;
}

declare function acquireVsCodeApi(): VsCodeApi;

type HostMessage =
  | { type: 'init'; presets: DevicePreset[]; state: PreviewState }
  | { type: 'setUrl'; url: string }
  | { type: 'reload' };

const vscode = acquireVsCodeApi();

const urlForm = document.getElementById('urlForm') as HTMLFormElement;
const urlInput = document.getElementById('urlInput') as HTMLInputElement;
const categorySelect = document.getElementById('categorySelect') as HTMLSelectElement;
const deviceSelect = document.getElementById('deviceSelect') as HTMLSelectElement;
const customDims = document.getElementById('customDims') as HTMLDivElement;
const customWidthInput = document.getElementById('customWidth') as HTMLInputElement;
const customHeightInput = document.getElementById('customHeight') as HTMLInputElement;
const rotateBtn = document.getElementById('rotateBtn') as HTMLButtonElement;
const zoomSelect = document.getElementById('zoomSelect') as HTMLSelectElement;
const reloadBtn = document.getElementById('reloadBtn') as HTMLButtonElement;
const stage = document.getElementById('stage') as HTMLElement;
const scaleWrapper = document.getElementById('scaleWrapper') as HTMLDivElement;
const deviceFrame = document.getElementById('deviceFrame') as HTMLDivElement;
const deviceScreen = document.getElementById('deviceScreen') as HTMLDivElement;
const previewFrame = document.getElementById('previewFrame') as HTMLIFrameElement;
const deviceLabel = document.getElementById('deviceLabel') as HTMLSpanElement;
const viewportBadge = document.getElementById('viewportBadge') as HTMLSpanElement;

let presets: DevicePreset[] = DEVICE_PRESETS;
let activeCategory: DeviceCategory = 'iphone';
let state: PreviewState = {
  url: 'http://localhost:3000',
  deviceId: 'iphone-16-pro',
  orientation: 'portrait',
  zoom: 'fit',
  customWidth: 390,
  customHeight: 844,
};

function populateCategorySelect(): void {
  categorySelect.innerHTML = '';
  for (const cat of DEVICE_CATEGORIES) {
    const count = getDevicesByCategory(cat.id, presets).length;
    if (count === 0) {
      continue;
    }
    const option = document.createElement('option');
    option.value = cat.id;
    option.textContent = cat.id === 'custom' ? cat.label : `${cat.label} (${count})`;
    categorySelect.appendChild(option);
  }
}

function populateDeviceSelect(category: DeviceCategory): void {
  deviceSelect.innerHTML = '';
  const list = getDevicesByCategory(category, presets);
  for (const preset of list) {
    const option = document.createElement('option');
    option.value = preset.id;
    option.textContent =
      preset.id === 'custom'
        ? 'Custom (W × H)'
        : `${preset.name} (${preset.width}×${preset.height})`;
    deviceSelect.appendChild(option);
  }
}

function getCurrentPreset(): DevicePreset {
  return presets.find((p) => p.id === state.deviceId) ?? getDeviceById(state.deviceId);
}

function saveState(): void {
  vscode.setState(state);
  vscode.postMessage({ type: 'saveState', state });
}

function computeScale(frameWidth: number, frameHeight: number): number {
  if (state.zoom !== 'fit') {
    const parsed = Number.parseFloat(state.zoom);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
  }

  const padding = 48;
  const availW = Math.max(100, stage.clientWidth - padding);
  const availH = Math.max(100, stage.clientHeight - padding);
  const fitScale = Math.min(availW / frameWidth, availH / frameHeight, 1);
  return Math.max(0.2, Math.round(fitScale * 100) / 100);
}

function applyLayout(): void {
  const preset = getCurrentPreset();
  if (preset.category !== activeCategory) {
    activeCategory = preset.category;
    populateDeviceSelect(activeCategory);
  }

  const { width, height } = resolveViewport(
    preset,
    state.orientation,
    state.customWidth,
    state.customHeight
  );

  categorySelect.value = activeCategory;
  deviceSelect.value = preset.id;
  zoomSelect.value = state.zoom;
  deviceSelect.classList.toggle('hidden', preset.category === 'custom');
  customDims.classList.toggle('hidden', preset.id !== 'custom');
  customWidthInput.value = String(state.customWidth);
  customHeightInput.value = String(state.customHeight);

  deviceFrame.dataset.style = preset.frameStyle;
  deviceFrame.dataset.orientation = state.orientation;
  deviceScreen.style.width = `${width}px`;
  deviceScreen.style.height = `${height}px`;

  // Measure outer frame after applying style/dimensions so Fit accounts for bezels.
  const rectWidth = deviceFrame.offsetWidth || width + 28;
  const rectHeight = deviceFrame.offsetHeight || height + 28;
  const scale = computeScale(rectWidth, rectHeight);

  deviceFrame.style.transform = `scale(${scale})`;
  scaleWrapper.style.width = `${Math.ceil(rectWidth * scale)}px`;
  scaleWrapper.style.height = `${Math.ceil(rectHeight * scale)}px`;

  const catLabel =
    DEVICE_CATEGORIES.find((c) => c.id === preset.category)?.label ?? preset.category;
  const orientLabel = state.orientation === 'landscape' ? 'Landscape' : 'Portrait';
  deviceLabel.textContent = `${catLabel} · ${preset.name} · ${orientLabel}`;
  viewportBadge.textContent = `${width} × ${height} · ${Math.round(scale * 100)}%`;
}

function loadUrl(rawUrl: string): void {
  const normalized = normalizeUrl(rawUrl);
  state = { ...state, url: normalized };
  urlInput.value = normalized;
  previewFrame.src = normalized;
  saveState();
}

function reloadPreview(): void {
  const target = state.url || normalizeUrl(urlInput.value);
  if (!target) {
    return;
  }
  try {
    const parsed = new URL(target);
    parsed.searchParams.set('__mp_r', String(Date.now()));
    previewFrame.src = parsed.toString();
  } catch {
    previewFrame.src = target;
  }
}

urlForm.addEventListener('submit', (event) => {
  event.preventDefault();
  loadUrl(urlInput.value);
});

categorySelect.addEventListener('change', () => {
  const nextCategory = categorySelect.value as DeviceCategory;
  activeCategory = nextCategory;
  const list = getDevicesByCategory(nextCategory, presets);
  populateDeviceSelect(nextCategory);
  if (list.length > 0) {
    state = { ...state, deviceId: list[0].id };
  }
  applyLayout();
  saveState();
});

deviceSelect.addEventListener('change', () => {
  state = { ...state, deviceId: deviceSelect.value };
  applyLayout();
  saveState();
});

function handleCustomDimensionChange(): void {
  const nextW = clampViewportSize(Number.parseInt(customWidthInput.value, 10), state.customWidth);
  const nextH = clampViewportSize(Number.parseInt(customHeightInput.value, 10), state.customHeight);
  state = { ...state, customWidth: nextW, customHeight: nextH };
  applyLayout();
  saveState();
}

customWidthInput.addEventListener('change', handleCustomDimensionChange);
customHeightInput.addEventListener('change', handleCustomDimensionChange);

rotateBtn.addEventListener('click', () => {
  state = {
    ...state,
    orientation: state.orientation === 'portrait' ? 'landscape' : 'portrait',
  };
  applyLayout();
  saveState();
});

zoomSelect.addEventListener('change', () => {
  state = { ...state, zoom: zoomSelect.value };
  applyLayout();
  saveState();
});

reloadBtn.addEventListener('click', () => {
  reloadPreview();
});

window.addEventListener('message', (event: MessageEvent<HostMessage>) => {
  const msg = event.data;
  if (!msg) {
    return;
  }

  if (msg.type === 'init') {
    presets = msg.presets?.length ? msg.presets : DEVICE_PRESETS;
    populateCategorySelect();
    state = msg.state;
    const preset = getCurrentPreset();
    activeCategory = preset.category;
    populateDeviceSelect(activeCategory);
    urlInput.value = state.url;
    previewFrame.src = state.url;
    applyLayout();
    vscode.setState(state);
  } else if (msg.type === 'setUrl') {
    loadUrl(msg.url);
  } else if (msg.type === 'reload') {
    reloadPreview();
  }
});

const resizeObserver = new ResizeObserver(() => {
  if (state.zoom === 'fit') {
    applyLayout();
  }
});
resizeObserver.observe(stage);

populateCategorySelect();
const cached = vscode.getState();
if (cached) {
  state = cached;
  activeCategory = getCurrentPreset().category;
  urlInput.value = cached.url;
}
populateDeviceSelect(activeCategory);
applyLayout();
vscode.postMessage({ type: 'ready' });
