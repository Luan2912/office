import jwt from 'jsonwebtoken'

class AuthMiddleware {
  static async verifyAuth(request, reply) {
    try {
      // Lấy token từ header: Authorization: Bearer <token>
      const authHeader = request.headers.authorization
      if (!authHeader) {
        return reply.status(401).send({
          success: false,
          statusCode: 401,
          code: 'NO_TOKEN',
          message: 'Authorization token is missing'
        })
      }

      // Extract token từ "Bearer <token>"
      const token = authHeader.replace('Bearer ', '')
      if (!token) {
        return reply.status(401).send({
          success: false,
          statusCode: 401,
          code: 'INVALID_TOKEN_FORMAT',
          message: 'Invalid token format. Use: Authorization: Bearer <token>'
        })
      }

      // Verify token
      const jwtSecret = process.env.JWT_SECRET || 'jbijbpvboubovoyuuofy'
      const decoded = jwt.verify(token, jwtSecret)

      // Attach user info vào request
      request.user = decoded

    } catch (error) {
      return reply.status(401).send({
        success: false,
        statusCode: 401,
        code: 'INVALID_TOKEN',
        message: error.message || 'Invalid or expired token'
      })
    }
  }
}

export default AuthMiddleware
