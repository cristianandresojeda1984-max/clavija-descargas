#!/usr/bin/env python3
"""Video de ATR (Almacenes y Tiendas de Rosario): pantallas dibujadas, datos inventados.
Uso: python3 atr.py [--muestras] [--solo-tiempos]
Desarrollado por Cristian Ojeda"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import motor
from motor import W, H, fuente, suave, rebote, envolver, CREMA, GRIS, WEB1, WEB2, WEB3
from PIL import Image, ImageDraw, ImageFilter

V = '/home/user/videos'
VERDE = (34, 179, 120)
NARANJA = (245, 140, 50)
CARBON = (40, 46, 56)
GRIS2 = (120, 128, 142)
LINEA = (226, 230, 238)


# ---------------- logo: toldo de almacén + ATR
def logo_atr(tam=1024):
    ico = '/home/user/videos/atr-cap/icon.png'
    if os.path.exists(ico):   # ícono real del programa (build/icon.png)
        return Image.open(ico).convert('RGBA').resize((tam, tam), Image.LANCZOS)
    im = Image.new('RGBA', (tam, tam), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, tam - 1, tam - 1], radius=int(tam * 0.22), fill=(250, 251, 253, 255))
    # toldo a rayas
    y0, y1 = tam * 0.16, tam * 0.40
    n = 5; ancho = tam * 0.76 / n; x0 = tam * 0.12
    for k in range(n):
        col = VERDE if k % 2 == 0 else (255, 255, 255)
        xa = x0 + k * ancho
        d.rectangle([xa, y0, xa + ancho, y1 - tam * 0.05], fill=col + (255,))
        d.pieslice([xa, y1 - tam * 0.11, xa + ancho, y1 + tam * 0.01], 0, 180, fill=col + (255,))
    d.rectangle([x0, y0, x0 + n * ancho, y0 + tam * 0.03], fill=(20, 120, 80, 255))
    d.rectangle([x0, y0, x0 + n * ancho, y1 - tam * 0.05], outline=(20, 120, 80, 255), width=max(1, int(tam * 0.012)))
    f = fuente('x', int(tam * 0.33)); txt = 'ATR'
    w = f.getlength(txt)
    d.text(((tam - w) / 2, tam * 0.47), txt, font=f, fill=CARBON + (255,))
    return im


def marca(d, x, y, tam, alfa=255, claro=False):
    f = fuente('x', tam)
    col = (236, 240, 246) if claro else CARBON
    d.text((x, y), 'ATR', font=f, fill=col + (alfa,))
    return x + f.getlength('ATR')


# ---------------- ventana del programa
VW, VH = 880, 600
def ventana_base(titulo, estado=None):
    v = Image.new('RGB', (VW, VH), (244, 246, 250)); d = ImageDraw.Draw(v, 'RGBA')
    d.rounded_rectangle([0, 0, VW - 1, 56], radius=22, fill=(255, 255, 255, 255)); d.rectangle([0, 34, VW - 1, 56], fill=(255, 255, 255, 255))
    d.line([(0, 56), (VW, 56)], fill=LINEA + (255,), width=2)
    lg = logo_atr(34)
    v.paste(lg, (18, 11), lg)
    x = marca(d, 62, 14, 24)
    d.text((x + 16, 18), titulo, font=fuente('m', 20), fill=GRIS2 + (255,))
    if estado:
        txt, col = estado; f = fuente('s', 18); w = f.getlength(txt)
        d.rounded_rectangle([VW - w - 60, 13, VW - 18, 43], radius=15, fill=col + (40,))
        d.ellipse([VW - w - 48, 22, VW - w - 36, 34], fill=col + (255,))
        d.text((VW - w - 28, 16), txt, font=f, fill=col + (255,))
    return v, d

MASC_V = Image.new('L', (VW, VH), 0)
ImageDraw.Draw(MASC_V).rounded_rectangle([0, 0, VW - 1, VH - 1], radius=22, fill=255)
def con_sombra(im, v, x, y, alfa=1.0):
    s = Image.new('L', (v.width + 120, v.height + 120), 0)
    ImageDraw.Draw(s).rounded_rectangle([60, 76, 60 + v.width, 76 + v.height], radius=26, fill=170)
    s = s.filter(ImageFilter.GaussianBlur(30))
    if alfa < 1: s = s.point(lambda q: int(q * alfa))
    im.paste((0, 0, 0), (x - 60, y - 60), s)
    m = MASC_V if alfa >= 1 else MASC_V.point(lambda q: int(q * alfa))
    im.paste(v, (x, y), m)

def pesos(n):
    return '$ ' + f'{n:,.0f}'.replace(',', '.')

def fila(d, y, a, izq, medio, der, resalta=None, sub=None):
    fondo = (255, 255, 255, int(255 * a)) if not resalta else resalta + (int(40 * a),)
    d.rounded_rectangle([40, y, VW - 40, y + 56], radius=14, fill=fondo, outline=(LINEA + (int(255 * a),)) if not resalta else resalta + (int(160 * a),), width=2)
    d.text((64, y + (9 if sub else 15)), izq, font=fuente('m', 22), fill=CARBON + (int(255 * a),))
    if sub: d.text((64, y + 33), sub, font=fuente('r', 16), fill=GRIS2 + (int(255 * a),))
    if medio: d.text((VW - 330, y + 15), medio, font=fuente('m', 22), fill=GRIS2 + (int(255 * a),))
    f = fuente('s', 22); d.text((VW - 64 - f.getlength(der), y + 15), der, font=f, fill=CARBON + (int(255 * a),))


# ---------------- escenas
ITEMS = [('Yerba 1 kg', 1, 4200), ('Leche entera 1 L', 2, 1350), ('Queso cremoso', None, 9800), ('Pan lactal', 1, 2900)]

def esc_venta(t, prog):
    v, d = ventana_base('Caja 1 · Venta', ('Caja abierta', VERDE))
    d.text((40, 76), 'Venta en curso', font=fuente('x', 30), fill=(30, 36, 46, 255))
    n = min(len(ITEMS), int(prog / 0.16) + 1) if prog > 0.02 else 0
    total = 0
    for k in range(n):
        nom, cant, pr = ITEMS[k]
        a = suave((prog - 0.02 - 0.16 * k) / 0.08)
        y = 124 + k * 66
        if cant is None:
            fila(d, y, a, nom, '0,350 kg', pesos(pr * 0.35), sub='pesado en la balanza')
            total += pr * 0.35
        else:
            fila(d, y, a, nom, f'x {cant}', pesos(pr * cant))
            total += pr * cant
    # rayo del lector
    if 0.02 < prog < 0.66:
        ph = (prog * 6) % 1
        yy = 124 + (n - 1) * 66 + 28
        d.rectangle([40, yy - 2, VW - 40, yy + 2], fill=(230, 60, 60, int(160 * math.sin(ph * math.pi))))
    d.line([(40, 398), (VW - 40, 398)], fill=LINEA + (255,), width=2)
    d.text((40, 412), 'Total', font=fuente('s', 26), fill=GRIS2 + (255,))
    f = fuente('x', 40); txt = pesos(total); d.text((VW - 40 - f.getlength(txt), 406), txt, font=f, fill=CARBON + (255,))
    b = suave((prog - 0.62) / 0.08)
    if b > 0:
        d.rounded_rectangle([40, VH - 96, 330, VH - 40], radius=28, fill=VERDE + (int(255 * b),))
        d.text((74, VH - 84), 'Cobrar (F12)', font=fuente('s', 24), fill=(255, 255, 255, int(255 * b)))
    # ticket que sale
    tk = suave((prog - 0.70) / 0.22)
    if tk > 0:
        alto = int(310 * tk); x0 = VW - 310
        d.rectangle([x0 + 6, VH - 24 - alto, x0 + 256, VH - 24], fill=(0, 0, 0, 40))
        d.rectangle([x0, VH - 30 - alto, x0 + 250, VH - 30], fill=(255, 255, 255, 255), outline=LINEA + (255,))
        lineas = [('ALMACÉN DON JUAN', None), ('-' * 22, None), ('Yerba 1 kg', '4.200'), ('Leche x2', '2.700'), ('Queso 0,350 kg', '3.430'),
                  ('Pan lactal', '2.900'), ('-' * 22, None), ('TOTAL', '13.230'), ('Gracias por su compra', None)]
        for k, (li, mo) in enumerate(lineas):
            yy = VH - 30 - alto + 14 + k * 30
            if yy > VH - 56: break
            fk = fuente('s' if li == 'TOTAL' else 'm', 17)
            d.text((x0 + 16, yy), li, font=fk, fill=(60, 66, 76, 255))
            if mo: d.text((x0 + 234 - fk.getlength(mo), yy), mo, font=fk, fill=(60, 66, 76, 255))
    return v

CLIENTES = [('María (Almacén)', 'Debe', 18400, NARANJA), ('Jorge Pérez', 'Al día', 0, VERDE), ('Kiosco La Esquina', 'Debe', 7250, NARANJA)]
def esc_factura(t, prog):
    v, d = ventana_base('Factura electrónica · Cuenta corriente')
    if prog < 0.5:
        a = suave(prog / 0.1)
        d.rounded_rectangle([40, 80, VW - 40, VH - 40], radius=20, fill=(255, 255, 255, int(255 * a)), outline=LINEA + (255,), width=2)
        d.text((70, 104), 'Factura B  0003-00001245', font=fuente('x', 30), fill=(30, 36, 46, int(255 * a)))
        d.text((70, 146), 'Consumidor final  ·  Total $ 13.230', font=fuente('r', 22), fill=GRIS2 + (int(255 * a),))
        c = suave((prog - 0.15) / 0.15)
        if c > 0:
            d.rounded_rectangle([70, 200, VW - 70, 280], radius=16, fill=VERDE + (int(36 * c),), outline=VERDE + (int(200 * c),), width=2)
            d.ellipse([92, 222, 128, 258], fill=VERDE + (int(255 * c),))
            d.line([(100, 240), (108, 249), (121, 231)], fill=(255, 255, 255, int(255 * c)), width=5)
            d.text((146, 214), 'Autorizada por ARCA', font=fuente('s', 24), fill=(20, 130, 85, int(255 * c)))
            d.text((146, 246), 'Con su CAE, en segundos', font=fuente('r', 18), fill=(40, 120, 90, int(255 * c)))
        q = suave((prog - 0.25) / 0.15)
        if q > 0:
            x0, y0, s = VW - 250, 310, 180
            d.rectangle([x0, y0, x0 + s, y0 + s], fill=(255, 255, 255, 255), outline=LINEA + (255,))
            import random
            r = random.Random(7); cel = s // 18
            for i in range(18):
                for j in range(18):
                    esquina = (i < 5 and j < 5) or (i < 5 and j > 12) or (i > 12 and j < 5)
                    if esquina:
                        on = (i in (0, 4, 13, 17) or j in (0, 4, 13, 17) or (1 < i % 13 < 3 and 1 < j % 13 < 3))
                    else:
                        on = r.random() < 0.5
                    if on and r.random() < q + 0.2:
                        d.rectangle([x0 + j * cel, y0 + i * cel, x0 + (j + 1) * cel - 1, y0 + (i + 1) * cel - 1], fill=(30, 36, 46, 255))
            d.text((70, 330), 'Con el QR oficial', font=fuente('s', 22), fill=CARBON + (int(255 * q),))
            d.text((70, 362), 'y el ticket listo para imprimir.', font=fuente('r', 20), fill=GRIS2 + (int(255 * q),))
    else:
        tl = (prog - 0.5) / 0.5
        d.text((40, 76), 'Cuenta corriente de clientes', font=fuente('x', 30), fill=(30, 36, 46, 255))
        for k, (nom, est, monto, col) in enumerate(CLIENTES):
            a = suave((tl - 0.1 * k) / 0.2)
            y = 132 + k * 92
            d.rounded_rectangle([40, y, VW - 40, y + 76], radius=16, fill=(255, 255, 255, int(255 * a)), outline=LINEA + (int(255 * a),), width=2)
            d.text((66, y + 12), nom, font=fuente('s', 24), fill=CARBON + (int(255 * a),))
            d.text((66, y + 44), 'Último movimiento: hoy', font=fuente('r', 17), fill=GRIS2 + (int(255 * a),))
            f = fuente('s', 20); tx = est if monto == 0 else f'{est} {pesos(monto)}'; w = f.getlength(tx)
            d.rounded_rectangle([VW - 66 - w - 24, y + 20, VW - 62, y + 56], radius=18, fill=col + (int(40 * a),))
            d.text((VW - 62 - w - 12, y + 26), tx, font=f, fill=col + (int(255 * a),))
        b = suave((tl - 0.5) / 0.2)
        if b > 0:
            d.rounded_rectangle([40, VH - 96, 380, VH - 40], radius=28, fill=VERDE + (int(255 * b),))
            d.text((70, VH - 84), 'Registrar pago', font=fuente('s', 24), fill=(255, 255, 255, int(255 * b)))
    return v

def esc_ofertas(t, prog):
    v, d = ventana_base('Caja 1 · Venta')
    d.text((40, 76), 'Venta en curso', font=fuente('x', 30), fill=(30, 36, 46, 255))
    fila(d, 124, 1, 'Fernet 750 ml', 'x 1', pesos(11900))
    a = suave((prog - 0.15) / 0.12)
    if a > 0: fila(d, 190, a, 'Gaseosa cola 2,25 L', 'x 1', pesos(3600))
    # cartel de combo sugerido
    c = suave((prog - 0.35) / 0.12)
    if c > 0:
        y = 280 + int((1 - c) * 24)
        d.rounded_rectangle([40, y, VW - 40, y + 170], radius=20, fill=(255, 245, 232, int(255 * c)), outline=NARANJA + (int(220 * c),), width=3)
        d.text((70, y + 20), 'Combo disponible', font=fuente('b', 20), fill=NARANJA + (int(255 * c),))
        d.text((70, y + 50), 'Fernet + gaseosa', font=fuente('x', 32), fill=CARBON + (int(255 * c),))
        d.text((70, y + 98), 'Antes $ 15.500', font=fuente('r', 22), fill=GRIS2 + (int(255 * c),))
        d.line([(70, y + 112), (232, y + 112)], fill=GRIS2 + (int(255 * c),), width=2)
        d.text((260, y + 92), 'Ahora $ 13.900', font=fuente('x', 30), fill=VERDE + (int(255 * c),))
        b = suave((prog - 0.6) / 0.1)
        if b > 0:
            d.rounded_rectangle([VW - 290, y + 96, VW - 70, y + 148], radius=26, fill=NARANJA + (int(255 * b),))
            d.text((VW - 262, y + 107), 'Aplicar combo', font=fuente('s', 22), fill=(255, 255, 255, int(255 * b)))
    ok = suave((prog - 0.78) / 0.1)
    if ok > 0:
        d.rounded_rectangle([40, VH - 84, 420, VH - 36], radius=24, fill=VERDE + (int(40 * ok),))
        d.text((64, VH - 74), 'Ahorro de $ 1.600 aplicado', font=fuente('s', 22), fill=(20, 130, 85, int(255 * ok)))
    return v

PEDIDO = [('Leche entera 1 L', 6, 24), ('Yerba 1 kg', 3, 12), ('Azúcar 1 kg', 2, 10), ('Aceite 1,5 L', 1, 6)]
def esc_pedidos(t, prog):
    if prog < 0.55:
        v, d = ventana_base('Pedidos a proveedores')
        d.text((40, 76), 'Pedido sugerido · Distribuidora Norte', font=fuente('x', 28), fill=(30, 36, 46, 255))
        d.text((40, 116), 'Según el stock mínimo de cada producto', font=fuente('r', 20), fill=GRIS2 + (255,))
        for k, (nom, hay, pedir) in enumerate(PEDIDO):
            a = suave((prog - 0.05 - 0.07 * k) / 0.08)
            y = 160 + k * 70
            fila(d, y, a, nom, f'quedan {hay}', f'pedir {pedir}', resalta=NARANJA if hay <= 2 else None)
        b = suave((prog - 0.38) / 0.08)
        if b > 0:
            d.rounded_rectangle([40, VH - 90, 400, VH - 36], radius=27, fill=(37, 117, 252, int(255 * b)))
            d.text((70, VH - 79), 'Enviar pedido (Excel)', font=fuente('s', 23), fill=(255, 255, 255, int(255 * b)))
    else:
        tl = (prog - 0.55) / 0.45
        v, d = ventana_base('Compras · Cargar factura', ('Stock actualizado', VERDE) if tl > 0.45 else None)
        d.text((40, 76), 'Factura de compra · Distribuidora Norte', font=fuente('x', 28), fill=(30, 36, 46, 255))
        sube = suave((tl - 0.3) / 0.35)
        for k, (nom, hay, pedir) in enumerate(PEDIDO):
            a = suave((tl - 0.06 * k) / 0.12)
            y = 130 + k * 84
            d.rounded_rectangle([40, y, VW - 40, y + 70], radius=16, fill=(255, 255, 255, int(255 * a)), outline=LINEA + (int(255 * a),), width=2)
            d.text((66, y + 20), nom, font=fuente('m', 22), fill=CARBON + (int(255 * a),))
            n = round(hay + pedir * sube)
            barra = int(220 * min(1, n / 30))
            d.rounded_rectangle([VW - 380, y + 30, VW - 160, y + 42], radius=6, fill=(232, 236, 242, int(255 * a)))
            col = VERDE if n > 4 else NARANJA
            if barra > 0: d.rounded_rectangle([VW - 380, y + 30, VW - 380 + barra, y + 42], radius=6, fill=col + (int(255 * a),))
            f = fuente('x', 28); tx = str(n); d.text((VW - 66 - f.getlength(tx), y + 18), tx, font=f, fill=col + (int(255 * a),))
    return v

def esc_caja(t, prog):
    v, d = ventana_base('Cierre de caja', ('Turno mañana', (37, 117, 252)))
    d.text((40, 76), 'Cierre de caja', font=fuente('x', 30), fill=(30, 36, 46, 255))
    datos = [('Ventas del turno', 486300, CARBON), ('Gastos (proveedor de pan)', -18000, NARANJA), ('Esperado en caja', 468300, CARBON), ('Contaste', 468100, CARBON)]
    for k, (nom, monto, col) in enumerate(datos):
        a = suave((prog - 0.08 - 0.12 * k) / 0.1)
        y = 130 + k * 74
        d.rounded_rectangle([40, y, VW - 40, y + 60], radius=14, fill=(255, 255, 255, int(255 * a)), outline=LINEA + (int(255 * a),), width=2)
        d.text((64, y + 16), nom, font=fuente('m', 22), fill=CARBON + (int(255 * a),))
        f = fuente('s', 24); tx = ('- ' if monto < 0 else '') + pesos(abs(monto))
        d.text((VW - 64 - f.getlength(tx), y + 15), tx, font=f, fill=col + (int(255 * a),))
    c = suave((prog - 0.62) / 0.12)
    if c > 0:
        y = 440
        d.rounded_rectangle([40, y, VW - 40, y + 110], radius=20, fill=NARANJA + (int(36 * c),), outline=NARANJA + (int(200 * c),), width=3)
        d.text((70, y + 18), 'Diferencia', font=fuente('s', 24), fill=(150, 80, 20, int(255 * c)))
        d.text((70, y + 56), 'Faltan $ 200', font=fuente('x', 34), fill=(190, 90, 20, int(255 * c)))
        d.text((VW - 330, y + 40), 'Queda registrado', font=fuente('r', 22), fill=(150, 90, 50, int(255 * c)))
    return v

def esc_descarga(t, prog):
    """La tarjeta de ATR en webcao, dibujada."""
    v = Image.new('RGB', (VW, VH), (14, 18, 28)); d = ImageDraw.Draw(v, 'RGBA')
    d.rounded_rectangle([0, 0, VW - 1, 56], radius=22, fill=(24, 30, 44, 255)); d.rectangle([0, 34, VW - 1, 56], fill=(24, 30, 44, 255))
    d.text((30, 16), 'webcao.com.ar', font=fuente('s', 22), fill=(200, 208, 222, 255))
    a = suave(prog / 0.15)
    x0, y0 = 60, 90
    d.rounded_rectangle([x0, y0, VW - 60, VH - 40], radius=26, fill=(28, 36, 52, int(255 * a)), outline=(60, 72, 96, int(255 * a)), width=2)
    lg = logo_atr(110)
    if a > 0.05: v.paste(lg, (x0 + 34, y0 + 34), lg)
    d.text((x0 + 168, y0 + 40), 'ATR', font=fuente('x', 40), fill=CREMA + (int(255 * a),))
    d.text((x0 + 168, y0 + 92), 'Almacenes y Tiendas de Rosario', font=fuente('m', 22), fill=GRIS + (int(255 * a),))
    texto = 'Caja, ventas, factura electrónica de ARCA, stock, ofertas, combos y pedidos a proveedores. Para Windows.'
    yy = y0 + 170
    for li in envolver(texto, fuente('r', 22), VW - 200):
        d.text((x0 + 34, yy), li, font=fuente('r', 22), fill=(200, 208, 222, int(255 * a))); yy += 32
    # botones
    bx, by = x0 + 34, VH - 190
    d.rounded_rectangle([bx, by, bx + 360, by + 64], radius=32, fill=VERDE + (int(255 * a),))
    d.text((bx + 34, by + 17), 'Descargar para Windows', font=fuente('s', 24), fill=(255, 255, 255, int(255 * a)))
    f = fuente('s', 22); chip = 'Probalo gratis 30 días'; wc = f.getlength(chip)
    d.rounded_rectangle([bx + 384, by + 8, bx + 384 + wc + 36, by + 56], radius=24, fill=WEB1 + (int(36 * a),), outline=WEB1 + (int(180 * a),), width=2)
    d.text((bx + 402, by + 18), chip, font=f, fill=WEB1 + (int(255 * a),))
    d.text((x0 + 34, VH - 100), 'Desarrollado por Cristian Ojeda', font=fuente('m', 18), fill=GRIS + (int(255 * a),))
    # toque en Descargar
    tq = (prog - 0.45) / 0.25
    if 0 < tq < 1:
        r = 20 + 50 * tq; cx, cy = bx + 180, by + 32
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(255, 255, 255, int(220 * (1 - tq))), width=4)
    bj = suave((prog - 0.62) / 0.15)
    if bj > 0:
        d.rounded_rectangle([VW - 420, 70, VW - 30, 140], radius=18, fill=(40, 50, 70, int(245 * bj)), outline=(80, 96, 124, int(255 * bj)), width=2)
        d.text((VW - 400, 82), 'ATR-POS Setup 1.2.0.exe', font=fuente('s', 20), fill=CREMA + (int(255 * bj),))
        d.rounded_rectangle([VW - 400, 116, VW - 50, 124], radius=4, fill=(60, 72, 96, int(255 * bj)))
        d.rounded_rectangle([VW - 400, 116, VW - 400 + int(350 * suave((prog - 0.66) / 0.3)), 124], radius=4, fill=VERDE + (int(255 * bj),))
    return v


# ---------------- capturas reales (ATR 1.2.0, datos de demostración inventados)
CAP = '/home/user/videos/atr-cap/capturas-webcao'
CW, CH = 960, 540
MASC_C = Image.new('L', (CW, CH), 0)
ImageDraw.Draw(MASC_C).rounded_rectangle([0, 0, CW - 1, CH - 1], radius=18, fill=255)
_cache = {}
def img(nombre):
    if nombre not in _cache: _cache[nombre] = Image.open(f'{CAP}/{nombre}').convert('RGB')
    return _cache[nombre]

def cuadro_captura(nombre, foco, p, zoom=1.18):
    im = img(nombre)
    if im.width < im.height:   # ticket impreso: papel sobre fondo oscuro, baja despacio
        panel = Image.new('RGB', (CW, CH), (16, 22, 34))
        ancho = 440; esc = ancho / im.width; alto = int(im.height * esc)
        t = im.resize((ancho, alto), Image.LANCZOS)
        dy = int((alto - (CH - 40)) * suave(p)) if alto > CH - 40 else 0
        recorte = t.crop((0, dy, ancho, min(alto, dy + CH - 40)))
        panel.paste(recorte, ((CW - ancho) // 2, 20))
        return panel
    z = 1 + (zoom - 1) * suave(p)
    w, h = im.width / z, im.height / z
    fx, fy = foco
    cx = im.width / 2 + (fx - im.width / 2) * suave(p); cy = im.height / 2 + (fy - im.height / 2) * suave(p)
    x0 = min(max(0, cx - w / 2), im.width - w); y0 = min(max(0, cy - h / 2), im.height - h)
    return im.crop((int(x0), int(y0), int(x0 + w), int(y0 + h))).resize((CW, CH), Image.LANCZOS)

def pegar_captura(im, panel, x, y, alfa=1.0):
    s = Image.new('L', (CW + 120, CH + 120), 0)
    ImageDraw.Draw(s).rounded_rectangle([60, 76, 60 + CW, 76 + CH], radius=22, fill=190)
    s = s.filter(ImageFilter.GaussianBlur(30))
    if alfa < 1: s = s.point(lambda q: int(q * alfa))
    im.paste((0, 0, 0), (x - 60, y - 60), s)
    m = MASC_C if alfa >= 1 else MASC_C.point(lambda q: int(q * alfa))
    im.paste(panel, (x, y), m)

def panel_de(f, tl):
    caps = f['caps']; dur = max(0.5, f['t1'] - f['t0'])
    tot = sum(c[2] for c in caps); acc = 0
    for k, c in enumerate(caps):
        nom, foco, peso = c[:3]; zm = c[3] if len(c) > 3 else 1.18
        d = dur * peso / tot
        if tl < acc + d or k == len(caps) - 1:
            p = min(1, max(0, (tl - acc) / d))
            actual = cuadro_captura(nom, foco, p, zm)
            if k > 0 and tl - acc < 0.35:
                c0 = caps[k - 1]
                actual = Image.blend(cuadro_captura(c0[0], c0[1], 1.0, c0[3] if len(c0) > 3 else 1.18), actual, suave((tl - acc) / 0.35))
            return actual
        acc += d

ESCENAS = dict(venta=esc_venta, factura=esc_factura, ofertas=esc_ofertas, pedidos=esc_pedidos, caja=esc_caja, descarga=esc_descarga)


class VideoATR(motor.Video):
    def cuadro(s, t):
        est = s.est
        im = est.bg.copy()
        i, f = s.frase_en(t)
        if f is None or t >= s.fin_voz + 0.4:
            return s.cierre(im, t - (s.fin_voz + 0.4))
        V0 = motor.V0
        tl = t - f['t0']
        base = V0 if i == 0 else f['t0']
        prog = max(0.0, (t - base) / max(0.3, f['fh'] - base))
        if f.get('intro'):
            return s.intro(im, t, f, prog)
        est.cabecera(im)
        a = suave(tl / 0.45)
        flot = math.sin(t * 1.0) * 5
        if 'caps' in f:
            panel = panel_de(f, tl)
            if tl < 0.35 and i > 0 and 'caps' in s.frases[i - 1]:
                prev = s.frases[i - 1]
                panel = Image.blend(panel_de(prev, prev['t1'] - prev['t0'] - 0.001), panel, suave(tl / 0.35)); a = 1.0
            pegar_captura(im, panel, 70, int(270 + flot), a)
        else:
            v = ESCENAS[f['escena']](tl, min(1.0, prog))
            con_sombra(im, v, 90 + int((1 - a) * -30), int(240 + flot), a)
        motor.bloque_derecho(im, est, 1090, 300, 760, f.get('etiqueta'), f['titulo'], f['dice'], tl, prog)
        return im

    def intro(s, im, t, f, prog):
        est = s.est
        capa = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(capa)
        p = rebote(t / 0.8) if t < 0.8 else 1.0
        tam = int(230 * max(0.05, p))
        lg = logo_atr(max(8, tam))
        halo = Image.new('L', (W, H), 0)
        ImageDraw.Draw(halo).ellipse([W / 2 - 260, 120, W / 2 + 260, 640], fill=int(60 * suave(t / 0.8)))
        im.paste(Image.new('RGB', (W, H), VERDE), (0, 0), halo.filter(ImageFilter.GaussianBlur(90)))
        capa.paste(lg, (int(W / 2 - tam / 2), int(360 - tam / 2)), lg)
        a = suave((t - 0.35) / 0.5)
        if a > 0:
            fch = fuente('b', 22); chip = 'PROBALO GRATIS 30 DÍAS'; wc = fch.getlength(chip)
            d.rounded_rectangle([W / 2 - wc / 2 - 18, 500, W / 2 + wc / 2 + 18, 540], radius=20, fill=VERDE + (int(60 * a),), outline=(120, 220, 170, int(200 * a)), width=2)
            d.text((W / 2 - wc / 2, 509), chip, font=fch, fill=(150, 230, 190, int(255 * a)))
            ft = fuente('x', 60); tt = 'Almacenes y Tiendas de Rosario'
            d.text(((W - ft.getlength(tt)) / 2, 566 + (1 - a) * 20), tt, font=ft, fill=(236, 240, 246, int(255 * a)))
            fk = fuente('m', 38); total = len(f['dice']); hecho = 0; yy = 700
            for li in envolver(f['dice'], fk, 1300):
                xx = (W - fk.getlength(li)) / 2
                for pal in li.split(' '):
                    pos = (hecho + len(pal) / 2) / total
                    on = suave((prog - pos) / 0.05 + 0.5)
                    c = int(110 + 130 * on)
                    d.text((xx, yy), pal, font=fk, fill=(c, c, c, int(255 * a)))
                    xx += fk.getlength(pal + ' '); hecho += len(pal) + 1
                yy += 54
        sal = suave((t - (f['t1'] - 0.45)) / 0.45)
        if sal > 0: capa.putalpha(capa.getchannel('A').point(lambda v: int(v * (1 - sal))))
        im.paste(capa, (0, 0), capa)
        if sal > 0: est.cabecera(im, sal)
        return im

    def cierre(s, im, tc):
        a = suave(tc / 0.6)
        capa = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(capa)
        tam = 180; lg = logo_atr(tam)
        y = 230 + int((1 - a) * 20)
        capa.paste(lg, ((W - tam) // 2, y), lg); y += tam + 40
        ft = fuente('x', 64); tt = 'Almacenes y Tiendas de Rosario'
        d.text(((W - ft.getlength(tt)) / 2, y), tt, font=ft, fill=CREMA + (255,)); y += 100
        fl = fuente('r', 36); txt = 'Para Windows · Probalo gratis 30 días'
        d.text(((W - fl.getlength(txt)) / 2, y), txt, font=fl, fill=GRIS + (255,)); y += 70
        fu = fuente('x', 52); url = 'webcao.com.ar'
        d.text(((W - fu.getlength(url)) / 2, y), url, font=fu, fill=WEB1 + (255,))
        ff = fuente('m', 26); txt = 'Desarrollado por Cristian Ojeda'
        d.text(((W - ff.getlength(txt)) / 2, H - 110), txt, font=ff, fill=(170, 178, 194, 255))
        capa.putalpha(capa.getchannel('A').point(lambda v: int(v * a)))
        im.paste(capa, (0, 0), capa)
        fin = suave((tc - (motor.COLA - 0.4 - 0.9)) / 0.9)
        if fin > 0: im = Image.blend(im, Image.new('RGB', (W, H), (0, 0, 0)), fin)
        return im


CFG = dict(nombre='ATR', acento='#22B378', fondo='#0B1220', logo=f'{V}/logos/atr.png',
           voz=f'{V}/audio/07-atr.wav', tono=-2, capturas='',
           frases=[
            dict(intro=True, dice='ATR es el sistema de caja para almacenes y tiendas de barrio.', habla='A Te Erre es el sistema de caja para almacenes y tiendas de barrio.', titulo='', vis=[]),
            dict(escena='venta', caps=[('02-venta.png', (560, 300), 1.2, 1.45), ('03-cobro.png', (800, 440), 1.0, 1.5), ('04-ticket.png', None, 1.0)], etiqueta='Caja', titulo='Lector, balanza y ticket',
                 dice='Vendés con el lector de código de barras o con la balanza, y el ticket sale solo.'),
            dict(escena='factura', caps=[('05-factura-c.png', (800, 440), 1.0, 1.5), ('07-cuenta-corriente.png', (700, 700), 1.1, 1.4), ('08-cuenta-cliente.png', (790, 450), 1.0, 1.4)], etiqueta='ARCA', titulo='Factura electrónica y cuenta corriente',
                 dice='Hacés factura electrónica de ARCA, y llevás la cuenta corriente de tus clientes.'),
            dict(escena='ofertas', caps=[('10-combo.png', (790, 460), 1.0, 1.45), ('12-combo-sugerido.png', (800, 200), 1.1, 1.5), ('13-combo-aplicado.png', (640, 190), 1.0, 1.7)], etiqueta='Ofertas', titulo='Ofertas y combos',
                 dice='Armás ofertas y combos, y ATR te los sugiere cuando vendés.', habla='Armás ofertas y combos, y A Te Erre te los sugiere cuando vendés.'),
            dict(escena='pedidos', caps=[('14-pedido-sugerido.png', (600, 560), 1.2, 1.5), ('15-factura-compra.png', (800, 540), 1.0, 1.4), ('17-stock-actualizado.png', (600, 450), 1.0, 1.35)], etiqueta='Proveedores', titulo='Pedidos y stock al día',
                 dice='Te dice qué pedirle a cada proveedor según tu stock, y al cargar la compra, el stock se actualiza solo.'),
            dict(escena='caja', caps=[('18-arqueo-diferencia.png', (800, 520), 1.3, 1.35), ('19-cierre-caja.png', (800, 400), 1.0, 2.2)], etiqueta='Cierre', titulo='Cerrás la caja sin sorpresas',
                 dice='Al cerrar la caja, ves cuánto entró, los gastos, y si falta o sobra plata.'),
            dict(escena='descarga', caps=[('20-licencia.png', (280, 540), 1.0, 1.7)], etiqueta='Descarga', titulo='Probalo gratis 30 días',
                 dice='Descargalo desde webcao.com.ar, y probalo gratis treinta días.', habla='Descargalo desde webcao punto com punto ar, y probalo gratis treinta días.'),
           ])

if __name__ == '__main__':
    os.makedirs(f'{V}/logos', exist_ok=True)
    logo_atr(1024).save(f'{V}/logos/atr.png')
    vid = VideoATR(CFG)
    for f in vid.frases: print(f"{f['t0']:6.2f}-{f['t1']:6.2f} hasta {f['fh']:6.2f} {f['dice'][:50]}")
    if '--solo-tiempos' in sys.argv: sys.exit()
    sal = f'{V}/salida/atr.mp4'
    motor.render(vid, sal, muestras=f'{V}/salida/muestras-atr' if '--muestras' in sys.argv else None, tono=CFG['tono'])
