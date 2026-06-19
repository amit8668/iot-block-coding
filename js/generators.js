// ============================================================
// Arduino C++ Code Generators
// Converts each Blockly block into real Arduino C++ code
// ============================================================

const Order = Blockly.JavaScript.ORDER_ATOMIC;
const gen = Blockly.JavaScript;

// Track what extra libraries / globals / setup-lines / loop-lines
// each generated program needs, so we can assemble a clean final sketch.
function resetCodeContext() {
  window.IOT_CTX = {
    libraries: new Set(),
    globals: new Set(),
    needsWifi: false,
    needsMqtt: false,
    needsDht: false,
    needsDs18b20: false,
    mqttBroker: 'broker.hivemq.com',
    mqttPort: 1883,
    mqttClientId: 'ESP32Client1',
    mqttTopics: new Set(),
    hasOnMessageHandler: false,
    onMessageBody: '',
    board: 'esp32',
    dhtPin: 4,
    dhtType: 'DHT22',
    ds18b20Pins: new Set(),
    declaredVariables: new Set()
  };
}
resetCodeContext();

function ctx() {
  if (!window.IOT_CTX) resetCodeContext();
  return window.IOT_CTX;
}

function cppString(value) {
  return JSON.stringify(String(value == null ? '' : value))
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function cppIdentifier(value, fallback) {
  const cleaned = String(value || '').replace(/[^A-Za-z0-9_]/g, '_');
  let name = /^[A-Za-z_]/.test(cleaned) ? cleaned : (cleaned ? `_${cleaned}` : fallback);
  const reserved = new Set(['auto', 'bool', 'break', 'byte', 'case', 'char', 'class', 'const',
    'continue', 'default', 'do', 'double', 'else', 'enum', 'false', 'float', 'for', 'if',
    'int', 'long', 'namespace', 'new', 'operator', 'private', 'protected', 'public',
    'return', 'short', 'signed', 'sizeof', 'static', 'struct', 'switch', 'template',
    'this', 'true', 'typedef', 'union', 'unsigned', 'using', 'virtual', 'void', 'volatile',
    'while']);
  if (reserved.has(name)) name = `_${name}`;
  return name;
}

function declareNumberVariable(name, value) {
  const safeName = cppIdentifier(name, 'myVar');
  if (!ctx().declaredVariables.has(safeName)) {
    ctx().declaredVariables.add(safeName);
    ctx().globals.add(`float ${safeName} = ${value == null ? 0 : value};`);
  }
  return safeName;
}

function requireWifi() {
  const c = ctx();
  c.needsWifi = true;
  c.libraries.add(c.board === 'esp8266' ? '#include <ESP8266WiFi.h>' : '#include <WiFi.h>');
}

function requireMqtt() {
  const c = ctx();
  c.needsMqtt = true;
  requireWifi();
  c.libraries.add('#include <PubSubClient.h>');
  c.globals.add('WiFiClient espClient;');
  c.globals.add('PubSubClient mqttClient(espClient);');
}

function requireDht(pin, type) {
  const c = ctx();
  c.needsDht = true;
  if (pin != null) c.dhtPin = pin;
  if (type) c.dhtType = type;
  c.libraries.add('#include <DHT.h>');
}

function requireDs18b20(pin) {
  const c = ctx();
  c.needsDs18b20 = true;
  c.ds18b20Pins.add(String(pin));
  c.libraries.add('#include <OneWire.h>');
  c.libraries.add('#include <DallasTemperature.h>');
}

// ---------- 1. STRUCTURE ----------
gen.forBlock['arduino_setup_loop'] = function (block) {
  const setupCode = gen.statementToCode(block, 'SETUP_CODE');
  const loopCode = gen.statementToCode(block, 'LOOP_CODE');
  // Stash these; final assembly happens in assembleFullSketch()
  ctx().setupBody = setupCode;
  ctx().loopBody = loopCode;
  return '';
};

// ---------- 2. WIFI ----------
gen.forBlock['wifi_connect'] = function (block) {
  const ssid = block.getFieldValue('SSID');
  const pass = block.getFieldValue('PASSWORD');
  requireWifi();
  let code = `WiFi.begin(${cppString(ssid)}, ${cppString(pass)});\n`;
  code += `Serial.print("Connecting to WiFi");\n`;
  code += `while (WiFi.status() != WL_CONNECTED) {\n  delay(500);\n  Serial.print(".");\n}\n`;
  code += `Serial.println("");\nSerial.println("WiFi connected!");\n`;
  return code;
};

gen.forBlock['wifi_status_check'] = function (block) {
  requireWifi();
  return ['(WiFi.status() == WL_CONNECTED)', Order];
};

gen.forBlock['wifi_get_ip'] = function (block) {
  requireWifi();
  return ['WiFi.localIP().toString()', Order];
};

gen.forBlock['wifi_print_status'] = function (block) {
  requireWifi();
  let code = `Serial.print("WiFi Status: ");\n`;
  code += `Serial.println(WiFi.status() == WL_CONNECTED ? "Connected" : "Disconnected");\n`;
  code += `Serial.print("IP Address: ");\nSerial.println(WiFi.localIP());\n`;
  return code;
};

// ---------- 3. MQTT ----------
gen.forBlock['mqtt_setup_broker'] = function (block) {
  const broker = block.getFieldValue('BROKER');
  const port = block.getFieldValue('PORT');
  const clientId = block.getFieldValue('CLIENT_ID');
  requireMqtt();
  ctx().mqttBroker = broker;
  ctx().mqttPort = port;
  ctx().mqttClientId = clientId;
  return '';
};

gen.forBlock['mqtt_connect'] = function (block) {
  requireMqtt();
  return 'connectMqtt();\n';
};

gen.forBlock['mqtt_publish'] = function (block) {
  const topic = block.getFieldValue('TOPIC');
  const message = gen.valueToCode(block, 'MESSAGE', Order) || '""';
  requireMqtt();
  // mqtt publish needs a const char*; if message looks numeric/expression, convert via String
  return `mqttClient.publish(${cppString(topic)}, String(${message}).c_str());\n`;
};

gen.forBlock['mqtt_subscribe'] = function (block) {
  const topic = block.getFieldValue('TOPIC');
  requireMqtt();
  ctx().mqttTopics.add(topic);
  return `mqttClient.subscribe(${cppString(topic)});\n`;
};

gen.forBlock['mqtt_on_message'] = function (block) {
  const body = gen.statementToCode(block, 'DO');
  requireMqtt();
  ctx().hasOnMessageHandler = true;
  ctx().onMessageBody = body;
  return ''; // handled specially in final assembly
};

gen.forBlock['mqtt_received_topic'] = function (block) {
  requireMqtt();
  return ['String(__mqtt_topic)', Order];
};

gen.forBlock['mqtt_received_payload'] = function (block) {
  requireMqtt();
  return ['__mqtt_payload_str', Order];
};

gen.forBlock['mqtt_loop'] = function (block) {
  requireMqtt();
  return `mqttClient.loop();\n`;
};

// ---------- 4. PIN I/O ----------
gen.forBlock['pin_mode'] = function (block) {
  const pin = block.getFieldValue('PIN');
  const mode = block.getFieldValue('MODE');
  return `pinMode(${pin}, ${mode});\n`;
};

gen.forBlock['digital_write'] = function (block) {
  const pin = block.getFieldValue('PIN');
  const state = block.getFieldValue('STATE');
  return `digitalWrite(${pin}, ${state});\n`;
};

gen.forBlock['digital_read'] = function (block) {
  const pin = block.getFieldValue('PIN');
  return [`digitalRead(${pin})`, Order];
};

gen.forBlock['analog_write'] = function (block) {
  const pin = block.getFieldValue('PIN');
  const value = gen.valueToCode(block, 'VALUE', Order) || '0';
  return `analogWrite(${pin}, ${value});\n`;
};

gen.forBlock['analog_read'] = function (block) {
  const pin = block.getFieldValue('PIN');
  return [`analogRead(${pin})`, Order];
};

// ---------- 5. SENSORS ----------
gen.forBlock['dht_setup'] = function (block) {
  const pin = block.getFieldValue('PIN');
  const type = block.getFieldValue('TYPE');
  requireDht(pin, type);
  return '';
};

gen.forBlock['dht_read_temperature'] = function (block) {
  requireDht();
  return ['dht.readTemperature()', Order];
};

gen.forBlock['dht_read_humidity'] = function (block) {
  requireDht();
  return ['dht.readHumidity()', Order];
};

gen.forBlock['ultrasonic_distance'] = function (block) {
  const trig = block.getFieldValue('TRIG');
  const echo = block.getFieldValue('ECHO');
  ctx().globals.add(
`float readUltrasonicDistance(int trigPin, int echoPin) {
  pinMode(trigPin, OUTPUT);
  pinMode(echoPin, INPUT);
  digitalWrite(trigPin, LOW);
  delayMicroseconds(2);
  digitalWrite(trigPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(trigPin, LOW);
  long duration = pulseIn(echoPin, HIGH, 30000);
  return duration * 0.0343 / 2.0;
}`);
  return [`readUltrasonicDistance(${trig}, ${echo})`, Order];
};

gen.forBlock['pir_motion'] = function (block) {
  const pin = block.getFieldValue('PIN');
  return [`(digitalRead(${pin}) == HIGH)`, Order];
};

gen.forBlock['ds18b20_temperature'] = function (block) {
  const pin = block.getFieldValue('PIN');
  requireDs18b20(pin);
  ctx().globals.add(`OneWire oneWire${pin}(${pin});`);
  ctx().globals.add(`DallasTemperature ds18b20_${pin}(&oneWire${pin});`);
  return [`(ds18b20_${pin}.requestTemperatures(), ds18b20_${pin}.getTempCByIndex(0))`, Order];
};

// ---------- 6. SERIAL ----------
gen.forBlock['serial_begin'] = function (block) {
  const baud = block.getFieldValue('BAUD');
  return `Serial.begin(${baud});\n`;
};

gen.forBlock['serial_print'] = function (block) {
  const text = gen.valueToCode(block, 'TEXT', Order) || '""';
  const newline = block.getFieldValue('NEWLINE') === 'TRUE';
  return newline ? `Serial.println(${text});\n` : `Serial.print(${text});\n`;
};

// ---------- 7. TIME ----------
gen.forBlock['delay_ms'] = function (block) {
  const ms = block.getFieldValue('MS');
  return `delay(${ms});\n`;
};

gen.forBlock['millis_now'] = function (block) {
  return ['millis()', Order];
};

// ---------- 8. VARIABLES ----------
gen.forBlock['var_declare_number'] = function (block) {
  declareNumberVariable(block.getFieldValue('NAME'), block.getFieldValue('VALUE'));
  return ''; // declaration only, goes to globals
};

gen.forBlock['var_set_number'] = function (block) {
  const name = cppIdentifier(block.getFieldValue('NAME'), 'myVar');
  if (!ctx().declaredVariables.has(name)) declareNumberVariable(name, 0);
  const value = gen.valueToCode(block, 'VALUE', Order) || '0';
  return `${name} = ${value};\n`;
};

gen.forBlock['var_get_number'] = function (block) {
  const name = cppIdentifier(block.getFieldValue('NAME'), 'myVar');
  if (!ctx().declaredVariables.has(name)) declareNumberVariable(name, 0);
  return [name, Order];
};

// ---------- 9. LOGIC ----------
gen.forBlock['controls_if_custom'] = function (block) {
  const cond = gen.valueToCode(block, 'COND', Order) || 'false';
  const doCode = gen.statementToCode(block, 'DO');
  const elseCode = gen.statementToCode(block, 'ELSE');
  let code = `if (${cond}) {\n${doCode}}`;
  if (elseCode.trim()) {
    code += ` else {\n${elseCode}}`;
  }
  return code + '\n';
};

gen.forBlock['logic_compare_custom'] = function (block) {
  const a = gen.valueToCode(block, 'A', Order) || '0';
  const b = gen.valueToCode(block, 'B', Order) || '0';
  const op = block.getFieldValue('OP');
  return [`(${a} ${op} ${b})`, Order];
};

gen.forBlock['logic_boolean_custom'] = function (block) {
  return [block.getFieldValue('BOOL'), Order];
};

gen.forBlock['logic_and_or'] = function (block) {
  const a = gen.valueToCode(block, 'A', Order) || 'false';
  const b = gen.valueToCode(block, 'B', Order) || 'false';
  const op = block.getFieldValue('OP');
  return [`(${a} ${op} ${b})`, Order];
};

// ---------- 10. MATH ----------
gen.forBlock['math_number_custom'] = function (block) {
  return [block.getFieldValue('NUM'), Order];
};

gen.forBlock['math_arithmetic'] = function (block) {
  const a = gen.valueToCode(block, 'A', Order) || '0';
  const b = gen.valueToCode(block, 'B', Order) || '0';
  const op = block.getFieldValue('OP');
  return [`(${a} ${op} ${b})`, Order];
};

gen.forBlock['math_map'] = function (block) {
  const value = gen.valueToCode(block, 'VALUE', Order) || '0';
  const fromLow = gen.valueToCode(block, 'FROM_LOW', Order) || '0';
  const fromHigh = gen.valueToCode(block, 'FROM_HIGH', Order) || '1023';
  const toLow = gen.valueToCode(block, 'TO_LOW', Order) || '0';
  const toHigh = gen.valueToCode(block, 'TO_HIGH', Order) || '255';
  return [`map(${value}, ${fromLow}, ${fromHigh}, ${toLow}, ${toHigh})`, Order];
};

// ---------- 11. TEXT ----------
gen.forBlock['text_string_custom'] = function (block) {
  const text = block.getFieldValue('TEXT');
  return [cppString(text), Order];
};

gen.forBlock['text_join_custom'] = function (block) {
  const a = gen.valueToCode(block, 'A', Order) || '""';
  const b = gen.valueToCode(block, 'B', Order) || '""';
  return [`(String(${a}) + String(${b}))`, Order];
};

// ---------- 12. LOOPS ----------
gen.forBlock['controls_repeat_custom'] = function (block) {
  const times = block.getFieldValue('TIMES');
  const doCode = gen.statementToCode(block, 'DO');
  const i = gen.nameDB_ ? gen.nameDB_.getDistinctName('i', Blockly.Names.NameType.VARIABLE) : 'i';
  return `for (int ${i} = 0; ${i} < ${times}; ${i}++) {\n${doCode}}\n`;
};

gen.forBlock['controls_while_custom'] = function (block) {
  const cond = gen.valueToCode(block, 'COND', Order) || 'false';
  const doCode = gen.statementToCode(block, 'DO');
  return `while (${cond}) {\n${doCode}}\n`;
};

// ---------- 13. RAW CODE ----------
gen.forBlock['raw_code'] = function (block) {
  const code = block.getFieldValue('CODE');
  return code + '\n';
};

gen.forBlock['raw_code_value'] = function (block) {
  const code = block.getFieldValue('CODE');
  return [code, Order];
};

gen.forBlock['raw_global_code'] = function (block) {
  const code = block.getFieldValue('CODE').trim();
  if (code) ctx().globals.add(code);
  return '';
};

// ============================================================
// FINAL SKETCH ASSEMBLY
// Pulls together libraries, globals, setup(), loop(), and the
// MQTT callback (if used) into one clean .ino-style sketch.
// ============================================================
function assembleFullSketch(workspace, board) {
  resetCodeContext();
  ctx().board = board === 'esp8266' ? 'esp8266' : 'esp32';
  gen.init(workspace);

  const topBlocks = workspace.getTopBlocks(true);
  const allBlocks = workspace.getAllBlocks ? workspace.getAllBlocks(false) : topBlocks;
  const structureBlock = topBlocks.find(b => b.type === 'arduino_setup_loop');

  // Dependency/configuration pre-pass. Code generation order must not decide whether
  // a required header or global object exists.
  allBlocks.forEach(block => {
    if (block.type.indexOf('wifi_') === 0) requireWifi();
    if (block.type.indexOf('mqtt_') === 0) requireMqtt();
    if (block.type === 'mqtt_setup_broker') {
      ctx().mqttBroker = block.getFieldValue('BROKER');
      ctx().mqttPort = block.getFieldValue('PORT');
      ctx().mqttClientId = block.getFieldValue('CLIENT_ID');
    }
    if (block.type === 'mqtt_subscribe') ctx().mqttTopics.add(block.getFieldValue('TOPIC'));
    if (block.type === 'dht_setup') requireDht(block.getFieldValue('PIN'), block.getFieldValue('TYPE'));
    if (block.type === 'dht_read_temperature' || block.type === 'dht_read_humidity') requireDht();
    if (block.type === 'ds18b20_temperature') requireDs18b20(block.getFieldValue('PIN'));
    if (block.type === 'var_declare_number') {
      declareNumberVariable(block.getFieldValue('NAME'), block.getFieldValue('VALUE'));
    }
    if (block.type === 'raw_global_code') {
      const code = block.getFieldValue('CODE').trim();
      if (code) ctx().globals.add(code);
    }
  });
  allBlocks.forEach(block => {
    if (block.type === 'var_set_number' || block.type === 'var_get_number') {
      const name = cppIdentifier(block.getFieldValue('NAME'), 'myVar');
      if (!ctx().declaredVariables.has(name)) declareNumberVariable(name, 0);
    }
  });

  // Generate event handlers first so setup can always register their callbacks.
  topBlocks.forEach(b => {
    if (b.type === 'mqtt_on_message') gen.blockToCode(b);
  });

  // Generate code for the setup/loop block (this populates ctx() as a side effect)
  if (structureBlock) {
    gen.blockToCode(structureBlock);
  }

  const c = ctx();

  if (c.needsDht) {
    c.globals.add(`const uint8_t DHT_PIN = ${c.dhtPin};`);
    c.globals.add(`DHT dht(DHT_PIN, ${c.dhtType});`);
  }
  c.ds18b20Pins.forEach(pin => {
    c.globals.add(`OneWire oneWire${pin}(${pin});`);
    c.globals.add(`DallasTemperature ds18b20_${pin}(&oneWire${pin});`);
  });

  let sketch = '';
  sketch += '// ============================================\n';
  sketch += '// Auto-generated Arduino sketch\n';
  sketch += '// Generated by IoT Block Coding Lab Tool\n';
  sketch += '// ============================================\n\n';

  // Explicitly include the Arduino core so the output is valid both as an .ino
  // sketch and when inspected/compiled as ordinary Arduino C++ source.
  sketch += '#include <Arduino.h>\n';

  // Libraries
  const libs = Array.from(c.libraries);
  if (libs.length) {
    sketch += libs.join('\n') + '\n';
  }
  sketch += '\n';

  // Globals
  const globals = Array.from(c.globals);
  if (globals.length) {
    sketch += globals.join('\n') + '\n\n';
  }

  // MQTT callback function (declared before setup so setCallback can reference it)
  if (c.hasOnMessageHandler) {
    sketch += `void onMqttMessage(char* __mqtt_topic, byte* __mqtt_payload, unsigned int __mqtt_length) {\n`;
    sketch += `  String __mqtt_payload_str = "";\n`;
    sketch += `  for (unsigned int i = 0; i < __mqtt_length; i++) {\n`;
    sketch += `    __mqtt_payload_str += (char)__mqtt_payload[i];\n`;
    sketch += `  }\n`;
    sketch += indentCode(c.onMessageBody || '', 1);
    sketch += `}\n\n`;
  }

  if (c.needsMqtt) {
    sketch += `void connectMqtt() {\n`;
    sketch += `  while (!mqttClient.connected()) {\n`;
    sketch += `    Serial.print("Connecting to MQTT broker...");\n`;
    sketch += `    if (mqttClient.connect(${cppString(c.mqttClientId)})) {\n`;
    sketch += `      Serial.println("connected!");\n`;
    c.mqttTopics.forEach(topic => {
      sketch += `      mqttClient.subscribe(${cppString(topic)});\n`;
    });
    sketch += `    } else {\n`;
    sketch += `      Serial.print("failed, rc=");\n`;
    sketch += `      Serial.println(mqttClient.state());\n`;
    sketch += `      delay(2000);\n`;
    sketch += `    }\n`;
    sketch += `  }\n`;
    sketch += `}\n\n`;
  }

  // setup()
  sketch += `void setup() {\n`;
  if (c.needsDht) sketch += `  dht.begin();\n`;
  c.ds18b20Pins.forEach(pin => { sketch += `  ds18b20_${pin}.begin();\n`; });
  if (c.needsMqtt) {
    sketch += `  mqttClient.setServer(${cppString(c.mqttBroker)}, ${c.mqttPort});\n`;
    if (c.hasOnMessageHandler) sketch += `  mqttClient.setCallback(onMqttMessage);\n`;
  }
  sketch += indentCode(c.setupBody || '', 1);
  sketch += `}\n\n`;

  // loop()
  sketch += `void loop() {\n`;
  if (c.needsMqtt) {
    sketch += `  if (!mqttClient.connected()) connectMqtt();\n`;
  }
  sketch += indentCode(c.loopBody || '', 1);
  sketch += `}\n`;

  return sketch;
}

function indentCode(code, levels) {
  if (!code) return '';
  const pad = '  '.repeat(levels);
  return code
    .split('\n')
    .map(line => (line.trim() ? pad + line : line))
    .join('\n')
    .replace(/\n+$/, '\n');
}

window.assembleFullSketch = assembleFullSketch;
