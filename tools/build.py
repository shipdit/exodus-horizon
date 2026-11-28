#!/usr/bin/env python3
"""EXODUS: HORIZON build: concatenates src modules (order from src/build.json)
into one strict-mode closure inside src/template.html -> dist/index.html."""
import datetime
import json
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')
DIST = os.environ.get('EH_DIST') or os.path.join(ROOT, 'dist')  # EH_DIST lets parallel workers build elsewhere


def read(path):
    with open(path, 'r', encoding='utf-8') as f:
        return f.read()


def main():
    cfg = json.loads(read(os.path.join(SRC, 'build.json')))
    version = cfg['version']
    try:
        commit = subprocess.check_output(
            ['git', 'rev-parse', '--short', 'HEAD'], cwd=ROOT,
            stderr=subprocess.DEVNULL).decode().strip()
    except Exception:
        commit = 'nogit'
    built = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%MZ')

    parts = []
    for name in cfg['modules']:
        path = os.path.join(SRC, name)
        if not os.path.exists(path):
            sys.exit('build: missing module ' + name)
        parts.append('// ==== %s ====\n%s' % (name, read(path)))
    js = "(function(){'use strict';\n" + '\n'.join(parts) + '\n})();'
    js = (js.replace('__VERSION__', version)
            .replace('__COMMIT__', commit)
            .replace('__BUILT__', built))

    os.makedirs(DIST, exist_ok=True)
    js_path = os.path.join(DIST, 'game.js')
    with open(js_path, 'w', encoding='utf-8') as f:
        f.write(js)
    # Fast syntax gate before we ever open a browser.
    try:
        subprocess.check_output(['node', '--check', js_path], stderr=subprocess.STDOUT)
    except FileNotFoundError:
        pass
    except subprocess.CalledProcessError as e:
        sys.stdout.write(e.output.decode())
        sys.exit('build: syntax error')

    html = read(os.path.join(SRC, 'template.html'))
    html = html.replace('__VERSION__', version).replace('/*__JS__*/', js.replace('</script', '<\\/script'))
    out = os.path.join(DIST, 'index.html')
    with open(out, 'w', encoding='utf-8') as f:
        f.write(html)
    os.remove(js_path)
    try:
        subprocess.check_call([sys.executable, os.path.join(ROOT, 'tools', 'index.py')])
    except Exception as e:
        print('index: skipped', e)
    print('build ok: %s  v%s %s %s  (%d modules, %.1f KB)' % (
        os.path.relpath(out, ROOT), version, commit, built,
        len(cfg['modules']), len(html) / 1024.0))


if __name__ == '__main__':
    main()
