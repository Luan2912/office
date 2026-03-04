/**
 * TEMPLATE: 1-n Relation Model
 * 
 * Hướng dẫn sử dụng:
 * 1. Copy file này
 * 2. Thay đổi:
 *    - CLASS_NAME (ví dụ: DepartmentModel)
 *    - TABLE_NAME (ví dụ: 'departments')
 *    - PARENT_TABLE (ví dụ: 'subsidiaries')
 *    - FK_FIELD (ví dụ: 'subsidiary_id')
 *    - PARENT_FIELDS (ví dụ: ['id', 'name', 'code'])
 * 3. Thêm custom methods nếu cần
 */

import BaseRelationModel from '../base/BaseRelationModel.js'
import QueryBuilder from '../../helpers/QueryBuilder.js'

class TEMPLATE_CLASS_NAME extends BaseRelationModel {
  /**
   * @param {object} db - Database connection
   */
  constructor(db) {
    super(db, 'TEMPLATE_TABLE_NAME', {
      // ✓ Bắt buộc
      parentTable: 'TEMPLATE_PARENT_TABLE',    // Bảng cha
      foreignKey: 'TEMPLATE_FK_FIELD',         // Khóa ngoại
      
      // ✓ Optional - Custom configuration
      parentFields: ['id', 'name'],              // Fields cần lấy từ parent
      softDelete: false,                         // Tự động filter deleted_at
      parentPrefix: 'parent_',                   // Prefix cho parent fields
      parentKey: 'parent',                       // Key name cho parent object
      childAlias: 'c',                           // Child table alias
      parentAlias: 'p'                           // Parent table alias
    })
  }

  // ====== CUSTOM SEARCH METHODS ======

  /**
   * Ví dụ: Tìm theo code
   * @param {string} code 
   * @param {string} fields 
   * @returns {Promise<object|null>}
   */
  async findByCode(code, fields = '*') {
    return await this.findOne({ code }, fields)
  }

  /**
   * Ví dụ: Tìm theo name
   * @param {string} name 
   * @param {string} fields 
   * @returns {Promise<object|null>}
   */
  async findByName(name, fields = '*') {
    return await this.findOne({ name }, fields)
  }

  /**
   * Ví dụ: Tìm tất cả theo parent với name pattern
   * @param {number} parentId 
   * @param {string} namePattern 
   * @param {number} page 
   * @param {number} limit 
   * @returns {Promise<object>}
   */
  async findByParentAndNamePattern(parentId, namePattern, page = 1, limit = 10) {
    const offset = (page - 1) * limit
    
    const query = QueryBuilder.buildGetChildWithParent(
      this.table,
      this.parentTable,
      this.foreignKey,
      ['*'],
      this.parentFields,
      `${this.childAlias}.${this.foreignKey} = ? 
       AND ${this.childAlias}.name LIKE ? 
       AND ${this.childAlias}.is_active = 1`,
      {
        childAlias: this.childAlias,
        parentAlias: this.parentAlias,
        parentPrefix: this.parentPrefix,
        orderBy: `${this.childAlias}.name ASC`,
        limit,
        offset
      }
    )
    
    try {
      const [rows] = await this.db.query(query, [parentId, `%${namePattern}%`])
      
      // Count total
      const countQuery = `
        SELECT COUNT(*) as total 
        FROM ${this.table} 
        WHERE ${this.foreignKey} = ? AND name LIKE ? AND is_active = 1
      `
      const [countRows] = await this.db.query(countQuery, [parentId, `%${namePattern}%`])
      const total = countRows[0]?.total || 0
      const totalPages = Math.ceil(total / limit)
      
      // Format results
      const formattedData = QueryBuilder.formatChildrenWithParent(rows, this.parentFields, {
        parentKey: this.parentKey,
        parentPrefix: this.parentPrefix
      })
      
      return {
        data: formattedData,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1
        }
      }
    } catch (error) {
      this.handleError('findByParentAndNamePattern', error)
    }
  }

  /**
   * Ví dụ: Count theo parent (không filter deleted)
   * @param {number} parentId 
   * @returns {Promise<number>}
   */
  async countTotalByParent(parentId) {
    try {
      const [rows] = await this.db.query(
        `SELECT COUNT(*) as total FROM ${this.table} WHERE ${this.foreignKey} = ?`,
        [parentId]
      )
      return rows[0]?.total || 0
    } catch (error) {
      this.handleError('countTotalByParent', error)
    }
  }
}

export default TEMPLATE_CLASS_NAME
