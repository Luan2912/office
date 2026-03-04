import ValidationHelper from './ValidationHelper.js'

/**
 * Pagination Mixin - Adds pagination capabilities
 */
const PaginationMixin = {
  /**
   * Paginate records
   * @param {number} page - Page number
   * @param {number} limit - Records per page
   * @param {string} fields - Columns to select
   * @param {string} where - WHERE clause
   * @param {array} params - Query parameters
   * @param {string} orderBy - ORDER BY clause
   * @returns {object} Paginated result
   */
  async paginate(page = 1, limit = null, fields = '*', where = '', params = [], orderBy = null) {
    try {
      // Validate input
      page = ValidationHelper.validatePage(page)
      limit = ValidationHelper.validateLimit(limit, this.config.defaultLimit, this.config.maxLimit)
      orderBy = orderBy || this.config.defaultOrderBy

      // Build WHERE clause
      const whereClause = where ? `WHERE ${where}` : ''

      // Count total records
      const total = await this.count(where, params)
      const totalPages = Math.ceil(total / limit) || 1

      // Handle out of range page
      let warning = null
      if (page > totalPages && total > 0) {
        warning = `Requested page ${page} exceeds total pages ${totalPages}. Showing page ${totalPages} instead.`
        page = totalPages
      }

      // Query data
      const offset = (page - 1) * limit
      const orderClause = `ORDER BY ${orderBy}`
      const query = `SELECT ${fields} FROM ${this.table} ${whereClause} ${orderClause} LIMIT ? OFFSET ?`
      
      const [rows] = await this.db.query(query, [...params, limit, offset])

      // Build response
      return this._buildPaginationResponse(rows, page, limit, total, totalPages, warning)
    } catch (error) {
      this.handleError('paginate', error)
    }
  },

  /**
   * Build pagination response
   * @private
   */
  _buildPaginationResponse(data, page, limit, total, totalPages, warning = null) {
    const response = {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        offset: (page - 1) * limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
        nextPage: page < totalPages ? page + 1 : null,
        prevPage: page > 1 ? page - 1 : null
      },
      meta: {
        count: data.length,
        isEmpty: data.length === 0
      }
    }

    if (warning) {
      response.meta.warning = warning
    }

    return response
  }
}

export default PaginationMixin