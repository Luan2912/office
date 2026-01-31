import Fastify from 'fastify'
import dotenv from 'dotenv'
import pool from './configs/database.config.js'
import errorHandler from './utils/errorHandler.js'
import routes from './routes/index.js'

dotenv.config()

const fastify = Fastify({ logger: true })

// Decorate database
fastify.decorate('mysql', pool)

// Register plugins
fastify.register(errorHandler)

// Register routes
fastify.register(routes, { prefix: '/api' })

// Health check
fastify.get('/health', async () => ({ status: 'OK', timestamp: new Date() }))

// Start server
const start = async () => {
  try {
    await fastify.listen({ 
      port: process.env.PORT || 3000,
      host: '0.0.0.0'
    })
  } catch (err) {
    fastify.log.error(err)
    process.exit(1)
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  await fastify.close()
  process.exit(0)
})

process.on('SIGINT', async () => {
  await fastify.close()
  process.exit(0)
})

start()
