
class CorporationService {
  constructor(corporationModel) {
    this.corporationModel = corporationModel

    // Định nghĩa fields
    this.fields = {
      public: 'id, name, code, tax_code, representative_name, phone, is_active, created_at',
      detail: 'id, name, code, tax_code, representative_name, phone, address, is_active, created_at, updated_at'

    }
  }

  // ========== GET CORPORATION ==========

  async getAllCorporations(options = {}) {
    const { page = 1, limit = 10, search, isActive } = options

    // Search
    if (search) {
      return await this.corporationModel.search(
        search,
        ['name', 'code','tax_code','representative_name'],
        this.fields.public
      )
    }

    // Pagination sử dụng BaseModel.paginate()
    const where = isActive !== undefined ? 'is_active = ?' : ''
    const params = isActive !== undefined ? [isActive] : []

    const result = await this.corporationModel.paginate(
      page,
      limit,
      this.fields.public,
      where,
      params,
      'id DESC'
    )

    return result
  }

  async getCorporationById(id) {
    const corporation = await this.corporationModel.findById(id, this.fields.detail)
    if (!corporation) {
      this.throwError(404, 'CORPORATION_NOT_FOUND', 'Corporation not found')
    }
    return corporation
  }
  // ========== CREATE CORPORATION ==========

  async createCorporation(data) {
    const { name, code, tax_code, representative_name, phone, address } = data;
    
    this.validateCorporationData(data);

    const existingCorporation = await this.corporationModel.findByTaxCode(tax_code) || await this.corporationModel.findByCode(code);

    if (existingCorporation) {
      this.throwError(409, 'CORPORATION_EXISTS', 'Corporation with this code or tax code already exists')
    }

    const corporationId = await this.corporationModel.insert({
      name: name || 'My Corporation',
      code,
      tax_code,
      representative_name,
      phone,
      address,
      is_active: 1, 
      created_at: new Date(),
      
    });//Sau làm lại, người đại diện phải tồn tại trong hệ thống

    return await this.corporationModel.findById(corporationId, this.fields.detail); 

  }

  async updateCorporation(id, data) {
    const corporation = await this.corporationModel.findById(id, this.fields.detail);
    if (!corporation) {
      this.throwError(404, 'CORPORATION_NOT_FOUND', 'Corporation not found')
    }
     this.validateUpdateData(data);

     if(data.tax_code && data.tax_code !== corporation.tax_code) {
        const existingByTaxCode = await this.corporationModel.findByTaxCode(data.tax_code);
        if (existingByTaxCode) {
          this.throwError(409, 'TAX_CODE_EXISTS', 'Corporation with this tax code already exists')
        }
      }
      if(data.code && data.code !== corporation.code) {
        const existingByCode = await this.corporationModel.findByCode(data.code);
        if (existingByCode) {
          this.throwError(409, 'CODE_EXISTS', 'Corporation with this code already exists')
        }
      }
    const updateData = {
      ...data,
      updated_at: new Date()
    };

    const affectedRows = await this.corporationModel.updateById(id, updateData);
    if(affectedRows === 0) {
      this.throwError(404, 'CORPORATION_NOT_FOUND', 'Corporation not found or not updated')
    }

    return await this.corporationModel.findById(id, this.fields.detail);
  }

  async deleteCorporation(id) {
    const corporation = await this.corporationModel.findById(id, this.fields.detail);
    if (!corporation) {
      this.throwError(404, 'CORPORATION_NOT_FOUND', 'Corporation not found')
    }
    if(!corporation.is_active) {
      this.throwError(400, 'CORPORATION_ALREADY_INACTIVE', 'Corporation is already inactive')
    }
    await this.corporationModel.softDeleteById(id);
    return true;
  }



  // ========== VALIDATION HELPERS ==========

  validateCorporationData(data) {
    const { name, code, tax_code, representative_name, phone } = data;

    if (!name || typeof name !== 'string' || name.trim() === '') {
      this.throwError(400, 'INVALID_NAME', 'Name is required and must be a non-empty string')
    }

    if (!code || typeof code !== 'string' || code.trim() === '') {
      this.throwError(400, 'INVALID_CODE', 'Code is required and must be a non-empty string')
    }

    if (!tax_code || typeof tax_code !== 'string' || tax_code.trim() === '') {
      this.throwError(400, 'INVALID_TAX_CODE', 'Tax code is required and must be a non-empty string')
    }//Sau làm lại, người đại diện phải tồn tại trong hệ thống

    if (!representative_name || typeof representative_name !== 'string' || representative_name.trim() === '') {
      this.throwError(400, 'INVALID_REPRESENTATIVE_NAME', 'Representative name is required and must be a non-empty string')
    }

    const phoneRegex = /^0[0-9]{9,10}$/
    if (phone && !phoneRegex.test(phone)) {
      this.throwError(400, 'INVALID_PHONE', 'Phone number is invalid')
    } 


  }

  validateUpdateData(data) {
    const { name, code, tax_code, representative_name, phone } = data;
    if (name !== undefined && (typeof name !== 'string' || name.trim() === '')) {
      this.throwError(400, 'INVALID_NAME', 'Name must be a non-empty string')
    }
    
    if (code !== undefined && (typeof code !== 'string' || code.trim() === '')) {
      this.throwError(400, 'INVALID_CODE', 'Code must be a non-empty string')
    }
    if (tax_code !== undefined && (typeof tax_code !== 'string' || tax_code.trim() === '')) {
      this.throwError(400, 'INVALID_TAX_CODE', 'Tax code must be a non-empty string')

    }
    if (representative_name !== undefined && (typeof representative_name !== 'string' || representative_name.trim() === '')) {
      this.throwError(400, 'INVALID_REPRESENTATIVE_NAME', 'Representative name must be a non-empty string')
    }

    const phoneRegex = /^0[0-9]{9,10}$/
    if (phone !== undefined && phone !== null && phone !== '' && !phoneRegex.test(phone)) {
      this.throwError(400, 'INVALID_PHONE', 'Phone number is invalid')  
    }

  }


  // ========== ERROR HELPER ==========
  throwError(statusCode, code, message, errors = null) {
    const error = new Error(message)
    error.statusCode = statusCode
    error.code = code
    if (errors) error.errors = errors
    throw error
  }

}

export default CorporationService;