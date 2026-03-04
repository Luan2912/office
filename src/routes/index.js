import userRoutes from './users/user.route.js'
import CorporationsRoutes from './organizations/corporations.route.js'
import SubsidiariesRoutes from './organizations/subsidiaries.route.js'

import UserModel from '../models/users/user.model.js'
import pool from '../configs/database.config.js'

const routes = async (fastify) => {
  // Initialize models
  const userModel = new UserModel(pool)

  // User routes
  fastify.register(userRoutes, { prefix: '/users' })

  fastify.register(CorporationsRoutes, { prefix: '/corporations' })

  fastify.register(SubsidiariesRoutes, { prefix: '/subsidiaries' })
}

export default routes
