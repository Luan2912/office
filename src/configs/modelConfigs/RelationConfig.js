/**
 * Relation Config - Centralized relationship definitions
 */
class RelationConfig {
  constructor() {
    this.relations = {}
  }

  /**
   * Define a table with its relationships
   * @param {string} table - Table name
   * @param {object} config - Configuration
   *   {
   *     parent: { table: 'corporation', foreignKey: 'corporation_id', fields: ['id', 'name'] },
   *     children: {
   *       subsidiaries: { table: 'subsidiary', foreignKey: 'corporation_id' },
   *       branches: { table: 'branch', foreignKey: 'corporation_id' }
   *     }
   *   }
   */
  define(table, config) {
    this.relations[table] = {
      parent: config.parent || null,
      children: config.children || {}
    }
  }

  /**
   * Get relationship config for a table
   */
  get(table) {
    return this.relations[table] || { parent: null, children: {} }
  }

  /**
   * Check if table has parent
   */
  hasParent(table) {
    return this.relations[table]?.parent !== null
  }

  /**
   * Check if table has children
   */
  hasChildren(table) {
    return Object.keys(this.relations[table]?.children || {}).length > 0
  }

  /**
   * Get parent config
   */
  getParent(table) {
    return this.relations[table]?.parent || null
  }

  /**
   * Get children config
   */
  getChildren(table) {
    return this.relations[table]?.children || {}
  }

  /**
   * Get child names
   */
  getChildrenNames(table) {
    return Object.keys(this.getChildren(table))
  }
}

export default RelationConfig;

/*
const relationConfig = new RelationConfig()

// ========== DEFINE ALL RELATIONSHIPS HERE ==========

// Corporation (parent only)
relationConfig.define('corporation', {
  children: {
    subsidiaries: { 
      table: 'subsidiary', 
      foreignKey: 'corporation_id' 
    },
    branches: { 
      table: 'branch', 
      foreignKey: 'corporation_id' 
    },
    departments: { 
      table: 'department', 
      foreignKey: 'corporation_id' 
    },
    projects: { 
      table: 'project', 
      foreignKey: 'corporation_id' 
    }
  }
})

// Subsidiary (has parent + children)
relationConfig.define('subsidiary', {
  parent: {
    table: 'corporation',
    foreignKey: 'corporation_id',
    fields: ['id', 'name', 'code']
  },
  children: {
    employees: { 
      table: 'employee', 
      foreignKey: 'subsidiary_id' 
    },
    branches: { 
      table: 'branch', 
      foreignKey: 'subsidiary_id' 
    }
  }
})

// Branch (child only)
relationConfig.define('branch', {
  parent: {
    table: 'corporation',
    foreignKey: 'corporation_id',
    fields: ['id', 'name', 'code']
  }
})

// Department (child only)
relationConfig.define('department', {
  parent: {
    table: 'corporation',
    foreignKey: 'corporation_id',
    fields: ['id', 'name', 'code']
  }
})

// Project (child only)
relationConfig.define('project', {
  parent: {
    table: 'corporation',
    foreignKey: 'corporation_id',
    fields: ['id', 'name', 'code']
  }
})

// Employee (child only)
relationConfig.define('employee', {
  parent: {
    table: 'subsidiary',
    foreignKey: 'subsidiary_id',
    fields: ['id', 'name', 'code']
  }
})

// User (parent only)
relationConfig.define('user', {
  children: {
    orders: { 
      table: 'order', 
      foreignKey: 'user_id' 
    },
    addresses: { 
      table: 'address', 
      foreignKey: 'user_id' 
    },
    reviews: { 
      table: 'review', 
      foreignKey: 'user_id' 
    }
  }
})

// Order (child only)
relationConfig.define('order', {
  parent: {
    table: 'user',
    foreignKey: 'user_id',
    fields: ['id', 'username', 'email']
  }
})


export default relationConfig;

*/