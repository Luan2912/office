import Response from '../../utils/response.js'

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
      const userId = parseInt(request.params.id)
      
      const user = await this.userService.getUserById(userId)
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
  
  // POST /api/users/:id/update
  async update(request, reply) {
    try {
      const userId = parseInt(request.params.id)
      const currentUser = request.user
      
      // User chỉ có thể update info của mình (ngoài admin)
      // if (currentUser.role !== 'ADMIN' && currentUser.id !== userId) {
      //   return Response.forbidden(
      //     reply,
      //     'You can only update your own profile',
      //     'FORBIDDEN'
      //   )
      // }
      
      const user = await this.userService.updateUser(userId, request.body)
      return Response.success(reply, user, 'User updated successfully', 'USER_UPDATED')
    } catch (error) {
      return this.handleError(reply, error)
    }
  }
  
  // POST /api/users/:id/delete (soft delete)
  async delete(request, reply) {
    try {
      await this.userService.deleteUser(request.params.id)
      return Response.success(reply, null, 'User deleted successfully (soft delete)', 'USER_DELETED')
    } catch (error) {
      return this.handleError(reply, error)
    }
  }

  // POST /api/users/:id/delete-hard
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
      const userId = parseInt(request.params.id)
      const currentUser = request.user
      const { oldPassword, newPassword } = request.body
      
      // User chỉ có thể đổi password của mình (ngoài admin)
      if (currentUser.role !== 'ADMIN' && currentUser.id !== userId) {
        return Response.forbidden(
          reply,
          'You can only change your own password',
          'FORBIDDEN'
        )
      }
      
      if (!oldPassword || !newPassword) {
        return Response.badRequest(
          reply,
          'Old password and new password are required',
          'MISSING_FIELDS'
        )
      } 
      
      await this.userService.changePassword(userId, oldPassword, newPassword)
      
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
  
  // POST /api/users/:id/upload-avatar
  async uploadAvatar(request, reply) {
    try {
      const userId = parseInt(request.params.id)
      const currentUser = request.user
      
      // User chỉ có thể upload avatar của mình (ngoài admin)
      if (currentUser.role !== 'ADMIN' && currentUser.id !== userId) {
        return Response.forbidden(
          reply,
          'You can only upload your own avatar',
          'FORBIDDEN'
        )
      }

      // Lấy file từ request
      const data = await request.file()
      if (!data) {
        return Response.badRequest(
          reply,
          'No file provided',
          'NO_FILE'
        )
      }

      // Import upload service
      const uploadService = (await import('../services/upload.service.js')).default

      // Upload file
      const result = await uploadService.uploadFile(data, 'avatars')
      if (!result.success) {
        return Response.badRequest(
          reply,
          result.error,
          'UPLOAD_FAILED'
        )
      }

      // Lưu avatar path vào database
      const success = await this.userService.updateUserAvatar(userId, result.path)
      if (!success) {
        // Xóa file nếu không lưu được vào DB
        uploadService.deleteFile(result.path)
        return Response.error(
          reply,
          'Failed to save avatar to database',
          500,
          'SAVE_FAILED'
        )
      }

      return Response.success(
        reply,
        {
          userId,
          avatar: result.path,
          url: uploadService.getFileUrl(result.path)
        },
        'Avatar uploaded successfully',
        'UPLOAD_SUCCESS'
      )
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