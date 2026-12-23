# Portrait renderer

Renders the people of the game as living Romans. Needs Python 3.13 and a kit folder that is not in the repo (about 700 MB unpacked).

```
python3.13 -m venv kit/bv && kit/bv/bin/pip install bpy pillow      # Blender as a Python module
```

- MPFB add-on (extensions.blender.org, `mpfb`), unzipped to `kit/addon`: only its data is used (head mesh and face genes)
- `makehuman_system_assets_cc0.zip` (files.makehumancommunity.org), unzipped to `kit/data`: skins, eyes, brows, lashes

MakeHuman releases the mesh, genes, skins and other assets under CC0, and claims nothing over renders made from them.
Use only the packs whose file name ends in `_cc0`; the `cc-by` ones need credit.

`PORTRAIT_KIT=/path/to/kit kit/bv/bin/python sample.py 0 1 2 3 4 5` renders six samples, about 30 seconds each on two cores.

- `head.py`: reads the mesh, applies age and genes, skin, eyes, light and backdrop
- `roman.py`: hair, beards, tunic, toga and mantle, and `make()`, which draws one person
- `cast.py OUT_DIR PART PARTS`: the whole cast in layers. Run it in several processes (PART 0..PARTS-1); it skips what is already made. About an hour and a half on four cores
- `pack.py OUT_DIR ../../src/ui/cast`: packs the layers as webp for the game (about 3 MB)

To add a hairstyle, beard or dress: add it to the tables in `cast.py`, render and pack it, then name it in `src/ui/looks.ts`. `tests/r535.test.ts` checks that every choice has its picture.
