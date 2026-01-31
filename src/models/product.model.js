import BaseModel from './BaseModel.js'

/**
 * Product Model - Kế thừa từ BaseModel
 * Ví dụ cách dùng BaseModel cho một entity khác
 */
class ProductModel extends BaseModel {
  constructor(db) {
    super(db, 'product')
  }

  // ========== PRODUCT SPECIFIC QUERIES ==========

  async findByCategory(categoryId, fields = '*') {
    const [rows] = await this.db.query(
      `SELECT ${fields} FROM ${this.table} WHERE category_id = ?`,
      [categoryId]
    )
    return rows
  }

  async findByPriceRange(minPrice, maxPrice, fields = '*') {
    const [rows] = await this.db.query(
      `SELECT ${fields} FROM ${this.table} WHERE price BETWEEN ? AND ?`,
      [minPrice, maxPrice]
    )
    return rows
  }

  // Có thể override paginate nếu cần logic riêng
  async paginateByCategory(page, limit, categoryId, orderBy = 'id DESC') {
    const where = 'WHERE category_id = ?'
    return this.paginate(page, limit, '*', where, [categoryId], orderBy)
  }
}

export default ProductModel
