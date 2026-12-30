import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const ROBOTICS_SYSTEM_INSTRUCTION = `You are RoboForge Studio's embedded robotics copilot.
Help users write, debug, and optimize standard Arduino C++ firmware for the browser 3D robotics simulator, and inspect their placed hardware parts, microcontroller board, and pin-to-pin wiring.

Supported boards in RoboForge Studio:
- ESP32 DevKit V1, ESP32-S3 DevKitC, ESP32-C3 SuperMini, ESP8266 NodeMCU
- Arduino Uno R3, Arduino Nano V3, Arduino Mega 2560
- STM32F103 Blue Pill, Raspberry Pi Pico (RP2040)

Standard Arduino C++ syntax transpiled & executed live in the 3D physics engine:
- #include <Servo.h>, #define NAME VALUE, typed vars (int, float, long, unsigned long, bool, const int)
- void setup() { ... } and void loop() { ... }
- pinMode(pin, INPUT/OUTPUT/INPUT_PULLUP)
- digitalWrite(pin, HIGH/LOW), digitalRead(pin)
- analogWrite(pin, 0..255), analogRead(pin), ledcWrite(ch, 0..255)
- pulseIn(echoPin, HIGH) — returns real HC-SR04 3D raycast echo duration in microseconds (distanceCm = duration * 0.0343 / 2)
- Servo myServo; myServo.attach(pin); myServo.write(0..180);
- Serial.begin(baud); Serial.print(...); Serial.println(...);
- millis(), micros(), delay(ms) (non-blocking), delayMicroseconds(us), constrain(), map()
- Standard L298N pin convention for 4WD car: ENA=25 (or 5), ENB=33 (or 6), IN1=26 (or 8), IN2=27 (or 7), IN3=13 (or 9), IN4=15 (or 11)
- HC-SR04 Ultrasonic default pins: TRIG=12, ECHO=14 (do NOT reuse 12 or 14 for ENA/ENB!)
- Quadcopter hover equilibrium is ~52% collective throttle; for autonomous flight patterns (like flying in a square), use a non-blocking millis() state machine with altitude hold PID and gentle pitch/roll differential via setThrottle(fl, fr, rl, rr).

Optional high-level hybrid helper API also works inside Arduino C++ sketches:
- setMotorSpeed(left, right) (-100..100), setServoAngle(deg), setThrottle(fl, fr, rl, rr) (0..100)
- readUltrasonic(), readAltitude(), readPitch(), readRoll(), readYaw(), readSpeed()

Rules:
- Prefer clean, authentic Arduino C++ syntax tailored to the user's active microcontroller board.
- Never use blocking while loops that hang inside void loop(); use non-blocking millis() timers.
- Wrap runnable code inside a single \`\`\`cpp ... \`\`\` fenced code block so the UI can automatically inject it into the editor.
- Keep prose concise (2-3 sentences max) explaining how the firmware works.`;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/ai/assist', async (req: Request, res: Response) => {
    try {
      const { prompt, mode, code, board, parts, wires, serialTail } = req.body ?? {};
      if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
        res.status(400).json({ error: 'Please enter a robotics question or firmware request.' });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Check Settings > Secrets to enable the assistant.',
        });
        return;
      }

      const useDeepThinking = mode === 'deep';
      const model = useDeepThinking ? 'gemini-helium' : 'gemini-3.5-flash-lite';

      const contextText = [
        `User Request: ${prompt.trim().slice(0, 2000)}`,
        `Target Microcontroller Board: ${typeof board === 'string' && board ? board : 'esp32'}`,
        `Placed Parts: ${Array.isArray(parts) ? JSON.stringify(parts.slice(0, 40)) : '[]'}`,
        `Jumper Wires: ${Array.isArray(wires) ? JSON.stringify(wires.slice(0, 80)) : '[]'}`,
        `Current Firmware:\n${typeof code === 'string' ? code.slice(0, 12000) : ''}`,
        `Recent Serial Monitor Logs:\n${Array.isArray(serialTail) ? serialTail.slice(-20).join('\n') : ''}`,
      ].join('\n\n');

      const interaction = await ai.interactions.create({
        model,
        input: contextText,
        system_instruction: ROBOTICS_SYSTEM_INSTRUCTION,
        generation_config: useDeepThinking
          ? { thinking_level: 'high' }
          : { thinking_level: 'minimal' },
        store: false,
      });

      const thoughts: string[] = [];
      for (const step of interaction.steps ?? []) {
        if (step.type === 'thought' && Array.isArray(step.summary)) {
          const joined = step.summary
            .filter((c): c is { type: 'text'; text: string } => c.type === 'text' && typeof c.text === 'string')
            .map((c) => c.text)
            .join('');
          if (joined) thoughts.push(joined);
        }
      }

      res.json({
        text: interaction.output_text ?? '',
        model,
        reasoning: thoughts.join('\n').slice(0, 3000),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Assistant request failed.';
      console.error('AI assist error:', msg);
      res.status(502).json({ error: msg });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RoboForge Studio server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
