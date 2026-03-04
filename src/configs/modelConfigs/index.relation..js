import RelationConfig from './RelationConfig.js'

// import từng relation
import corporation from './corporation.relation.js'
import subsidiary from './subsidiary.relation.js'
import branch from './branch.relation.js'
import department from './department.relation.js'
import project from './project.relation.js'
import employee from './employee.relation.js'
import user from './user.relation.js'
import order from './order.relation.js'

const relationConfig = new RelationConfig()

// register all relations
[
  corporation,
  subsidiary,
  branch,
  department,
  project,
  employee,
  user,
  order
].forEach(register => register(relationConfig))

export default relationConfig
