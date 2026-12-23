"""Dibuja los íconos de PyFis: el camino de puntos de un lanzamiento y la pelota.

Sale la misma marca que muestra la app (LogoMark en src/ui/kit.jsx) para la
pestaña del navegador, la pantalla de inicio del celular y el APK.

Uso:  python scripts/armar_iconos.py   (necesita Pillow)
"""
from pathlib import Path
from PIL import Image, ImageDraw

RAIZ = Path(__file__).resolve().parents[1]
RES = RAIZ / 'android' / 'app' / 'src' / 'main' / 'res'
NOCHE, AMARILLO, NARANJA = '#15233F', '#FFD166', '#F26B3A'
# x, y, radio y color, en la misma cuadrícula de 32 que usa el logo.
PUNTOS = [(3.5, 25, 1.9, AMARILLO), (7, 17.2, 2.1, AMARILLO), (11.8, 11.6, 2.3, AMARILLO), (17.6, 9.2, 2.5, AMARILLO), (25, 12.6, 5.2, NARANJA)]
CENTRO, ANCHO = (15.9, 17), 28.6
FINO = 8  # se dibuja más grande y se achica: bordes limpios sin depender de nada más


def icono(lado, ocupa, forma):
    """`ocupa`: parte del ancho que toma la marca. `forma`: cuadro, redondo, lleno o nada."""
    n = lado * FINO
    img = Image.new('RGBA', (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if forma == 'lleno':
        d.rectangle((0, 0, n, n), fill=NOCHE)
    elif forma == 'redondo':
        d.ellipse((0, 0, n - 1, n - 1), fill=NOCHE)
    elif forma == 'cuadro':
        d.rounded_rectangle((0, 0, n - 1, n - 1), radius=n * .22, fill=NOCHE)
    k = n * ocupa / ANCHO
    for x, y, r, color in PUNTOS:
        cx, cy = n / 2 + (x - CENTRO[0]) * k, n / 2 + (y - CENTRO[1]) * k
        d.ellipse((cx - r * k, cy - r * k, cx + r * k, cy + r * k), fill=color)
    return img.resize((lado, lado), Image.LANCZOS)


def guardar(img, ruta):
    img.save(ruta, optimize=True)
    print(ruta.relative_to(RAIZ).as_posix(), img.size[0], ruta.stat().st_size, 'bytes')


for lado in (192, 512):
    guardar(icono(lado, .68, 'cuadro'), RAIZ / 'public' / 'icons' / f'icon-{lado}.png')
    guardar(icono(lado, .56, 'lleno'), RAIZ / 'public' / 'icons' / f'icon-maskable-{lado}.png')
for nombre, escala in (('mdpi', 1), ('hdpi', 1.5), ('xhdpi', 2), ('xxhdpi', 3), ('xxxhdpi', 4)):
    carpeta = RES / f'mipmap-{nombre}'
    guardar(icono(int(48 * escala), .68, 'cuadro'), carpeta / 'ic_launcher.png')
    guardar(icono(int(48 * escala), .62, 'redondo'), carpeta / 'ic_launcher_round.png')
    guardar(icono(int(108 * escala), .46, 'nada'), carpeta / 'ic_launcher_foreground.png')

escala = 48 * .7 / ANCHO
circulos = ''.join(f'\n  <circle cx="{24 + (x - CENTRO[0]) * escala:.2f}" cy="{24 + (y - CENTRO[1]) * escala:.2f}" r="{r * escala:.2f}" fill="{c}"/>' for x, y, r, c in PUNTOS)
(RAIZ / 'public' / 'favicon.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">\n  <rect width="48" height="48" rx="10.5" fill="{NOCHE}"/>{circulos}\n</svg>\n', encoding='utf-8', newline='\n')
