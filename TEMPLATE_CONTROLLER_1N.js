/**
 * TEMPLATE: 1-n Relation Controller
 * 
 * Hướng dẫn sử dụng:
 * 1. Copy file này
 * 2. Thay đổi:
 *    - CLASS_NAME (ví dụ: DepartmentController)
 * 3. Sử dụng trong routes
 */

import Response from '../../utils/response.js'
import ErrorHandler from '../../utils/errorHandler.js'

class TEMPLATE_CONTROLLER_CLASS_NAME {
  constructor(service) {
    this.service = service
  }

  // ====== BASIC CRUD ENDPOINTS ======

  /**
   * GET / - Lấy tất cả records với phân trang
   * Query params:
   *   - page: 1 (default)
   *   - limit: 10 (default)
   *   - is_active: 1 (optional filter)
   */
  async getAll(request, reply) {
    try {
      const { page = 1, limit = 10, ...filters } = request.query

      const result = await this.service.getAll({
        page: parseInt(page),
        limit: parseInt(limit),
        ...filters
      })

      reply.send(Response.success(result, 'Records fetched successfully'))
    } catch (error) {
      this.handleError(reply, error)
    }
  }

  /**
   * GET /:id - Lấy 1 record bằng ID
   * URL params:
   *   - id: number (required)
   */
  async getById(request, reply) {
    try {
      const { id } = request.params

      const result = await this.service.getById(id)

      reply.send(Response.success(result, 'Record fetched successfully'))
    } catch (error) {
      this.handleError(reply, error)
    }
  }

  /**
   * GET /by-parent/:parentId - Lấy tất cả records của parent
   * URL params:
   *   - parentId: number (required)
   * Query params:
   *   - page: 1 (default)
   *   - limit: 10 (default)
   */
  async getByParent(request, reply) {
    try {
      const { parentId } = request.params
      const { page = 1, limit = 10, ...filters } = request.query

      const result = await this.service.getByParent(
        parseInt(parentId),
        parseInt(page),
        parseInt(limit),
        filters
      )

      reply.send(Response.success(result, 'Parent records fetched successfully'))
    } catch (error) {
      this.handleError(reply, error)
    }
  }

  /**
   * POST / - Tạo record mới
   * Body:
   *   {
   *     name: string (required),
   *     code: string (required),
   *     parentForeignKey: number (required),
   *     ...other fields
   *   }
   */
  async create(request, reply) {
    try {
      const data = request.body

      const result = await this.service.create(data)

      reply.status(201).send(Response.success(result, 'Record created successfully'))
    } catch (error) {
      this.handleError(reply, error)
    }
  }

  /**
   * PUT /:id - Cập nhật record
   * URL params:
   *   - id: number (required)
   * Body:
   *   {
   *     name?: string,
   *     code?: string,
   *     ...other fields
   *   }
   */
  async update(request, reply) {
    try {
      const { id } = request.params
      const data = request.body

      const result = await this.service.update(id, data)

      reply.send(Response.success(result, 'Record updated successfully'))
    } catch (error) {
      this.handleError(reply, error)
    }
  }

  /**
   * DELETE /:id - Xóa record (soft delete)
   * URL params:
   *   - id: number (required)
   */
  async delete(request, reply) {
    try {
      const { id } = request.params

      const result = await this.service.delete(id)

      reply.send(Response.success(result, 'Record deleted successfully'))
    } catch (error) {
      this.handleError(reply, error)
    }
  }

  // ====== ADVANCED ENDPOINTS (Optional) ======

  /**
   * POST /bulk-create - Tạo nhiều records cùng lúc
   * URL params:
   *   - parentId: number (required)
   * Body:
   *   [
   *     { name: '...', code: '...', ... },
   *     { name: '...', code: '...', ... }
   *   ]
   */
  async bulkCreate(request, reply) {
    try {
      const { parentId } = request.params
      const dataArray = request.body

      // Check if service has bulkCreate method
      if (typeof this.service.bulkCreate !== 'function') {
        return reply.status(501).send(Response.error(
          'Bulk create is not available for this resource',
          'NOT_IMPLEMENTED'
        ))
      }

      const result = await this.service.bulkCreate(parseInt(parentId), dataArray)

      reply.send(Response.success(result, 'Bulk create completed'))
    } catch (error) {
      this.handleError(reply, error)
    }
  }

  /**
   * POST /bulk-update - Cập nhật nhiều records
   * Body:
   *   [
   *     { id: 1, data: { name: '...', code: '...' } },
   *     { id: 2, data: { name: '...', code: '...' } }
   *   ]
   */
  async bulkUpdate(request, reply) {
    try {
      const updates = request.body

      if (typeof this.service.bulkUpdate !== 'function') {
        return reply.status(501).send(Response.error(
          'Bulk update is not available for this resource',
          'NOT_IMPLEMENTED'
        ))
      }

      const result = await this.service.bulkUpdate(updates)

      reply.send(Response.success(result, 'Bulk update completed'))
    } catch (error) {
      this.handleError(reply, error)
    }
  }

  /**
   * POST /bulk-delete - Xóa nhiều records
   * Body:
   *   [1, 2, 3, 4] - Array of IDs
   */
  async bulkDelete(request, reply) {
    try {
      const ids = request.body

      if (!Array.isArray(ids)) {
        return reply.status(400).send(Response.error(
          'Body must be an array of IDs',
          'INVALID_INPUT'
        ))
      }

      if (typeof this.service.bulkDelete !== 'function') {
        return reply.status(501).send(Response.error(
          'Bulk delete is not available for this resource',
          'NOT_IMPLEMENTED'
        ))
      }

      const result = await this.service.bulkDelete(ids)

      reply.send(Response.success(result, 'Bulk delete completed'))
    } catch (error) {
      this.handleError(reply, error)
    }
  }

  /**
   * GET /search?q=term&parentId=1&page=1&limit=10 - Search records
   * Query params:
   *   - q: search term (required)
   *   - parentId: number (optional)
   *   - page: 1 (default)
   *   - limit: 10 (default)
   */
  async search(request, reply) {
    try {
      const { q, parentId, page = 1, limit = 10 } = request.query

      if (!q) {
        return reply.status(400).send(Response.error(
          'Search term (q) is required',
          'MISSING_REQUIRED_FIELD'
        ))
      }

      if (typeof this.service.search !== 'function') {
        return reply.status(501).send(Response.error(
          'Search is not available for this resource',
          'NOT_IMPLEMENTED'
        ))
      }

      if (!parentId) {
        return reply.status(400).send(Response.error(
          'Parent ID is required',
          'MISSING_REQUIRED_FIELD'
        ))
      }

      const result = await this.service.search(
        parseInt(parentId),
        q,
        parseInt(page),
        parseInt(limit)
      )

      reply.send(Response.success(result, 'Search completed'))
    } catch (error) {
      this.handleError(reply, error)
    }
  }

  /**
   * GET /statistics/:parentId - Lấy thống kê
   * URL params:
   *   - parentId: number
   */
  async getStatistics(request, reply) {
    try {
      const { parentId } = request.params

      if (typeof this.service.getStatistics !== 'function') {
        return reply.status(501).send(Response.error(
          'Statistics is not available for this resource',
          'NOT_IMPLEMENTED'
        ))
      }

      const result = await this.service.getStatistics(parseInt(parentId))

      reply.send(Response.success(result, 'Statistics fetched'))
    } catch (error) {
      this.handleError(reply, error)
    }
  }

  /**
   * POST /:id/change-status?status=ACTIVE - Thay đổi status
   * URL params:
   *   - id: number
   * Query params:
   *   - status: any (required)
   */
  async changeStatus(request, reply) {
    try {
      const { id } = request.params
      const { status } = request.query

      if (!status) {
        return reply.status(400).send(Response.error(
          'Status is required',
          'MISSING_REQUIRED_FIELD'
        ))
      }

      if (typeof this.service.changeStatus !== 'function') {
        return reply.status(501).send(Response.error(
          'Change status is not available for this resource',
          'NOT_IMPLEMENTED'
        ))
      }

      const result = await this.service.changeStatus(parseInt(id), status)

      reply.send(Response.success(result, 'Status changed successfully'))
    } catch (error) {
      this.handleError(reply, error)
    }
  }

  // ====== PRIVATE HELPER METHODS ======

  /**
   * Handle errors consistently
   * @private
   */
  handleError(reply, error) {
    const status = error.statusCode || 500
    const code = error.code || 'INTERNAL_ERROR'
    const message = error.message || 'An unexpected error occurred'

    reply.status(status).send(Response.error(message, code))
  }
}

export default TEMPLATE_CONTROLLER_CLASS_NAME
