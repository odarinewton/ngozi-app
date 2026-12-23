"""Turn colorimeter readings of the PRINTED card into src/vision/cardMeasured.ts.
Usage: python3 scripts/import_measured.py path/to/card-measured.csv
CSV columns (see 03-card/rangi-card-v0.1-measured-template.csv): id, measured_L, measured_a, measured_b. Blank rows are skipped."""
import csv, sys, os
rows = [r for r in csv.DictReader(open(sys.argv[1])) if r.get('measured_L', '').strip()]
body = ",\n".join(f"  '{r['id']}': [{float(r['measured_L']):.2f}, {float(r['measured_a']):.2f}, {float(r['measured_b']):.2f}]" for r in rows)
out = os.path.join(os.path.dirname(__file__), '..', 'src', 'vision', 'cardMeasured.ts')
open(out, 'w').write("import { Lab } from './color';\n/** Colorimeter readings (D65, 2 degrees) of the printed card, keyed by patch id. */\nexport const CARD_MEASURED: Record<string, Lab> = {\n" + body + "\n};\nexport const CARD_VERSION = 'rangi-card-v0.1-measured';\n")
print(f'wrote {len(rows)} measured patches to', os.path.normpath(out))
