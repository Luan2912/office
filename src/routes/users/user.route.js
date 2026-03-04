import UserModel from '../../models/users/user.model.js'
import UserService from '../../services/users/user.service.js'
import UserController from '../../controllers/users/user.controller.js'


async function userRoutes(fastify, options) {
  // Dependency Injection: Model -> Service -> Controller
  const userModel = new UserModel(fastify.mysql)
  const userService = new UserService(userModel)
  const userController = new UserController(userService)
  
  // Define routes - ORDER MATTERS! Specific routes BEFORE generic routes
  
  // Public routes (không cần auth)
  fastify.get('/', userController.getAll.bind(userController))
  fastify.post('/', userController.create.bind(userController))
  
  // Protected routes (cần auth)
  
  // GET list with count - user thường có thể xem
  fastify.get('/count', userController.count.bind(userController))
  
  // Get user by ID - user có thể xem info của mình, admin xem ai cũng được
  fastify.get('/:id',  userController.getById.bind(userController))
  
  // Update user - user có thể update info của mình, admin update ai cũng được
  fastify.post('/:id/update', userController.update.bind(userController))
  
  // Change password - user có thể đổi password của mình, admin đổi ai cũng được
  fastify.post('/:id/change-password', userController.changePassword.bind(userController))
  
  // Soft delete - chỉ ADMIN được xóa
  fastify.post('/:id/delete', userController.delete.bind(userController))
  
  // Hard delete - chỉ ADMIN được xóa vĩnh viễn
  fastify.post('/:id/delete-hard', userController.deleteHard.bind(userController))

  // Upload avatar - POST /api/users/:id/upload-avatar (form-data: file)
  fastify.post('/:id/upload-avatar', userController.uploadAvatar.bind(userController))
}

export default userRoutes