/**
 * Turns replica/design/tokens.json into one file per surface.
 * `node scripts/generate.ts` writes them; `--check` fails when they are out of date.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { icons } from './icons.ts';

type Scheme = Record<string, string>;
type TypeRole = { size: number; line: number; weight: number; font: 'sans' | 'figures' };
type PairRule = [string, string[]] | [string, string[], string];
interface Tokens {
  color: { light: Scheme; dark: Scheme };
  pairRules: PairRule[];
  pairs: string[][];
  font: Record<string, string>;
  fontFiles: Record<string, string>;
  type: Record<string, TypeRole>;
  space: number[];
  radius: Record<string, number>;
  size: Record<string, number>;
  breakpoint: Record<string, number>;
  shadow: Record<string, string>;
  scrim: string;
  motion: Record<string, string>;
}

const root = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const designDir = join(root, 'replica/design');
const pkg = join(root, 'packages/design');
const tokensPath = join(designDir, 'tokens.json');
const raw = readFileSync(tokensPath, 'utf8');
const t = JSON.parse(raw) as Tokens;
const NOTE = 'Generated from replica/design/tokens.json by `pnpm generate`. Do not edit.';

const lightKeys = Object.keys(t.color.light);
const missing = lightKeys.filter((k) => !(k in t.color.dark)).concat(Object.keys(t.color.dark).filter((k) => !(k in t.color.light)));
if (missing.length) throw new Error(`Colours must exist in light and dark: ${missing.join(', ')}`);

const camel = (s: string) => s.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());
const pascal = (s: string) => camel(s).replace(/^./, (c) => c.toUpperCase());
const ms = (s: string) => Number.parseInt(s, 10);
const entries = <T>(o: Record<string, T>) => Object.entries(o);

// --- contrast pairs, written back into tokens.json -------------------------
const pairs = (['light', 'dark'] as const).flatMap((s) =>
  t.pairRules.flatMap(([fg, bgs, kind]) => bgs.map((bg) => [`${s}-${fg}`, `${s}-${bg}`, ...(kind ? [kind] : [])])),
);
const pairLines = pairs.map((p) => `    ${JSON.stringify(p).replaceAll('","', '", "')}`).join(',\n');
const tokensOut = raw.replace(/"pairs": \[[\s\S]*?\n? {0,2}\],\n( {2}"font")/, `"pairs": [\n${pairLines}\n  ],\n$1`);

// --- TypeScript theme ------------------------------------------------------
const obj = (o: Record<string, string | number>) =>
  `{\n${entries(o).map(([k, v]) => `  ${camel(k)}: ${typeof v === 'number' ? v : `'${v}'`},`).join('\n')}\n}`;
const bezier = /\(([^)]+)\)/.exec(t.motion.ease ?? '')?.[1]?.split(',').map(Number) ?? [];
const ts = `// ${NOTE}
export interface Colors {
${lightKeys.map((k) => `  ${camel(k)}: string;`).join('\n')}
}

export const light: Colors = ${obj(t.color.light)};

export const dark: Colors = ${obj(t.color.dark)};

export const type = {
${entries(t.type).map(([k, r]) => {
  const file = t.fontFiles[`${r.font}-${r.weight}`];
  if (!file) throw new Error(`No font file for type role ${k}`);
  return `  ${camel(k)}: { fontFamily: '${file}', fontSize: ${r.size}, lineHeight: ${r.line} },`;
}).join('\n')}
} as const;
export type TypeRole = keyof typeof type;

export const space = [${t.space.join(', ')}] as const;
export const radius = ${obj(t.radius)} as const;
export const size = ${obj(t.size)} as const;
export const breakpoint = ${obj(t.breakpoint)} as const;
export const shadow = ${obj(t.shadow)} as const;
export const scrim = '${t.scrim}';
export const motion = {
  instant: ${ms(t.motion.instant ?? '')},
  fast: ${ms(t.motion.fast ?? '')},
  base: ${ms(t.motion.base ?? '')},
  ease: [${bezier.join(', ')}],
} as const;
`;

// --- CSS and Tailwind ------------------------------------------------------
const cssColors = (s: Scheme, pad: string) => entries(s).map(([k, v]) => `${pad}--color-${k}: ${v};`).join('\n');
const css = `/* ${NOTE} */
:root {
  color-scheme: light;
${cssColors(t.color.light, '  ')}
  --font-sans: ${t.font.sans};
  --font-figures: ${t.font.figures};
${entries(t.type).map(([k, r]) => `  --type-${k}-size: ${r.size / 16}rem;\n  --type-${k}-line: ${r.line / 16}rem;\n  --type-${k}-weight: ${r.weight};`).join('\n')}
${t.space.map((v, i) => `  --space-${i}: ${v}px;`).join('\n')}
${entries(t.radius).map(([k, v]) => `  --radius-${k}: ${v}px;`).join('\n')}
${entries(t.size).map(([k, v]) => `  --size-${k}: ${v}px;`).join('\n')}
${entries(t.shadow).map(([k, v]) => `  --shadow-${k}: ${v};`).join('\n')}
  --scrim: ${t.scrim};
${entries(t.motion).map(([k, v]) => `  --motion-${k}: ${v};`).join('\n')}
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    color-scheme: dark;
${cssColors(t.color.dark, '    ')}
  }
}

:root[data-theme="dark"] {
  color-scheme: dark;
${cssColors(t.color.dark, '  ')}
}

@media (prefers-reduced-motion: reduce) {
  :root {
    --motion-instant: 0ms;
    --motion-fast: 0ms;
    --motion-base: 0ms;
  }
}
`;
const tailwind = `/* ${NOTE}
   Tailwind 4 mapping for apps/web. Usage:
     @import "tailwindcss";
     @import "./tokens.css";
     @import "./tailwind.css";
   Then: bg-surface text-text-muted text-title rounded-md p-4 */
@theme inline reference {
  --color-*: initial;
${lightKeys.map((k) => `  --color-${k}: var(--color-${k});`).join('\n')}
  --font-*: initial;
  --font-sans: var(--font-sans);
  --font-figures: var(--font-figures);
  --text-*: initial;
${entries(t.type).map(([k]) => `  --text-${k}: var(--type-${k}-size);\n  --text-${k}--line-height: var(--type-${k}-line);\n  --text-${k}--font-weight: var(--type-${k}-weight);`).join('\n')}
  --spacing: 4px;
  --radius-*: initial;
${entries(t.radius).map(([k]) => `  --radius-${k}: var(--radius-${k});`).join('\n')}
  --shadow-*: initial;
${entries(t.shadow).map(([k]) => `  --shadow-${k}: var(--shadow-${k});`).join('\n')}
  --breakpoint-*: initial;
${entries(t.breakpoint).map(([k, v]) => `  --breakpoint-${k}: ${v}px;`).join('\n')}
  --container-readable: var(--size-readable);
  --ease-standard: var(--motion-ease);
}
`;

// --- Swift and Kotlin ------------------------------------------------------
const hex = (v: string) => v.slice(1).toUpperCase();
const swift = `// ${NOTE}
import SwiftUI

/// Colours for light and dark. Live Activities and watch faces are always on black: use \`.dark\`.
public struct LogPalette: Sendable {
${lightKeys.map((k) => `    public let ${camel(k)}: Color`).join('\n')}

    public static let light = LogPalette(
${entries(t.color.light).map(([k, v]) => `        ${camel(k)}: Color(hex: 0x${hex(v)})`).join(',\n')}
    )
    public static let dark = LogPalette(
${entries(t.color.dark).map(([k, v]) => `        ${camel(k)}: Color(hex: 0x${hex(v)})`).join(',\n')}
    )
    public static func current(_ scheme: ColorScheme) -> LogPalette { scheme == .dark ? .dark : .light }
}

public enum LogMetrics {
${entries(t.size).map(([k, v]) => `    public static let ${camel(k)}: CGFloat = ${v}`).join('\n')}
${entries(t.radius).map(([k, v]) => `    public static let radius${pascal(k)}: CGFloat = ${v}`).join('\n')}
}

/// Font files must be listed under UIAppFonts in each target. Sizes scale with Dynamic Type.
public enum LogFont {
${entries(t.type).map(([k, r]) => `    public static let ${camel(k)} = Font.custom("${t.fontFiles[`${r.font}-${r.weight}`]}", size: ${r.size}, relativeTo: ${r.size >= 28 ? '.title' : r.size >= 20 ? '.title3' : r.size >= 17 ? '.body' : '.footnote'})`).join('\n')}
}

extension Color {
    init(hex: UInt32) {
        self.init(.sRGB, red: Double((hex >> 16) & 0xFF) / 255, green: Double((hex >> 8) & 0xFF) / 255, blue: Double(hex & 0xFF) / 255, opacity: 1)
    }
}
`;
const kotlin = `// ${NOTE}
package app.log.design

/** Colours as ARGB integers, so notifications, Glance widgets and Compose can all use them. */
class LogPalette(
${lightKeys.map((k) => `    val ${camel(k)}: Int,`).join('\n')}
) {
    companion object {
        val light = LogPalette(
${entries(t.color.light).map(([k, v]) => `            ${camel(k)} = 0xFF${hex(v)}.toInt(),`).join('\n')}
        )
        val dark = LogPalette(
${entries(t.color.dark).map(([k, v]) => `            ${camel(k)} = 0xFF${hex(v)}.toInt(),`).join('\n')}
        )
    }
}

/** Sizes in dp, text sizes in sp. */
object LogMetrics {
${entries(t.size).map(([k, v]) => `    const val ${camel(k)}Dp = ${v}`).join('\n')}
${entries(t.radius).map(([k, v]) => `    const val radius${pascal(k)}Dp = ${v}`).join('\n')}
${entries(t.type).map(([k, r]) => `    const val ${camel(k)}Sp = ${r.size}`).join('\n')}
}
`;

// --- icons -----------------------------------------------------------------
const core = join(dirname(createRequire(import.meta.url).resolve('@phosphor-icons/core')), '..');
const path = (name: string, weight: 'bold' | 'fill') => {
  const file = join(core, 'assets', weight, `${name}-${weight}.svg`);
  if (!existsSync(file)) throw new Error(`No Phosphor icon called ${name}`);
  const d = [...readFileSync(file, 'utf8').matchAll(/ d="([^"]+)"/g)].map((m) => m[1]);
  if (d.length !== 1) throw new Error(`Expected one path in ${name}-${weight}, found ${d.length}`);
  return d[0];
};
const iconTs = `// ${NOTE.replace('replica/design/tokens.json', 'scripts/icons.ts')}
// Phosphor Icons, MIT licence, copyright (c) 2023 Phosphor Icons. Paths on a 256 grid.
export const iconPaths = {
${entries(icons).map(([k, name]) => `  ${k}: { line: '${path(name, 'bold')}', fill: '${path(name, 'fill')}' },`).join('\n')}
} as const;
export type IconName = keyof typeof iconPaths;
`;

// --- splash screen (S01): a still strip of seven bars -----------------------
function png(width: number, height: number, pixel: (x: number, y: number) => [number, number, number, number]): Buffer {
  const chunk = (name: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(name, 'ascii'), data]);
    const length = Buffer.alloc(4);
    const sum = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    sum.writeUInt32BE(crc32(body) >>> 0);
    return Buffer.concat([length, body, sum]);
  };
  const rows = Buffer.alloc(height * (width * 4 + 1));
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) rows.set(pixel(x, y), y * (width * 4 + 1) + 1 + x * 4);
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
const BARS = [0.45, 0.7, 1, 0.85, 0.95, 0.6, 0.75];
const [barW, gap, tall, corner] = [54, 30, 360, 10];
function splash(color: string): Buffer {
  const rgb = [1, 3, 5].map((i) => Number.parseInt(color.slice(i, i + 2), 16)) as [number, number, number];
  return png(BARS.length * barW + (BARS.length - 1) * gap, tall, (x, y) => {
    const bar = Math.floor(x / (barW + gap));
    const left = x - bar * (barW + gap);
    const top = tall - Math.round(BARS[bar]! * tall);
    // Rounded top corners, like the bars of the strip.
    const dx = Math.max(0, corner - left, left - (barW - 1 - corner));
    const dy = Math.max(0, top + corner - y);
    const inside = left < barW && y >= top && dx * dx + dy * dy <= corner * corner;
    return [...rgb, inside ? 255 : 0];
  });
}
const assets = join(root, 'apps/mobile/assets');

// --- write or check --------------------------------------------------------
const files: [string, string | Buffer][] = [
  [join(assets, 'splash-light.png'), splash(t.color.light.ink!)],
  [join(assets, 'splash-dark.png'), splash(t.color.dark.ink!)],
  [tokensPath, tokensOut],
  [join(designDir, 'tokens.css'), css],
  [join(designDir, 'tailwind.css'), tailwind],
  [join(pkg, 'src/theme/tokens.generated.ts'), ts],
  [join(pkg, 'src/theme/icons.generated.ts'), iconTs],
  [join(pkg, 'native/swift/LogTokens.swift'), swift],
  [join(pkg, 'native/kotlin/LogTokens.kt'), kotlin],
];
const check = process.argv.includes('--check');
const stale = files.filter(([f, c]) => !existsSync(f) || !readFileSync(f).equals(Buffer.from(c)));
if (check) {
  if (stale.length) {
    console.error(`Out of date, run pnpm generate:\n${stale.map(([f]) => `  ${relative(root, f)}`).join('\n')}`);
    process.exit(1);
  }
  console.log(`${files.length} generated files are up to date`);
} else {
  for (const [f, c] of stale) {
    mkdirSync(dirname(f), { recursive: true });
    writeFileSync(f, c);
  }
  console.log(stale.length ? stale.map(([f]) => `wrote ${relative(root, f)}`).join('\n') : 'nothing changed');
}
