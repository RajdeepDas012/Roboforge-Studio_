# 🤖 RoboForge Studio

**A browser-based 3D robotics simulator combining Tinkercad-style hardware assembly, Wokwi-style circuit wiring & Arduino coding, and Gazebo-style open-world physics testing.**

Built with React, TypeScript, Tailwind CSS, and Three.js—running 100% client-side in your browser with zero heavy backend installations.

---

## ✨ Key Features

* **🔧 Build Mode (3D CAD & Wiring):**
  * Assemble robots procedurally using drag-and-drop 3D hardware components (ESP32, Arduino Uno, L298N Motor Driver, BO Motors with Wheels, SG90 Servos, HC-SR04 Ultrasonic Sensors, and Quadcopter Rotors).
  * Click component pins to route 3D jumper wires directly on the virtual breadboard/chassis.
* **💻 Integrated Code Editor & Arduino Transpiler:**
  * Write standard Arduino C++ (`void setup()`, `void loop()`, `digitalWrite()`, `analogWrite()`, `pulseIn()`) or high-level robotics scripts.
  * Built-in live **Serial Monitor** for debugging sensor telemetry and print logs.
* **🌍 Play Mode (Open-World Physics Sandbox):**
  * Drop your custom-built robot into an interactive 3D test arena featuring walls, ramps, and obstacles.
  * Real-time 3D raycasting simulates ultrasonic distance sensors and feeds live environmental data back into your code loop.
  * Includes **Manual Override (WASD / Arrow Keys)** and multiple camera modes (Orbit, Follow Cam, and FPV).
* **⚡ Instant Presets:**
  * **4WD Obstacle-Avoiding RoboCar:** Pre-wired ESP32 + L298N + HC-SR04 rover ready to run out of the box.
  * **Quadcopter Drone:** 4-rotor aerial platform with altitude and throttle control.

---

## 🛠️ Tech Stack

* **Frontend:** React, TypeScript, Tailwind CSS, Lucide Icons
* **3D Rendering & Physics:** Three.js / React Three Fiber (`@react-three/fiber`, `@react-three/drei`), Rigid-Body Kinematics & Raycasting
* **Code Execution:** Custom in-browser Arduino C++ to JS runtime interpreter

---

## 🚀 Getting Started

### Prerequisites
* [Node.js](https://nodejs.org) (v18 or higher recommended)
* npm or yarn

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com
   cd roboforge-studio
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

4. Open your browser and navigate to `http://localhost:5173` (or the port shown in your terminal).

---

## 🎮 How to Use

1. **Load a Preset or Build from Scratch:** Select **Load Preset** in the top toolbar to spawn the **4WD RoboCar** or **Quadcopter Drone**, or pick parts from the left component drawer.
2. **Write or Edit Code:** Open the **Code** tab on the right panel to customize motor speeds, sensor thresholds, or flight logic.
3. **Hit Play:** Switch from **Build Mode** to **Play Mode** to test your code in the 3D arena, or use **WASD** keys for manual driving.

---

## 🗺️ Roadmap

- [ ] ESP32-CAM live virtual video feed & basic computer vision object detection
- [ ] Multi-robot swarm simulation with simulated ESP-NOW wireless messaging
- [ ] Export/Import custom robot builds and wiring schematics as `.json` files
- [ ] Custom terrain and obstacle course builder

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.
