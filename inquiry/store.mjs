const SCHEMA = `CREATE TABLE IF NOT EXISTS inquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT, subject TEXT NOT NULL,
  message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', created_at TEXT NOT NULL
)`

export const INQUIRY_STATUSES = ['new', 'read', 'replied', 'archived']

function normalizeStatus(status) {
  return INQUIRY_STATUSES.includes(status) ? status : 'new'
}

function recordFromRow(row) {
  if (!row) return row
  return { ...row, id: Number(row.id) }
}

export function createSqliteStore(db) {
  db.exec(SCHEMA)
  const insert = db.prepare('INSERT INTO inquiries (name,email,phone,subject,message,created_at) VALUES (?,?,?,?,?,?)')
  const listAll = db.prepare('SELECT * FROM inquiries ORDER BY id DESC')
  const update = db.prepare('UPDATE inquiries SET status=? WHERE id=?')
  return {
    async save(inquiry) {
      const result = insert.run(
        inquiry.name,
        inquiry.email,
        inquiry.phone || '',
        inquiry.subject,
        inquiry.message,
        new Date().toISOString()
      )
      return { id: Number(result.lastInsertRowid) }
    },
    async list() {
      return listAll.all().map(recordFromRow)
    },
    async updateStatus(id, status) {
      update.run(normalizeStatus(status), Number(id))
      return { ok: true }
    }
  }
}

export function createD1Store(d1) {
  let migrated = false
  const migrate = async () => {
    if (migrated) return
    await d1.prepare(SCHEMA).run()
    migrated = true
  }
  return {
    async save(inquiry) {
      await migrate()
      const result = await d1.prepare(
        'INSERT INTO inquiries (name,email,phone,subject,message,created_at) VALUES (?,?,?,?,?,?)'
      ).bind(
        inquiry.name,
        inquiry.email,
        inquiry.phone || '',
        inquiry.subject,
        inquiry.message,
        new Date().toISOString()
      ).run()
      return { id: Number(result?.meta?.last_row_id) }
    },
    async list() {
      await migrate()
      const result = await d1.prepare('SELECT * FROM inquiries ORDER BY id DESC').all()
      return (result?.results || []).map(recordFromRow)
    },
    async updateStatus(id, status) {
      await migrate()
      await d1.prepare('UPDATE inquiries SET status=? WHERE id=?').bind(normalizeStatus(status), Number(id)).run()
      return { ok: true }
    }
  }
}

export function storeFromEnv(env = {}, options = {}) {
  if (options.store) return options.store
  if (env?.DB && typeof env.DB.prepare === 'function') return createD1Store(env.DB)
  return null
}
