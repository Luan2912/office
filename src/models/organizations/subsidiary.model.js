import BaseRelationModel from '../base/BaseRelationModel.js'

class SubsidiaryModel extends BaseRelationModel {
  constructor(db) {
    super(db, 'subsidiary', {
      parentTable: 'corporation',
      foreignKey: 'corporation_id',
      parentFields: ['id', 'name', 'code']
    })
  }

  /**
   * Find subsidiary by code
   */
  async findByCode(code, fields = '*') {
    return await this.findOne({ code }, fields)
  }
}

export default SubsidiaryModel