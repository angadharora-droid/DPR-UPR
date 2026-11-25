import * as XLSX from 'xlsx';

// Same columns as the PDF, plus Department/Category as real columns so the
// Purchase Head can filter and sort instead of reading grouped bands.
const HEADER = ['S.No', 'Department', 'Category', 'Item', 'UOM', 'Closing Stock', 'Buffer Days', 'Required Qty', 'Remark'];
const WIDTHS = [6, 20, 20, 40, 8, 13, 12, 13, 34];

const numOrBlank = (v) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? '' : Number(v));

// Built in memory at send time — a UPR is locked once verified, so there is no
// stale-file problem and nothing extra to store.
export function buildUprXlsx(upr) {
  const unitLabel = `${upr.unit.name}${upr.unit.city ? ', ' + upr.unit.city : ''}`;

  // Order lines exactly as the PDF does: department, then category, in first-seen order.
  const byDept = new Map();
  for (const line of upr.lines) {
    const d = line.departmentName || 'Department';
    if (!byDept.has(d)) byDept.set(d, new Map());
    const byCat = byDept.get(d);
    const c = line.categoryName || 'Other';
    if (!byCat.has(c)) byCat.set(c, []);
    byCat.get(c).push(line);
  }

  const signedAt = upr.verifiedAt
    ? new Date(upr.verifiedAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '';

  const rows = [
    ['Centre Point Hospitality — Unit Purchase Requisition'],
    ['Unit', unitLabel],
    ['Requisition date', upr.cycleDate],
    ['Status', (upr.status || '').toUpperCase()],
    ['Verified by', [upr.verifiedSignName, signedAt].filter(Boolean).join(' · ')],
    ['Items', `${upr.lines.length} across ${byDept.size} department${byDept.size === 1 ? '' : 's'}`],
    [],
    HEADER,
  ];
  const headerRowIdx = rows.length - 1;

  let sno = 1;
  for (const [deptName, byCat] of byDept) {
    for (const [catName, lines] of byCat) {
      for (const line of lines) {
        rows.push([
          sno++,
          deptName,
          catName,
          line.itemName || '',
          line.uom || '',
          numOrBlank(line.closingStock),
          numOrBlank(line.bufferDays),
          numOrBlank(line.requiredQty),
          line.remark || '',
        ]);
      }
    }
  }

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = WIDTHS.map((wch) => ({ wch }));
  ws['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: HEADER.length - 1 } }];
  ws['!autofilter'] = {
    ref: XLSX.utils.encode_range({ s: { r: headerRowIdx, c: 0 }, e: { r: rows.length - 1, c: HEADER.length - 1 } }),
  };

  const wb = XLSX.utils.book_new();
  wb.Props = { Title: `UPR — ${unitLabel} — ${upr.cycleDate}`, Company: 'Centre Point Hospitality' };
  XLSX.utils.book_append_sheet(wb, ws, 'UPR');
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
}
