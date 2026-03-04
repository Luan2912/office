import BaseModel from '../base/BaseModel.js'

class UserModel extends BaseModel {
  constructor(db) {
    super(db, 'users')
    
    this.setConfig({
      defaultLimit: 20,
      defaultOrderBy: 'created_at DESC'
    })
  }

  // User-specific methods
  async findByemail(email, fields = '*') {
    return await this.findOne({ email }, fields)
  }

  async findByPhone(phone, fields = '*') {
    return await this.findOne({ phone }, fields)
  }

  async findActiveUsers(page = 1, limit = null) {
    return await this.paginate(
      page,
      limit,
      'id, fullname, email, phone, created_at',
      'is_active = ?',
      [1]
    )
  }

  // Update avatar
  async updateAvatar(id, avatarPath) {
    const [result] = await this.db.query(
      `UPDATE ${this.table} SET avatar = ?, updated_at = NOW() WHERE id = ?`,
      [avatarPath, id]
    )
    return result.affectedRows > 0
  }

  // Get avatar
  async getAvatar(id) {
    const [rows] = await this.db.query(
      `SELECT avatar FROM ${this.table} WHERE id = ?`,
      [id]
    )
    return rows[0]?.avatar || null
  }
}

export default UserModel