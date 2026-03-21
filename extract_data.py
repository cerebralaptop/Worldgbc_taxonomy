#!/usr/bin/env python3
"""Extract taxonomy data from Excel to JSON for the dashboard website."""
import openpyxl
import json

wb = openpyxl.load_workbook('OFFLINE_Draft_TaxonomiesDatabase_V3.xlsx', data_only=True)

TAXONOMY_SHEETS = ['EU', 'ASEAN', 'CBI', 'South Africa', 'Australia', 'Singapore', 'Mauritius', 'UAE', 'Peru', 'Colombia', 'Chile', 'Tunisia']

ENV_OBJECTIVES_COLS = {
    'F': 'Climate Change Mitigation',
    'L': 'Climate Change Adaptation',
    'R': 'Water resources',
    'X': 'Circular Economy',
    'AD': 'Pollution Prevention and Control',
    'AJ': 'Biodiversity',
}

def col_to_idx(col_str):
    result = 0
    for c in col_str:
        result = result * 26 + (ord(c) - ord('A') + 1)
    return result

ENV_OBJ_INDICES = {col_to_idx(k): v for k, v in ENV_OBJECTIVES_COLS.items()}

def get_cell(ws, row, col):
    val = ws.cell(row=row, column=col_to_idx(col)).value
    if val is None:
        return ''
    return str(val).strip()

def extract_cover(ws):
    """Extract country status data from Cover sheet."""
    countries = []
    current_region = ''
    for row in range(37, 131):
        c_val = ws.cell(row=row, column=3).value  # C
        d_val = ws.cell(row=row, column=4).value  # D - status
        e_val = ws.cell(row=row, column=5).value  # E - WG participant
        f_val = ws.cell(row=row, column=6).value  # F - GBC in WG
        g_val = ws.cell(row=row, column=7).value  # G - GBC in network
        h_val = ws.cell(row=row, column=8).value  # H - Scope 1
        i_val = ws.cell(row=row, column=9).value  # I - Scope 2

        if not c_val:
            continue
        name = str(c_val).strip()

        # Detect region headers
        if name in ('AFRICA', 'MENA', 'AMERICAS', 'EUROPE', 'ASIA PACIFIC', 'International'):
            current_region = name
            continue
        if name == 'Total':
            continue

        countries.append({
            'name': name,
            'region': current_region,
            'status': str(d_val).strip() if d_val else '',
            'wg_participant': str(e_val).strip() if e_val else '',
            'gbc_in_wg': str(f_val).strip() if f_val and str(f_val).strip() == 'Yes' else '',
            'gbc_in_network': str(g_val).strip() if g_val and str(g_val).strip() == 'Yes' else '',
            'scope1': str(h_val).strip() if h_val else '',
            'scope2': str(i_val).strip() if i_val else '',
        })
    return countries

def extract_taxonomy(ws, sheet_name):
    data = {'id': sheet_name, 'name': sheet_name}

    data['taxonomy_name'] = get_cell(ws, 9, 'H')
    data['publication_date'] = get_cell(ws, 10, 'H')
    data['languages'] = get_cell(ws, 11, 'H')
    data['geographical_coverage'] = get_cell(ws, 12, 'H')
    data['documents_link'] = get_cell(ws, 13, 'H')
    data['documents_ref'] = get_cell(ws, 13, 'T')
    data['ref_name'] = get_cell(ws, 9, 'T')
    data['ref_publication'] = get_cell(ws, 10, 'T')

    data['alignment_levels'] = get_cell(ws, 17, 'K')
    data['layers'] = get_cell(ws, 20, 'K')
    data['layers_ref'] = get_cell(ws, 20, 'T')
    data['activity_reference'] = get_cell(ws, 23, 'K')
    data['other_approach'] = get_cell(ws, 26, 'K')
    data['env_objectives_policy'] = get_cell(ws, 29, 'K')
    data['social_criteria'] = get_cell(ws, 32, 'K')
    data['social_criteria_how'] = get_cell(ws, 34, 'K')

    # Check if sheet has actual data
    data['has_data'] = bool(data['taxonomy_name'])

    activities = []
    for r in range(39, 49):
        name = get_cell(ws, r, 'H')
        if name:
            activities.append({'label': get_cell(ws, r, 'D'), 'name': name, 'ref': get_cell(ws, r, 'T')})
    data['activities'] = activities

    env_objectives = []
    for r in range(55, 61):
        name = get_cell(ws, r, 'H')
        if name:
            env_objectives.append({'label': get_cell(ws, r, 'D'), 'name': name, 'ref': get_cell(ws, r, 'T')})
    data['env_objectives'] = env_objectives

    matrix = []
    for r in range(66, 76):
        activity_name = get_cell(ws, r, 'D')
        if not activity_name:
            continue
        row_data = {'activity': activity_name, 'objectives': {}}
        for col_idx, obj_name in ENV_OBJ_INDICES.items():
            val = ws.cell(row=r, column=col_idx).value
            if val and str(val).strip():
                row_data['objectives'][obj_name] = True
        if row_data['objectives']:
            matrix.append(row_data)
    data['activity_objective_matrix'] = matrix

    for section_name, start_row in [('green_criteria', 84), ('transition_criteria', 99), ('dnsh_criteria', 114), ('social_safeguards', 129)]:
        items = []
        for r in range(start_row, start_row + 10):
            activity_name = get_cell(ws, r, 'D')
            if not activity_name:
                continue
            criteria = {'activity': activity_name, 'by_objective': {}}
            for col_idx, obj_name in ENV_OBJ_INDICES.items():
                val = ws.cell(row=r, column=col_idx).value
                if val and str(val).strip():
                    criteria['by_objective'][obj_name] = str(val).strip()
            if criteria['by_objective']:
                items.append(criteria)
        data[section_name] = items

    return data

# Extract
cover_countries = extract_cover(wb['Cover'])
taxonomies = []
for sheet_name in TAXONOMY_SHEETS:
    if sheet_name in wb.sheetnames:
        taxonomies.append(extract_taxonomy(wb[sheet_name], sheet_name))

output = {
    'cover_countries': cover_countries,
    'taxonomies': taxonomies,
    'taxonomy_sheets': TAXONOMY_SHEETS,
}

with open('docs/data.json', 'w', encoding='utf-8') as f:
    json.dump(output, f, ensure_ascii=False, indent=2)

print(f"Extracted {len(cover_countries)} countries from cover, {len(taxonomies)} taxonomy sheets")
for t in taxonomies:
    print(f"  {t['id']}: has_data={t['has_data']}, {len(t['activities'])} activities, {len(t['env_objectives'])} env objectives")
