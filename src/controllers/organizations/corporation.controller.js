import Response from '../../utils/response.js'

class CorporationController {
    constructor(corporationService) {
        this.corporationService = corporationService
    }

    async getAll(request, reply) {
        try {
            const result = await this.corporationService.getAllCorporations(request.query)

            // Nếu có pagination info
            if (result.pagination) {
                // Nếu không có data nhưng không phải error, vẫn trả về 200
                if (Array.isArray(result.data) && result.data.length === 0) {
                    return Response.success(
                        reply,
                        result.data,
                        'No corporations found',
                        'CORPORATIONS_NOT_FOUND',
                        result.pagination,
                        result.warning
                    )
                }

                return Response.success(
                    reply,
                    result.data,
                    'Corporations fetched successfully',
                    'CORPORATIONS_FETCHED',
                    result.pagination,
                    result.warning
                )
            }
            // Nếu là search result (array)
            if (Array.isArray(result) && result.length === 0) {
                return Response.notFound(reply, 'No corporations found', 'CORPORATIONS_NOT_FOUND')
            }

            return Response.success(reply, result, 'Corporations fetched successfully', 'CORPORATIONS_FETCHED')
        } catch (error) {
            return this.handleError(reply, error)
        }
    }

    async create(request, reply){
        try{
            const corporation = await this.corporationService.createCorporation(request.body)
            return Response.created(reply, corporation, 'Corporation created successfully', 'CORPORATION_CREATED')
        }catch(error){
            return this.handleError(reply, error)
        }
    }

    async getById(request, reply) {
        try {
            const corporationId = parseInt(request.params.id)  

            if (isNaN(corporationId)) {
                return Response.badRequest(reply, 'Invalid corporation ID', 'INVALID_CORPORATION_ID')
            }

            const corporation = await this.corporationService.getCorporationById(corporationId)
            return Response.success(reply, corporation, 'Corporation fetched successfully', 'CORPORATION_FETCHED')
        } catch (error) {
            return this.handleError(reply, error)
        }

    }

    async update(request, reply) {
        try {
            const corporationId = parseInt(request.params.id)
            if (isNaN(corporationId)) {
                return Response.badRequest(reply, 'Invalid corporation ID', 'INVALID_CORPORATION_ID')
            }   
            const updatedCorporation = await this.corporationService.updateCorporation(corporationId, request.body)
            return Response.success(reply, updatedCorporation, 'Corporation updated successfully', 'CORPORATION_UPDATED')
        } catch (error) {
            return this.handleError(reply, error)
        }
    }

    

    async delete(request, reply) {
        try {
            const corporationId = parseInt(request.params.id)  

            if (isNaN(corporationId)) {
                return Response.badRequest(reply, 'Invalid corporation ID', 'INVALID_CORPORATION_ID')
            }

            const result = await this.corporationService.deleteCorporation(corporationId)
            return Response.success(reply, result, 'Corporation deleted successfully', 'CORPORATION_DELETED')
        } catch (error) {
            return this.handleError(reply, error)
        }
    }

    handleError(reply, error) {     
        const statusCode = error.statusCode || 500
        const code = error.code || 'SERVER_ERROR'
        const message = error.message || 'Internal server error'

        return Response.error(reply, message, statusCode, code, error.errors)
    }
}



export default CorporationController;