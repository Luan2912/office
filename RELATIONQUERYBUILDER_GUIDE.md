# QueryBuilder - Advanced Relationship Methods Guide

## Mục Đích
`QueryBuilder` là utility class giúp xây dựng các SQL queries phức tạp cho quan hệ 1-n một cách linh hoạt. Nó cho phép:

- Tạo JOIN query linh hoạt
- Xử lý softDelete tự động
- Định dạng kết quả với parent object
- Xây dựng nested relations (multi-level)

---

## 1. buildGetChildWithParent - JOIN Child với Parent

### Cơ bản

```javascript
import QueryBuilder from '../../helpers/QueryBuilder.js'

// Cách 1: Đơn giản nhất
const query = QueryBuilder.buildGetChildWithParent(
  'subsidiaries',      // Child table
  'corporations',      // Parent table
  'corporation_id',    // Foreign key
  ['id', 'name', 'code'],  // Child fields to select
  ['id', 'name']       // Parent fields to select
)
// SQL tạo ra:
// SELECT c.id, c.name, c.code, p.id as parent_id, p.name as parent_name
// FROM subsidiaries c
// INNER JOIN corporations p ON p.id = c.corporation_id
```

### Với WHERE clause

```javascript
const query = QueryBuilder.buildGetChildWithParent(
  'subsidiaries',
  'corporations',
  'corporation_id',
  ['*'],
  ['id', 'name'],
  'c.corporation_id = ? AND c.is_active = 1'
)

const [rows] = await db.query(query, [1])
```

### Với nhiều options

```javascript
const query = QueryBuilder.buildGetChildWithParent(
  'subsidiaries',
  'corporations',
  'corporation_id',
  ['id', 'name', 'code'],
  ['id', 'name'],
  'c.is_active = 1',
  {
    // Customize aliases
    childAlias: 'sub',           // Chỉnh alias của child table
    parentAlias: 'corp',         // Chỉnh alias của parent table
    
    // Customize result format
    parentPrefix: 'corp_',       // Prefix cho parent fields: 'corp_id', 'corp_name'
    
    // Query options
    joinType: 'LEFT',            // LEFT JOIN thay vì INNER JOIN
    softDelete: true,            // Tự động thêm 'c.deleted_at IS NULL'
    orderBy: 'c.name ASC',       // ORDER BY clause
    limit: 10,                   // LIMIT
    offset: 0                    // OFFSET
  }
)
```

---

## 2. buildGetParentWithChildrenCount - Parent với số lượng Con

```javascript
const query = QueryBuilder.buildGetParentWithChildrenCount(
  'corporations',      // Parent table
  'subsidiaries',      // Child table
  'corporation_id',    // Foreign key
  'p.is_active = 1',   // WHERE clause for parent
  'is_active = 1',     // WHERE clause for children (optional)
  {
    parentAlias: 'p',
    childAlias: 'c',
    countField: 'id',          // Field để COUNT
    countAlias: 'sub_count',   // Alias cho COUNT result
    parentFields: 'p.id, p.name, p.code',  // Parent fields
    softDelete: false
  }
)

// SQL tạo ra:
// SELECT p.id, p.name, p.code, COUNT(c.id) as sub_count
// FROM corporations p
// LEFT JOIN subsidiaries c ON c.corporation_id = p.id AND c.is_active = 1
// WHERE p.is_active = 1
// GROUP BY p.id
```

### Sử dụng trong query

```javascript
const [rows] = await db.query(query, [])
rows.forEach(row => {
  console.log(`${row.name}: ${row.sub_count} subsidiaries`)
})
```

---

## 3. buildGetChildrenByParent - Children mà không JOIN Parent

Dùng khi bạn chỉ cần dữ liệu con, không cần parent info (nhanh hơn)

```javascript
const { query, baseParams } = QueryBuilder.buildGetChildrenByParent(
  'subsidiaries',
  'corporation_id',
  'id, name, code',           // Fields
  'name LIKE ?',              // Additional WHERE
  {
    tableAlias: 'c',
    softDelete: true,          // Include 'c.deleted_at IS NULL'
    orderBy: 'name ASC'
  }
)

// SQL tạo ra:
// SELECT id, name, code FROM subsidiaries c 
// WHERE c.corporation_id = ? AND name LIKE ? AND c.deleted_at IS NULL
// ORDER BY name ASC

const [rows] = await db.query(query, [parentId, '%pattern%'])
```

---

## 4. buildGetChildWithMultipleParents - Nested Relations

Dùng khi child có relationship với **nhiều** parent tables

### Example: Department -> Subsidiary -> Corporation

```javascript
const query = QueryBuilder.buildGetChildWithMultipleParents(
  'departments',           // Child table
  [
    {
      table: 'subsidiaries',
      foreignKey: 'subsidiary_id',
      alias: 'sub',
      fields: ['id', 'name', 'code'],
      prefix: 'sub_'       // Result fields: sub_id, sub_name, sub_code
    },
    {
      table: 'corporations',
      foreignKey: 'corporation_id',  // ⚠️ FK phải existdomain child table
      alias: 'corp',
      fields: ['id', 'name', 'tax_code'],
      prefix: 'corp_'      // Result fields: corp_id, corp_name, corp_tax_code
    }
  ],
  'c',                     // Child alias
  'c.is_active = 1',       // WHERE clause
  {
    childFields: 'c.id, c.name, c.code',
    orderBy: 'c.name ASC',
    limit: 10,
    offset: 0,
    softDelete: true
  }
)

// SQL tạo ra:
// SELECT 
//   c.id, c.name, c.code,
//   sub.id as sub_id, sub.name as sub_name, sub.code as sub_code,
//   corp.id as corp_id, corp.name as corp_name, corp.tax_code as corp_tax_code
// FROM departments c
// INNER JOIN subsidiaries sub ON sub.id = c.subsidiary_id
// INNER JOIN corporations corp ON corp.id = c.corporation_id
// WHERE c.is_active = 1
// ORDER BY c.name ASC
// LIMIT 10 OFFSET 0
```

### Format result

```javascript
const [rows] = await db.query(query, [])
rows.forEach(row => {
  console.log({
    id: row.id,
    name: row.name,
    subsidiary: {
      id: row.sub_id,
      name: row.sub_name,
      code: row.sub_code
    },
    corporation: {
      id: row.corp_id,
      name: row.corp_name,
      tax_code: row.corp_tax_code
    }
  })
})
```

---

## 5. formatChildWithParent - Format Query Result

```javascript
const rawRow = {
  id: 1,
  name: 'Subsidiary A',
  code: 'SUB-A',
  corporation_id: 1,
  parent_id: 1,
  parent_name: 'Corp A',
  parent_code: 'CORP-A'
}

const formatted = QueryBuilder.formatChildWithParent(
  rawRow,
  ['id', 'name', 'code'],  // Parent fields to extract
  {
    parentKey: 'parent',       // Key name for parent object
    parentPrefix: 'parent_'    // Prefix sử dụng
  }
)

console.log(formatted)
// Result:
// {
//   id: 1,
//   name: 'Subsidiary A',
//   code: 'SUB-A',
//   corporation_id: 1,
//   parent: {
//     id: 1,
//     name: 'Corp A',
//     code: 'CORP-A'
//   }
// }
```

---

## 6. formatChildrenWithParent - Format Multiple Results

```javascript
const rows = [
  {
    id: 1,
    name: 'Sub A',
    parent_id: 1,
    parent_name: 'Corp A'
  },
  {
    id: 2,
    name: 'Sub B',
    parent_id: 1,
    parent_name: 'Corp A'
  }
]

const formatted = QueryBuilder.formatChildrenWithParent(
  rows,
  ['id', 'name'],
  { parentKey: 'parent' }
)

console.log(formatted)
// Result:
// [
//   { id: 1, name: 'Sub A', parent: { id: 1, name: 'Corp A' } },
//   { id: 2, name: 'Sub B', parent: { id: 1, name: 'Corp A' } }
// ]
```

---

## Real-World Examples

### Example 1: Lấy Subsidiaries của Corporation với count Departments

```javascript
class SubsidiaryModel extends BaseRelationModel {
  async findWithDepartmentCount(corporationId, page = 1, limit = 10) {
    const offset = (page - 1) * limit
    
    const query = `
      SELECT 
        s.id, s.name, s.code, s.corporation_id,
        c.id as corp_id, c.name as corp_name,
        COUNT(d.id) as dept_count
      FROM subsidiaries s
      INNER JOIN corporations c ON c.id = s.corporation_id
      LEFT JOIN departments d ON d.subsidiary_id = s.id AND d.deleted_at IS NULL
      WHERE s.corporation_id = ? AND s.is_active = 1
      GROUP BY s.id
      ORDER BY s.name ASC
      LIMIT ? OFFSET ?
    `
    
    const [rows] = await this.db.query(query, [corporationId, limit, offset])
    
    return rows.map(row => ({
      id: row.id,
      name: row.name,
      code: row.code,
      department_count: row.dept_count,
      corporation: {
        id: row.corp_id,
        name: row.corp_name
      }
    }))
  }
}
```

### Example 2: Search Across Multiple Fields

```javascript
class SubsidiaryModel extends BaseRelationModel {
  async searchByPattern(corporationId, pattern, page = 1, limit = 10) {
    const offset = (page - 1) * limit
    const searchTerm = `%${pattern}%`
    
    const query = `
      SELECT 
        s.id, s.name, s.code, s.representative_name, s.corporation_id,
        c.id as parent_id, c.name as parent_name, c.code as parent_code
      FROM subsidiaries s
      INNER JOIN corporations c ON c.id = s.corporation_id
      WHERE s.corporation_id = ? 
        AND s.is_active = 1
        AND (
          s.name LIKE ? 
          OR s.code LIKE ? 
          OR s.representative_name LIKE ?
        )
      ORDER BY s.name ASC
      LIMIT ? OFFSET ?
    `
    
    const [rows] = await this.db.query(
      query,
      [corporationId, searchTerm, searchTerm, searchTerm, limit, offset]
    )
    
    return QueryBuilder.formatChildrenWithParent(
      rows,
      ['id', 'name', 'code'],
      { parentKey: 'corporation' }
    )
  }
}
```

### Example 3: Nested Relations (3 levels)

```javascript
class DepartmentModel extends BaseRelationModel {
  async findWithHierarchy(departmentId) {
    const query = `
      SELECT 
        d.id, d.name, d.code,
        s.id as sub_id, s.name as sub_name, s.code as sub_code,
        c.id as corp_id, c.name as corp_name, c.code as corp_code
      FROM departments d
      INNER JOIN subsidiaries s ON s.id = d.subsidiary_id
      INNER JOIN corporations c ON c.id = s.corporation_id
      WHERE d.id = ? AND d.deleted_at IS NULL
    `
    
    const [rows] = await this.db.query(query, [departmentId])
    
    if (!rows[0]) return null
    
    const row = rows[0]
    return {
      id: row.id,
      name: row.name,
      code: row.code,
      subsidiary: {
        id: row.sub_id,
        name: row.sub_name,
        code: row.sub_code
      },
      corporation: {
        id: row.corp_id,
        name: row.corp_name,
        code: row.corp_code
      }
    }
  }
}
```

---

## Performance Tips

### ✅ DO

```javascript
// 1. Select only needed fields
QueryBuilder.buildGetChildWithParent(
  'subsidiaries',
  'corporations',
  'corporation_id',
  ['id', 'name', 'code'],  // ✅ Specify fields
  ['id', 'name']
)

// 2. Use LIMIT for large datasets
const query = QueryBuilder.buildGetChildWithParent(
  'subsidiaries',
  'corporations',
  'corporation_id',
  ['*'],
  ['id', 'name'],
  'c.is_active = 1',
  { limit: 10, offset: 0 }  // ✅ Always paginate
)

// 3. Use proper JOIN type
// INNER JOIN - only matched
// LEFT JOIN - all parent with children count
// RIGHT JOIN - rarely used
```

### ❌ DON'T

```javascript
// 1. Don't select all fields without pagination
'SELECT * FROM subsidiaries s
 INNER JOIN corporations c ON c.id = s.corporation_id'  // ❌ Missing LIMIT

// 2. Don't do multiple queries
for (const subsidiary of subsidiaries) {
  const corp = await getParent(subsidiary.corporation_id)  // ❌ N+1 query
}

// 3. Don't format in code when QueryBuilder can do it
// Instead of:
rows.map(r => ({ ...r, parent: { id: r.parent_id, ... } }))
// Use:
QueryBuilder.formatChildrenWithParent(rows, parentFields)
```

---

## Query Options Reference

```javascript
{
  // Table aliases
  childAlias: 'c',             // Child table alias
  parentAlias: 'p',            // Parent table alias
  
  // Result format
  parentPrefix: 'parent_',     // Prefix for parent fields
  parentKey: 'parent',         // Key name for parent object
  
  // Query behavior
  joinType: 'INNER',           // INNER | LEFT | RIGHT | FULL
  softDelete: false,           // Include deleted_at check
  
  // Pagination
  limit: 10,                   // LIMIT count
  offset: 0,                   // OFFSET count
  
  // Sorting
  orderBy: 'c.name ASC',       // ORDER BY clause
  
  // Counting
  countField: 'id',            // Field to COUNT(...)
  countAlias: 'total',         // Alias for COUNT result
  
  // Fields selection
  parentFields: 'p.id, p.name',// Specific parent fields
  childFields: 'c.id, c.name'  // Specific child fields
}
```

---

**Happy Querying! 🚀**
