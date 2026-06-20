// Tiny client-side CSV report helper (BRD §13 reports).
// Builds a CSV from column definitions + rows and triggers a browser download.

function escapeCell(value) {
  const s = value == null ? '' : String(value)
  // Quote if it contains a comma, quote or newline; double up inner quotes.
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`
  return s
}

// columns: [{ header, key | get(row) }]
export function toCsv(columns, rows) {
  const head = columns.map((c) => escapeCell(c.header)).join(',')
  const body = rows
    .map((row) =>
      columns
        .map((c) => escapeCell(c.get ? c.get(row) : row[c.key]))
        .join(','),
    )
    .join('\n')
  return `${head}\n${body}`
}

export function downloadCsv(filename, columns, rows) {
  const csv = toCsv(columns, rows)
  // Prepend a BOM so Excel reads UTF-8 (₹ etc.) correctly.
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
