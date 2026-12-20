from pathlib import Path
from PIL import Image
keys=['hero-yard-ready','ready','ren','leo','kai','dan','theo','nikita','sasha','rival-a','rival-b','keeper-home','keeper-away']
root=Path('art/yard-anime')
atlas=Image.new('RGBA',(48*5,56*3))
for j,key in enumerate(keys):
 src=Image.open(root/(key+'.webp')).convert('RGBA')
 src.thumbnail((48,56),Image.Resampling.LANCZOS)
 atlas.paste(src,((j%5)*48+(48-src.width)//2,(j//5)*56+56-src.height))
atlas.save(root/'derby-stance-atlas.webp','WEBP',method=6,quality=78)
print((root/'derby-stance-atlas.webp').stat().st_size)
