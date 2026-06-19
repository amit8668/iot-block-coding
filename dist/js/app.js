// ============================================================
// App bootstrap & wiring
// ============================================================

let workspace = null;
let deviceBackendAvailable = false;

function initWorkspace() {
  const toolboxXml = Blockly.utils.xml.textToDom(TOOLBOX_XML);

  workspace = Blockly.inject('blocklyDiv', {
    toolbox: toolboxXml,
    theme: buildWorkbenchTheme(),
    grid: {
      spacing: 22,
      length: 2,
      colour: '#262e37',
      snap: true
    },
    zoom: {
      controls: true,
      wheel: true,
      startScale: 0.95,
      maxScale: 2.2,
      minScale: 0.4,
      scaleSpeed: 1.1
    },
    move: {
      scrollbars: true,
      drag: true,
      wheel: false
    },
    trashcan: true,
    sounds: false,
    renderer: 'zelos'
  });

  // Seed with the basic structure block
  const xml = Blockly.utils.xml.textToDom(EXAMPLES.blank.xml);
  Blockly.Xml.domToWorkspace(xml, workspace);
  workspace.scrollCenter();

  workspace.addChangeListener((e) => {
    if (e.isUiEvent) return;
    regenerateCode();
  });

  regenerateCode();
}

// Custom Blockly theme matching the workbench visual identity
function buildWorkbenchTheme() {
  return Blockly.Theme.defineTheme('workbench', {
    base: Blockly.Themes.Zelos,
    componentStyles: {
      workspaceBackgroundColour: '#14181d',
      toolboxBackgroundColour: '#1b2128',
      toolboxForegroundColour: '#e8ecf1',
      flyoutBackgroundColour: '#20272f',
      flyoutForegroundColour: '#e8ecf1',
      flyoutOpacity: 0.97,
      scrollbarColour: '#44515f',
      insertionMarkerColour: '#d97757',
      insertionMarkerOpacity: 0.4,
      cursorColour: '#4fd1c5'
    },
    fontStyle: {
      family: "'Space Grotesk', sans-serif",
      weight: '600',
      size: 11
    }
  });
}

// ---------- LIVE CODE GENERATION ----------
function regenerateCode() {
  try {
    const board = document.getElementById('boardType').value;
    const code = window.assembleFullSketch(workspace, board);
    window.latestGeneratedCode = code;
    renderCodeWithHighlight(code);
    updateLibPanel();
    setStatus('Code generated successfully', false);
  } catch (err) {
    console.error(err);
    setStatus('⚠ Error generating code: ' + err.message, true);
  }
}

function renderCodeWithHighlight(code) {
  const el = document.getElementById('codeOutput');
  // Generated source must remain source text. Applying regex replacements after
  // inserting markup caused the highlighter to match its own class attributes,
  // leaking strings such as `"cm-comment">` into the visible sketch.
  const codeElement = document.createElement('code');
  codeElement.textContent = code;
  el.replaceChildren(codeElement);
}

function updateLibPanel() {
  const c = window.IOT_CTX || {};
  const panel = document.getElementById('libPanel');
  const list = document.getElementById('libList');
  const libNames = [];

  if (c.needsWifi) libNames.push('Built-in: WiFi.h (ESP32) / ESP8266WiFi.h (ESP8266) — no install needed');
  if (c.needsMqtt) libNames.push('PubSubClient by Nick O\'Leary');
  if (c.needsDht) libNames.push('DHT sensor library by Adafruit (+ Adafruit Unified Sensor)');
  if (c.needsDs18b20) {
    libNames.push('OneWire by Jim Studt / Paul Stoffregen');
    libNames.push('DallasTemperature by Miles Burton');
  }

  if (libNames.length === 0) {
    panel.style.display = 'none';
    return;
  }

  panel.style.display = 'block';
  list.innerHTML = libNames.map(l => `<li>${l}</li>`).join('');
}

// ---------- STATUS / TOAST ----------
let statusTimer = null;
function setStatus(msg, isError) {
  const el = document.getElementById('statusMsg');
  el.textContent = msg;
  el.style.color = isError ? 'var(--accent-danger)' : 'var(--text-faint)';
}

function showToast(msg, type = '') {
  let toast = document.getElementById('appToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'appToast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.className = 'toast show ' + type;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => {
    toast.className = 'toast ' + type;
  }, 2200);
}

// ---------- COMPILE / UPLOAD ----------
function setBuildBusy(busy) {
  ['btnRefreshPorts', 'btnCompile', 'btnUpload'].forEach(id => {
    document.getElementById(id).disabled = busy || !deviceBackendAvailable;
  });
}

function showBuildOutput(title, output, isError) {
  const panel = document.getElementById('buildPanel');
  document.getElementById('buildTitle').textContent = title;
  const consoleElement = document.getElementById('buildOutput');
  consoleElement.textContent = output || (isError ? 'Operation failed.' : 'Done.');
  consoleElement.style.color = isError ? '#ffb3b3' : '#cad3dd';
  panel.hidden = false;
  consoleElement.scrollTop = consoleElement.scrollHeight;
}

async function apiJson(url, options) {
  const response = await fetch(url, options);
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Compile backend is not running. Start the app with: python3 server.py');
  }
  const payload = await response.json();
  if (!response.ok || !payload.ok) {
    const details = payload.output ? `\n\n${payload.output}` : '';
    throw new Error((payload.error || `Request failed (${response.status})`) + details);
  }
  return payload;
}

async function refreshSerialPorts() {
  const select = document.getElementById('serialPort');
  const previous = select.value;
  setBuildBusy(true);
  try {
    const payload = await apiJson('/api/ports');
    select.replaceChildren(new Option('Select a connected port', ''));
    payload.ports.forEach(port => {
      const details = port.board ? ` — ${port.board}` : '';
      const permission = port.accessible === false ? ' — no permission' : '';
      select.add(new Option(`${port.label}${details}${permission}`, port.address));
    });
    if (payload.ports.some(port => port.address === previous)) select.value = previous;
    if (payload.ports.length === 1) select.value = payload.ports[0].address;
    if (!payload.ports.length) showToast('No serial boards detected', 'error');
  } catch (error) {
    select.replaceChildren(new Option('Port service unavailable', ''));
    showBuildOutput('Port detection', error.message, true);
  } finally {
    setBuildBusy(false);
  }
}

async function initializeArduinoBackend() {
  const select = document.getElementById('serialPort');
  try {
    const payload = await apiJson('/api/status');
    deviceBackendAvailable = payload.cliAvailable === true;
    if (!deviceBackendAvailable) throw new Error('Arduino CLI is unavailable on this server.');
    setBuildBusy(false);
    await refreshSerialPorts();
  } catch (_) {
    deviceBackendAvailable = false;
    select.replaceChildren(new Option('Compile/upload available in local mode', ''));
    setBuildBusy(false);
    document.querySelector('.device-panel').title =
      'The Netlify test site can generate and download sketches. Run python3 server.py locally to compile or upload.';
  }
}

async function runArduinoAction(action) {
  regenerateCode();
  const port = document.getElementById('serialPort').value;
  if (action === 'upload' && !port) {
    showToast('Select a connected COM/serial port first', 'error');
    return;
  }
  setBuildBusy(true);
  showBuildOutput(action === 'upload' ? 'Compiling and uploading…' : 'Compiling…', 'Please wait…', false);
  try {
    const payload = await apiJson(`/api/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: window.latestGeneratedCode,
        board: document.getElementById('boardType').value,
        port
      })
    });
    showBuildOutput(action === 'upload' ? 'Upload successful' : 'Compilation successful', payload.output, false);
    showToast(action === 'upload' ? 'Sketch uploaded successfully' : 'Sketch compiled successfully', 'success');
  } catch (error) {
    showBuildOutput(action === 'upload' ? 'Upload failed' : 'Compilation failed', error.message, true);
    showToast(error.message.split('\n')[0], 'error');
  } finally {
    setBuildBusy(false);
  }
}

// ---------- TOOLBAR ACTIONS ----------
function setupToolbar() {
  const importModal = document.getElementById('codeImportModal');
  const importInput = document.getElementById('codeImportInput');
  const closeImportModal = () => { importModal.hidden = true; };

  document.getElementById('boardType').addEventListener('change', (e) => {
    const label = e.target.options[e.target.selectedIndex].text;
    document.getElementById('statusBoard').textContent = label;
    regenerateCode();
  });

  document.getElementById('btnRefreshPorts').addEventListener('click', refreshSerialPorts);
  document.getElementById('btnCompile').addEventListener('click', () => runArduinoAction('compile'));
  document.getElementById('btnUpload').addEventListener('click', () => runArduinoAction('upload'));
  document.getElementById('btnCloseBuild').addEventListener('click', () => {
    document.getElementById('buildPanel').hidden = true;
  });

  document.getElementById('btnCopyCode').addEventListener('click', () => {
    const code = window.latestGeneratedCode || document.getElementById('codeOutput').innerText;
    navigator.clipboard.writeText(code).then(() => {
      showToast('Code copied to clipboard', 'success');
    }).catch(() => {
      showToast('Could not copy — select manually', 'error');
    });
  });

  document.getElementById('btnBlocksToCode').addEventListener('click', () => {
    regenerateCode();
    const code = window.latestGeneratedCode || '';
    navigator.clipboard.writeText(code).then(() => {
      document.querySelector('.code-pane').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      showToast('Blocks converted and Arduino code copied', 'success');
    }).catch(() => {
      showToast('Code generated — use the Copy button', 'error');
    });
  });

  document.getElementById('btnCodeToBlocks').addEventListener('click', () => {
    importInput.value = '';
    importModal.hidden = false;
    importInput.focus();
  });

  document.getElementById('btnCloseCodeImport').addEventListener('click', closeImportModal);
  document.getElementById('btnCancelCodeImport').addEventListener('click', closeImportModal);
  importModal.addEventListener('click', (event) => {
    if (event.target === importModal) closeImportModal();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !importModal.hidden) closeImportModal();
  });

  document.getElementById('codeImportFile').addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { importInput.value = reader.result; };
    reader.onerror = () => showToast('Could not read that code file', 'error');
    reader.readAsText(file);
    event.target.value = '';
  });

  document.getElementById('btnApplyCodeImport').addEventListener('click', () => {
    try {
      window.importArduinoCodeToWorkspace(importInput.value, workspace);
      regenerateCode();
      closeImportModal();
      showToast('Arduino code converted to blocks', 'success');
    } catch (error) {
      showToast(error.message, 'error');
    }
  });

  document.getElementById('btnDownloadIno').addEventListener('click', () => {
    const code = window.latestGeneratedCode || document.getElementById('codeOutput').innerText;
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sketch.ino';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded sketch.ino', 'success');
  });

  document.getElementById('btnSave').addEventListener('click', () => {
    const xmlDom = Blockly.Xml.workspaceToDom(workspace);
    const xmlText = Blockly.Xml.domToPrettyText(xmlDom);
    const blob = new Blob([xmlText], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'iot_practical.xml';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Workspace saved', 'success');
  });

  document.getElementById('btnLoad').addEventListener('click', () => {
    document.getElementById('fileLoadInput').click();
  });

  document.getElementById('fileLoadInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        workspace.clear();
        const xmlDom = Blockly.utils.xml.textToDom(evt.target.result);
        Blockly.Xml.domToWorkspace(xmlDom, workspace);
        regenerateCode();
        showToast('Workspace loaded', 'success');
      } catch (err) {
        showToast('Invalid file', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  document.getElementById('btnClear').addEventListener('click', () => {
    if (confirm('Clear the entire workspace? This cannot be undone.')) {
      workspace.clear();
      const xml = Blockly.utils.xml.textToDom(EXAMPLES.blank.xml);
      Blockly.Xml.domToWorkspace(xml, workspace);
      regenerateCode();
      showToast('Workspace cleared');
    }
  });

  document.getElementById('btnExamples').addEventListener('click', () => {
    showExamplesMenu();
  });
}

function showExamplesMenu() {
  // Simple dropdown built on the fly
  let existing = document.getElementById('examplesMenu');
  if (existing) { existing.remove(); return; }

  const btn = document.getElementById('btnExamples');
  const rect = btn.getBoundingClientRect();

  const menu = document.createElement('div');
  menu.id = 'examplesMenu';
  menu.style.cssText = `
    position: fixed;
    top: ${rect.bottom + 6}px;
    left: ${rect.left}px;
    background: var(--bg-raised);
    border: 1px solid var(--line);
    border-radius: 7px;
    box-shadow: 0 12px 28px rgba(0,0,0,0.45);
    z-index: 10000;
    min-width: 290px;
    overflow: hidden;
    font-family: var(--font-display);
  `;

  Object.entries(EXAMPLES).forEach(([key, ex]) => {
    const item = document.createElement('div');
    item.textContent = ex.name;
    item.style.cssText = `
      padding: 10px 14px;
      font-size: 13px;
      cursor: pointer;
      border-bottom: 1px solid var(--line-soft);
      color: var(--text-primary);
    `;
    item.addEventListener('mouseenter', () => item.style.background = '#2d3640');
    item.addEventListener('mouseleave', () => item.style.background = 'transparent');
    item.addEventListener('click', () => {
      workspace.clear();
      const xml = Blockly.utils.xml.textToDom(ex.xml);
      Blockly.Xml.domToWorkspace(xml, workspace);
      workspace.cleanUp();
      regenerateCode();
      menu.remove();
      showToast(`Loaded: ${ex.name}`, 'success');
    });
    menu.appendChild(item);
  });

  document.body.appendChild(menu);

  setTimeout(() => {
    document.addEventListener('click', function closeMenu(e) {
      if (!menu.contains(e.target) && e.target !== btn) {
        menu.remove();
        document.removeEventListener('click', closeMenu);
      }
    });
  }, 10);
}

// ---------- RESIZER ----------
function setupResizer() {
  const resizer = document.getElementById('resizer');
  const workspacePane = document.querySelector('.workspace-pane');
  const codePane = document.querySelector('.code-pane');
  const mainSplit = document.querySelector('.main-split');
  let dragging = false;

  resizer.addEventListener('mousedown', () => {
    dragging = true;
    resizer.classList.add('active');
    document.body.style.userSelect = 'none';
  });

  window.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    const totalWidth = mainSplit.getBoundingClientRect().width;
    const offsetX = e.clientX - mainSplit.getBoundingClientRect().left;
    const pct = Math.min(80, Math.max(30, (offsetX / totalWidth) * 100));
    workspacePane.style.flex = `0 0 ${pct}%`;
    codePane.style.flex = `0 0 ${100 - pct}%`;
    if (workspace) Blockly.svgResize(workspace);
  });

  window.addEventListener('mouseup', () => {
    if (dragging) {
      dragging = false;
      resizer.classList.remove('active');
      document.body.style.userSelect = '';
      if (workspace) Blockly.svgResize(workspace);
    }
  });
}

// ---------- INIT ----------
window.addEventListener('DOMContentLoaded', () => {
  initWorkspace();
  setupToolbar();
  setupResizer();
  initializeArduinoBackend();
  window.addEventListener('resize', () => {
    if (workspace) Blockly.svgResize(workspace);
  });
});
