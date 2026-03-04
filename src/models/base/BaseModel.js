import QueryBuilder from '../../helpers/QueryBuilder.js'
import ValidationHelper from '../../helpers/ValidationHelper.js'
import PaginationMixin from '../../helpers/PaginationMixin.js'
import SearchMixin from '../../helpers/SearchMixin.js'
import TransactionMixin from '../../helpers/TransactionMixin.js'



/**
 * Base Model - Main base class for all models
 */
class BaseModel {
  constructor(db, tableName) {
    if (!db) {
      throw new Error('Database connection is required')
    }
    if (!tableName) {
      throw new Error('Table name is required')
    }
    
    this.db = db
    this.table = tableName
    this.queryBuilder = new QueryBuilder(tableName)
    
    // Default configurations
    this.config = {
      defaultLimit: 10,
      maxLimit: 100,
      defaultOrderBy: 'id DESC'
    }

    // Apply mixins
    Object.assign(this, PaginationMixin)
    Object.assign(this, SearchMixin)
    Object.assign(this, TransactionMixin)
  }

  // ========== BASIC CRUD ==========

  async findAll(fields = '*', where = '', params = [], orderBy = '') {
    try {
      const query = this.queryBuilder.buildSelectQuery(fields, where, orderBy)
      const [rows] = await this.db.query(query, params)
      return rows
    } catch (error) {
      this.handleError('findAll', error)
    }
  }

  async findById(id, fields = '*') {
    try {
      const validId = ValidationHelper.validateId(id)
      if (!validId) return null
      
      const [rows] = await this.db.query(
        `SELECT ${fields} FROM ${this.table} WHERE id = ?`,
        [validId]
      )
      return rows[0] || null
    } catch (error) {
      this.handleError('findById', error)
    }
  }

  async findOne(conditions, fields = '*') {
    try {
      const { clause, values } = this.queryBuilder.buildWhereClause(conditions)
      const [rows] = await this.db.query(
        `SELECT ${fields} FROM ${this.table} WHERE ${clause}`,
        values
      )
      return rows[0] || null
    } catch (error) {
      this.handleError('findOne', error)
    }
  }

  async findMany(conditions, fields = '*', orderBy = '') {
    try {
      if (!conditions || Object.keys(conditions).length === 0) {
        return await this.findAll(fields, '', [], orderBy)
      }
      
      const { clause, values } = this.queryBuilder.buildWhereClause(conditions)
      const query = this.queryBuilder.buildSelectQuery(fields, clause, orderBy)
      const [rows] = await this.db.query(query, values)
      return rows
    } catch (error) {
      this.handleError('findMany', error)
    }
  }

  // ========== INSERT ==========

  async insert(data) {
    try {
      const { query, values } = this.queryBuilder.buildInsertQuery(data)
      const [result] = await this.db.query(query, values)
      return result.insertId
    } catch (error) {
      this.handleError('insert', error)
    }
  }

  async bulkInsert(dataArray) {
    try {
      const { query, values } = this.queryBuilder.buildBulkInsertQuery(dataArray)
      const [result] = await this.db.query(query, values)
      
      return {
        insertedCount: result.affectedRows,
        firstInsertId: result.insertId
      }
    } catch (error) {
      this.handleError('bulkInsert', error)
    }
  }

  // ========== UPDATE ==========

  async updateById(id, data) {
    try {
      const validId = ValidationHelper.validateId(id)
      if (!validId) {
        throw new Error('Valid ID is required for update')
      }
      
      const { query, values } = this.queryBuilder.buildUpdateQuery(data, 'id = ?')
      const [result] = await this.db.query(query, [...values, validId])
      return result.affectedRows
    } catch (error) {
      this.handleError('updateById', error)
    }
  }

  async updateMany(conditions, data) {
    try {
      const { clause, values: conditionValues } = this.queryBuilder.buildWhereClause(conditions)
      const { query, values: dataValues } = this.queryBuilder.buildUpdateQuery(data, clause)
      
      const [result] = await this.db.query(query, [...dataValues, ...conditionValues])
      return result.affectedRows
    } catch (error) {
      this.handleError('updateMany', error)
    }
  }

  // ========== DELETE ==========

  async deleteById(id) {
    try {
      const validId = ValidationHelper.validateId(id)
      if (!validId) {
        throw new Error('Valid ID is required for delete')
      }
      
      const query = this.queryBuilder.buildDeleteQuery('id = ?')
      const [result] = await this.db.query(query, [validId])
      return result.affectedRows
    } catch (error) {
      this.handleError('deleteById', error)
    }
  }

  async softDeleteById(id) {
    try {
      const validId = ValidationHelper.validateId(id)
      if (!validId) {
        throw new Error('Valid ID is required for soft delete')
      }
      
      const [result] = await this.db.query(
        `UPDATE ${this.table} SET is_active = 0, updated_at = NOW(), deleted_at = NOW() WHERE id = ?`,
        [validId]
      )
      return result.affectedRows
    } catch (error) {
      this.handleError('softDeleteById', error)
    }
  }

  async restore(id) {
    try {
      const validId = ValidationHelper.validateId(id)
      if (!validId) {
        throw new Error('Valid ID is required for restore')
      }
      
      const [result] = await this.db.query(
        `UPDATE ${this.table} SET is_active = 1, updated_at = NOW() WHERE id = ?`,
        [validId]
      )
      return result.affectedRows
    } catch (error) {
      this.handleError('restore', error)
    }
  }

  // ========== AGGREGATE ==========

  async count(where = '', params = []) {
    try {
      const query = this.queryBuilder.buildCountQuery(where)
      const [rows] = await this.db.query(query, params)
      return parseInt(rows[0].total) || 0
    } catch (error) {
      this.handleError('count', error)
    }
  }

  async exists(conditions) {
    try {
      const count = await this.count(
        Object.keys(conditions).map(k => `${ValidationHelper.escapeColumn(k)} = ?`).join(' AND '),
        Object.values(conditions)
      )
      return count > 0
    } catch (error) {
      this.handleError('exists', error)
    }
  }

  // ========== UTILITIES ==========

  setConfig(config) {
    this.config = { ...this.config, ...config }
  }

  getTableName() {
    return this.table
  }

  handleError(method, error) {
    console.error(`[${this.table}.${method}] Database error:`, error)
    
    const enhancedError = new Error(`Database error in ${this.table}.${method}: ${error.message}`)
    enhancedError.originalError = error
    enhancedError.method = method
    enhancedError.table = this.table
    
    throw enhancedError
  }
}

export default BaseModel