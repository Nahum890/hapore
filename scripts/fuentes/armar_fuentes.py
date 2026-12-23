"""Arma las fuentes de PyFis a partir de Barlow (licencia OFL 1.1).

Por qué existe: las versiones web de Barlow reparten los caracteres guaraníes en
varios archivos y no traen la g con tilde (g̃). El navegador la dibujaba con otra
letra. Acá se juntan en un solo archivo por peso: latín + ĩ ũ ẽ ỹ + g̃ compuesta,
y el puso (’) con espacio de letra.

Uso:  npm i --no-save @fontsource/barlow @fontsource/barlow-semi-condensed
      python scripts/fuentes/armar_fuentes.py
"""
import sys
from pathlib import Path
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

sys.stdout.reconfigure(encoding='utf-8')  # la consola de Windows no conoce ỹ ni g̃
RAIZ = Path(__file__).resolve().parents[2]
ORIGEN = RAIZ / 'node_modules' / '@fontsource'
DESTINO = RAIZ / 'src' / 'ui' / 'fonts'
FUENTES = [('barlow', 500), ('barlow', 700), ('barlow', 800), ('barlow-semi-condensed', 600)]
COPIAR = 'ĨĩŨũẼẽỸỹ\u0303'
TILDE = 0x0303
PUSO = 0x2019


def dibujar(origen, nombre, pen, dx=0, dy=0):
    grabado = DecomposingRecordingPen(origen.getGlyphSet())
    origen.getGlyphSet()[nombre].draw(grabado)
    grabado.replay(TransformPen(pen, (1, 0, 0, 1, dx, dy)))


def agregar(fuente, nombre, glifo, avance):
    fuente['glyf'][nombre] = glifo
    fuente['hmtx'][nombre] = (avance, getattr(glifo, 'xMin', 0) or 0)


def caja(fuente, nombre):
    g = fuente['glyf'][nombre]
    g.recalcBounds(fuente['glyf'])
    return g.xMin, g.yMin, g.xMax, g.yMax


def armar(familia, peso):
    carpeta = ORIGEN / familia / 'files'
    latin = TTFont(carpeta / f'{familia}-latin-{peso}-normal.woff2')
    viet = TTFont(carpeta / f'{familia}-vietnamese-{peso}-normal.woff2')
    assert latin['head'].unitsPerEm == viet['head'].unitsPerEm
    cl, cv = latin.getBestCmap(), viet.getBestCmap()
    nuevos = {}
    for letra in COPIAR:
        cod = ord(letra)
        if cod in cl:
            continue
        nombre, avance, dx = f'uni{cod:04X}', viet['hmtx'][cv[cod]][0], 0
        if letra in 'ĩĨ':
            # La tilde es más ancha que la i y tapaba el espacio: «peteĩ app» se
            # leía «peteĩapp». En guaraní muchas palabras terminan en ĩ.
            x0, _, x1, _ = caja(viet, cv[cod])
            em = viet['head'].unitsPerEm
            dx = max(0, round(-em * .01) - x0)
            avance = max(avance + dx, x1 + dx + round(em * .035))
        pen = TTGlyphPen(None)
        dibujar(viet, cv[cod], pen, dx=dx)
        agregar(latin, nombre, pen.glyph(), avance)
        nuevos[cod] = nombre
    tilde = nuevos.get(TILDE) or cl[TILDE]
    tx0, ty0, tx1, _ = caja(latin, tilde)
    # La separación entre letra y tilde se copia de ã (minúscula) y Ã (mayúscula).
    for base, molde, molde_base, nombre in (('g', 'ã', 'a', 'gtilde'), ('G', 'Ã', 'A', 'Gtilde')):
        gb, gm, ga = cl[ord(base)], cl[ord(molde)], cl[ord(molde_base)]
        bx0, _, bx1, by1 = caja(latin, gb)
        alto_tilde = caja(latin, tilde)[3] - ty0
        separacion = max(caja(latin, gm)[3] - caja(latin, ga)[3] - alto_tilde, 0)
        pen = TTGlyphPen(None)
        dibujar(latin, gb, pen)
        dibujar(latin, tilde, pen, dx=(bx0 + bx1) / 2 - (tx0 + tx1) / 2, dy=by1 + separacion - ty0)
        agregar(latin, nombre, pen.glyph(), latin['hmtx'][gb][0])
    # En guaraní el puso (’) es una letra (mba’e, va’ekue). Barlow lo pega a la
    # vocal como apóstrofo; esta copia no entra en esas reglas y respira un poco.
    aire = round(latin['head'].unitsPerEm * .035)
    pen = TTGlyphPen(None)
    dibujar(latin, cl[PUSO], pen, dx=aire)
    agregar(latin, 'puso', pen.glyph(), latin['hmtx'][cl[PUSO]][0] + 2 * aire)
    nuevos[PUSO] = 'puso'
    for tabla in latin['cmap'].tables:
        if tabla.isUnicode():
            tabla.cmap.update(nuevos)
    # Regla «g + tilde = g̃», sumada a las que la fuente ya trae.
    previo = latin['GSUB'] if 'GSUB' in latin else None
    fea = f"languagesystem DFLT dflt; languagesystem latn dflt; feature ccmp {{ sub {cl[ord('g')]} {tilde} by gtilde; sub {cl[ord('G')]} {tilde} by Gtilde; }} ccmp;"
    addOpenTypeFeaturesFromString(latin, fea, tables=['GSUB'])
    if previo is not None:
        nueva, vieja = latin['GSUB'].table, previo.table
        corrimiento = len(vieja.LookupList.Lookup)
        vieja.LookupList.Lookup.extend(nueva.LookupList.Lookup)
        vieja.LookupList.LookupCount = len(vieja.LookupList.Lookup)
        registro = nueva.FeatureList.FeatureRecord[0]
        registro.Feature.LookupListIndex = [i + corrimiento for i in registro.Feature.LookupListIndex]
        indice = len(vieja.FeatureList.FeatureRecord)
        vieja.FeatureList.FeatureRecord.append(registro)
        vieja.FeatureList.FeatureCount = indice + 1
        for guion in vieja.ScriptList.ScriptRecord:
            idiomas = [guion.Script.DefaultLangSys] + [r.LangSys for r in guion.Script.LangSysRecord]
            for idioma in filter(None, idiomas):
                idioma.FeatureIndex.append(indice)
                idioma.FeatureCount = len(idioma.FeatureIndex)
        latin['GSUB'] = previo
    corto = 'PyFis Sans' if familia == 'barlow' else 'PyFis Sans Condensed'
    for registro in latin['name'].names:
        if registro.nameID in (1, 3, 4, 6, 16):
            texto = f'{corto} {peso}' if registro.nameID != 6 else f"{corto.replace(' ', '')}-{peso}"
            registro.string = texto
    latin.flavor = 'woff2'
    salida = DESTINO / f"{'pyfis-sans' if familia == 'barlow' else 'pyfis-sans-condensed'}-{peso}.woff2"
    latin.save(salida)
    print(salida.name, salida.stat().st_size, 'bytes; agregados', ''.join(chr(c) for c in nuevos if c not in (TILDE, PUSO)), 'g̃ G̃ ’')


for familia, peso in FUENTES:
    armar(familia, peso)
licencia = (ORIGEN / 'barlow' / 'LICENSE').read_text(encoding='utf-8')
(DESTINO / 'LICENCIA-OFL.txt').write_text('PyFis Sans es una modificación de Barlow (The Barlow Project Authors).\nCambios: caracteres guaraníes en un solo archivo, g con tilde compuesta y puso espaciado.\n\n' + licencia, encoding='utf-8')
