import ValidationHelper from './ValidationHelper.js'

/**
 * Query Builder - Builds SQL queries
 */
class QueryBuilder {
  constructor(tableName) {
    this.table = tableName
  }

  /**
   * Build SELECT query
   * @param {string} fields - Columns to select
   * @param {string} where - WHERE clause
   * @param {string} orderBy - ORDER BY clause
   * @param {number} limit - LIMIT value
   * @param {number} offset - OFFSET value
   * @returns {string} SQL query
   */
  buildSelectQuery(fields = '*', where = '', orderBy = '', limit = null, offset = null) {
    let query = `SELECT ${fields} FROM ${this.table}`
    
    if (where) {
      query += ` WHERE ${where}`
    }
    
    if (orderBy) {
      query += ` ORDER BY ${orderBy}`
    }
    
    if (limit !== null) {
      query += ` LIMIT ${parseInt(limit)}`
    }
    
    if (offset !== null) {
      query += ` OFFSET ${parseInt(offset)}`
    }
    
    return query
  }

  /**
   * Build WHERE clause from conditions object
   * @param {object} conditions - Conditions object
   * @param {string} operator - Operator (AND/OR)
   * @returns {object} { clause, values }
   */
  buildWhereClause(conditions, operator = 'AND') {
    ValidationHelper.requireNonEmpty(conditions, 'Conditions')
    
    const keys = Object.keys(conditions)
    const values = Object.values(conditions)
    const clause = keys
      .map(k => `${ValidationHelper.escapeColumn(k)} = ?`)
      .join(` ${operator} `)
    
    return { clause, values }
  }

  /**
   * Build INSERT query
   * @param {object} data - Data to insert
   * @returns {object} { query, values }
   */
  buildInsertQuery(data) {
    ValidationHelper.requireNonEmpty(data, 'Insert data')
    
    const keys = Object.keys(data)
    const values = Object.values(data)
    const columns = keys.map(k => ValidationHelper.escapeColumn(k)).join(', ')
    const placeholders = keys.map(() => '?').join(', ')
    
    const query = `INSERT INTO ${this.table} (${columns}) VALUES (${placeholders})`
    
    return { query, values }
  }

  /**
   * Build bulk INSERT query
   * @param {array} dataArray - Array of data objects
   * @returns {object} { query, values }
   */
  buildBulkInsertQuery(dataArray) {
    ValidationHelper.requireNonEmptyArray(dataArray, 'Bulk insert data')
    
    const keys = Object.keys(dataArray[0])
    const columns = keys.map(k => ValidationHelper.escapeColumn(k)).join(', ')
    const placeholders = keys.map(() => '?').join(', ')
    
    const allValues = []
    const valueSets = dataArray.map(data => {
      const values = keys.map(key => data[key])
      allValues.push(...values)
      return `(${placeholders})`
    }).join(', ')
    
    const query = `INSERT INTO ${this.table} (${columns}) VALUES ${valueSets}`
    
    return { query, values: allValues }
  }

  /**
   * Build UPDATE query
   * @param {object} data - Data to update
   * @param {string} where - WHERE clause
   * @returns {object} { query, values }
   */
  buildUpdateQuery(data, where) {
    ValidationHelper.requireNonEmpty(data, 'Update data')
    if (!where) {
      throw new Error('WHERE clause is required for UPDATE')
    }
    
    const keys = Object.keys(data)
    const values = Object.values(data)
    const set = keys.map(k => `${ValidationHelper.escapeColumn(k)} = ?`).join(', ')
    
    const query = `UPDATE ${this.table} SET ${set} WHERE ${where}`
    
    return { query, values }
  }

  /**
   * Build DELETE query
   * @param {string} where - WHERE clause
   * @returns {string} SQL query
   */
  buildDeleteQuery(where) {
    if (!where) {
      throw new Error('WHERE clause is required for DELETE')
    }
    
    return `DELETE FROM ${this.table} WHERE ${where}`
  }

  /**
   * Build COUNT query
   * @param {string} where - WHERE clause
   * @returns {string} SQL query
   */
  buildCountQuery(where = '') {
    let query = `SELECT COUNT(*) as total FROM ${this.table}`
    
    if (where) {
      query += ` WHERE ${where}`
    }
    
    return query
  }

  // ========== RELATION QUERY METHODS (1-n relationships) ==========

  /**
   * Build query to get child with parent info (1-n relationship)
   * @param {string} childTable - Child table name
   * @param {string} parentTable - Parent table name
   * @param {string} foreignKey - Foreign key in child table
   * @param {array} childFields - Child fields to select
   * @param {array} parentFields - Parent fields to select (with aliases)
   * @param {string} where - WHERE clause
   * @param {object} options - Additional options
   *   {
   *     joinType: 'INNER',        // INNER, LEFT, RIGHT, FULL
   *     childAlias: 'c',          // Child table alias
   *     parentAlias: 'p',         // Parent table alias
   *     parentPrefix: 'parent_',  // Prefix for parent fields
   *     softDelete: false,        // Include deleted_at check
   *     orderBy: '',              // ORDER BY clause
   *     limit: null,              // LIMIT clause
   *     offset: null              // OFFSET clause
   *   }
   * @returns {string} SQL query
   */
  static buildGetChildWithParent(
    childTable, 
    parentTable, 
    foreignKey, 
    childFields = ['*'], 
    parentFields = [], 
    where = '',
    options = {}
  ) {
    const {
      joinType = 'INNER',
      childAlias = 'c',
      parentAlias = 'p',
      parentPrefix = 'parent_',
      softDelete = false,
      orderBy = '',
      limit = null,
      offset = null
    } = options

    // Build child SELECT
    const childSelect = childFields.includes('*')
      ? `${childAlias}.*`
      : childFields.map(f => `${childAlias}.${f}`).join(', ')

    // Build parent SELECT with aliases
    const parentSelect = parentFields.length > 0
      ? ', ' + parentFields.map(f => {
          const field = f.trim()
          return `${parentAlias}.${field} as ${parentPrefix}${field}`
        }).join(', ')
      : ''

    // Build WHERE clause
    let whereClause = where ? `WHERE ${where}` : ''
    
    // Add soft delete filter
    if (softDelete) {
      const deleteFilter = `${childAlias}.deleted_at IS NULL`
      whereClause = whereClause ? `WHERE ${where} AND ${deleteFilter}` : `WHERE ${deleteFilter}`
    }

    // Build join condition
    const joinCondition = `${parentAlias}.id = ${childAlias}.${foreignKey}`

    // Build ORDER BY
    const orderByClause = orderBy ? `ORDER BY ${orderBy}` : ''

    // Build LIMIT/OFFSET
    let limitClause = ''
    if (limit !== null) {
      limitClause = `LIMIT ${parseInt(limit)}`
      if (offset !== null) {
        limitClause += ` OFFSET ${parseInt(offset)}`
      }
    }

    return `
      SELECT 
        ${childSelect}${parentSelect}
      FROM ${childTable} ${childAlias}
      ${joinType} JOIN ${parentTable} ${parentAlias} ON ${joinCondition}
      ${whereClause}
      ${orderByClause}
      ${limitClause}
    `.trim()
  }

  /**
   * Build query to get parent with children count
   * @param {string} parentTable - Parent table name
   * @param {string} childTable - Child table name
   * @param {string} foreignKey - Foreign key in child table
   * @param {string} where - WHERE clause for parent
   * @param {string} childWhere - WHERE clause for children
   * @param {object} options - Additional options
   * @returns {string} SQL query
   */
  static buildGetParentWithChildrenCount(
    parentTable, 
    childTable, 
    foreignKey, 
    where = '', 
    childWhere = '',
    options = {}
  ) {
    const {
      parentAlias = 'p',
      childAlias = 'c',
      countField = 'id',
      countAlias = 'children_count',
      parentFields = '*',
      softDelete = false
    } = options

    const parentSelect = parentFields === '*' ? `${parentAlias}.*` : parentFields
    const whereClause = where ? `WHERE ${where}` : ''
    
    let childWhereClause = ''
    if (childWhere) {
      childWhereClause = `AND ${childWhere}`
    }
    if (softDelete) {
      childWhereClause += childWhereClause ? ` AND ${childAlias}.deleted_at IS NULL` : `AND ${childAlias}.deleted_at IS NULL`
    }
    
    return `
      SELECT 
        ${parentSelect},
        COUNT(${childAlias}.${countField}) as ${countAlias}
      FROM ${parentTable} ${parentAlias}
      LEFT JOIN ${childTable} ${childAlias} ON ${childAlias}.${foreignKey} = ${parentAlias}.id ${childWhereClause}
      ${whereClause}
      GROUP BY ${parentAlias}.id
    `.trim()
  }

  /**
   * Build query to get all children by parent ID
   * @param {string} childTable - Child table name
   * @param {string} foreignKey - Foreign key in child table
   * @param {string} fields - Fields to select
   * @param {string} additionalWhere - Additional WHERE conditions
   * @param {object} options - Additional options
   * @returns {object} { query, baseParams }
   */
  static buildGetChildrenByParent(
    childTable, 
    foreignKey, 
    fields = '*', 
    additionalWhere = '',
    options = {}
  ) {
    const {
      tableAlias = 'c',
      softDelete = false,
      orderBy = ''
    } = options

    const childSelect = fields === '*'
      ? `${tableAlias}.*`
      : fields

    let whereConditions = [`${tableAlias}.${foreignKey} = ?`]
    
    if (additionalWhere) {
      whereConditions.push(additionalWhere)
    }
    
    if (softDelete) {
      whereConditions.push(`${tableAlias}.deleted_at IS NULL`)
    }
    
    const where = whereConditions.join(' AND ')
    const orderByClause = orderBy ? `ORDER BY ${orderBy}` : ''
    
    return {
      query: `SELECT ${childSelect} FROM ${childTable} ${tableAlias} WHERE ${where} ${orderByClause}`,
      baseParams: []
    }
  }

  /**
   * Build query for multiple parent joins (nested relations)
   * @param {string} childTable - Child table
   * @param {array} relations - Array of relation configs
   * @param {string} childAlias - Child table alias
   * @param {string} where - WHERE clause
   * @param {object} options - Additional options
   * @returns {string} SQL query
   */
  static buildGetChildWithMultipleParents(
    childTable,
    relations = [],
    childAlias = 'c',
    where = '',
    options = {}
  ) {
    if (!relations || relations.length === 0) {
      throw new Error('At least one relation is required')
    }

    const {
      childFields = '*',
      orderBy = '',
      limit = null,
      offset = null,
      softDelete = false
    } = options

    // Build child SELECT
    const childSelect = childFields === '*'
      ? `${childAlias}.*`
      : childFields.map(f => `${childAlias}.${f}`).join(', ')

    // Build parent JOINs
    const joins = relations.map(rel => {
      const parentSelect = rel.fields
        .map(f => `${rel.alias}.${f} as ${rel.prefix}${f}`)
        .join(', ')

      return {
        join: `INNER JOIN ${rel.table} ${rel.alias} ON ${rel.alias}.id = ${childAlias}.${rel.foreignKey}`,
        select: parentSelect
      }
    })

    const joins_clause = joins.map(j => j.join).join('\n      ')
    const selects = joins.map(j => j.select).join(', ')

    // Build WHERE
    let whereClause = where ? `WHERE ${where}` : ''
    if (softDelete) {
      const deleteFilter = `${childAlias}.deleted_at IS NULL`
      whereClause = whereClause ? `${whereClause} AND ${deleteFilter}` : `WHERE ${deleteFilter}`
    }

    // Build ORDER BY
    const orderByClause = orderBy ? `ORDER BY ${orderBy}` : ''

    // Build LIMIT/OFFSET
    let limitClause = ''
    if (limit !== null) {
      limitClause = `LIMIT ${parseInt(limit)}`
      if (offset !== null) {
        limitClause += ` OFFSET ${parseInt(offset)}`
      }
    }

    return `
      SELECT 
        ${childSelect}, ${selects}
      FROM ${childTable} ${childAlias}
      ${joins_clause}
      ${whereClause}
      ${orderByClause}
      ${limitClause}
    `.trim()
  }

  /**
   * Format result with parent info
   * @param {object} row - Database row
   * @param {array} parentFields - Parent fields to extract
   * @param {object} options - Formatting options
   * @returns {object} Formatted object
   */
  static formatChildWithParent(row, parentFields, options = {}) {
    if (!row) return null
    
    const {
      parentKey = 'parent',
      parentPrefix = 'parent_'
    } = options

    const result = { ...row }
    const parent = {}
    
    // Extract parent fields
    parentFields.forEach(field => {
      const key = `${parentPrefix}${field}`
      if (row[key] !== undefined) {
        parent[field] = row[key]
        delete result[key]
      }
    })
    
    result[parentKey] = parent
    return result
  }

  /**
   * Format multiple results with parent info
   * @param {array} rows - Database rows
   * @param {array} parentFields - Parent fields to extract
   * @param {object} options - Formatting options
   * @returns {array} Formatted objects
   */
  static formatChildrenWithParent(rows, parentFields, options = {}) {
    if (!rows || !Array.isArray(rows)) return []
    return rows.map(row => this.formatChildWithParent(row, parentFields, options))
  }
}

export default QueryBuilder