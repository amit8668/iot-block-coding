// Arduino source -> Blockly conversion. The importer intentionally recognizes a
// safe, useful subset and preserves every unsupported statement as Raw C++.
(function () {
  function functionParts(source, functionName) {
    const match = new RegExp(`\\bvoid\\s+${functionName}\\s*\\([^)]*\\)\\s*\\{`).exec(source);
    if (!match) return null;
    let depth = 1;
    let quote = '';
    let escaped = false;
    for (let i = match.index + match[0].length; i < source.length; i++) {
      const ch = source[i];
      if (quote) {
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === quote) quote = '';
        continue;
      }
      if (ch === '"' || ch === "'") { quote = ch; continue; }
      if (ch === '{') depth++;
      if (ch === '}' && --depth === 0) {
        return {
          start: match.index,
          end: i + 1,
          body: source.slice(match.index + match[0].length, i)
        };
      }
    }
    throw new Error(`The ${functionName}() function has an unmatched brace.`);
  }

  function splitStatements(body) {
    const result = [];
    let start = 0;
    let depth = 0;
    let quote = '';
    let escaped = false;
    let lineComment = false;
    let blockComment = false;
    for (let i = 0; i < body.length; i++) {
      const ch = body[i];
      const next = body[i + 1];
      if (lineComment) { if (ch === '\n') lineComment = false; continue; }
      if (blockComment) { if (ch === '*' && next === '/') { blockComment = false; i++; } continue; }
      if (quote) {
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === quote) quote = '';
        continue;
      }
      if (ch === '/' && next === '/') { lineComment = true; i++; continue; }
      if (ch === '/' && next === '*') { blockComment = true; i++; continue; }
      if (ch === '"' || ch === "'") { quote = ch; continue; }
      if (ch === '{') depth++;
      if (ch === '}') depth--;
      if ((ch === ';' && depth === 0) || (ch === '}' && depth === 0)) {
        const statement = body.slice(start, i + 1).trim();
        if (statement) result.push(statement);
        start = i + 1;
      }
    }
    const remainder = body.slice(start).trim();
    if (remainder) result.push(remainder);
    return result;
  }

  function decodeCppString(value) {
    try { return JSON.parse(value); } catch (_) { return value.slice(1, -1); }
  }

  function newBlock(workspace, type, fields) {
    const block = workspace.newBlock(type);
    Object.entries(fields || {}).forEach(([name, value]) => {
      const field = block.getField(name);
      if (field) field.setValue(String(value));
    });
    block.initSvg();
    block.render();
    return block;
  }

  function statementBlock(workspace, statement) {
    let m;
    if ((m = /^Serial\.begin\s*\(\s*(\d+)\s*\)\s*;$/.exec(statement)))
      return newBlock(workspace, 'serial_begin', { BAUD: m[1] });
    if ((m = /^pinMode\s*\(\s*(\d+)\s*,\s*(INPUT_PULLUP|INPUT|OUTPUT)\s*\)\s*;$/.exec(statement)))
      return newBlock(workspace, 'pin_mode', { PIN: m[1], MODE: m[2] });
    if ((m = /^digitalWrite\s*\(\s*(\d+)\s*,\s*(HIGH|LOW)\s*\)\s*;$/.exec(statement)))
      return newBlock(workspace, 'digital_write', { PIN: m[1], STATE: m[2] });
    if ((m = /^delay\s*\(\s*(\d+)\s*\)\s*;$/.exec(statement)))
      return newBlock(workspace, 'delay_ms', { MS: m[1] });
    if ((m = /^WiFi\.begin\s*\(\s*("(?:\\.|[^"\\])*")\s*,\s*("(?:\\.|[^"\\])*")\s*\)\s*;$/.exec(statement)))
      return newBlock(workspace, 'wifi_connect', { SSID: decodeCppString(m[1]), PASSWORD: decodeCppString(m[2]) });
    if (/^mqttClient\.loop\s*\(\s*\)\s*;$/.test(statement))
      return newBlock(workspace, 'mqtt_loop');
    if ((m = /^mqttClient\.subscribe\s*\(\s*("(?:\\.|[^"\\])*")\s*\)\s*;$/.exec(statement)))
      return newBlock(workspace, 'mqtt_subscribe', { TOPIC: decodeCppString(m[1]) });
    if ((m = /^Serial\.(print|println)\s*\(\s*("(?:\\.|[^"\\])*")\s*\)\s*;$/.exec(statement))) {
      const print = newBlock(workspace, 'serial_print', { NEWLINE: m[1] === 'println' ? 'TRUE' : 'FALSE' });
      const text = newBlock(workspace, 'text_string_custom', { TEXT: decodeCppString(m[2]) });
      print.getInput('TEXT').connection.connect(text.outputConnection);
      return print;
    }
    return newBlock(workspace, 'raw_code', { CODE: statement });
  }

  function connectChain(structure, inputName, blocks) {
    if (!blocks.length) return;
    structure.getInput(inputName).connection.connect(blocks[0].previousConnection);
    for (let i = 0; i < blocks.length - 1; i++) {
      blocks[i].nextConnection.connect(blocks[i + 1].previousConnection);
    }
  }

  function importArduinoCodeToWorkspace(source, workspace) {
    if (!/\bvoid\s+(setup|loop)\s*\(/.test(source)) {
      throw new Error('No Arduino setup() or loop() function was found.');
    }
    const setupParts = functionParts(source, 'setup');
    const loopParts = functionParts(source, 'loop');
    const setup = setupParts ? setupParts.body : '';
    const loop = loopParts ? loopParts.body : '';
    const ranges = [setupParts, loopParts].filter(Boolean).sort((a, b) => b.start - a.start);
    let globalCode = source;
    ranges.forEach(range => {
      globalCode = globalCode.slice(0, range.start) + globalCode.slice(range.end);
    });
    globalCode = globalCode.trim();
    Blockly.Events.disable();
    try {
      workspace.clear();
      const structure = newBlock(workspace, 'arduino_setup_loop');
      structure.setDeletable(false);
      structure.moveBy(60, 60);
      connectChain(structure, 'SETUP_CODE', splitStatements(setup).map(s => statementBlock(workspace, s)));
      connectChain(structure, 'LOOP_CODE', splitStatements(loop).map(s => statementBlock(workspace, s)));
      if (globalCode) {
        const globalBlock = newBlock(workspace, 'raw_global_code', { CODE: globalCode });
        globalBlock.moveBy(560, 60);
      }
    } finally {
      Blockly.Events.enable();
    }
    workspace.cleanUp();
  }

  window.importArduinoCodeToWorkspace = importArduinoCodeToWorkspace;
})();
