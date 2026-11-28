#!/usr/bin/env python3
"""Valida mallas/*.json de HorarioQCI.
Uso: python3 tools/validar-mallas.py
Revisa: JSON válido, campos requeridos, (semestre, letra) únicos,
prerrequisitos existentes y en semestre anterior, correquisitos
existentes y en semestre igual o anterior, créditos por semestre.
"""
import json, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
CAMPOS = {'nrc', 'nrcOriginal', 'nombre', 'semestre', 'letra', 'apertura',
          'creditos', 'estado', 'calificacion', 'prerequisito', 'correquisito', 'color'}
errores = []
for ruta in sorted((RAIZ / 'mallas').glob('*.json')):
    try:
        malla = json.loads(ruta.read_text(encoding='utf-8'))
    except Exception as e:
        errores.append(f'{ruta.name}: JSON inválido: {e}')
        continue
    pos, total, persem = {}, 0, {}
    for i, m in enumerate(malla):
        ctx = f'{ruta.name}[{i}] {m.get("nrc", "?")}'
        if set(m) != CAMPOS:
            errores.append(f'{ctx}: campos distintos a los esperados: {sorted(set(m) ^ CAMPOS)}')
        if m.get('nrc') != m.get('nrcOriginal'):
            errores.append(f'{ctx}: nrc != nrcOriginal')
        k = (m.get('semestre'), m.get('letra'))
        if k in pos:
            errores.append(f'{ruta.name}: (semestre, letra) duplicado: {k}')
        pos[k] = m.get('nrc')
        total += m.get('creditos', 0) or 0
        persem[m.get('semestre')] = persem.get(m.get('semestre'), 0) + (m.get('creditos', 0) or 0)
    sem_of = {m['nrc']: m['semestre'] for m in malla}
    for m in malla:
        pre, co = m.get('prerequisito') or '', m.get('correquisito') or ''
        if pre:
            if pre not in sem_of:
                errores.append(f'{ruta.name}: {m["nrc"]} prereq {pre} no existe en la malla')
            elif sem_of[pre] >= m['semestre']:
                errores.append(f'{ruta.name}: {m["nrc"]} prereq {pre} no está en semestre anterior')
        if co:
            if co not in sem_of:
                errores.append(f'{ruta.name}: {m["nrc"]} correq {co} no existe en la malla')
            elif sem_of[co] > m['semestre']:
                errores.append(f'{ruta.name}: {m["nrc"]} correq {co} está en semestre posterior')
    print(f'{ruta.name}: {len(malla)} materias, {total} créditos, por semestre {dict(sorted(persem.items()))}')
    for s, c in sorted(persem.items()):
        # Mínimo 8: el semestre final de Proyectos Modulares trae solo 8-10
        # créditos (INME 4 proyectos x 2, INDU 5 x 2). Máximo 70 por el 5to
        # semestre de INDU según su mapa oficial (66 créditos).
        if not (8 <= c <= 70):
            errores.append(f'{ruta.name}: semestre {s} con {c} créditos (fuera de 8-70)')
if errores:
    print(f'\n{len(errores)} ERROR(ES):')
    for e in errores:
        print(' -', e)
    sys.exit(1)
print('\nMallas válidas.')
