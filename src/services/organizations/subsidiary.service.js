import BaseRelationService from '../base/BaseRelationService.js'

class SubsidiaryService extends BaseRelationService {
  constructor(subsidiaryModel, corporationModel) {
    super(subsidiaryModel, corporationModel, {
      childName: 'subsidiary',
      parentName: 'corporation',
      foreignKey: 'corporation_id',
      uniqueFields: ['code'],
      requiredFields: ['name', 'code'],
      statusField: 'status',
      validStatuses: ['ACTIVE', 'INACTIVE', 'PENDING']
    })
  }

  // Có thể thêm custom methods nếu cần
  // Ví dụ: business logic đặc thù cho subsidiary
}

export default SubsidiaryService