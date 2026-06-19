// ============================================================
// Custom Blockly Block Definitions
// IoT / ESP32-ESP8266 Practicals — Arduino C++ target
// ============================================================

// ---------- THEME / COLOR PALETTE ----------
const COLOR = {
  STRUCTURE: '#4A6FA5',   // setup/loop - steel blue
  WIFI:       '#1E88E5',   // blue
  MQTT:       '#6A1B9A',   // purple
  PIN_IO:     '#2E7D32',   // green
  SENSOR:     '#00897B',   // teal
  SERIAL:     '#546E7A',   // blue grey
  LOGIC:      '#F9A825',   // amber
  MATH:       '#EF6C00',   // orange
  TEXT:       '#C2185B',   // pink
  VARIABLES:  '#795548',   // brown
  TIME:       '#5D4037',   // dark brown
  LOOP:       '#7B1FA2',   // deep purple
};

// FieldMultilineInput is not included in some Blockly bundles. Fall back to the
// standard text field so Raw C++ blocks work on the vendored/offline version.
const CodeTextField = Blockly.FieldMultilineInput || Blockly.FieldTextInput;

// ============================================================
// 1. STRUCTURE BLOCKS — setup() / loop()
// ============================================================
Blockly.Blocks['arduino_setup_loop'] = {
  init: function () {
    this.appendDummyInput().appendField('⚙️ SETUP (runs once)');
    this.appendStatementInput('SETUP_CODE').setCheck(null);
    this.appendDummyInput().appendField('🔁 LOOP (runs forever)');
    this.appendStatementInput('LOOP_CODE').setCheck(null);
    this.setColour(COLOR.STRUCTURE);
    this.setTooltip('Main program structure: setup runs once, loop runs repeatedly.');
    this.setDeletable(false);
  }
};

// ============================================================
// 2. WIFI BLOCKS
// ============================================================
Blockly.Blocks['wifi_connect'] = {
  init: function () {
    this.appendDummyInput()
      .appendField('📶 WiFi Connect  SSID:')
      .appendField(new Blockly.FieldTextInput('YourWiFiName'), 'SSID')
      .appendField('Password:')
      .appendField(new Blockly.FieldTextInput('YourPassword'), 'PASSWORD');
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.WIFI);
    this.setTooltip('Connects ESP32/ESP8266 to a WiFi network. Place in SETUP.');
  }
};

Blockly.Blocks['wifi_status_check'] = {
  init: function () {
    this.appendDummyInput().appendField('📶 WiFi is connected?');
    this.setOutput(true, 'Boolean');
    this.setColour(COLOR.WIFI);
    this.setTooltip('Returns true if WiFi is currently connected.');
  }
};

Blockly.Blocks['wifi_get_ip'] = {
  init: function () {
    this.appendDummyInput().appendField('📶 WiFi IP Address (text)');
    this.setOutput(true, 'String');
    this.setColour(COLOR.WIFI);
    this.setTooltip('Gets the local IP address as text.');
  }
};

Blockly.Blocks['wifi_print_status'] = {
  init: function () {
    this.appendDummyInput().appendField('📶 Print WiFi status to Serial Monitor');
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.WIFI);
    this.setTooltip('Prints connection status and IP address to Serial Monitor.');
  }
};

// ============================================================
// 3. MQTT BLOCKS
// ============================================================
Blockly.Blocks['mqtt_setup_broker'] = {
  init: function () {
    this.appendDummyInput()
      .appendField('📡 MQTT Broker:')
      .appendField(new Blockly.FieldTextInput('broker.hivemq.com'), 'BROKER')
      .appendField('Port:')
      .appendField(new Blockly.FieldNumber(1883, 1, 65535, 1), 'PORT');
    this.appendDummyInput()
      .appendField('Client ID:')
      .appendField(new Blockly.FieldTextInput('ESP32Client1'), 'CLIENT_ID');
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.MQTT);
    this.setTooltip('Configures the MQTT broker connection. Place in SETUP, after WiFi Connect.');
  }
};

Blockly.Blocks['mqtt_connect'] = {
  init: function () {
    this.appendDummyInput().appendField('📡 MQTT Connect to broker');
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.MQTT);
    this.setTooltip('Connects (or reconnects) to the MQTT broker. Place in SETUP or LOOP.');
  }
};

Blockly.Blocks['mqtt_publish'] = {
  init: function () {
    this.appendDummyInput()
      .appendField('📡 MQTT Publish  Topic:')
      .appendField(new Blockly.FieldTextInput('esp32/sensor'), 'TOPIC');
    this.appendValueInput('MESSAGE').setCheck(null).appendField('Message:');
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.MQTT);
    this.setTooltip('Publishes a message to an MQTT topic.');
    this.setInputsInline(false);
  }
};

Blockly.Blocks['mqtt_subscribe'] = {
  init: function () {
    this.appendDummyInput()
      .appendField('📡 MQTT Subscribe  Topic:')
      .appendField(new Blockly.FieldTextInput('esp32/command'), 'TOPIC');
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.MQTT);
    this.setTooltip('Subscribes to an MQTT topic. Place in SETUP, after MQTT Connect.');
  }
};

Blockly.Blocks['mqtt_on_message'] = {
  init: function () {
    this.appendDummyInput().appendField('📡 WHEN MQTT message received');
    this.appendStatementInput('DO').setCheck(null);
    this.setColour(COLOR.MQTT);
    this.setTooltip('Defines what happens when any subscribed MQTT message arrives. Use "received topic" / "received payload" blocks inside.');
    this.setDeletable(true);
  }
};

Blockly.Blocks['mqtt_received_topic'] = {
  init: function () {
    this.appendDummyInput().appendField('📡 received topic (text)');
    this.setOutput(true, 'String');
    this.setColour(COLOR.MQTT);
    this.setTooltip('The topic of the just-received MQTT message. Use inside "WHEN MQTT message received".');
  }
};

Blockly.Blocks['mqtt_received_payload'] = {
  init: function () {
    this.appendDummyInput().appendField('📡 received payload (text)');
    this.setOutput(true, 'String');
    this.setColour(COLOR.MQTT);
    this.setTooltip('The message content of the just-received MQTT message. Use inside "WHEN MQTT message received".');
  }
};

Blockly.Blocks['mqtt_loop'] = {
  init: function () {
    this.appendDummyInput().appendField('📡 MQTT Keep Connection Alive (mqtt.loop)');
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.MQTT);
    this.setTooltip('Must be called repeatedly in LOOP to keep MQTT working.');
  }
};

// ============================================================
// 4. PIN / DIGITAL-ANALOG I/O
// ============================================================
Blockly.Blocks['pin_mode'] = {
  init: function () {
    this.appendDummyInput()
      .appendField('📌 Set Pin')
      .appendField(new Blockly.FieldNumber(2, 0, 39, 1), 'PIN')
      .appendField('as')
      .appendField(new Blockly.FieldDropdown([
        ['OUTPUT', 'OUTPUT'],
        ['INPUT', 'INPUT'],
        ['INPUT_PULLUP', 'INPUT_PULLUP']
      ]), 'MODE');
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.PIN_IO);
    this.setTooltip('Sets a GPIO pin mode. Place in SETUP.');
  }
};

Blockly.Blocks['digital_write'] = {
  init: function () {
    this.appendDummyInput()
      .appendField('📌 Digital Write Pin')
      .appendField(new Blockly.FieldNumber(2, 0, 39, 1), 'PIN')
      .appendField('=')
      .appendField(new Blockly.FieldDropdown([['HIGH', 'HIGH'], ['LOW', 'LOW']]), 'STATE');
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.PIN_IO);
    this.setTooltip('Sets a digital pin HIGH or LOW.');
  }
};

Blockly.Blocks['digital_read'] = {
  init: function () {
    this.appendDummyInput()
      .appendField('📌 Digital Read Pin')
      .appendField(new Blockly.FieldNumber(2, 0, 39, 1), 'PIN');
    this.setOutput(true, 'Number');
    this.setColour(COLOR.PIN_IO);
    this.setTooltip('Reads HIGH(1) or LOW(0) from a digital pin.');
  }
};

Blockly.Blocks['analog_write'] = {
  init: function () {
    this.appendDummyInput()
      .appendField('📌 Analog/PWM Write Pin')
      .appendField(new Blockly.FieldNumber(2, 0, 39, 1), 'PIN')
      .appendField('=');
    this.appendValueInput('VALUE').setCheck('Number');
    this.setInputsInline(true);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.PIN_IO);
    this.setTooltip('Writes a PWM value (0-255) to a pin.');
  }
};

Blockly.Blocks['analog_read'] = {
  init: function () {
    this.appendDummyInput()
      .appendField('📌 Analog Read Pin')
      .appendField(new Blockly.FieldNumber(34, 0, 39, 1), 'PIN');
    this.setOutput(true, 'Number');
    this.setColour(COLOR.PIN_IO);
    this.setTooltip('Reads an analog value (0-4095 on ESP32) from a pin.');
  }
};

// ============================================================
// 5. SENSOR BLOCKS (high level, common ITI lab sensors)
// ============================================================
Blockly.Blocks['dht_setup'] = {
  init: function () {
    this.appendDummyInput()
      .appendField('🌡️ Setup DHT Sensor on Pin')
      .appendField(new Blockly.FieldNumber(4, 0, 39, 1), 'PIN')
      .appendField('Type:')
      .appendField(new Blockly.FieldDropdown([['DHT11', 'DHT11'], ['DHT22', 'DHT22']]), 'TYPE');
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.SENSOR);
    this.setTooltip('Initializes a DHT11/DHT22 temperature-humidity sensor. Place in SETUP. Requires DHT library.');
  }
};

Blockly.Blocks['dht_read_temperature'] = {
  init: function () {
    this.appendDummyInput().appendField('🌡️ DHT Temperature (°C)');
    this.setOutput(true, 'Number');
    this.setColour(COLOR.SENSOR);
    this.setTooltip('Reads temperature from the DHT sensor.');
  }
};

Blockly.Blocks['dht_read_humidity'] = {
  init: function () {
    this.appendDummyInput().appendField('💧 DHT Humidity (%)');
    this.setOutput(true, 'Number');
    this.setColour(COLOR.SENSOR);
    this.setTooltip('Reads humidity from the DHT sensor.');
  }
};

Blockly.Blocks['ultrasonic_distance'] = {
  init: function () {
    this.appendDummyInput()
      .appendField('📏 Ultrasonic Distance (cm)  Trig Pin')
      .appendField(new Blockly.FieldNumber(5, 0, 39, 1), 'TRIG')
      .appendField('Echo Pin')
      .appendField(new Blockly.FieldNumber(18, 0, 39, 1), 'ECHO');
    this.setOutput(true, 'Number');
    this.setColour(COLOR.SENSOR);
    this.setTooltip('Reads distance in cm from an HC-SR04 ultrasonic sensor.');
  }
};

Blockly.Blocks['pir_motion'] = {
  init: function () {
    this.appendDummyInput()
      .appendField('🚶 PIR Motion Detected? Pin')
      .appendField(new Blockly.FieldNumber(13, 0, 39, 1), 'PIN');
    this.setOutput(true, 'Boolean');
    this.setColour(COLOR.SENSOR);
    this.setTooltip('Returns true if PIR sensor detects motion.');
  }
};

Blockly.Blocks['ds18b20_temperature'] = {
  init: function () {
    this.appendDummyInput()
      .appendField('🌡️ DS18B20 Temperature (°C) Pin')
      .appendField(new Blockly.FieldNumber(15, 0, 39, 1), 'PIN');
    this.setOutput(true, 'Number');
    this.setColour(COLOR.SENSOR);
    this.setTooltip('Reads temperature from a DS18B20 waterproof sensor. Requires OneWire + DallasTemperature libraries.');
  }
};

// ============================================================
// 6. SERIAL MONITOR
// ============================================================
Blockly.Blocks['serial_begin'] = {
  init: function () {
    this.appendDummyInput()
      .appendField('🖥️ Start Serial Monitor at')
      .appendField(new Blockly.FieldDropdown([['9600', '9600'], ['115200', '115200']]), 'BAUD')
      .appendField('baud');
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.SERIAL);
    this.setTooltip('Starts the Serial Monitor. Place in SETUP.');
  }
};

Blockly.Blocks['serial_print'] = {
  init: function () {
    this.appendValueInput('TEXT').setCheck(null).appendField('🖥️ Print to Serial:');
    this.appendDummyInput()
      .appendField('then new line?')
      .appendField(new Blockly.FieldCheckbox('TRUE'), 'NEWLINE');
    this.setInputsInline(true);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.SERIAL);
    this.setTooltip('Prints text/value to the Serial Monitor.');
  }
};

// ============================================================
// 7. TIME / DELAY
// ============================================================
Blockly.Blocks['delay_ms'] = {
  init: function () {
    this.appendDummyInput()
      .appendField('⏱️ Wait')
      .appendField(new Blockly.FieldNumber(1000, 0), 'MS')
      .appendField('milliseconds');
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.TIME);
    this.setTooltip('Pauses execution for the given number of milliseconds.');
  }
};

Blockly.Blocks['millis_now'] = {
  init: function () {
    this.appendDummyInput().appendField('⏱️ Milliseconds since start');
    this.setOutput(true, 'Number');
    this.setColour(COLOR.TIME);
    this.setTooltip('Returns milliseconds elapsed since the board started.');
  }
};

// ============================================================
// 8. VARIABLES (simple numeric/text variable create+set+get)
// ============================================================
Blockly.Blocks['var_declare_number'] = {
  init: function () {
    this.appendDummyInput()
      .appendField('🔢 Number Variable')
      .appendField(new Blockly.FieldTextInput('myVar'), 'NAME')
      .appendField('=')
      .appendField(new Blockly.FieldNumber(0), 'VALUE');
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.VARIABLES);
    this.setTooltip('Declares a global numeric (float) variable with initial value. Place in SETUP-level / top, not inside loop.');
  }
};

Blockly.Blocks['var_set_number'] = {
  init: function () {
    this.appendValueInput('VALUE').setCheck(null)
      .appendField('🔢 Set')
      .appendField(new Blockly.FieldTextInput('myVar'), 'NAME')
      .appendField('=');
    this.setInputsInline(true);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.VARIABLES);
    this.setTooltip('Sets the value of a previously declared variable.');
  }
};

Blockly.Blocks['var_get_number'] = {
  init: function () {
    this.appendDummyInput()
      .appendField('🔢 get')
      .appendField(new Blockly.FieldTextInput('myVar'), 'NAME');
    this.setOutput(true, null);
    this.setColour(COLOR.VARIABLES);
    this.setTooltip('Gets the value of a variable.');
  }
};

// ============================================================
// 9. LOGIC: if/else, comparisons, booleans
// ============================================================
Blockly.Blocks['controls_if_custom'] = {
  init: function () {
    this.appendValueInput('COND').setCheck('Boolean').appendField('🔀 IF');
    this.appendStatementInput('DO').setCheck(null).appendField('do');
    this.appendStatementInput('ELSE').setCheck(null).appendField('else');
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.LOGIC);
    this.setTooltip('If the condition is true, run "do" blocks, otherwise run "else" blocks.');
    this.setInputsInline(true);
  }
};

Blockly.Blocks['logic_compare_custom'] = {
  init: function () {
    this.appendValueInput('A').setCheck(null);
    this.appendDummyInput().appendField(new Blockly.FieldDropdown([
      ['=', '=='], ['≠', '!='], ['<', '<'], ['≤', '<='], ['>', '>'], ['≥', '>=']
    ]), 'OP');
    this.appendValueInput('B').setCheck(null);
    this.setInputsInline(true);
    this.setOutput(true, 'Boolean');
    this.setColour(COLOR.LOGIC);
    this.setTooltip('Compares two values.');
  }
};

Blockly.Blocks['logic_boolean_custom'] = {
  init: function () {
    this.appendDummyInput().appendField(new Blockly.FieldDropdown([['true', 'true'], ['false', 'false']]), 'BOOL');
    this.setOutput(true, 'Boolean');
    this.setColour(COLOR.LOGIC);
    this.setTooltip('A true or false value.');
  }
};

Blockly.Blocks['logic_and_or'] = {
  init: function () {
    this.appendValueInput('A').setCheck('Boolean');
    this.appendDummyInput().appendField(new Blockly.FieldDropdown([['AND', '&&'], ['OR', '||']]), 'OP');
    this.appendValueInput('B').setCheck('Boolean');
    this.setInputsInline(true);
    this.setOutput(true, 'Boolean');
    this.setColour(COLOR.LOGIC);
    this.setTooltip('Combines two true/false conditions.');
  }
};

// ============================================================
// 10. MATH
// ============================================================
Blockly.Blocks['math_number_custom'] = {
  init: function () {
    this.appendDummyInput().appendField(new Blockly.FieldNumber(0), 'NUM');
    this.setOutput(true, 'Number');
    this.setColour(COLOR.MATH);
    this.setTooltip('A number.');
  }
};

Blockly.Blocks['math_arithmetic'] = {
  init: function () {
    this.appendValueInput('A').setCheck('Number');
    this.appendDummyInput().appendField(new Blockly.FieldDropdown([
      ['+', '+'], ['−', '-'], ['×', '*'], ['÷', '/'], ['%', '%']
    ]), 'OP');
    this.appendValueInput('B').setCheck('Number');
    this.setInputsInline(true);
    this.setOutput(true, 'Number');
    this.setColour(COLOR.MATH);
    this.setTooltip('Performs arithmetic between two numbers.');
  }
};

Blockly.Blocks['math_map'] = {
  init: function () {
    this.appendValueInput('VALUE').setCheck('Number').appendField('🔁 Map');
    this.appendValueInput('FROM_LOW').setCheck('Number').appendField('from');
    this.appendValueInput('FROM_HIGH').setCheck('Number').appendField('-');
    this.appendValueInput('TO_LOW').setCheck('Number').appendField('to');
    this.appendValueInput('TO_HIGH').setCheck('Number').appendField('-');
    this.setInputsInline(true);
    this.setOutput(true, 'Number');
    this.setColour(COLOR.MATH);
    this.setTooltip('Re-maps a number from one range to another (like Arduino map()).');
  }
};

// ============================================================
// 11. TEXT
// ============================================================
Blockly.Blocks['text_string_custom'] = {
  init: function () {
    this.appendDummyInput().appendField('"').appendField(new Blockly.FieldTextInput(''), 'TEXT').appendField('"');
    this.setOutput(true, 'String');
    this.setColour(COLOR.TEXT);
    this.setTooltip('A piece of text.');
  }
};

Blockly.Blocks['text_join_custom'] = {
  init: function () {
    this.appendValueInput('A').setCheck(null).appendField('🔤 join');
    this.appendValueInput('B').setCheck(null).appendField('+');
    this.setInputsInline(true);
    this.setOutput(true, 'String');
    this.setColour(COLOR.TEXT);
    this.setTooltip('Joins two pieces of text/values together (String concatenation).');
  }
};

// ============================================================
// 12. LOOPS (repeat / while)
// ============================================================
Blockly.Blocks['controls_repeat_custom'] = {
  init: function () {
    this.appendDummyInput().appendField('🔁 Repeat').appendField(new Blockly.FieldNumber(10, 0), 'TIMES').appendField('times');
    this.appendStatementInput('DO').setCheck(null);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.LOOP);
    this.setTooltip('Repeats the enclosed blocks a fixed number of times.');
  }
};

Blockly.Blocks['controls_while_custom'] = {
  init: function () {
    this.appendValueInput('COND').setCheck('Boolean').appendField('🔁 While');
    this.appendStatementInput('DO').setCheck(null);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR.LOOP);
    this.setTooltip('Repeats the enclosed blocks while the condition is true.');
  }
};

// ============================================================
// 13. RAW CODE ESCAPE HATCH (for advanced students / edge cases)
// ============================================================
Blockly.Blocks['raw_code'] = {
  init: function () {
    this.appendDummyInput().appendField('⌨️ Raw C++ code:');
    this.appendDummyInput().appendField(new CodeTextField('// custom code here'), 'CODE');
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour('#37474F');
    this.setTooltip('Advanced: insert raw Arduino C++ code directly.');
  }
};

Blockly.Blocks['raw_code_value'] = {
  init: function () {
    this.appendDummyInput().appendField('⌨️').appendField(new Blockly.FieldTextInput('digitalRead(2)'), 'CODE');
    this.setOutput(true, null);
    this.setColour('#37474F');
    this.setTooltip('Advanced: insert a raw C++ expression that returns a value.');
  }
};

Blockly.Blocks['raw_global_code'] = {
  init: function () {
    this.appendDummyInput().appendField('⌨️ Global C++ / libraries:');
    this.appendDummyInput().appendField(new CodeTextField('// includes, globals, or functions'), 'CODE');
    this.setColour('#263238');
    this.setTooltip('Preserves library includes, global declarations, and custom functions outside setup() and loop().');
  }
};
