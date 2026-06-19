// ============================================================
// Example / starter workspaces for common ITI IoT practicals
// Each is a Blockly workspace XML string, loadable from the
// "Examples" menu in the toolbar.
// ============================================================

const EXAMPLES = {

  "blink_led": {
    name: "1. Blink an LED",
    xml: `
<xml xmlns="https://developers.google.com/blockly/xml">
  <block type="arduino_setup_loop" x="40" y="40" deletable="false">
    <statement name="SETUP_CODE">
      <block type="serial_begin"><field name="BAUD">115200</field>
      <next><block type="pin_mode"><field name="PIN">2</field><field name="MODE">OUTPUT</field></block></next>
      </block>
    </statement>
    <statement name="LOOP_CODE">
      <block type="digital_write"><field name="PIN">2</field><field name="STATE">HIGH</field>
      <next><block type="delay_ms"><field name="MS">1000</field>
      <next><block type="digital_write"><field name="PIN">2</field><field name="STATE">LOW</field>
      <next><block type="delay_ms"><field name="MS">1000</field></block></next>
      </block></next></block></next>
      </block>
    </statement>
  </block>
</xml>`
  },

  "wifi_dht_serial": {
    name: "2. WiFi + DHT22 → Serial Monitor",
    xml: `
<xml xmlns="https://developers.google.com/blockly/xml">
  <block type="arduino_setup_loop" x="40" y="40" deletable="false">
    <statement name="SETUP_CODE">
      <block type="serial_begin"><field name="BAUD">115200</field>
      <next><block type="wifi_connect"><field name="SSID">YourWiFiName</field><field name="PASSWORD">YourPassword</field>
      <next><block type="dht_setup"><field name="PIN">4</field><field name="TYPE">DHT22</field></block></next>
      </block></next>
      </block>
    </statement>
    <statement name="LOOP_CODE">
      <block type="serial_print">
        <field name="NEWLINE">TRUE</field>
        <value name="TEXT">
          <block type="text_join_custom">
            <value name="A"><block type="text_string_custom"><field name="TEXT">Temp: </field></block></value>
            <value name="B"><block type="dht_read_temperature"></block></value>
          </block>
        </value>
        <next>
          <block type="serial_print">
            <field name="NEWLINE">TRUE</field>
            <value name="TEXT">
              <block type="text_join_custom">
                <value name="A"><block type="text_string_custom"><field name="TEXT">Humidity: </field></block></value>
                <value name="B"><block type="dht_read_humidity"></block></value>
              </block>
            </value>
            <next><block type="delay_ms"><field name="MS">2000</field></block></next>
          </block>
        </next>
      </block>
    </statement>
  </block>
</xml>`
  },

  "mqtt_publish_dht": {
    name: "3. MQTT Publish — DHT22 Temperature",
    xml: `
<xml xmlns="https://developers.google.com/blockly/xml">
  <block type="arduino_setup_loop" x="40" y="40" deletable="false">
    <statement name="SETUP_CODE">
      <block type="serial_begin"><field name="BAUD">115200</field>
      <next><block type="wifi_connect"><field name="SSID">YourWiFiName</field><field name="PASSWORD">YourPassword</field>
      <next><block type="dht_setup"><field name="PIN">4</field><field name="TYPE">DHT22</field>
      <next><block type="mqtt_setup_broker"><field name="BROKER">broker.hivemq.com</field><field name="PORT">1883</field><field name="CLIENT_ID">ESP32_Lab1</field>
      <next><block type="mqtt_connect"></block></next>
      </block></next>
      </block></next>
      </block></next>
      </block>
    </statement>
    <statement name="LOOP_CODE">
      <block type="mqtt_loop">
      <next><block type="mqtt_publish">
        <field name="TOPIC">iotlab/temperature</field>
        <value name="MESSAGE"><block type="dht_read_temperature"></block></value>
        <next><block type="delay_ms"><field name="MS">5000</field></block></next>
      </block></next>
      </block>
    </statement>
  </block>
</xml>`
  },

  "mqtt_subscribe_led": {
    name: "4. MQTT Subscribe — Control LED Remotely",
    xml: `
<xml xmlns="https://developers.google.com/blockly/xml">
  <block type="arduino_setup_loop" x="40" y="40" deletable="false">
    <statement name="SETUP_CODE">
      <block type="serial_begin"><field name="BAUD">115200</field>
      <next><block type="pin_mode"><field name="PIN">2</field><field name="MODE">OUTPUT</field>
      <next><block type="wifi_connect"><field name="SSID">YourWiFiName</field><field name="PASSWORD">YourPassword</field>
      <next><block type="mqtt_setup_broker"><field name="BROKER">broker.hivemq.com</field><field name="PORT">1883</field><field name="CLIENT_ID">ESP32_Lab2</field>
      <next><block type="mqtt_connect">
      <next><block type="mqtt_subscribe"><field name="TOPIC">iotlab/led</field></block></next>
      </block></next>
      </block></next>
      </block></next>
      </block></next>
      </block>
    </statement>
    <statement name="LOOP_CODE">
      <block type="mqtt_loop"></block>
    </statement>
  </block>
  <block type="mqtt_on_message" x="500" y="40">
    <statement name="DO">
      <block type="controls_if_custom">
        <value name="COND">
          <block type="logic_compare_custom">
            <field name="OP">==</field>
            <value name="A"><block type="mqtt_received_payload"></block></value>
            <value name="B"><block type="text_string_custom"><field name="TEXT">ON</field></block></value>
          </block>
        </value>
        <statement name="DO">
          <block type="digital_write"><field name="PIN">2</field><field name="STATE">HIGH</field></block>
        </statement>
        <statement name="ELSE">
          <block type="digital_write"><field name="PIN">2</field><field name="STATE">LOW</field></block>
        </statement>
      </block>
    </statement>
  </block>
</xml>`
  },

  "ultrasonic_distance_alert": {
    name: "5. Ultrasonic Distance + Buzzer Alert",
    xml: `
<xml xmlns="https://developers.google.com/blockly/xml">
  <block type="arduino_setup_loop" x="40" y="40" deletable="false">
    <statement name="SETUP_CODE">
      <block type="serial_begin"><field name="BAUD">115200</field>
      <next><block type="pin_mode"><field name="PIN">23</field><field name="MODE">OUTPUT</field>
      <next><block type="var_declare_number"><field name="NAME">distance</field><field name="VALUE">0</field></block></next>
      </block></next>
      </block>
    </statement>
    <statement name="LOOP_CODE">
      <block type="var_set_number">
        <field name="NAME">distance</field>
        <value name="VALUE"><block type="ultrasonic_distance"><field name="TRIG">5</field><field name="ECHO">18</field></block></value>
        <next>
          <block type="serial_print">
            <field name="NEWLINE">TRUE</field>
            <value name="TEXT">
              <block type="text_join_custom">
                <value name="A"><block type="text_string_custom"><field name="TEXT">Distance (cm): </field></block></value>
                <value name="B"><block type="var_get_number"><field name="NAME">distance</field></block></value>
              </block>
            </value>
            <next>
              <block type="controls_if_custom">
                <value name="COND">
                  <block type="logic_compare_custom">
                    <field name="OP">&lt;</field>
                    <value name="A"><block type="var_get_number"><field name="NAME">distance</field></block></value>
                    <value name="B"><block type="math_number_custom"><field name="NUM">10</field></block></value>
                  </block>
                </value>
                <statement name="DO">
                  <block type="digital_write"><field name="PIN">23</field><field name="STATE">HIGH</field></block>
                </statement>
                <statement name="ELSE">
                  <block type="digital_write"><field name="PIN">23</field><field name="STATE">LOW</field></block>
                </statement>
                <next><block type="delay_ms"><field name="MS">300</field></block></next>
              </block>
            </next>
          </block>
        </next>
      </block>
    </statement>
  </block>
</xml>`
  },

  "blank": {
    name: "+ Blank workspace (just structure)",
    xml: `
<xml xmlns="https://developers.google.com/blockly/xml">
  <block type="arduino_setup_loop" x="60" y="60" deletable="false"></block>
</xml>`
  }
};

window.EXAMPLES = EXAMPLES;
