"""The skin of the menus: the sculpted parts of tools/kit (3D, drawn by kit.py, packed by pack.py) are written into the head of src/ui/game.css.
   python3 -I tools/skin.py   Everything is made by those files: nothing is taken from anywhere."""
import re, pathlib, json
root = pathlib.Path(__file__).resolve().parent; here = root.parent / 'src/ui/game.css'
out = {k: f'url("{v}")' for k, v in json.loads((root / 'kit/kit.json').read_text()).items()}
css = here.read_text(); block = '/*<skin (tools/skin.py)>*/\n:root { ' + '\n  '.join(f'--k-{k}: {v};' for k, v in out.items()) + ' }\n/*</skin>*/'
css = re.sub(r'/\*<skin.*?</skin>\*/', lambda _: block, css, flags=re.S); here.write_text(css); print(len(out), 'parts', sum(map(len, out.values())) // 1024, 'KB')
