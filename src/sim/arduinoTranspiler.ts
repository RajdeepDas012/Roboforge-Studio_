export interface TranspileResult {
  jsCode: string;
  detectedLanguage: 'arduino-cpp' | 'hybrid-js';
  warnings: string[];
}

/**
 * Normalizes a pin identifier (number or string like "GPIO12", "D5", "PA0", "GP15")
 * into a canonical uppercase pin key for consistent hardware bridge lookups.
 */
export function normalizePinKey(pin: unknown): string {
  if (typeof pin === 'number' && Number.isFinite(pin)) {
    return String(Math.round(pin));
  }
  const s = String(pin ?? '').trim().toUpperCase();
  if (/^D(\d+)$/.test(s)) return s.slice(1);
  if (/^GPIO(\d+)$/.test(s)) return s.slice(4);
  if (/^G(\d+)$/.test(s)) return s.slice(1);
  if (/^PIN_?(\d+)$/.test(s)) return s.replace(/^PIN_?/, '');
  return s;
}

/**
 * Translates standard Arduino C++ syntax (void setup(), void loop(), #define,
 * typed variables, typed functions, casts, Servo objects, Serial.println,
 * digitalWrite, analogWrite, pulseIn, pinMode, delay) into clean JavaScript
 * executed safely inside the real-time 3D robotics interpreter.
 */
export function transpileArduinoToJS(source: string): TranspileResult {
  const warnings: string[] = [];
  const isArduinoCpp =
    /\bvoid\s+(setup|loop)\s*\(/.test(source) ||
    /\b(digitalWrite|analogWrite|pinMode|pulseIn|Serial\.(begin|print|println))\s*\(/.test(source) ||
    /\b(const\s+)?(int|float|double|long|bool|boolean|byte|uint8_t|uint16_t|uint32_t|int32_t)\s+\w+/.test(source);

  if (!isArduinoCpp) {
    return {
      jsCode: source,
      detectedLanguage: 'hybrid-js',
      warnings,
    };
  }

  // Extract string literals & comments first so regex transforms never corrupt strings or comments
  const tokens: string[] = [];
  const stash = (match: string) => {
    const id = `__STR_TOK_${tokens.length}__`;
    tokens.push(match);
    return id;
  };

  let code = source.replace(
    /\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g,
    (m) => {
      if (m.startsWith('//') || m.startsWith('/*')) return m; // keep comments
      return stash(m);
    }
  );

  // Strip comments during transformation to simplify regexes while keeping line structure
  code = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

  // Handle #include directives (e.g. #include <Servo.h>)
  code = code.replace(/^\s*#\s*include\s*[<"][^>"]+[>"].*$/gm, '');

  // Handle #define MACRO VALUE (convert to const MACRO = VALUE;)
  code = code.replace(/^\s*#\s*define\s+([A-Za-z_]\w*)\s+(.+?)\s*$/gm, (_m, name, val) => {
    return `const ${name} = ${val};`;
  });

  // Remove remaining simple #pragma / #ifdef lines cleanly
  code = code.replace(/^\s*#\s*(pragma|ifdef|ifndef|endif|else|elif).*$/gm, '');

  // Track Servo instance declarations: e.g. `Servo scanServo;`
  const servoVars: string[] = [];
  code = code.replace(/\bServo\s+([A-Za-z_]\w*)\s*;/g, (_m, varName) => {
    servoVars.push(varName);
    return `const ${varName} = __createServo("${varName}");`;
  });

  // Convert C++ static_cast<T>(expr) to expr
  code = code.replace(/\b(?:static_cast|reinterpret_cast|const_cast)\s*<[^>]+>\s*\(([^)]+)\)/g, '($1)');

  // Convert C-style casts like (float)x, (int)y, (unsigned long)z, (long)d
  code = code.replace(
    /\(\s*(?:const\s+)?(?:unsigned\s+)?(?:int|float|double|long|short|byte|bool|boolean|char|uint8_t|uint16_t|uint32_t|int8_t|int16_t|int32_t)\s*\)/g,
    ''
  );

  // Convert pin literal tokens like A0..A7, PA0..PA15, PB0..PB15, PC13, GP0..GP28, D2..D13
  // when passed standalone (not already a variable or property) — preserve user variables!
  const typePattern =
    '(?:static\\s+)?(?:volatile\\s+)?(?:unsigned\\s+)?(?:long\\s+long|int|float|double|long|short|bool|boolean|byte|char|String|uint8_t|uint16_t|uint32_t|int8_t|int16_t|int32_t|size_t|auto)';

  // Convert typed function definitions: e.g. `void setup()`, `long readEcho(int pin)`
  code = code.replace(
    new RegExp(
      `\\b(?:void|${typePattern})\\s+([A-Za-z_]\\w*)\\s*\\(([^)]*)\\)\\s*\\{`,
      'g'
    ),
    (_m, fnName, rawParams) => {
      const cleanedParams = rawParams
        .split(',')
        .map((p: string) => p.trim())
        .filter(Boolean)
        .map((p: string) => {
          // Strip C++ parameter type qualifiers and keep param name + optional default
          const stripped = p
            .replace(/^(?:const\s+)?(?:unsigned\s+)?(?:long\s+long|int|float|double|long|short|bool|boolean|byte|char|String|uint8_t|uint16_t|uint32_t|int8_t|int16_t|int32_t|size_t|auto)\s*\*?\s*&?\s*/g, '')
            .replace(/\[\s*\]/g, '')
            .trim();
          return stripped;
        })
        .join(', ');
      return `function ${fnName}(${cleanedParams}) {`;
    }
  );

  // Convert function prototypes like `int readDist();` to empty
  code = code.replace(
    new RegExp(`^\\s*(?:void|${typePattern})\\s+[A-Za-z_]\\w*\\s*\\([^)]*\\)\\s*;`, 'gm'),
    ''
  );

  // Convert `const TYPE NAME = EXPR;` and `const TYPE NAME[] = { ... };`
  code = code.replace(
    new RegExp(`\\bconst\\s+${typePattern}\\s*\\*?\\s*([A-Za-z_]\\w*)\\s*(?:\\[[^\\]]*\\])?\\s*=\\s*\\{([^}]*)\\}`, 'g'),
    'const $1 = [$2]'
  );
  code = code.replace(
    new RegExp(`\\bconst\\s+${typePattern}\\s*\\*?\\s*([A-Za-z_]\\w*)\\s*=`, 'g'),
    'const $1 ='
  );

  // Convert mutable typed array declarations `int pins[] = {1, 2, 3};`
  code = code.replace(
    new RegExp(`\\b${typePattern}\\s+([A-Za-z_]\\w*)\\s*\\[[^\\]]*\\]\\s*=\\s*\\{([^}]*)\\}`, 'g'),
    'let $1 = [$2]'
  );

  // Convert uninitialized typed array declarations `int buf[4];`
  code = code.replace(
    new RegExp(`\\b${typePattern}\\s+([A-Za-z_]\\w*)\\s*\\[([^\\]]+)\\]\\s*;`, 'g'),
    'let $1 = new Array($2).fill(0);'
  );

  // Convert typed variable declarations in `for (int i = 0; ...)` and statements
  code = code.replace(
    new RegExp(`\\b${typePattern}\\s+([A-Za-z_]\\w*)\\s*(?=[=,;)])`, 'g'),
    'let $1'
  );

  // Strip numeric literal suffixes like 1000UL, 3.14f, 50L
  code = code.replace(/\b(\d+(?:\.\d+)?)(?:UL|LU|LL|UL|U|L|f|F)\b/g, '$1');

  // Support C++ boolean literals/type helpers
  code = code.replace(/\bnullptr\b/g, 'null');

  // Support STM32 / RP2040 / Arduino analog pin aliases cleanly by converting known bare symbols to strings only if not declared
  const declaredVars = new Set<string>();
  const declMatches = code.matchAll(/\b(?:let|const|var|function)\s+([A-Za-z_]\w*)/g);
  for (const m of declMatches) {
    declaredVars.add(m[1]);
  }
  code = code.replace(/\b(PA\d{1,2}|PB\d{1,2}|PC\d{1,2}|GP\d{1,2}|D\d{1,2}|A\d)\b/g, (m) => {
    if (declaredVars.has(m)) return m;
    return `"${m}"`;
  });

  // Restore string literals
  code = code.replace(/__STR_TOK_(\d+)__/g, (_m, idx) => tokens[Number(idx)] ?? '""');

  // Add subtle warning if user uses blocking `while (true)`
  if (/\bwhile\s*\(\s*(?:true|1)\s*\)/.test(code)) {
    warnings.push('Avoid infinite while(true) loops inside setup()/loop(); use loop() iterations instead.');
  }

  return {
    jsCode: code,
    detectedLanguage: 'arduino-cpp',
    warnings,
  };
}
