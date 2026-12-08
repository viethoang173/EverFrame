const SHEET_ID = import.meta.env.VITE_SHEET_ID

// Parse CSV đơn giản (hỗ trợ dấu ngoặc kép)
function parseCsv(text) {
  const rows = []
  let row = [], cell = '', quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(cell); rows.push(row); row = []; cell = ''
    } else cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows
}

// Đọc danh sách album từ Google Sheet: cột A = folder, cột B = link, dòng 1 là tiêu đề
export async function loadFolders() {
  if (!SHEET_ID) throw new Error('Chưa cấu hình VITE_SHEET_ID trong file .env')
  const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&headers=1&t=${Date.now()}`
  const res = await fetch(url)
  if (!res.ok) throw new Error('Không đọc được Google Sheet (Sheet phải share "Anyone with the link")')
  return parseCsv(await res.text())
    .slice(1)
    .map(([folder = '', link = '']) => ({ folder: folder.trim(), link: link.trim() }))
    .filter((f) => f.folder && f.link)
}
