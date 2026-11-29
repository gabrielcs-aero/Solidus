#!/usr/bin/env python3
"""Build FOpenTool's single-file app from its sources.

    python build.py          join src/head.html, src/js/*.js (in name order) and src/tail.html into index.html
    python build.py --check  exit 1 if index.html is not what the sources build (nothing is written)

The parts are concatenated byte for byte, so each file keeps its own trailing newline. No dependencies beyond Python 3.
Edit the files under src/, run this, and commit both the sources and the built index.html (the file people open and the
claude.ai artifact are the built index.html)."""
import pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / 'src'


def build_text():
    parts = [SRC / 'head.html', *sorted((SRC / 'js').glob('*.js')), SRC / 'tail.html']
    return b''.join(p.read_bytes() for p in parts)


def main():
    out = ROOT / 'index.html'
    data = build_text()
    if '--check' in sys.argv:
        same = out.exists() and out.read_bytes() == data
        print('index.html is up to date' if same else 'index.html differs from the sources: run python build.py')
        sys.exit(0 if same else 1)
    out.write_bytes(data)
    print(f'wrote {out.name} ({len(data):,} bytes) from {len(list((SRC / "js").glob("*.js")))} script files')


if __name__ == '__main__':
    main()
