"""The same head for the seven pieces: what a search or a shared address shows. python tools/heads.py (writes ../<Piece>/index.html)"""
import re, pathlib
D = {
 'Espacio': ('01', '¿Dónde estamos? Un viaje sin cortes, de la espuma de Planck al borde de todo. La primera obra de Horizontes.'),
 'Tiempo': ('02', '¿Cuándo estamos? Un solo vuelo por todo el tiempo, de antes del Big Bang a la última luz. La segunda obra de Horizontes.'),
 'Destino': ('03', '¿Adónde podemos llegar? Un pensamiento, de nueve neuronas al último del universo. La tercera obra de Horizontes.'),
 'Infinito': ('04', '¿Qué hay más allá? Todo lo que podría existir además de esto, desde una sola certeza: que estás mirando. La cuarta obra de Horizontes.'),
 'Mente': ('05', '¿Quién mira? De la primera neurona a una mente hecha de palabras. La quinta obra de Horizontes.'),
 'Abismo': ('06', '¿Para qué seguir? Una bajada al fondo del mar, de noche, y la vuelta. La sexta obra de Horizontes.'),
 'Vida': ('07', '¿Qué hacemos con ella? Una llama que no se ha apagado en cuatro mil millones de años. La séptima y última obra de Horizontes.'),
}
for n, (num, d) in D.items():
    f = pathlib.Path(__file__).resolve().parents[2] / n / 'index.html'
    s = f.read_bytes().decode('utf8').replace('\r\n', '\n')
    s = re.sub(r'[ \t]*<meta (?:name="(?:description|twitter:card)"|property="og:[a-z_:]+")[^>]*>\n', '', s)
    u = f'https://drayzu.github.io/{n}/'
    m = [f'name="description" content="{d}"', f'property="og:title" content="{n} · Horizontes {num}"', f'property="og:description" content="{d}"', 'property="og:type" content="website"', 'property="og:site_name" content="Horizontes"', f'property="og:url" content="{u}"', f'property="og:image" content="{u}og.jpg"', 'property="og:image:width" content="1200"', 'property="og:image:height" content="630"', 'name="twitter:card" content="summary_large_image"']
    t = re.search(r'([ \t]*)<title>.*?</title>\n', s)
    s = s[:t.end()] + ''.join(f'{t[1]}<meta {x} />\n' for x in m) + s[t.end():]
    f.write_bytes(s.encode('utf8')); print(n, len(d))
