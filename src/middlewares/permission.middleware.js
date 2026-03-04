class PermissionMiddleware {
  /**
   * Kiểm tra quyền user dựa trên role
   * @param {array} allowedRoles - Danh sách roles được phép
   * @returns {function} middleware function
   */
  static checkRole(...allowedRoles) {
    return async (request, reply) => {
      // Kiểm tra user đã login chưa (phải gọi sau verifyAuth)
      if (!request.user) {
        return reply.status(401).send({
          success: false,
          statusCode: 401,
          code: 'UNAUTHORIZED',
          message: 'User is not authenticated'
        })
      }

      const userRole = request.user.role
      
      // Kiểm tra role có trong danh sách cho phép không
      if (!allowedRoles.includes(userRole)) {
        return reply.status(403).send({
          success: false,
          statusCode: 403,
          code: 'FORBIDDEN',
          message: `Access denied. Required roles: ${allowedRoles.join(', ')}. Your role: ${userRole}`
        })
      }
    }
  }

  /**
   * Kiểm tra user là chủ sở hữu của resource
   * @param {function} getResourceOwnerId - Hàm lấy ID người sở hữu resource
   * @returns {function} middleware function
   */
  static checkOwner(getResourceOwnerId) {
    return async (request, reply) => {
      if (!request.user) {
        return reply.status(401).send({
          success: false,
          statusCode: 401,
          code: 'UNAUTHORIZED',
          message: 'User is not authenticated'
        })
      }

      const resourceOwnerId = await getResourceOwnerId(request)
      const userId = request.user.id

      // Admin có thể truy cập mọi resource
      if (request.user.role === 'ADMIN') {
        return
      }

      // User thường chỉ có thể truy cập resource của mình
      if (userId !== resourceOwnerId) {
        return reply.status(403).send({
          success: false,
          statusCode: 403,
          code: 'FORBIDDEN',
          message: 'You do not have permission to access this resource'
        })
      }
    }
  }
}

export default PermissionMiddleware
