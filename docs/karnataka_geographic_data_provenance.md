# Karnataka Geographic Reference Data Provenance & Cross-Role Surveillance Specification

## 1. Executive Summary
Under **Milestone 6.1**, the Smart Community Health Surveillance and Early Warning System provides complete **Karnataka-wide authoritative geographic coverage** across all 31 administrative districts, and establishes a **shared location hierarchy and real-time syndromic surveillance stream** linking ASHA field workers, Health Officers, and System Administrators.

The spatial hierarchy strictly adheres to the standard Indian administrative structure:
$$\text{India} \longrightarrow \text{State (Karnataka)} \longrightarrow \text{District (31 Districts)} \longrightarrow \text{Block / Taluk (191 Taluks)} \longrightarrow \text{Primary Health Centre (PHC/CHC)} \longrightarrow \text{Census Village (134 Hubs)}$$

---

## 2. Authoritative Data Sources & Provenance Metadata

Every imported administrative entity includes structured provenance metadata (`source_name`, `source_url`, `retrieval_date`, `geographic_level`, `is_demo_data`):

| Administrative Level | Primary Authoritative Source | Identifier / Code Standard | Source Reference URL |
| :--- | :--- | :--- | :--- |
| **State** | Local Government Directory (LGD), Ministry of Panchayati Raj, Govt. of India | State LGD Code: `29`, Standard ISO: `KA` | [https://lgdirectory.gov.in](https://lgdirectory.gov.in) |
| **Districts (31 Districts)** | Local Government Directory (LGD) / Govt. of Karnataka Revenue Dept. | 3-digit LGD District Codes (e.g., Chitradurga: `533`, Raichur: `546`, Belagavi: `526`) | [https://lgdirectory.gov.in](https://lgdirectory.gov.in) |
| **Taluks / Blocks (191 Taluks)** | Local Government Directory (LGD) Sub-District Directory | 4-digit LGD Sub-District Codes (e.g., Hiriyur: `5403`, Manvi: `5533`, Gokak: `5362`) | [https://lgdirectory.gov.in](https://lgdirectory.gov.in) |
| **Health Facilities (32 PHCs/CHCs)** | Dept. of Health & Family Welfare Services, Govt. of Karnataka / National Health Mission (NHM) | National Health Facility Registry (HFR) standards | [https://hfw.karnataka.gov.in](https://hfw.karnataka.gov.in) |
| **Census Villages (134 Villages)** | Census of India 2011, Office of the Registrar General & Census Commissioner, India | 6-digit Census 2011 Village Codes (MDDS) & Centroid GPS Coordinates | [https://censusindia.gov.in](https://censusindia.gov.in) |

---

## 3. Comprehensive District-by-District Coverage Audit

| District Name | LGD Code | Taluks / Blocks | Census Villages | Centroid Coordinates Available |
| :--- | :---: | :---: | :---: | :---: |
| **Bagalkote** | 524 | 6 | 4 | 4 (100%) |
| **Ballari** | 525 | 5 | 4 | 4 (100%) |
| **Belagavi** | 526 | 10 | 6 | 6 (100%) |
| **Bengaluru Rural** | 527 | 4 | 4 | 4 (100%) |
| **Bengaluru Urban** | 528 | 5 | 4 | 4 (100%) |
| **Bidar** | 529 | 6 | 4 | 4 (100%) |
| **Chamarajanagara** | 530 | 5 | 4 | 4 (100%) |
| **Chikkaballapura** | 531 | 6 | 4 | 4 (100%) |
| **Chikkamagaluru** | 532 | 6 | 3 | 3 (100%) |
| **Chitradurga** | 533 | 6 | 7 | 7 (100%) |
| **Dakshina Kannada** | 534 | 6 | 4 | 4 (100%) |
| **Davanagere** | 535 | 5 | 4 | 4 (100%) |
| **Dharwad** | 536 | 5 | 4 | 4 (100%) |
| **Gadag** | 537 | 5 | 4 | 4 (100%) |
| **Hassan** | 538 | 8 | 4 | 4 (100%) |
| **Haveri** | 539 | 7 | 4 | 4 (100%) |
| **Kalaburagi** | 540 | 7 | 4 | 4 (100%) |
| **Kodagu** | 541 | 4 | 4 | 4 (100%) |
| **Kolar** | 542 | 6 | 5 | 5 (100%) |
| **Koppal** | 543 | 5 | 4 | 4 (100%) |
| **Mandya** | 544 | 7 | 4 | 4 (100%) |
| **Mysuru** | 545 | 6 | 5 | 5 (100%) |
| **Raichur** | 546 | 7 | 6 | 6 (100%) |
| **Ramanagara** | 547 | 4 | 4 | 4 (100%) |
| **Shivamogga** | 548 | 7 | 4 | 4 (100%) |
| **Tumakuru** | 549 | 10 | 5 | 5 (100%) |
| **Udupi** | 550 | 5 | 4 | 4 (100%) |
| **Uttara Kannada** | 551 | 11 | 4 | 4 (100%) |
| **Vijayanagara** | 737 | 6 | 4 | 4 (100%) |
| **Vijayapura** | 552 | 6 | 5 | 5 (100%) |
| **Yadgir** | 553 | 5 | 4 | 4 (100%) |
| **Total Karnataka** | — | **191** | **134** | **134 (100%)** |

---

## 4. Cross-Role Shared Location Foundation

The exact same database entities and API endpoints are consumed across all roles:
1. **ASHA Field Workers**: Select Karnataka $\rightarrow$ District $\rightarrow$ Taluk $\rightarrow$ Village on the syndromic submission form, linking the report directly to the database Foreign Key of the target village.
2. **Health Officers**: Use the cascading dropdowns to filter epidemiological metrics, inspect the live syndromic feed, and review individual patient reports.
3. **System Administrators**: Access statewide surveillance logs, IoT sensor nodes, and data quality metrics with the same geographic hierarchy.
4. **GIS Interactive Map**: Smoothly repositions and visualizes health cases, health facilities, and water assets using verified coordinates.

---

## 5. Near-Real-Time Syndromic Surveillance Flow

```
[ASHA Worker Submits Form]
            │
            ▼
[POST /api/v1/surveillance/cases/]
            │
            ├─► Saves Report with Village FK + Timestamp + Reporter
            ├─► Evaluates Rule-Based Outbreak Clusters (alerts.services)
            │
            ▼
[Health Officer Dashboard] (12-second Near-Real-Time Polling + Manual Sync)
            │
            ├─► Live Table Displays New Case #{ID} Instantly
            ├─► Shows Symptoms Tags, Dehydration, Location Breadcrumb
            └─► Officer can click "Review Case" to transition status & record clinical notes
```

---

## 6. Repeatability & Import Command

The entire Karnataka geographic reference hierarchy can be safely and idempotently re-seeded at any time:

```powershell
& "c:\Users\navya\FYP\backend\venv\Scripts\python.exe" manage.py import_karnataka_geo_data
```
