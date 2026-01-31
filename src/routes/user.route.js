import UserModel from '../models/user.model.js'
import UserService from '../services/user.service.js'
import UserController from '../controllers/user.controller.js'

async function userRoutes(fastify, options) {
  // Dependency Injection: Model -> Service -> Controller
  const userModel = new UserModel(fastify.mysql)
  const userService = new UserService(userModel)
  const userController = new UserController(userService)
  
  // Define routes - ORDER MATTERS! Specific routes BEFORE generic routes
  fastify.get('/count', userController.count.bind(userController))
  
  fastify.get('/', userController.getAll.bind(userController))
  fastify.post('/', userController.create.bind(userController))
  
  // Specific routes with actions (trước routes generic /:id)
  fastify.post('/:id/update', userController.update.bind(userController))
  fastify.post('/:id/delete', userController.delete.bind(userController))
  fastify.post('/:id/delete-hard', userController.deleteHard.bind(userController))
  fastify.post('/:id/change-password', userController.changePassword.bind(userController))
  
  // Generic routes (sau)
  fastify.get('/:id', userController.getById.bind(userController))
}

export default userRoutes