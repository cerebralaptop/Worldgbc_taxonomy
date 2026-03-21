#!/usr/bin/env python3
"""
Build finance_guide.json from the Financing Transformation guide data.
Maps rating tools to Green Bond/Loan Principles, EU Taxonomy, and Climate Bonds Standard.
"""
import json

# Alignment values: "aligned" (green), "conditional" (yellow/conditional), "not_aligned" (grey/NA), "pending" (P)

# Table 3.3.1: Released taxonomies that include real estate activities
taxonomies_comparison = [
    {"name": "ASEAN Taxonomy", "year": 2021, "system": "Traffic light",
     "activities": {"new_construction": True, "acquisition": True, "renovation": True},
     "criteria": {"substantial": True, "dnsh": True},
     "env_objectives": {"climate_mitigation": True, "climate_adaptation": True, "water": False, "circular_economy": False, "pollution": False, "biodiversity": False},
     "tools": {"BREEAM": False, "Green Mark": True, "Green Star": False, "LEED": True, "HQE": False},
     "notes": "Also recognises WELL and EDGE"},
    {"name": "Bangladesh Sustainable Finance Policy", "year": 2020, "system": "Green",
     "activities": {"new_construction": True, "acquisition": False, "renovation": False},
     "criteria": {"substantial": True, "dnsh": False},
     "env_objectives": {"climate_mitigation": True, "climate_adaptation": False, "water": False, "circular_economy": False, "pollution": False, "biodiversity": False},
     "tools": {"BREEAM": False, "Green Mark": False, "Green Star": False, "LEED": True, "HQE": False},
     "notes": "Also recognises CASBEE, EDGE, GRIHA"},
    {"name": "CBI Green Taxonomy", "year": 2013, "system": "Traffic light",
     "activities": {"new_construction": True, "acquisition": True, "renovation": True},
     "criteria": {"substantial": True, "dnsh": True},
     "env_objectives": {"climate_mitigation": True, "climate_adaptation": True, "water": False, "circular_economy": False, "pollution": False, "biodiversity": False},
     "tools": {"BREEAM": True, "Green Mark": True, "Green Star": True, "LEED": True, "HQE": True},
     "notes": "Distinct location-specific schemes recognised as proxies"},
    {"name": "China Green Bond Endorsed Projects Catalogue", "year": 2021, "system": "Green",
     "activities": {"new_construction": True, "acquisition": False, "renovation": True},
     "criteria": {"substantial": True, "dnsh": False},
     "env_objectives": {"climate_mitigation": True, "climate_adaptation": False, "water": False, "circular_economy": False, "pollution": False, "biodiversity": False},
     "tools": {"BREEAM": False, "Green Mark": False, "Green Star": False, "LEED": False, "HQE": False},
     "notes": ""},
    {"name": "Colombia Green Taxonomy", "year": 2022, "system": "Green",
     "activities": {"new_construction": True, "acquisition": True, "renovation": True},
     "criteria": {"substantial": True, "dnsh": True},
     "env_objectives": {"climate_mitigation": True, "climate_adaptation": True, "water": True, "circular_economy": True, "pollution": True, "biodiversity": True},
     "tools": {"BREEAM": True, "Green Mark": False, "Green Star": False, "LEED": True, "HQE": False},
     "notes": ""},
    {"name": "EU Taxonomy on Sustainable Finance", "year": 2020, "system": "Green",
     "activities": {"new_construction": True, "acquisition": True, "renovation": True},
     "criteria": {"substantial": True, "dnsh": True},
     "env_objectives": {"climate_mitigation": True, "climate_adaptation": True, "water": True, "circular_economy": True, "pollution": True, "biodiversity": True},
     "tools": {"BREEAM": True, "Green Mark": True, "Green Star": True, "LEED": True, "HQE": True},
     "notes": "Also recognises WELL, EDGE, LBC and others"},
    {"name": "Georgia Sustainable Finance Taxonomy", "year": 2022, "system": "Green",
     "activities": {"new_construction": True, "acquisition": True, "renovation": True},
     "criteria": {"substantial": True, "dnsh": True},
     "env_objectives": {"climate_mitigation": True, "climate_adaptation": True, "water": False, "circular_economy": False, "pollution": False, "biodiversity": False},
     "tools": {"BREEAM": True, "Green Mark": False, "Green Star": False, "LEED": True, "HQE": False},
     "notes": "Also recognises WELL and EDGE"},
    {"name": "Hong Kong Green Classification Framework", "year": 2024, "system": "Green",
     "activities": {"new_construction": True, "acquisition": True, "renovation": True},
     "criteria": {"substantial": True, "dnsh": True},
     "env_objectives": {"climate_mitigation": True, "climate_adaptation": True, "water": False, "circular_economy": False, "pollution": False, "biodiversity": False},
     "tools": {"BREEAM": True, "Green Mark": True, "Green Star": True, "LEED": True, "HQE": True},
     "notes": "Also recognises NABERS, EDGE, and BEAM Plus"},
    {"name": "Malaysia Climate Change Taxonomy", "year": 2021, "system": "Traffic light",
     "activities": {"new_construction": True, "acquisition": True, "renovation": True},
     "criteria": {"substantial": True, "dnsh": True},
     "env_objectives": {"climate_mitigation": True, "climate_adaptation": True, "water": False, "circular_economy": False, "pollution": False, "biodiversity": False},
     "tools": {"BREEAM": True, "Green Mark": True, "Green Star": True, "LEED": True, "HQE": True},
     "notes": "Also recognises GRESB, CEEQUAL, and Malaysia's GBI"},
    {"name": "Mexico Sustainable Taxonomy", "year": 2023, "system": "Green",
     "activities": {"new_construction": True, "acquisition": False, "renovation": True},
     "criteria": {"substantial": True, "dnsh": True},
     "env_objectives": {"climate_mitigation": True, "climate_adaptation": True, "water": True, "circular_economy": False, "pollution": False, "biodiversity": True},
     "tools": {"BREEAM": False, "Green Mark": False, "Green Star": False, "LEED": False, "HQE": False},
     "notes": ""},
    {"name": "Singapore-Asia Taxonomy", "year": 2023, "system": "Traffic light",
     "activities": {"new_construction": True, "acquisition": True, "renovation": True},
     "criteria": {"substantial": True, "dnsh": True},
     "env_objectives": {"climate_mitigation": True, "climate_adaptation": True, "water": False, "circular_economy": False, "pollution": False, "biodiversity": False},
     "tools": {"BREEAM": True, "Green Mark": True, "Green Star": True, "LEED": True, "HQE": True},
     "notes": "Alternative GBC programs accepted"},
    {"name": "South Africa Green Finance Taxonomy", "year": 2022, "system": "Green",
     "activities": {"new_construction": True, "acquisition": True, "renovation": True},
     "criteria": {"substantial": True, "dnsh": True},
     "env_objectives": {"climate_mitigation": True, "climate_adaptation": True, "water": True, "circular_economy": False, "pollution": True, "biodiversity": True},
     "tools": {"BREEAM": True, "Green Mark": True, "Green Star": True, "LEED": True, "HQE": True},
     "notes": "Also recognises EDGE"},
    {"name": "South Korea K-Taxonomy", "year": 2021, "system": "Green",
     "activities": {"new_construction": True, "acquisition": False, "renovation": True},
     "criteria": {"substantial": True, "dnsh": False},
     "env_objectives": {"climate_mitigation": True, "climate_adaptation": False, "water": False, "circular_economy": False, "pollution": False, "biodiversity": False},
     "tools": {"BREEAM": False, "Green Mark": False, "Green Star": False, "LEED": False, "HQE": False},
     "notes": ""},
    {"name": "Sri Lanka Green Finance Taxonomy", "year": 2022, "system": "Green",
     "activities": {"new_construction": True, "acquisition": False, "renovation": True},
     "criteria": {"substantial": True, "dnsh": False},
     "env_objectives": {"climate_mitigation": True, "climate_adaptation": True, "water": False, "circular_economy": False, "pollution": False, "biodiversity": False},
     "tools": {"BREEAM": True, "Green Mark": True, "Green Star": True, "LEED": True, "HQE": True},
     "notes": "Alternative GBC programs accepted"},
]

# Rating tool alignment with sustainable finance frameworks
# From Section 6.4 tables: New buildings, Building operations, Building upgrades, Portfolios, Precincts
# A = aligned, C = conditional, N = not aligned/NA
A, C, N = "aligned", "conditional", "not_aligned"

frameworks = ["Green Bond/Loan Principles", "EU Taxonomy", "Climate Bonds Standard"]
framework_criteria = {
    "Green Bond/Loan Principles": ["Green Buildings", "Energy efficiency", "Sustainable water", "Waste Management", "Climate Change Adaptation"],
    "EU Taxonomy": ["Climate mitigation", "Climate adaptation", "Water", "Circular economy", "Pollution", "Biodiversity"],
    "Climate Bonds Standard": ["Climate mitigation", "Climate adaptation"],
}

# New buildings (non-residential) alignment from Section 6.4.1
new_buildings = [
    {"tool": "BREEAM New Construction v6", "gbp": [A,A,A,A,A], "eu": [C,C,C,C,C,C], "cbi": [C,C]},
    {"tool": "BREEAM New Construction v7", "gbp": [A,A,A,A,A], "eu": [C,C,C,C,C,C], "cbi": [C,C]},
    {"tool": "Green Mark 2021 GoldPLUS+", "gbp": [A,A,A,A,A], "eu": [A,A,C,C,C,C], "cbi": [A,A]},
    {"tool": "Green Star Buildings 5 Star+", "gbp": [A,A,A,A,A], "eu": [A,A,A,A,A,A], "cbi": [A,A]},
    {"tool": "HQE Sustainable Building V4", "gbp": [A,A,A,A,A], "eu": [A,A,A,A,A,A], "cbi": [A,A]},
    {"tool": "LEED v5 BD+C", "gbp": [A,A,A,A,A], "eu": [C,C,C,C,C,C], "cbi": [C,C]},
    {"tool": "LEED v4.1 BD+C", "gbp": [A,A,A,A,A], "eu": [C,C,C,C,C,C], "cbi": [C,C]},
]

# Building operations alignment from Section 6.4.2
building_operations = [
    {"tool": "BREEAM In-Use v6", "gbp": [A,A,A,A,A], "eu": [N,N,N,N,N,N], "cbi": [C,C]},
    {"tool": "BREEAM In-Use v7", "gbp": [A,A,A,A,A], "eu": [N,N,N,N,N,N], "cbi": [C,C]},
    {"tool": "Green Mark 2021 In-Operation Gold+", "gbp": [A,A,A,A,A], "eu": [A,A,C,C,C,C], "cbi": [A,A]},
    {"tool": "Green Star Performance 4 Star+", "gbp": [A,A,A,A,A], "eu": [A,A,A,A,A,A], "cbi": [A,A]},
    {"tool": "HQE Sustainable Building V4", "gbp": [A,A,A,A,A], "eu": [A,A,A,A,A,A], "cbi": [A,A]},
    {"tool": "LEED v5 O+M", "gbp": [A,A,A,A,A], "eu": [C,C,C,C,C,C], "cbi": [C,C]},
    {"tool": "LEED v4 O+M", "gbp": [A,A,A,A,A], "eu": [C,C,C,C,C,C], "cbi": [C,C]},
]

# Building upgrades alignment from Section 6.4.3
building_upgrades = [
    {"tool": "BREEAM Refurbishment & Fit-out", "gbp": [A,A,A,A,A], "eu": [C,C,C,C,C,C], "cbi": [C,C]},
    {"tool": "Green Mark 2021", "gbp": [A,A,A,A,A], "eu": [A,A,C,C,C,C], "cbi": [A,A]},
    {"tool": "Green Star Performance", "gbp": [A,A,A,A,A], "eu": [A,A,A,A,A,A], "cbi": [A,A]},
    {"tool": "HQE Sustainable Building V4", "gbp": [A,A,A,A,A], "eu": [A,A,A,A,A,A], "cbi": [A,A]},
    {"tool": "LEED v5 BD+C (major renovation)", "gbp": [A,A,A,A,A], "eu": [C,C,C,C,C,C], "cbi": [C,C]},
    {"tool": "NABERS Energy", "gbp": [A,A,N,N,N], "eu": [A,N,N,N,N,N], "cbi": [A,N]},
]

# Impact indicators from Section 6.5
impact_indicators = [
    {"category": "Energy Performance", "measures": [
        "Energy consumed per year (MW or kWh/m2/yr)",
        "% reduction of energy consumption against baseline",
        "Energy source breakdown (renewable vs non-renewable)",
        "Renewable energy generated or capacity (MW or kWh/m2/yr)",
    ]},
    {"category": "GHG Emissions", "measures": [
        "Scope 1 and 2 emissions per year (tCO2e/yr)",
        "Emissions intensity (kgCO2e/m2)",
        "Upfront (embodied) carbon emissions (kgCO2e/m2)",
    ]},
    {"category": "Water", "measures": [
        "Total water consumption per year (litres/m2/yr or m3/yr)",
        "% reduction in water consumption vs baseline",
        "% recycled/reused water",
    ]},
    {"category": "Waste & Circular Economy", "measures": [
        "Waste diverted from landfill (%)",
        "Construction waste recycled (%)",
        "Operational waste recycling rate (%)",
    ]},
    {"category": "Biodiversity & Land Use", "measures": [
        "Change in ecological value of site",
        "Area of habitat created or enhanced (m2)",
        "Number of indigenous species restored",
    ]},
    {"category": "Climate Adaptation", "measures": [
        "Number of climate risks assessed and mitigated",
        "Expenditure on climate adaptation measures ($)",
    ]},
    {"category": "Social & Wellbeing", "measures": [
        "Indoor air quality metrics",
        "Thermal comfort indicators",
        "EV charging stations as % of total parking",
    ]},
    {"category": "Certification", "measures": [
        "Number of buildings certified per scheme",
        "Certification level achieved",
        "Area certified (m2)",
    ]},
]

# Case studies
case_studies = [
    {"entity": "CTP", "location": "Europe (10 countries)", "type": "Logistics & Industrial",
     "certification": "BREEAM Very Good or above (all buildings)",
     "framework": "Green Bond Framework aligned with ICMA GBP 2018",
     "highlights": "12.0M sqm GLA; CTPark Bucharest West (9 Very Good, 2 Excellent); Clubhouse BREEAM Outstanding; rooftop solar covers 20% energy use"},
    {"entity": "GuocoLand", "location": "Singapore", "type": "Mixed-use development",
     "certification": "Green Mark Platinum, LEED Platinum",
     "framework": "Green Finance Framework aligned with GLP 2023, GBP 2021, ASEAN Green Bond Standards 2018",
     "highlights": "S$2.9B+ green financing secured; Guoco Tower (Green Mark Platinum + LEED Platinum); Lentor Mansion (first residential Green Mark Platinum SLE)"},
    {"entity": "La Trobe University", "location": "Australia", "type": "University campus",
     "certification": "6 Star Green Star Communities, 5-6 Star Green Star Buildings",
     "framework": "AUS$175M Green Bond; aligned with GBP, GLP, CBI Standard",
     "highlights": "Carbon neutral by 2029 commitment; 5MW+ solar capacity; 40,000 light fittings upgraded; first sports building with 6 Star Green Star"},
    {"entity": "Prologis", "location": "Global", "type": "Logistics REIT",
     "certification": "LEED Volume program",
     "framework": "Green Bond Framework aligned with ICMA GBP 2017",
     "highlights": "USD$1.4B bond proceeds; 27,917 MWh/yr electricity savings; 19,893 tCO2e/yr reduced; saved USD$24M via LEED Volume vs traditional"},
]

output = {
    "metadata": {
        "title": "Financing Transformation: A Guide to Green Building for Green Bonds and Green Loans",
        "source": "Alliance HQE-GBC, BRE, GBCA, SGBC, USGBC (June 2024, updated Nov 2024)",
        "tools_covered": ["BREEAM", "Green Mark", "Green Star", "HQE", "LEED", "NABERS Energy"],
        "frameworks_covered": ["Green Bond Principles (ICMA)", "Green Loan Principles (LMA)", "EU Taxonomy", "Climate Bonds Standard"],
    },
    "taxonomies_comparison": taxonomies_comparison,
    "framework_criteria": framework_criteria,
    "new_buildings": new_buildings,
    "building_operations": building_operations,
    "building_upgrades": building_upgrades,
    "impact_indicators": impact_indicators,
    "case_studies": case_studies,
}

with open('docs/finance_guide.json', 'w', encoding='utf-8') as f:
    json.dump(output, f, ensure_ascii=False, indent=2)

print(f"Written finance_guide.json: {len(taxonomies_comparison)} taxonomies, {len(new_buildings)} new building tools, {len(building_operations)} operations tools, {len(building_upgrades)} upgrade tools, {len(case_studies)} case studies")
