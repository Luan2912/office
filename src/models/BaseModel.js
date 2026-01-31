/**
 * Base Model - Contains common database operations for all models
 * All models should inherit from this class
 */
class BaseModel {
  constructor(db, tableName) {
    this.db = db
    this.table = tableName
  }

  // ========== SELECT QUERIES ==========

  async findAll(fields = '*', where = '', params = []) {
    const query = `SELECT ${fields} FROM ${this.table} ${where}`
    const [rows] = await this.db.query(query, params)
    return rows
  }

  async findById(id, fields = '*') {
    const [rows] = await this.db.query(
      `SELECT ${fields} FROM ${this.table} WHERE id = ?`,
      [id]
    )
    return rows[0] || null
  }

  async findOne(conditions, fields = '*') {
    const keys = Object.keys(conditions)
    const values = Object.values(conditions)
    const where = keys.map(k => `${k} = ?`).join(' AND ')

    const [rows] = await this.db.query(
      `SELECT ${fields} FROM ${this.table} WHERE ${where}`,
      values
    )
    return rows[0] || null
  }

  // ========== INSERT/UPDATE/DELETE ==========

  async insert(data) {
    const keys = Object.keys(data)
    const values = Object.values(data)
    const placeholders = keys.map(() => '?').join(', ')

    const [result] = await this.db.query(
      `INSERT INTO ${this.table} (${keys.join(', ')}) VALUES (${placeholders})`,
      values
    )
    return result.insertId
  }

  async updateById(id, data) {
    const keys = Object.keys(data)
    const values = Object.values(data)
    const set = keys.map(k => `${k} = ?`).join(', ')

    const [result] = await this.db.query(
      `UPDATE ${this.table} SET ${set} WHERE id = ?`,
      [...values, id]
    )
    return result.affectedRows
  }

  async deleteById(id) {
    const [result] = await this.db.query(
      `DELETE FROM ${this.table} WHERE id = ?`,
      [id]
    )
    return result.affectedRows
  }

  async softDeleteById(id) {
    const [result] = await this.db.query(
      `UPDATE ${this.table} SET is_active = 0, update_date = NOW() WHERE id = ?`,
      [id]
    )
    return result.affectedRows
  }

  // ========== AGGREGATE QUERIES ==========

  async count(where = '', params = []) {
    const query = `SELECT COUNT(*) as total FROM ${this.table} ${where}`
    const [rows] = await this.db.query(query, params)
    return rows[0].total
  }

  // ========== PAGINATION ==========

  /**
   * Phân trang với thông tin tổng số bản ghi
   * @param {number} page - Số trang (bắt đầu từ 1)
   * @param {number} limit - Số bản ghi trên 1 trang
   * @param {string} fields - Các cột cần select
   * @param {string} where - Điều kiện WHERE
   * @param {array} params - Các tham số cho WHERE
   * @param {string} orderBy - Sắp xếp (ví dụ: 'id DESC')
   * @returns {object} { data, pagination, warning? }
   */
  async paginate(page = 1, limit = 10, fields = '*', where = '', params = [], orderBy = 'id DESC') {
    // ========== VALIDATE & NORMALIZE INPUT ==========
    
    // Validate page
    const pageNum = parseInt(page)
    if (isNaN(pageNum) || pageNum < 1) {
      page = 1
    } else {
      page = pageNum
    }
    
    // Validate limit (min 1, max 100)
    const limitNum = parseInt(limit)
    if (isNaN(limitNum) || limitNum < 1) {
      limit = 10
    } else {
      limit = Math.min(limitNum, 100) // Max 100 records per page
    }

    // Đếm tổng số bản ghi trước
    const countQuery = `SELECT COUNT(*) as total FROM ${this.table} ${where}`
    const [countResult] = await this.db.query(countQuery, params)
    const total = countResult[0].total

    // Tính tổng số trang
    const totalPages = Math.ceil(total / limit) || 1

    // ========== CHECK PAGE OUT OF RANGE ==========
    
    let warning = null
    let rows = []
    
    if (page > totalPages && total > 0) {
      // Page quá lớn: trả về warning + data empty
      warning = `Page ${page} exceeds total pages ${totalPages}. Showing last page instead`
      page = totalPages
    }
    
    // ========== QUERY DATA ==========
    
    const offset = (page - 1) * limit
    const orderClause = orderBy ? `ORDER BY ${orderBy}` : ''
    const query = `SELECT ${fields} FROM ${this.table} ${where} ${orderClause} LIMIT ? OFFSET ?`
    
    try {
      const [result] = await this.db.query(query, [...params, limit, offset])
      rows = result
    } catch (error) {
      console.error('Pagination query error:', error)
      rows = []
    }

    // ========== BUILD RESPONSE ==========

    const response = {
      data: rows,
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    }

    // Thêm warning nếu có
    if (warning) {
      response.warning = warning
    }

    return response
  }

  // ========== SEARCH ==========

  async search(keyword, searchFields, fields = '*', limit = 10, offset = 0) {
    const where = searchFields.map(f => `${f} LIKE ?`).join(' OR ')
    const params = searchFields.map(() => `%${keyword}%`)

    const [rows] = await this.db.query(
      `SELECT ${fields} FROM ${this.table} WHERE ${where} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    )
    return rows
  }
}

export default BaseModel
