/**
 * TEMPLATE: 1-n Relation Service
 * 
 * Hướng dẫn sử dụng:
 * 1. Copy file này
 * 2. Thay đổi:
 *    - CLASS_NAME (ví dụ: DepartmentService)
 *    - childName (ví dụ: 'department')
 *    - parentName (ví dụ: 'subsidiary')
 *    - foreignKey (ví dụ: 'subsidiary_id')
 *    - uniqueFields (ví dụ: ['code'])
 *    - requiredFields (ví dụ: ['name', 'code'])
 * 3. Thêm custom business logic methods nếu cần
 */

import BaseRelationService from '../base/BaseRelationService.js'

class TEMPLATE_SERVICE_CLASS_NAME extends BaseRelationService {
  /**
   * @param {object} childModel - Child model instance
   * @param {object} parentModel - Parent model instance
   */
  constructor(childModel, parentModel) {
    super(childModel, parentModel, {
      // ✓ Bắt buộc
      childName: 'TEMPLATE_CHILD_NAME',      // Tên con (cho error messages)
      parentName: 'TEMPLATE_PARENT_NAME',    // Tên cha
      foreignKey: 'TEMPLATE_FK_FIELD',       // Khóa ngoại
      
      // ✓ Optional
      uniqueFields: ['code'],                 // Fields phải unique (có thể kết hợp)
      requiredFields: ['name', 'code'],       // Fields bắt buộc khi tạo
      statusField: 'is_active',               // Status field (optional)
      validStatuses: [0, 1]                   // Valid values
    })
  }

  // ====== CUSTOM BUSINESS LOGIC METHODS ======

  /**
   * Ví dụ: Lấy active records theo parent
   * @param {number} parentId 
   * @param {number} page 
   * @param {number} limit 
   * @returns {Promise<object>}
   */
  async getActiveByParent(parentId, page = 1, limit = 10) {
    return await this.childModel.findByParent(
      parentId,
      page,
      limit,
      { is_active: 1 }
    )
  }

  /**
   * Ví dụ: Bulk create (tạo nhiều records cùng lúc)
   * @param {number} parentId 
   * @param {array} dataArray - Array of data objects
   * @returns {Promise<array>}
   */
  async bulkCreate(parentId, dataArray) {
    // Check if parent exists
    const parent = await this.parentModel.findById(parentId)
    if (!parent) {
      this.throwError(
        404,
        `${this.config.parentName.toUpperCase()}_NOT_FOUND`,
        `${this._capitalize(this.config.parentName)} not found`
      )
    }

    const results = []
    
    for (const data of dataArray) {
      try {
        const result = await this.create({
          ...data,
          [this.config.foreignKey]: parentId
        })
        results.push({ success: true, data: result })
      } catch (error) {
        results.push({ success: false, error: error.message, data })
      }
    }
    
    return results
  }

  /**
   * Ví dụ: Bulk update
   * @param {array} updates - Array of { id, data }
   * @returns {Promise<array>}
   */
  async bulkUpdate(updates) {
    const results = []
    
    for (const { id, data } of updates) {
      try {
        const result = await this.update(id, data)
        results.push({ success: true, id, data: result })
      } catch (error) {
        results.push({ success: false, id, error: error.message })
      }
    }
    
    return results
  }

  /**
   * Ví dụ: Bulk delete
   * @param {array} ids - Array of IDs to delete
   * @returns {Promise<object>}
   */
  async bulkDelete(ids) {
    const results = {
      successful: [],
      failed: []
    }
    
    for (const id of ids) {
      try {
        const success = await this.delete(id)
        if (success) {
          results.successful.push(id)
        }
      } catch (error) {
        results.failed.push({ id, error: error.message })
      }
    }
    
    return results
  }

  /**
   * Ví dụ: Search by code and name
   * @param {number} parentId 
   * @param {string} searchTerm - Search in code or name
   * @param {number} page 
   * @param {number} limit 
   * @returns {Promise<object>}
   */
  async search(parentId, searchTerm, page = 1, limit = 10) {
    // Verify parent exists
    const parent = await this.parentModel.findById(parentId)
    if (!parent) {
      this.throwError(
        404,
        `${this.config.parentName.toUpperCase()}_NOT_FOUND`,
        `${this._capitalize(this.config.parentName)} not found`
      )
    }

    // Tùy vào model của bạn, sử dụng search method nếu có
    if (typeof this.childModel.findByParentAndNamePattern === 'function') {
      return await this.childModel.findByParentAndNamePattern(
        parentId,
        searchTerm,
        page,
        limit
      )
    }

    // Fallback: sử dụng filter cơ bản
    return await this.childModel.findByParent(parentId, page, limit, {})
  }

  /**
   * Ví dụ: Clone record (tạo copy)
   * @param {number} id - ID của record cần clone
   * @param {object} overrides - Override fields nào?
   * @returns {Promise<object>}
   */
  async clone(id, overrides = {}) {
    const original = await this.childModel.findById(id)
    if (!original) {
      this.throwError(
        404,
        `${this.config.childName.toUpperCase()}_NOT_FOUND`,
        `${this._capitalize(this.config.childName)} not found`
      )
    }

    // Copy data (exclude id, timestamps)
    const cloneData = {
      ...original,
      ...overrides,
      // Exclude old ID và timestamps
      id: undefined,
      created_at: undefined,
      created_by: undefined,
      updated_at: undefined
    }

    return await this.create(cloneData)
  }

  /**
   * Ví dụ: Change status
   * @param {number} id 
   * @param {any} newStatus 
   * @returns {Promise<object>}
   */
  async changeStatus(id, newStatus) {
    if (this.config.statusField && this.config.validStatuses) {
      if (!this.config.validStatuses.includes(newStatus)) {
        this.throwError(
          400,
          'INVALID_STATUS',
          `Invalid status. Must be one of: ${this.config.validStatuses.join(', ')}`
        )
      }
    }

    return await this.update(id, {
      [this.config.statusField || 'status']: newStatus
    })
  }

  /**
   * Ví dụ: Deactivate all children of parent
   * @param {number} parentId 
   * @returns {Promise<object>}
   */
  async deactivateAllByParent(parentId) {
    const parent = await this.parentModel.findById(parentId)
    if (!parent) {
      this.throwError(
        404,
        `${this.config.parentName.toUpperCase()}_NOT_FOUND`,
        `${this._capitalize(this.config.parentName)} not found`
      )
    }

    // Get all children
    const { data: children } = await this.childModel.findByParent(parentId)
    
    const results = []
    for (const child of children) {
      try {
        await this.update(child.id, { is_active: 0 })
        results.push({ id: child.id, success: true })
      } catch (error) {
        results.push({ id: child.id, success: false, error: error.message })
      }
    }

    return {
      parentId,
      totalDeactivated: results.filter(r => r.success).length,
      totalFailed: results.filter(r => !r.success).length,
      results
    }
  }

  /**
   * Ví dụ: Get statistics
   * @param {number} parentId 
   * @returns {Promise<object>}
   */
  async getStatistics(parentId) {
    const parent = await this.parentModel.findById(parentId)
    if (!parent) {
      this.throwError(
        404,
        `${this.config.parentName.toUpperCase()}_NOT_FOUND`,
        `${this._capitalize(this.config.parentName)} not found`
      )
    }

    const activeCount = await this.childModel.countByParent(parentId, { is_active: 1 })
    const inactiveCount = await this.childModel.countByParent(parentId, { is_active: 0 })
    const totalCount = await this.childModel.countByParent(parentId)

    return {
      parentId,
      parentName: parent.name || parent.id,
      totalRecords: totalCount,
      activeRecords: activeCount,
      inactiveRecords: inactiveCount,
      activationRate: totalCount > 0 ? ((activeCount / totalCount) * 100).toFixed(2) + '%' : '0%'
    }
  }

  // ====== PRIVATE HELPER METHODS ======

  /**
   * Capitalize first letter of string
   * @private
   */
  _capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1)
  }
}

export default TEMPLATE_SERVICE_CLASS_NAME
