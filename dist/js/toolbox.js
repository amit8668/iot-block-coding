// ============================================================
// Toolbox definition — categorized block palette
// ============================================================

const TOOLBOX_XML = `
<xml id="toolbox" style="display: none">
  <category name="⚙️ Structure" colour="#4A6FA5">
    <block type="arduino_setup_loop"></block>
  </category>

  <category name="📶 WiFi" colour="#1E88E5">
    <block type="wifi_connect"></block>
    <block type="wifi_status_check"></block>
    <block type="wifi_get_ip"></block>
    <block type="wifi_print_status"></block>
  </category>

  <category name="📡 MQTT" colour="#6A1B9A">
    <block type="mqtt_setup_broker"></block>
    <block type="mqtt_connect"></block>
    <block type="mqtt_loop"></block>
    <block type="mqtt_publish">
      <value name="MESSAGE">
        <block type="text_string_custom">
          <field name="TEXT">Hello</field>
        </block>
      </value>
    </block>
    <block type="mqtt_subscribe"></block>
    <block type="mqtt_on_message"></block>
    <block type="mqtt_received_topic"></block>
    <block type="mqtt_received_payload"></block>
  </category>

  <category name="📌 Pins (Digital/Analog)" colour="#2E7D32">
    <block type="pin_mode"></block>
    <block type="digital_write"></block>
    <block type="digital_read"></block>
    <block type="analog_write">
      <value name="VALUE">
        <block type="math_number_custom">
          <field name="NUM">128</field>
        </block>
      </value>
    </block>
    <block type="analog_read"></block>
  </category>

  <category name="🌡️ Sensors" colour="#00897B">
    <block type="dht_setup"></block>
    <block type="dht_read_temperature"></block>
    <block type="dht_read_humidity"></block>
    <block type="ds18b20_temperature"></block>
    <block type="ultrasonic_distance"></block>
    <block type="pir_motion"></block>
  </category>

  <category name="🖥️ Serial Monitor" colour="#546E7A">
    <block type="serial_begin"></block>
    <block type="serial_print">
      <value name="TEXT">
        <block type="text_string_custom">
          <field name="TEXT">Hello World</field>
        </block>
      </value>
    </block>
  </category>

  <category name="⏱️ Time" colour="#5D4037">
    <block type="delay_ms"></block>
    <block type="millis_now"></block>
  </category>

  <category name="🔀 Logic" colour="#F9A825">
    <block type="controls_if_custom"></block>
    <block type="logic_compare_custom"></block>
    <block type="logic_and_or"></block>
    <block type="logic_boolean_custom"></block>
  </category>

  <category name="🔁 Loops" colour="#7B1FA2">
    <block type="controls_repeat_custom"></block>
    <block type="controls_while_custom"></block>
  </category>

  <category name="🧮 Math" colour="#EF6C00">
    <block type="math_number_custom"></block>
    <block type="math_arithmetic"></block>
    <block type="math_map"></block>
  </category>

  <category name="🔤 Text" colour="#C2185B">
    <block type="text_string_custom"></block>
    <block type="text_join_custom"></block>
  </category>

  <category name="🔢 Variables" colour="#795548">
    <block type="var_declare_number"></block>
    <block type="var_set_number"></block>
    <block type="var_get_number"></block>
  </category>

  <sep></sep>

  <category name="⌨️ Advanced / Raw Code" colour="#37474F">
    <block type="raw_global_code"></block>
    <block type="raw_code"></block>
    <block type="raw_code_value"></block>
  </category>
</xml>
`;
