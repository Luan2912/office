export default (relationConfig) => {
  relationConfig.define('subsidiary', {
    parent: {
      table: 'corporation',
      foreignKey: 'corporation_id',
      fields: ['id', 'name', 'code']//trường cần lấy từ bảng cha
    }
  })
}
