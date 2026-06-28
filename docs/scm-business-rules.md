Business Rules

Purchase Invoice approval creates Transport SCM Job.

Production Order creation creates Production SCM Job.

Production completion creates Transport SCM Job.

Warehouse Receipt completes Transport SCM Job.

Transport Plan never creates SCM jobs.

Transport Plan only assigns SCM jobs.

Partial transport is allowed.

Partial production is allowed.

One Transport Plan may contain many SCM Jobs.

One SCM Job may have many detail lines.

One Production Order may generate many Transport Jobs.

Purchase transport with source type coil_purchase records physical coil receipt in operational movement tables.

- HQDB records: coil_move (header), coil_move_detail (detail).
- FactoryDB records: coil_move_f (header), coil_move_detail_f (detail).
- Cross-site consistency between HQDB and FactoryDB is reconciled during end-of-day sync (not real-time).

## Product Invoice Item Code Format (product_invoice_f)

Each item in product_invoice_f uses an 8-digit naming system.

### Code Structure

- Digits 1-2: Product shape
- Digits 3-4: Product color
- Digits 5-8: Specific type

Pattern:

SSCCTTTT

- SS = Shape code
- CC = Color code
- TTTT = Specific type code

### Shape Codes (Digits 1-2)

- 10: 4A shape
- 11: Plain sheet 3ft size

### Color Codes (Digits 3-4)

- 10: Blue
- 11: Green
- 12: Red

### Specific Type (Digits 5-8)

- 4-digit value for detailed type classification.
- Example range: 0001, 0002, 0100, 1205.

### Examples

- 10100001
	- Shape: 10 (4A)
	- Color: 10 (Blue)
	- Type: 0001

- 11120025
	- Shape: 11 (Plain sheet 3ft)
	- Color: 12 (Red)
	- Type: 0025

## Plain Sheet Management

Plain sheet remnant management design and table structure are documented in:

- plain-sheet-management.md