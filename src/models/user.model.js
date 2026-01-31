import BaseModel from './BaseModel.js'

/**
 * User Model - Kế thừa từ BaseModel
 * Có thể thêm các method riêng của User ở đây
 */
class UserModel extends BaseModel {
  constructor(db) {
    super(db, 'user')
  }

  // ========== USER SPECIFIC QUERIES ==========

  async findByUsername(username, fields = '*') {
    const [rows] = await this.db.query(
      `SELECT ${fields} FROM ${this.table} WHERE username = ?`,
      [username]
    )
    return rows[0] || null
  }

  async findByPhone(phone, fields = '*') {
    const [rows] = await this.db.query(
      `SELECT ${fields} FROM ${this.table} WHERE phone = ?`,
      [phone]
    )
    return rows[0] || null
  }
}

export default UserModel