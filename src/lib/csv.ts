const UTF8_BOM = '\uFEFF'

/** Excel (pt-BR) expects semicolon-separated values with UTF-8 BOM. */
const CSV_DELIMITER = ';'

function escapeCsvCell(value: string | number | null | undefined): string {
  const text = value === null || value === undefined ? '' : String(value)
  return `"${text.replace(/"/g, '""')}"`
}

export function buildCsv(rows: Array<Array<string | number | null | undefined>>): string {
  return rows
    .map((row) => row.map(escapeCsvCell).join(CSV_DELIMITER))
    .join('\r\n')
}

export function downloadCsv(
  rows: Array<Array<string | number | null | undefined>>,
  filename: string
): void {
  const blob = new Blob([UTF8_BOM + buildCsv(rows)], {
    type: 'text/csv;charset=utf-8;',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
