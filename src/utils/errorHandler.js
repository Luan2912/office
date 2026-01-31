async function errorHandler(fastify, options) {
  fastify.setErrorHandler((error, request, reply) => {
    fastify.log.error(error)
    
    // MySQL errors
    if (error.code?.startsWith('ER_')) {
      if (error.code === 'ER_DUP_ENTRY') {
        return reply.status(409).send({
          success: false,
          statusCode: 409,
          code: 'DUPLICATE_ENTRY',
          message: 'Duplicate entry'
        })
      }
      
      return reply.status(500).send({
        success: false,
        statusCode: 500,
        code: 'DATABASE_ERROR',
        message: 'Database error occurred'
      })
    }
    
    // Default error
    const statusCode = error.statusCode || 500
    return reply.status(statusCode).send({
      success: false,
      statusCode,
      code: error.code || 'SERVER_ERROR',
      message: error.message || 'Internal server error'
    })
  })
}

export default errorHandler