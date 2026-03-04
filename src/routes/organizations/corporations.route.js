import CorporationModel from '../../models/organizations/corporations.model.js'
import CorporationService from '../../services/organizations/corporation.service.js'
import CorporationController from '../../controllers/organizations/corporation.controller.js'

async function corporationsRoutes(fastify, options) {
  // Dependency Injection: Model -> Service -> Controller
  const corporationModel = new CorporationModel(fastify.mysql)
  const corporationService = new CorporationService(corporationModel)
  const corporationController = new CorporationController(corporationService)
  
  fastify.get('/', corporationController.getAll.bind(corporationController))
  fastify.post('/', corporationController.create.bind(corporationController))
  // fastify.get('/count', corporationController.count.bind(corporationController))
  fastify.get('/:id',  corporationController.getById.bind(corporationController))
  fastify.post('/:id/update', corporationController.update.bind(corporationController))
  fastify.post('/:id/delete', corporationController.delete.bind(corporationController))
  // fastify.post('/:id/delete-hard', corporationController.deleteHard.bind(corporationController))
}

export default corporationsRoutes;