/**
 * Desktop table (Figma D3/D4, >= 1024 px). Pages render it next to their mobile list,
 * which is hidden at the same breakpoint.
 * columns: [{ id, label, align?: 'right', render(row) }]. selectedKey highlights the row shown in the side panel.
 */
export default function Table({ label, columns, rows, rowKey, onRowClick, selectedKey }) {
  return (
    <div className="hidden overflow-hidden rounded-[14px] border border-hairline bg-surface lg:block">
      <table aria-label={label} className="w-full text-left text-[13px]">
        <thead className="text-xs text-ink-3">
          <tr className="border-b border-hairline">
            {columns.map((c) => (
              <th key={c.id} scope="col" className={`h-11 px-4 font-medium ${c.align === 'right' ? 'text-right' : ''}`}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const selected = selectedKey !== undefined && String(rowKey(row)) === String(selectedKey);
            return (
            <tr key={rowKey(row)} tabIndex={onRowClick ? 0 : undefined} aria-selected={selectedKey !== undefined ? selected : undefined}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              onKeyDown={onRowClick ? (e) => { if (e.key === 'Enter') onRowClick(row); } : undefined}
              className={`h-14 border-b border-hairline last:border-0 ${selected ? 'bg-daun-tint' : ''} ${onRowClick ? 'cursor-pointer hover:bg-canvas focus-visible:bg-canvas' : ''}`}>
              {columns.map((c, i) => (
                <td key={c.id} className={`px-4 ${c.align === 'right' ? 'text-right' : ''} ${i === 0 ? 'font-semibold' : 'text-ink-2'}`}>{c.render(row)}</td>
              ))}
            </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
