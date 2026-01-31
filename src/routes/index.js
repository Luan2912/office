import userRoutes from './user.route.js';

 const routes = async(fastify) => {
  // User
  fastify.register(userRoutes, { prefix: '/user' });

}

export default routes;
