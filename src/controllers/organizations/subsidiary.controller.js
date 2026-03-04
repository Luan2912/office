import Response from '../../utils/response.js'

class SubsidiaryController {
    constructor(subsidiaryService) {
        this.subsidiaryService = subsidiaryService
    }
    
    async getAll(request, reply) {
       reply.send('SubsidiaryController getAll method called')
    }
}

export default SubsidiaryController;