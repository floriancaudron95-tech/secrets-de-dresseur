import sys, glob, os
from PIL import Image, ImageDraw
d = sys.argv[1]; cols = int(sys.argv[2]) if len(sys.argv) > 2 else 4; w = int(sys.argv[3]) if len(sys.argv) > 3 else 270
files = sorted(glob.glob(os.path.join(d, 'f*.png')))
ims = [Image.open(f).convert('RGB') for f in files]
h = int(w * 1920 / 1080)
rows = (len(ims) + cols - 1) // cols
sheet = Image.new('RGB', (cols * (w + 6), rows * (h + 26)), (30, 30, 30))
dr = ImageDraw.Draw(sheet)
for k, (f, im) in enumerate(zip(files, ims)):
    x, y = (k % cols) * (w + 6), (k // cols) * (h + 26)
    sheet.paste(im.resize((w, h), Image.LANCZOS), (x, y + 22))
    fr = int(os.path.basename(f)[1:6]); dr.text((x + 4, y + 4), f'{fr}  {fr/30:.2f}s', fill=(255, 255, 0))
sheet.save(os.path.join(d, 'sheet.png')); print(sheet.size)
