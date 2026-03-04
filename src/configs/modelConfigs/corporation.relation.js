export default (relationConfig) => {
  relationConfig.define('corporation', {
    children: {
      subsidiaries: {
        table: 'subsidiary',
        foreignKey: 'corporation_id'
      }
    }
  })
}
