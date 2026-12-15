import { spawnSync } from 'node:child_process';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, watch: null, hmr: false, ws: false }, appType: 'custom' });
let manifest;
try {
  const { fightArtManifest } = await vite.ssrLoadModule('/src/games/fight/fighterArt.ts');
  const { musicUrl } = await vite.ssrLoadModule('/src/engine/soundManager.ts');
  manifest = { ...fightArtManifest, music: [musicUrl('fight'), musicUrl('select')] };
} finally {
  await vite.close();
}

const checker = String.raw`
import json
import sys
from pathlib import Path
from urllib.parse import urlsplit
from PIL import Image

manifest = json.load(sys.stdin)
root = Path(sys.argv[1])
failed = False
size = 0

def check(label, assets, image=True):
    global failed, size
    errors = []
    for asset in assets:
        path = root / urlsplit(asset["src"]).path.lstrip("/")
        cell = asset.get("cell")
        try:
            size += path.stat().st_size
            if image:
                with Image.open(path) as art:
                    art.load()
                    if cell and art.size != (cell * 4, cell):
                        raise ValueError(f"{art.width}x{art.height}, expected {cell * 4}x{cell}")
            elif path.stat().st_size == 0:
                raise ValueError("empty file")
        except (OSError, ValueError) as error:
            errors.append(f"{path}: {error}")
    if errors:
        failed = True
        print(f"FAIL {label}")
        print(*errors, sep="\n")
    else:
        print(f"OK {label} ({len(assets)} files)")

for fighter, assets in manifest["fighters"].items():
    check(fighter, assets)
check("backgrounds", [{"src": src} for src in manifest["backgrounds"]])
check("music", [{"src": src} for src in manifest["music"]], image=False)
print(f"Total: {size:,} bytes")
sys.exit(1 if failed else 0)
`;

const result = spawnSync(process.env.PYTHON || 'python', ['-c', checker, process.argv[2] ?? 'public'], {
  input: JSON.stringify(manifest),
  encoding: 'utf8',
});
if (result.stdout) process.stdout.write(result.stdout);
if (result.stderr) process.stderr.write(result.stderr);
if (result.error) console.error(result.error.message);
process.exitCode = result.status ?? 1;
