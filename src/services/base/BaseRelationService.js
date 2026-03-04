/**
 * Base Relation Service - Reusable service for 1-n relationships
 */
class BaseRelationService {
  /**
   * @param {object} childModel - Child model instance
   * @param {object} parentModel - Parent model instance
   * @param {object} config - Configuration
   *   {
   *     childName: 'subsidiary',      // For error messages
   *     parentName: 'corporation',    // For error messages
   *     foreignKey: 'corporation_id', // Foreign key field
   *     uniqueFields: ['code'],       // Fields that must be unique
   *     requiredFields: ['name', 'code'], // Required fields for creation
   *     statusField: 'status',        // Status field name (optional)
   *     validStatuses: ['ACTIVE', 'INACTIVE'] // Valid status values (optional)
   *   }
   */
  constructor(childModel, parentModel, config) {
    this.childModel = childModel
    this.parentModel = parentModel
    this.config = config
    
    // Validate config
    if (!config.childName || !config.parentName || !config.foreignKey) {
      throw new Error('childName, parentName, and foreignKey are required in config')
    }
  }

  /**
   * Get all children with pagination and filters
   */
  async getAll(options = {}) {
    const { page, limit, ...filters } = options
    
    return await this.childModel.findAllWithParent(
      page || 1,
      limit || 10,
      filters
    )
  }

  /**
   * Get child by ID with parent info
   */
  async getById(id) {
    const child = await this.childModel.findByIdWithParent(id)
    
    if (!child) {
      this.throwError(
        404,
        `${this.config.childName.toUpperCase()}_NOT_FOUND`,
        `${this._capitalize(this.config.childName)} not found`
      )
    }
    
    return child
  }

  /**
   * Get children by parent ID
   */
  async getByParent(parentId, page = 1, limit = 10, filters = {}) {
    // Check if parent exists
    const parent = await this.parentModel.findById(parentId)
    if (!parent) {
      this.throwError(
        404,
        `${this.config.parentName.toUpperCase()}_NOT_FOUND`,
        `${this._capitalize(this.config.parentName)} not found`
      )
    }
    
    return await this.childModel.findByParent(parentId, page, limit, filters)
  }

  /**
   * Create child
   */
  async create(data) {
    const parentIdField = this.config.foreignKey
    const parentId = data[parentIdField]
    
    // Validate required fields
    this._validateRequired(data, [...this.config.requiredFields, parentIdField])
    
    // Check if parent exists and is active
    await this._checkParentExists(parentId)
    
    // Check unique fields
    await this._checkUniqueFields(data)
    
    // Prepare data
    const insertData = {
      ...data,
      create_date: new Date(),
      is_active: 1
    }
    
    // Set default status if configured
    if (this.config.statusField && !insertData[this.config.statusField]) {
      insertData[this.config.statusField] = this.config.validStatuses?.[0] || 'ACTIVE'
    }
    
    // Create
    const id = await this.childModel.insert(insertData)
    
    // Return created child with parent info
    return await this.childModel.findByIdWithParent(id)
  }

  /**
   * Update child
   */
  async update(id, data) {
    // Check if child exists
    const child = await this.childModel.findById(id)
    if (!child) {
      this.throwError(
        404,
        `${this.config.childName.toUpperCase()}_NOT_FOUND`,
        `${this._capitalize(this.config.childName)} not found`
      )
    }
    
    // Validate update data
    this._validateUpdate(data)
    
    // Check unique fields (if changed)
    await this._checkUniqueFields(data, id)
    
    // Check parent (if changed)
    const parentIdField = this.config.foreignKey
    if (data[parentIdField] && data[parentIdField] !== child[parentIdField]) {
      await this._checkParentExists(data[parentIdField])
    }
    
    // Update
    const updateData = {
      ...data,
      update_date: new Date()
    }
    
    const affectedRows = await this.childModel.updateById(id, updateData)
    
    if (affectedRows === 0) {
      this.throwError(400, 'UPDATE_FAILED', 'Update failed')
    }
    
    // Return updated child
    return await this.childModel.findByIdWithParent(id)
  }

  /**
   * Delete child
   */
  async delete(id) {
    const child = await this.childModel.findById(id)
    if (!child) {
      this.throwError(
        404,
        `${this.config.childName.toUpperCase()}_NOT_FOUND`,
        `${this._capitalize(this.config.childName)} not found`
      )
    }
    
    const affectedRows = await this.childModel.softDeleteById(id)
    return affectedRows > 0
  }

  /**
   * Validate required fields
   * @private
   */
  _validateRequired(data, requiredFields) {
    const errors = {}
    
    requiredFields.forEach(field => {
      if (!data[field] || (typeof data[field] === 'string' && data[field].trim() === '')) {
        errors[field] = `${this._capitalize(field.replace(/_/g, ' '))} is required`
      }
    })
    
    if (Object.keys(errors).length > 0) {
      this.throwError(400, 'VALIDATION_ERROR', 'Validation failed', errors)
    }
  }

  /**
   * Validate update data
   * @private
   */
  _validateUpdate(data) {
    const errors = {}
    
    // Validate status if provided
    if (this.config.statusField && data[this.config.statusField]) {
      if (!this.config.validStatuses.includes(data[this.config.statusField])) {
        errors[this.config.statusField] = `Must be one of: ${this.config.validStatuses.join(', ')}`
      }
    }
    
    if (Object.keys(errors).length > 0) {
      this.throwError(400, 'VALIDATION_ERROR', 'Validation failed', errors)
    }
  }

  /**
   * Check unique fields
   * @private
   */
  async _checkUniqueFields(data, excludeId = null) {
    if (!this.config.uniqueFields) return
    
    for (const field of this.config.uniqueFields) {
      if (data[field]) {
        const existing = await this.childModel.findOne({ [field]: data[field] })
        if (existing && existing.id !== excludeId) {
          this.throwError(
            409,
            `${field.toUpperCase()}_EXISTS`,
            `${this._capitalize(field)} already exists`
          )
        }
      }
    }
  }

  /**
   * Check parent exists and is active
   * @private
   */
  async _checkParentExists(parentId) {
    const parent = await this.parentModel.findById(parentId)
    
    if (!parent) {
      this.throwError(
        404,
        `${this.config.parentName.toUpperCase()}_NOT_FOUND`,
        `${this._capitalize(this.config.parentName)} not found`
      )
    }
    
    if (parent.is_active !== 1) {
      this.throwError(
        400,
        `${this.config.parentName.toUpperCase()}_INACTIVE`,
        `Cannot link to inactive ${this.config.parentName}`
      )
    }
  }

  /**
   * Capitalize first letter
   * @private
   */
  _capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1)
  }

  /**
   * Throw error
   */
  throwError(statusCode, code, message, errors = null) {
    const error = new Error(message)
    error.statusCode = statusCode
    error.code = code
    if (errors) error.errors = errors
    throw error
  }
}

export default BaseRelationService