from pathlib import Path
import zipfile
files=['scripts/'+f for f in ['shore.py','areas.py','common.py','check_coast.py']]+['requirements.txt','sources/shore-check.json','sources/ne_10m_admin_0_boundary_lines_land.zip','src/data.json']
with zipfile.ZipFile('public/credits/shore-source.zip','w') as z:
    for file in files:
        z.writestr(zipfile.ZipInfo(file),Path(file).read_bytes(),compress_type=zipfile.ZIP_DEFLATED)
    z.writestr(zipfile.ZipInfo('BUILD.txt'),'Install requirements.txt with Python 3.12. Download shoreline.zip from the upstream URL in shoreline.txt. The SHA-256 digest is in sources/shore-check.json. Create public/geo, then run python scripts/shore.py. The geographic derivative is licensed under LGPL v3 or later. City metadata is adapted from GeoNames, CC BY 4.0. Natural Earth data is public domain.')
