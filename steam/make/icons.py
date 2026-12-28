"""The other kinds of icon file, from the PNGs that icons.mjs makes."""
import os
from PIL import Image
d = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'icons')
big = Image.open(f'{d}/icon_1024.png').convert('RGBA')
big.resize((256, 256), Image.LANCZOS).save(f'{d}/shortcut_icon.ico', sizes=[(n, n) for n in (16, 24, 32, 48, 64, 128, 256)])
big.save(f'{d}/mac_icon.icns')
Image.open(f'{d}/icon_184.png').convert('RGB').save(f'{d}/app_icon_184x184.jpg', quality=95)
os.replace(f'{d}/icon_512.png', f'{d}/shortcut_icon_512x512.png')
os.remove(f'{d}/icon_184.png'); os.remove(f'{d}/icon_1024.png')
