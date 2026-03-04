import ValidationHelper from './ValidationHelper.js'

/**
 * Search Mixin - Adds search capabilities
 */
const SearchMixin = {
  /**
   * Search records
   * @param {string} keyword - Search keyword
   * @param {array} searchFields - Fields to search in
   * @param {string} fields - Columns to select
   * @param {number} page - Page number
   * @param {number} limit - Records per page
   * @param {string} orderBy - ORDER BY clause
   * @returns {object} Search results
   */
  async search(keyword, searchFields, fields = '*', page = 1, limit = null, orderBy = null) {
    try {
      // If no keyword, return paginated results
      if (!keyword || keyword.trim() === '') {
        return this.paginate(page, limit, fields, '', [], orderBy)
      }

      // Validate search fields
      ValidationHelper.requireNonEmptyArray(searchFields, 'Search fields')

      // Build search query
      const trimmedKeyword = keyword.trim()
      const where = searchFields
        .map(f => `${ValidationHelper.escapeColumn(f)} LIKE ?`)
        .join(' OR ')
      const params = searchFields.map(() => `%${trimmedKeyword}%`)

      // Use pagination
      return await this.paginate(page, limit, fields, where, params, orderBy)
    } catch (error) {
      this.handleError('search', error)
    }
  },

  /**
   * Advanced search with multiple conditions
   * @param {object} searchConditions - Search conditions
   * @param {string} fields - Columns to select
   * @param {number} page - Page number
   * @param {number} limit - Records per page
   * @param {string} orderBy - ORDER BY clause
   * @returns {object} Search results
   */
  async advancedSearch(searchConditions, fields = '*', page = 1, limit = null, orderBy = null) {
    try {
      ValidationHelper.requireNonEmpty(searchConditions, 'Search conditions')

      const whereClauses = []
      const params = []

      for (const [field, value] of Object.entries(searchConditions)) {
        if (value !== null && value !== undefined) {
          if (typeof value === 'object' && value.operator) {
            // Advanced operators: { operator: 'LIKE', value: 'john' }
            const escapedField = ValidationHelper.escapeColumn(field)
            whereClauses.push(`${escapedField} ${value.operator} ?`)
            params.push(value.value)
          } else {
            // Simple equality
            whereClauses.push(`${ValidationHelper.escapeColumn(field)} = ?`)
            params.push(value)
          }
        }
      }

      const where = whereClauses.join(' AND ')
      return await this.paginate(page, limit, fields, where, params, orderBy)
    } catch (error) {
      this.handleError('advancedSearch', error)
    }
  }
}

export default SearchMixin