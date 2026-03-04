/**
 * Transaction Mixin - Adds transaction support
 */
const TransactionMixin = {
  /**
   * Execute callback within a transaction
   * @param {function} callback - Async function to execute
   * @returns {any} Result from callback
   */
  async transaction(callback) {
    const connection = await this.db.getConnection()
    
    try {
      await connection.beginTransaction()
      const result = await callback(connection)
      await connection.commit()
      return result
    } catch (error) {
      await connection.rollback()
      throw error
    } finally {
      connection.release()
    }
  },

  /**
   * Start a transaction
   * @returns {object} Connection object
   */
  async startTransaction() {
    const connection = await this.db.getConnection()
    await connection.beginTransaction()
    return connection
  },

  /**
   * Commit transaction
   * @param {object} connection - Connection object
   */
  async commit(connection) {
    await connection.commit()
    connection.release()
  },

  /**
   * Rollback transaction
   * @param {object} connection - Connection object
   */
  async rollback(connection) {
    await connection.rollback()
    connection.release()
  }
}

export default TransactionMixin