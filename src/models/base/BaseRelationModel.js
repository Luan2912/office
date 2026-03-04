import BaseModel from './BaseModel.js'
import QueryBuilder from '../../helpers/QueryBuilder.js'
import ValidationHelper from '../../helpers/ValidationHelper.js'

/**
 * Base Relation Model - Handles 1-n relationships
 * Extend this for child tables (e.g., Subsidiary, Employee, Order...)
 * Fully reusable for any parent-child relationship
 */
class BaseRelationModel extends BaseModel {
  /**
   * @param {object} db - Database connection
   * @param {string} tableName - Child table name
   * @param {object} relationConfig - Relationship configuration
   *   {
   *     parentTable: 'corporation',          // Parent table name (required)
   *     foreignKey: 'corporation_id',        // Foreign key field (required)
   *     parentFields: ['id', 'name', 'code'],// Fields to include from parent
   *     softDelete: false,                   // Handle soft delete
   *     parentPrefix: 'parent_',             // Prefix for parent fields
   *     parentKey: 'parent',                 // Key name for parent object in result
   *     childAlias: 'c',                     // Child table alias
   *     parentAlias: 'p'                     // Parent table alias
   *   }
   */
  constructor(db, tableName, relationConfig = {}) {
    super(db, tableName)
    
    this.parentTable = relationConfig.parentTable
    this.foreignKey = relationConfig.foreignKey
    this.parentFields = relationConfig.parentFields || ['id', 'name']
    this.softDelete = relationConfig.softDelete || false
    this.parentPrefix = relationConfig.parentPrefix || 'parent_'
    this.parentKey = relationConfig.parentKey || 'parent'
    this.childAlias = relationConfig.childAlias || 'c'
    this.parentAlias = relationConfig.parentAlias || 'p'
    
    if (!this.parentTable || !this.foreignKey) {
      throw new Error('parentTable and foreignKey are required for BaseRelationModel')
    }
  }

  /**
   * Get child by ID with parent info
   * @param {number} id - Child ID
   * @param {array} childFields - Child fields to select
   * @param {object} options - Query options
   * @returns {Promise<object|null>}
   */
  async findByIdWithParent(id, childFields = ['*'], options = {}) {
    const validId = ValidationHelper.validateId(id)
    if (!validId) return null
    
    const where = `${this.childAlias}.id = ?`
    
    const query = QueryBuilder.buildGetChildWithParent(
      this.table,
      this.parentTable,
      this.foreignKey,
      childFields,
      this.parentFields,
      where,
      {
        childAlias: this.childAlias,
        parentAlias: this.parentAlias,
        parentPrefix: this.parentPrefix,
        softDelete: this.softDelete,
        ...options
      }
    )
    
    try {
      const [rows] = await this.db.query(query, [validId])
      
      if (!rows[0]) return null
      
      return QueryBuilder.formatChildWithParent(
        rows[0], 
        this.parentFields,
        {
          parentKey: this.parentKey,
          parentPrefix: this.parentPrefix
        }
      )
    } catch (error) {
      this.handleError('findByIdWithParent', error)
    }
  }

  /**
   * Get all children with parent info (paginated)
   * @param {number} page - Page number
   * @param {number} limit - Items per page
   * @param {object} filters - Filters object
   * @param {array} childFields - Child fields to select
   * @param {object} options - Additional query options
   * @returns {Promise<object>}
   */
  async findAllWithParent(page = 1, limit = 10, filters = {}, childFields = ['*'], options = {}) {
    const offset = (page - 1) * limit
    
    // Build WHERE clause from filters
    const { whereClause, params } = this._buildFiltersWhere(filters)
    
    // Build query with pagination
    const query = QueryBuilder.buildGetChildWithParent(
      this.table,
      this.parentTable,
      this.foreignKey,
      childFields,
      this.parentFields,
      whereClause,
      {
        childAlias: this.childAlias,
        parentAlias: this.parentAlias,
        parentPrefix: this.parentPrefix,
        softDelete: this.softDelete,
        orderBy: options.orderBy || `${this.childAlias}.created_at DESC`,
        limit,
        offset,
        ...options
      }
    )
    
    try {
      const [rows] = await this.db.query(query, params)
      
      // Count total (for pagination)
      const countQuery = `SELECT COUNT(*) as total FROM ${this.table} ${this.childAlias} WHERE ${whereClause || '1=1'}`
      const [countRows] = await this.db.query(countQuery, params)
      const total = countRows[0]?.total || 0
      const totalPages = Math.ceil(total / limit)
      
      // Format results
      const formattedData = QueryBuilder.formatChildrenWithParent(
        rows,
        this.parentFields,
        {
          parentKey: this.parentKey,
          parentPrefix: this.parentPrefix
        }
      )
      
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
      this.handleError('findAllWithParent', error)
    }
  }

  /**
   * Find children without parent info (faster for simple queries)
   * @param {number} parentId - Parent ID
   * @param {array} childFields - Child fields to select
   * @param {string} where - Additional WHERE clause
   * @param {array} whereParams - WHERE clause parameters
   * @param {string} orderBy - ORDER BY clause
   * @returns {Promise<array>}
   */
  async findChildrenByParent(parentId, childFields = ['*'], where = '', whereParams = [], orderBy = '') {
    try {
      const { query, baseParams } = QueryBuilder.buildGetChildrenByParent(
        this.table,
        this.foreignKey,
        childFields === '*' ? '*' : childFields.join(', '),
        where,
        {
          tableAlias: this.childAlias,
          softDelete: this.softDelete,
          orderBy: orderBy || `${this.childAlias}.created_at DESC`
        }
      )
      
      const [rows] = await this.db.query(query, [parentId, ...whereParams])
      return rows
    } catch (error) {
      this.handleError('findChildrenByParent', error)
    }
  }

  /**
   * Count children by parent ID
   * @param {number} parentId - Parent ID
   * @param {object} additionalFilters - Additional filters
   * @returns {Promise<number>}
   */
  async countByParent(parentId, additionalFilters = {}) {
    try {
      const filters = {
        [this.foreignKey]: parentId,
        ...additionalFilters
      }
      
      const { whereClause, params } = this._buildFiltersWhere(filters)
      return await this.count(whereClause, params)
    } catch (error) {
      this.handleError('countByParent', error)
    }
  }

  /**
   * Check if parent has children
   * @param {number} parentId - Parent ID
   * @param {object} filters - Additional filters (e.g., { is_active: 1 })
   * @returns {Promise<boolean>}
   */
  async parentHasChildren(parentId, filters = {}) {
    try {
      const count = await this.countByParent(parentId, { is_active: 1, ...filters })
      return count > 0
    } catch (error) {
      this.handleError('parentHasChildren', error)
    }
  }

  /**
   * Get parent info with children count
   * @param {number} parentId - Parent ID
   * @param {array} parentFields - Fields to select from parent
   * @param {object} options - Additional options
   * @returns {Promise<object|null>}
   */
  async getParentWithChildrenCount(parentId, parentFields = null, options = {}) {
    try {
      const fields = parentFields || this.parentFields
      const query = QueryBuilder.buildGetParentWithChildrenCount(
        this.parentTable,
        this.table,
        this.foreignKey,
        `${this.parentAlias}.id = ?`,
        '',
        {
          parentAlias: this.parentAlias,
          childAlias: this.childAlias,
          parentFields: fields.join(', '),
          softDelete: this.softDelete,
          ...options
        }
      )
      
      const [rows] = await this.db.query(query, [parentId])
      return rows[0] || null
    } catch (error) {
      this.handleError('getParentWithChildrenCount', error)
    }
  }

  /**
   * Build WHERE clause from filters
   * @private
   * @param {object} filters - Filters object
   * @returns {object} { whereClause, params }
   */
  _buildFiltersWhere(filters) {
    const whereClauses = []
    const params = []
    
    // Always filter active records by default
    whereClauses.push(`${this.childAlias}.is_active = 1`)
    
    // Add filters
    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined && value !== null) {
        whereClauses.push(`${this.childAlias}.${key} = ?`)
        params.push(value)
      }
    }
    
    return {
      whereClause: whereClauses.length > 0 ? whereClauses.join(' AND ') : '',
      params
    }
  }
}

export default BaseRelationModel