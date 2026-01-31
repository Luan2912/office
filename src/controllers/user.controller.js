import Response from '../utils/response.js'

class UserController {
  constructor(userService) {
    this.userService = userService
  }
  
  // GET /api/users
  async getAll(request, reply) {
    try {
      const result = await this.userService.getAllUsers(request.query)
      
      // Nếu có pagination info
      if (result.pagination) {
        // Nếu không có data nhưng không phải error, vẫn trả về 200
        if (Array.isArray(result.data) && result.data.length === 0) {
          return Response.success(
            reply, 
            result.data, 
            'No users found', 
            'USERS_NOT_FOUND',
            result.pagination,
            result.warning
          )
        }
        
        return Response.success(
          reply, 
          result.data, 
          'Users fetched successfully', 
          'USERS_FETCHED',
          result.pagination,
          result.warning
        )
      }
      
      // Nếu là search result (array)
      if (Array.isArray(result) && result.length === 0) {
        return Response.notFound(reply, 'No users found', 'USERS_NOT_FOUND')
      }
      
      return Response.success(reply, result, 'Users fetched successfully', 'USERS_FETCHED')
    } catch (error) {
      return this.handleError(reply, error)
    }
  }
  
  // GET /api/users/:id
  async getById(request, reply) {
    try {
      const user = await this.userService.getUserById(request.params.id)
      return Response.success(reply, user, 'User fetched successfully', 'USER_FETCHED')
    } catch (error) {
      return this.handleError(reply, error)
    }
  }
  
  // POST /api/users
  async create(request, reply) {
    try {
      const user = await this.userService.createUser(request.body)
      return Response.created(reply, user, 'User created successfully', 'USER_CREATED')
    } catch (error) {
      return this.handleError(reply, error)
    }
  }
  
  // PUT /api/users/:id
  async update(request, reply) {
    try {
      const user = await this.userService.updateUser(request.params.id, request.body)
      return Response.success(reply, user, 'User updated successfully', 'USER_UPDATED')
    } catch (error) {
      return this.handleError(reply, error)
    }
  }
  
  // DELETE /api/users/:id
  async delete(request, reply) {
    try {
      await this.userService.deleteUser(request.params.id)
      return Response.success(reply, null, 'User deleted successfully (soft delete)', 'USER_DELETED')
    } catch (error) {
      return this.handleError(reply, error)
    }
  }

  // DELETE /api/users/:id/hard
  async deleteHard(request, reply) {
    try {
      await this.userService.deleteUserHard(request.params.id)
      return Response.success(reply, null, 'User permanently deleted (hard delete)', 'USER_HARD_DELETED')
    } catch (error) {
      return this.handleError(reply, error)
    }
  }
  
  // POST /api/users/:id/change-password
  async changePassword(request, reply) {
    try {
      const { oldPassword, newPassword } = request.body
      
      if (!oldPassword || !newPassword) {
        return Response.badRequest(
          reply,
          'Old password and new password are required',
          'MISSING_FIELDS'
        )
      }
      
      await this.userService.changePassword(request.params.id, oldPassword, newPassword)
      
      return Response.success(reply, null, 'Password changed successfully', 'PASSWORD_CHANGED')
    } catch (error) {
      return this.handleError(reply, error)
    }
  }
  
  // GET /api/users/count
  async count(request, reply) {
    try {
      const { isActive } = request.query
      const total = await this.userService.countUsers(
        isActive !== undefined ? parseInt(isActive) : undefined
      )
      
      return Response.success(reply, { total }, 'Count retrieved', 'COUNT_SUCCESS')
    } catch (error) {
      return this.handleError(reply, error)
    }
  }
  
  // Error handler
  handleError(reply, error) {
    const statusCode = error.statusCode || 500
    const code = error.code || 'SERVER_ERROR'
    const message = error.message || 'Internal server error'
    
    return Response.error(reply, message, statusCode, code, error.errors)
  }
}

export default UserController