/**
 * Validation Helper - Validates input data
 */
class ValidationHelper {
  /**
   * Validate ID
   * @param {any} id - ID to validate
   * @returns {number|null} Valid ID or null
   */
  static validateId(id) {
    if (!id) return null
    const numId = parseInt(id)
    if (isNaN(numId) || numId <= 0) return null
    return numId
  }

  /**
   * Validate page number
   * @param {any} page - Page number
   * @param {number} defaultPage - Default page if invalid
   * @returns {number} Valid page number
   */
  static validatePage(page, defaultPage = 1) {
    const pageNum = parseInt(page)
    if (isNaN(pageNum) || pageNum < 1) {
      return defaultPage
    }
    return pageNum
  }

  /**
   * Validate limit
   * @param {any} limit - Limit value
   * @param {number} defaultLimit - Default limit
   * @param {number} maxLimit - Maximum allowed limit
   * @returns {number} Valid limit
   */
  static validateLimit(limit, defaultLimit = 10, maxLimit = 100) {
    if (limit === null || limit === undefined) {
      return defaultLimit
    }
    const limitNum = parseInt(limit)
    if (isNaN(limitNum) || limitNum < 1) {
      return defaultLimit
    }
    return Math.min(limitNum, maxLimit)
  }

  /**
   * Validate object is not empty
   * @param {object} obj - Object to validate
   * @param {string} name - Object name for error message
   * @throws {Error} If object is empty
   */
  static requireNonEmpty(obj, name = 'Object') {
    if (!obj || typeof obj !== 'object' || Object.keys(obj).length === 0) {
      throw new Error(`${name} cannot be empty`)
    }
  }

  /**
   * Validate array is not empty
   * @param {array} arr - Array to validate
   * @param {string} name - Array name for error message
   * @throws {Error} If array is empty
   */
  static requireNonEmptyArray(arr, name = 'Array') {
    if (!Array.isArray(arr) || arr.length === 0) {
      throw new Error(`${name} cannot be empty`)
    }
  }

  /**
   * Escape column name
   * @param {string} column - Column name
   * @returns {string} Escaped column name
   */
  static escapeColumn(column) {
    return `\`${String(column).replace(/`/g, '')}\``
  }
}

export default ValidationHelper