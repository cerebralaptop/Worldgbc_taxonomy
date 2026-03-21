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

# ASEAN Taxonomy data (from WorldGBC Alignment Analysis report, ASEAN Taxonomy V3 Dec 2024)
ASEAN_TAXONOMY = {
    'id': 'ASEAN',
    'name': 'ASEAN',
    'has_data': True,
    'taxonomy_name': 'ASEAN Taxonomy for Sustainable Finance',
    'publication_date': 'Version 3, December 2024. First published March 2021.',
    'languages': 'English',
    'geographical_coverage': 'ASEAN Member States (Brunei, Cambodia, Indonesia, Laos, Malaysia, Myanmar, Philippines, Singapore, Thailand, Vietnam)',
    'documents_link': 'ASEAN Taxonomy for Sustainable Finance V3',
    'documents_ref': '',
    'ref_name': '',
    'ref_publication': '',
    'alignment_levels': 'Yes',
    'layers': 'Green (Tier 1) and Amber (Tier 2) — traffic-light system (Green/Amber/Red)',
    'layers_ref': 'Green = substantial contribution to EOs. Amber = transitional activities. Red = significant harm or not aligned.',
    'activity_reference': 'Activities defined per sector. Built environment references NACE and national classification systems. Dual-tiered: Foundation Framework (qualitative) + Plus Standard (science-based TSC).',
    'other_approach': '',
    'env_objectives_policy': 'Paris Agreement, ASEAN sustainability goals, SDGs. Designed for interoperability with EU Taxonomy.',
    'social_criteria': 'Yes',
    'social_criteria_how': 'Minimum social safeguards: promotion and protection of human rights (ASEAN Human Rights Declaration), prevention of forced labour and protection of children\'s rights, impact on communities near investments.',
    'activities': [
        {'label': 'Activity 1', 'name': 'Construction of new buildings', 'ref': ''},
        {'label': 'Activity 2', 'name': 'Renovation of existing buildings', 'ref': ''},
        {'label': 'Activity 3', 'name': 'Acquisition and ownership of buildings', 'ref': ''},
        {'label': 'Activity 4', 'name': 'Demolition and site preparation', 'ref': ''},
        {'label': 'Activity 5', 'name': 'Electric vehicle charging stations', 'ref': ''},
        {'label': 'Activity 6', 'name': 'Energy performance, measurement, regulation and control', 'ref': ''},
        {'label': 'Activity 7', 'name': 'Renewable technologies', 'ref': ''},
        {'label': 'Activity 8', 'name': 'Early warning systems', 'ref': ''},
    ],
    'env_objectives': [
        {'label': 'Env. objective 1', 'name': 'Climate Change Mitigation', 'ref': 'EO1: Avoid/reduce GHG emissions or enable others to do so'},
        {'label': 'Env. objective 2', 'name': 'Climate Change Adaptation', 'ref': 'EO2: Increase resilience to current/future physical climate risks'},
        {'label': 'Env. objective 3', 'name': 'Protection of Healthy Ecosystems and Biodiversity', 'ref': 'EO3: Conserve, restore or avoid harm to ecosystems and biodiversity'},
        {'label': 'Env. objective 4', 'name': 'Resource Resilience and Transition to a Circular Economy', 'ref': 'EO4: Improve efficiency in use of materials, water and resources'},
    ],
    'activity_objective_matrix': [
        {'activity': 'Construction of new buildings', 'objectives': {'Climate Change Mitigation': True, 'Climate Change Adaptation': True, 'Circular Economy': True}},
        {'activity': 'Renovation of existing buildings', 'objectives': {'Climate Change Mitigation': True, 'Climate Change Adaptation': True, 'Circular Economy': True}},
        {'activity': 'Acquisition and ownership of buildings', 'objectives': {'Climate Change Mitigation': True, 'Climate Change Adaptation': True}},
    ],
    'green_criteria': [
        {'activity': 'Construction of new buildings', 'by_objective': {
            'Climate Change Mitigation': 'Tier 1 (Green): Certified under a national/international GBC programme at an advanced level including climate change mitigation criteria.\n\nTier 2 (Amber): Certified by a relevant Green Building rating tool AND an Energy Efficiency Improvement Plan is prepared to reduce current EUI.',
            'Climate Change Adaptation': 'Tier 1 (Green): Adaptation solutions implemented that substantially reduce material physical climate risks, evidenced by CRVA or advanced certification in climate adaptation. Climate projections based on IPCC guidance. Solutions must not adversely affect others, favour nature-based approaches, align with adaptation plans, and be monitored.',
            'Circular Economy': 'Tier 1 (Green): Maintain 75% existing structure and envelope, reuse 30% interior non-structural elements, and achieve minimum 10% reduction in GWP plus two other life cycle impact categories via LCA.\n\nTier 2 (Amber): Maintain 45% structure, reuse 15% interior materials, achieve 5% LCA reduction.',
        }},
        {'activity': 'Renovation of existing buildings', 'by_objective': {
            'Climate Change Mitigation': 'Tier 1 (Green): Advanced GBC certification AND reduction of EUI of at least 30%.\n\nTier 2 (Amber): GBC certification AND reduction of EUI of at least 15%.',
            'Climate Change Adaptation': 'Same adaptation criteria as construction of new buildings.',
            'Circular Economy': 'Same circular economy criteria as construction (structure retention, interior reuse, LCA thresholds).',
        }},
        {'activity': 'Acquisition and ownership of buildings', 'by_objective': {
            'Climate Change Mitigation': 'Tier 1 (Green): Advanced GBC certification. For commercial assets with ACMV >290kW: energy performance monitoring and assessment required.\n\nTier 2 (Amber): GBC certification AND Energy Efficiency Improvement Plan to reduce EUI.',
            'Climate Change Adaptation': 'Same adaptation criteria as construction of new buildings.',
        }},
    ],
    'transition_criteria': [
        {'activity': 'Construction of new buildings', 'by_objective': {
            'Climate Change Mitigation': 'Tier 2 (Amber): Building certified by relevant Green Building rating tool AND an Energy Efficiency Improvement Plan is in place to reduce EUI.',
        }},
    ],
    'dnsh_criteria': [
        {'activity': 'Construction of new buildings', 'by_objective': {
            'Climate Change Mitigation': 'Plans for management and minimisation of Scope 1, 2 and relevant Scope 3 emissions.',
            'Climate Change Adaptation': 'Conduct a Climate Risk and Vulnerability Assessment (CRVA) per ASEAN Taxonomy Annex 3.',
            'Water resources': 'Identify and manage water quality/consumption risks. Water Quality Protection and Conservation Management Plans developed and implemented. Monitor compliance.',
            'Biodiversity': 'Environmental Impact Assessment. Impact assessments on water, noise, air, soil, biodiversity. Management plans for each. Lifecycle Assessment (LCA) on products, materials and processes using ISO 14040/14044.',
        }},
        {'activity': 'Renovation of existing buildings', 'by_objective': {
            'Climate Change Mitigation': 'Same DNSH as construction.',
            'Climate Change Adaptation': 'Same DNSH as construction.',
            'Water resources': 'Same DNSH as construction.',
            'Biodiversity': 'Same DNSH as construction.',
        }},
        {'activity': 'Acquisition and ownership of buildings', 'by_objective': {
            'Climate Change Mitigation': 'Same DNSH as construction.',
            'Climate Change Adaptation': 'Same DNSH as construction.',
            'Water resources': 'Same DNSH as construction.',
            'Biodiversity': 'Same DNSH as construction.',
        }},
    ],
    'social_safeguards': [
        {'activity': 'All activities', 'by_objective': {
            'Climate Change Mitigation': 'Promotion and protection of human rights per ASEAN Human Rights Declaration and Phnom Penh Statement. Prevention of forced labour and protection of children\'s rights per ASEAN agreements on migrant workers\' rights. Mitigate negative impacts on nearby communities, especially vulnerable groups.',
        }},
    ],
}

# Extract
cover_countries = extract_cover(wb['Cover'])
taxonomies = []
for sheet_name in TAXONOMY_SHEETS:
    if sheet_name in wb.sheetnames:
        t = extract_taxonomy(wb[sheet_name], sheet_name)
        # Replace ASEAN with our enriched data
        if sheet_name == 'ASEAN':
            t = ASEAN_TAXONOMY
        taxonomies.append(t)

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
