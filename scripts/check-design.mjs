import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

// These checks catch a few recurring visual patterns. They cannot judge authorship
// or replace a visual review of hierarchy, density and responsive layouts.
const root = path.resolve('src');
const rules = [
  {
    pattern: /\bbg-gradient-(?:to-[a-z]+|radial|conic)\b|\b(?:linear|radial|conic)-gradient\s*\(/g,
    message: 'Use the shared surface and accent colors for decorative backgrounds.'
  },
  {
    pattern: />\s*(?:[\p{Emoji_Presentation}]|[\p{Extended_Pictographic}]\uFE0F)/gu,
    message: 'Use a consistent interface icon in place of a decorative emoji.'
  },
  {
    pattern: /[✅💡✨🚀🎉🔥💾🔗]/gu,
    message: 'Use plain interface copy or a consistent icon for status and actions.'
  },
  {
    pattern: /\b(?:shadow-2xl|shadow-\[0_\d+px_\d+px)\b/g,
    message: 'Use the shared modal shadow token for consistent elevation.'
  },
];

async function sourceFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(entries.map(async (entry) => {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(file);
    return /\.(?:jsx|tsx|css)$/.test(entry.name) ? [file] : [];
  }));
  return files.flat();
}

let count = 0;
for (const file of await sourceFiles(root)) {
  if (file.endsWith('index.css') || file.endsWith('DatabaseContext.jsx')) continue;
  const source = await readFile(file, 'utf8');
  const sourceLines = source.split('\n');
  for (const rule of rules) {
    rule.pattern.lastIndex = 0;
    for (const match of source.matchAll(rule.pattern)) {
      const line = source.slice(0, match.index).split('\n').length;
      const sourceLine = sourceLines[line - 1];
      if (/design-check-ignore:\s*\S.+/.test(sourceLine)) continue;
      console.error(`${path.relative(process.cwd(), file)}:${line}  ${rule.message}`);
      count++;
    }
  }
}

if (count) {
  console.error(`Design check found ${count} issue(s).`);
  process.exitCode = 1;
} else {
  console.log('Design check passed. Visual review is still required.');
}
