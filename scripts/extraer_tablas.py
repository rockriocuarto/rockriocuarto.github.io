"""
Paso 1: extrae las tablas «Archivo de bandas» de los PDF usando la posición
(x, y) de cada palabra. Una fila nueva empieza donde aparece un año.
Salida: filas_crudas.json (una entrada por banda y por año).
Uso: python3 extraer_tablas.py
"""
import pdfplumber, re, json, collections
import os
AQUI=os.path.dirname(os.path.abspath(__file__))
# Los PDF de los libros no se incluyen en el repositorio (tienen derechos de autor).
# Quien los tenga puede ponerlos en scripts/fuentes/ para regenerar filas_crudas.json.
SRC=[("libro1",os.path.join(AQUI,"fuentes","asi-eramos.pdf")),
     ("libro2",os.path.join(AQUI,"fuentes","el-rock-que-supimos-conseguir-2.pdf"))]
YR=re.compile(r'^(19|20)\d\d$')
def join(parts):
    s=""
    for p in parts:
        p=p.strip()
        if not p: continue
        if s.endswith("-") and not s.endswith(" -") and re.search(r'[a-záéíóúñ]-$',s) and p[:1].islower():
            s=s[:-1]+p
        else:
            s=(s+" "+p) if s else p
    return re.sub(r'\s+',' ',s).strip()
rows=[]
for tag,f in SRC:
    with pdfplumber.open(f) as pdf:
        start=[i for i,p in enumerate(pdf.pages) if "Archivo de Bandas" in (p.extract_text() or "")][0]
        for pi in range(start,len(pdf.pages)):
            p=pdf.pages[pi]
            ws=p.extract_words(keep_blank_chars=False,use_text_flow=False)
            ws=[w for w in ws if w['top']<p.height-55 and w['top']>40 and w['text'] not in ('Banda','Músicos','Año','Estilo')]
            yrs=[w for w in ws if YR.match(w['text'])]
            if not yrs: continue
            yx=min(w['x0'] for w in yrs)
            bx=min(w['x0'] for w in ws)
            cand=collections.Counter(round(w['x0']) for w in ws if bx+40<w['x0']<yx-40)
            # musician column = smallest frequent x
            freq=[x for x,c in cand.items() if c>=3]
            mx=min(freq)-2
            sx=yx+25
            lines=collections.defaultdict(list)
            keys=[]
            for w in sorted(ws,key=lambda w:w['top']):
                k=next((k for k in keys if abs(k-w['top'])<3),None)
                if k is None: k=w['top']; keys.append(k)
                lines[k].append(w)
            cur=None
            for top in sorted(lines):
                L=sorted(lines[top],key=lambda w:w['x0'])
                b=[w['text'] for w in L if w['x0']<mx]
                m=[w['text'] for w in L if mx<=w['x0']<yx-5]
                y=[w['text'] for w in L if yx-5<=w['x0']<sx and YR.match(w['text'])]
                s=[w['text'] for w in L if w['x0']>=sx-3 and not YR.match(w['text'])]
                if y:
                    if cur: rows.append(cur)
                    cur={"src":tag,"page":pi+1,"b":[" ".join(b)],"m":[" ".join(m)],"y":int(y[0]),"s":[" ".join(s)]}
                elif cur:
                    cur["b"].append(" ".join(b)); cur["m"].append(" ".join(m)); cur["s"].append(" ".join(s))
            if cur: rows.append(cur); cur=None
out=[{"src":r["src"],"page":r["page"],"banda":join(r["b"]),"musicos":join(r["m"]),"anio":r["y"],"estilo":join(r["s"])} for r in rows]
json.dump(out,open(os.path.join(AQUI,"filas_crudas.json"),"w"),ensure_ascii=False,indent=1)
print(len(out))
for r in out: print(r["anio"],"|",r["banda"],"|",r["musicos"][:150],"|",r["estilo"])
