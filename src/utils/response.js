class Response {
  static success(reply, data, message = 'Success', code = 'SUCCESS', pagination = null, warning = null) {
    const statusCode = 200
    const response = {
      success: true,
      statusCode,
      code,
      message,
      data
    }
    
    // Thêm pagination nếu có
    if (pagination) {
      response.pagination = pagination
    }
    
    // Thêm warning nếu có
    if (warning) {
      response.warning = warning
    }
    
    return reply.status(statusCode).send(response)
  }
  
  static created(reply, data, message = 'Created successfully', code = 'CREATED') {
    const statusCode = 201
    return reply.status(statusCode).send({
      success: true,
      statusCode,
      code,
      message,
      data
    })
  }
  
  static error(reply, message = 'Error', statusCode = 500, code = 'ERROR', errors = null) {
    return reply.status(statusCode).send({
      success: false,
      statusCode,
      code,
      message,
      ...(errors && { errors })
    })
  }
  
  static badRequest(reply, message = 'Bad request', code = 'BAD_REQUEST', errors = null) {
    const statusCode = 400
    return reply.status(statusCode).send({
      success: false,
      statusCode,
      code,
      message,
      ...(errors && { errors })
    })
  }
  
  static unauthorized(reply, message = 'Unauthorized', code = 'UNAUTHORIZED') {
    const statusCode = 401
    return reply.status(statusCode).send({
      success: false,
      statusCode,
      code,
      message
    })
  }
  
  static forbidden(reply, message = 'Forbidden', code = 'FORBIDDEN') {
    const statusCode = 403
    return reply.status(statusCode).send({
      success: false,
      statusCode,
      code,
      message
    })
  }
  
  static notFound(reply, message = 'Resource not found', code = 'NOT_FOUND') {
    const statusCode = 404
    return reply.status(statusCode).send({
      success: false,
      statusCode,
      code,
      message
    })
  }
  
  static conflict(reply, message = 'Conflict', code = 'CONFLICT', errors = null) {
    const statusCode = 409
    return reply.status(statusCode).send({
      success: false,
      statusCode,
      code,
      message,
      ...(errors && { errors })
    })
  }
  
  static unprocessableEntity(reply, message = 'Unprocessable entity', code = 'UNPROCESSABLE_ENTITY', errors = null) {
    const statusCode = 422
    return reply.status(statusCode).send({
      success: false,
      statusCode,
      code,
      message,
      ...(errors && { errors })
    })
  }
  
  static serverError(reply, message = 'Internal server error', code = 'SERVER_ERROR') {
    const statusCode = 500
    return reply.status(statusCode).send({
      success: false,
      statusCode,
      code,
      message
    })
  }
}

export default Response;