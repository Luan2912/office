import BaseModel from '../base/BaseModel.js'


class CorporationModel extends BaseModel {
  constructor(db) {
    super(db, 'corporations')
    this.childTable = 'subsidiary'
    this.childForeignKey = 'corporation_id'
  }

async findByCode(code, fields = '*') {
    return await this.findOne({ code }, fields)
  }

async findByTaxCode(tax_code, fields = '*') {
    return await this.findOne({ tax_code }, fields)
  }

async findByName(representative_name, fields = '*') {
    return await this.findOne({ representative_name }, fields)
  }
  
}

export default CorporationModel;
