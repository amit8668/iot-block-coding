# IoT Block Lab — Visual Programming for ESP32/ESP8266 Practicals

A drag-and-drop block coding environment (Blockly-based, Tinkercad-style) that generates
real **Arduino C++** code for ESP32/ESP8266 IoT practicals. Runs entirely offline in the
browser — no installation needed for students beyond VS Code + Live Server.

---

## 1. Setup in VS Code

1. Copy this whole `iot-block-coding` folder to the lab PC / your machine.
2. Open the folder in VS Code: `File → Open Folder → iot-block-coding`
3. Install the **Live Server** extension (by Ritwick Dey) from the Extensions panel if not already installed.
4. Right-click `index.html` → **"Open with Live Server"**.
5. The app opens in your browser at `http://127.0.0.1:5500` (or similar). Done.

No `npm install`, no build step — everything (including Blockly itself) is vendored
locally in `assets/blockly/`, so it works without internet access in the lab.

> Alternative without the extension: run `python3 -m http.server 8000` inside the folder
> and open `http://localhost:8000` — works identically.

### Compile and upload from the browser

To enable port detection, compilation, and upload, install Arduino CLI and start the
included backend instead of the basic static server:

```bash
python3 server.py
```

The backend exposes only board listing, compile, and upload operations. The ESP32 or
ESP8266 must be connected to the computer running `server.py`; a board connected to a
different browser PC is not visible to the server.

### Netlify test deployment

This repository includes `netlify.toml`. Import the repository into Netlify and deploy;
Netlify publishes only `index.html`, `assets/`, and `js/`. The hosted test site supports
blocks, code conversion, saving, and `.ino` downloads. Compile/upload controls are
automatically disabled because serial devices remain attached to the user's local PC.

---

## 2. Folder structure

```
iot-block-coding/
├── index.html                 ← main page, open this
├── assets/
│   ├── css/style.css          ← visual theme (workbench/instrument look)
│   └── blockly/                ← vendored Blockly core (offline, no CDN needed)
├── js/
│   ├── blocks_definitions.js  ← all custom block SHAPES (WiFi, MQTT, sensors, etc.)
│   ├── generators.js          ← converts blocks → real Arduino C++ code
│   ├── toolbox.js             ← the categorized palette on the left
│   ├── examples.js            ← 5 ready-made practicals + blank starter
│   └── app.js                 ← wiring: workspace init, save/load, download
```

---

## 3. What students do

1. Drag blocks from the left palette into the canvas, snapping them into
   **SETUP** (runs once) and **LOOP** (runs forever) — same mental model as Arduino IDE.
2. Watch the **Code Readout** panel on the right update live as they build.
3. Click **⬇ Download .ino** to get a real Arduino sketch file.
4. Open that `.ino` in Arduino IDE, install any libraries listed in the
   **Required Libraries** panel (shown automatically, e.g. PubSubClient for MQTT,
   DHT library for sensors), select their ESP32/ESP8266 board, and upload.

### Code conversion

- **Blocks to Code** regenerates the Arduino sketch and copies the clean source.
- **Code to Blocks** accepts pasted source or an `.ino`/`.cpp` file. Common Arduino
  statements become editable visual blocks. Includes, globals, custom functions,
  and unsupported statements are preserved as Raw C++ blocks so code is not lost.

---

## 4. Block categories included

| Category | Blocks |
|---|---|
| ⚙️ Structure | Setup/Loop container |
| 📶 WiFi | Connect, status check, get IP, print status |
| 📡 MQTT | Broker setup, connect, publish, subscribe, on-message handler, received topic/payload, keep-alive loop |
| 📌 Pins | pinMode, digitalWrite/Read, analogWrite/Read (PWM) |
| 🌡️ Sensors | DHT11/DHT22, DS18B20, HC-SR04 ultrasonic, PIR motion |
| 🖥️ Serial Monitor | begin, print/println |
| ⏱️ Time | delay, millis() |
| 🔀 Logic | if/else, comparisons, AND/OR, booleans |
| 🔁 Loops | repeat N times, while |
| 🧮 Math | number, arithmetic, map() |
| 🔤 Text | string literal, join/concatenate |
| 🔢 Variables | declare/set/get numeric variable |
| ⌨️ Advanced | raw C++ code escape hatch (for edge cases / your own snippets) |

---

## 5. Built-in example practicals (Toolbar → 📂 Examples)

1. **Blink an LED** — the classic first practical
2. **WiFi + DHT22 → Serial Monitor** — connect WiFi, read temp/humidity, print
3. **MQTT Publish — DHT22 Temperature** — publish sensor data to a public broker
4. **MQTT Subscribe — Control LED Remotely** — receive commands, control a pin
5. **Ultrasonic Distance + Buzzer Alert** — HC-SR04 with a threshold alert

These are good starting points to demo to students, or for them to study before
building their own.

---

## 6. Save / Load practicals

- **💾 Save** exports the current block arrangement as `.xml` (a "practical file").
- **📁 Load** re-opens a saved `.xml`.
- This lets you (a) prepare starter practicals for students, and (b) let students
  save their work between lab sessions, separate from the generated `.ino` code.

---

## 7. Customizing / extending

To add a new block (e.g. a relay module, servo, or a new sensor):

1. Define its shape in `js/blocks_definitions.js` (`Blockly.Blocks['my_block'] = {...}`)
2. Define how it becomes C++ in `js/generators.js` (`gen.forBlock['my_block'] = function(block) {...}`)
3. Add it to a category in `js/toolbox.js` so it's visible in the palette.

Each file is heavily commented and grouped by category to make this easy to extend
for new practicals as your syllabus grows.
