"""Build the shareable downloads into ../dist:

  Frosty-Cards-Art.zip           Chrome / Edge (Manifest V3)
  Frosty-Cards-Art-Firefox.xpi   Firefox (Manifest V2)

Both use the same content.js and card-data.js. Run:  python package.py
"""
import json, os, zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(HERE, '..', 'dist')
SHARED = ['content.js', 'card-data.js']

BUILDS = {
    'Frosty-Cards-Art.zip': {'manifest.json': 'manifest.json', 'README.md': 'README.md'},
    'Frosty-Cards-Art-Firefox.xpi': {'manifest.json': 'manifest.firefox.json', 'README.md': 'README-firefox.md'},
}

chrome_v = json.load(open(os.path.join(HERE, 'manifest.json')))['version']
firefox_v = json.load(open(os.path.join(HERE, 'manifest.firefox.json')))['version']
assert chrome_v == firefox_v, f'versions differ: Chrome {chrome_v}, Firefox {firefox_v}'

os.makedirs(DIST, exist_ok=True)
for out, renamed in BUILDS.items():
    path = os.path.join(DIST, out)
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as z:
        for name in SHARED:
            z.write(os.path.join(HERE, name), name)
        for name, src in renamed.items():
            z.write(os.path.join(HERE, src), name)
    print(out, chrome_v, sorted(zipfile.ZipFile(path).namelist()))
