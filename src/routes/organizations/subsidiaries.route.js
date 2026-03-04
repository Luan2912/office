import SubsidiaryModel from '../../models/organizations/subsidiary.model.js'
import SubsidiaryService from '../../services/organizations/subsidiary.service.js'
import SubsidiaryController from '../../controllers/organizations/subsidiary.controller.js'

async function subsidiariesRoutes(fastify, options) {
  // Dependency Injection: Model -> Service -> Controller
  const subsidiaryModel = new SubsidiaryModel(fastify.mysql)
  const subsidiaryService = new SubsidiaryService(subsidiaryModel)
  const subsidiaryController = new SubsidiaryController(subsidiaryService)
  
  fastify.get('/', subsidiaryController.getAll.bind(subsidiaryController))
//   fastify.post('/', subsidiaryController.create.bind(subsidiaryController))
//   // fastify.get('/count', subsidiaryController.count.bind(subsidiaryController))
//   fastify.get('/:id',  subsidiaryController.getById.bind(subsidiaryController))
//   fastify.post('/:id/update', subsidiaryController.update.bind(subsidiaryController))
//   fastify.post('/:id/delete', subsidiaryController.delete.bind(subsidiaryController))
//   // fastify.post('/:id/delete-hard', subsidiaryController.deleteHard.bind(subsidiaryController))
}

export default subsidiariesRoutes;