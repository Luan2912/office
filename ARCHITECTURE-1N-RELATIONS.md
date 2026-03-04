# Kiến Trúc Models Quan Hệ 1-n Reusable

## Tổng Quan

Hệ thống cung cấp các base classes và utilities để xử lý quan hệ 1-n một cách linh hoạt và tái sử dụng:

- **BaseRelationModel** - Model base cho bảng con (child table)
- **BaseRelationService** - Service base cho các nghiệp vụ quan hệ  
- **QueryBuilder** - Query builder mềm dẻo cho các loại queries khác nhau (gồm cả static methods cho relationship queries)

---

## 1. BaseRelationModel (Tái sử dụng cho bất kỳ bảng con nào)

### Constructor Configuration

```javascript
constructor(db, tableName, relationConfig = {})
```

**relationConfig options:**

```javascript
{
  parentTable: 'corporations',          // ✓ Bắt buộc - Tên bảng cha
  foreignKey: 'corporation_id',         // ✓ Bắt buộc - Khóa ngoại
  parentFields: ['id', 'name', 'code'], // Fields lấy từ parent (mặc định: ['id', 'name'])
  softDelete: false,                    // Tự động filter deleted_at (mặc định: false)
  parentPrefix: 'parent_',              // Prefix cho parent fields khi SELECT (mặc định: 'parent_')
  parentKey: 'parent',                  // Key name cho parent object (mặc định: 'parent')
  childAlias: 'c',                      // Alias cho child table (mặc định: 'c')
  parentAlias: 'p'                      // Alias cho parent table (mặc định: 'p')
}
```

### Các Methods Chính

#### 1. **findByIdWithParent(id, childFields?, options?)**
Lấy 1 record con với thông tin cha

```javascript
const subsidiary = await subsidiaryModel.findByIdWithParent(
  1,
  ['id', 'name', 'code', 'corporation_id'],
  { orderBy: 'name ASC' }
)
// Result:
// {
//   id: 1,
//   name: 'Subsidiary A',
//   code: 'SUB-A',
//   corporation_id: 1,
//   parent: { id: 1, name: 'Corp A', code: 'CORP-A' }
// }
```

#### 2. **findAllWithParent(page, limit, filters?, childFields?, options?)**
Lấy danh sách con với phân trang và thông tin cha

```javascript
const result = await subsidiaryModel.findAllWithParent(
  1,           // page
  10,          // limit per page
  {            // filters
    is_active: 1,
    // Có thể thêm custom fields
  },
  ['id', 'name', 'code', 'corporation_id'],
  { orderBy: 'name DESC' }
)
// Result:
// {
//   data: [
//     { id: 1, name: '...', parent: { ... } },
//     { id: 2, name: '...', parent: { ... } }
//   ],
//   pagination: {
//     page: 1,
//     limit: 10,
//     total: 25,
//     totalPages: 3,
//     hasNextPage: true,
//     hasPrevPage: false
//   }
// }
```

#### 3. **findByParent(parentId, page?, limit?, filters?, childFields?)**
Lấy danh sách con theo parent ID

```javascript
const subsidiaries = await subsidiaryModel.findByParent(
  1,           // parentId (corporation_id = 1)
  1,           // page
  10,          // limit
  { is_active: 1 },  // filters
  ['id', 'name']
)
```

#### 4. **findChildrenByParent(parentId, childFields?, where?, whereParams?, orderBy?)**
Lấy danh sách con **không có** thông tin cha (nhanh hơn)

```javascript
const children = await subsidiaryModel.findChildrenByParent(
  1,
  ['id', 'name', 'code'],
  'is_active = ? AND code LIKE ?',
  [1, 'SUB%'],
  'name ASC'
)
// Result: [ { id: 1, name: '...', code: '...' }, ... ]
```

#### 5. **countByParent(parentId, additionalFilters?)**
Đếm số con theo parent

```javascript
const count = await subsidiaryModel.countByParent(
  1,
  { is_active: 1 }
)
// Result: 5
```

#### 6. **parentHasChildren(parentId, filters?)**
Kiểm tra parent có con không

```javascript
const hasChildren = await subsidiaryModel.parentHasChildren(1)
// Result: true or false
```

#### 7. **getParentWithChildrenCount(parentId, parentFields?, options?)**
Lấy thông tin cha kèm số lượng con

```javascript
const parentInfo = await subsidiaryModel.getParentWithChildrenCount(
  1,
  ['id', 'name', 'code', 'tax_code']
)
// Result:
// {
//   id: 1,
//   name: 'Corp A',
//   children_count: 5
// }
```

---

## 2. QueryBuilder - Relationship Methods (Xây dựng các queries phức tạp)

### Static Methods

#### **buildGetChildWithParent(childTable, parentTable, foreignKey, childFields?, parentFields?, where?, options?)**

Xây dựng query SELECT cho child với join parent

```javascript
const query = QueryBuilder.buildGetChildWithParent(
  'subsidiaries',
  'corporations',
  'corporation_id',
  ['id', 'name'],
  ['id', 'name', 'code'],
  'c.is_active = 1',
  {
    joinType: 'INNER',        // INNER, LEFT, RIGHT, FULL
    childAlias: 'c',
    parentAlias: 'p',
    softDelete: false,        // Include deleted_at IS NULL
    orderBy: 'c.name ASC',
    limit: 10,
    offset: 0
  }
)
```

#### **buildGetParentWithChildrenCount(parentTable, childTable, foreignKey, where?, childWhere?, options?)**

Xây dựng query lấy parent với đếm số con

```javascript
const query = QueryBuilder.buildGetParentWithChildrenCount(
  'corporations',
  'subsidiaries',
  'corporation_id',
  'p.is_active = 1',      // WHERE cho parent
  'is_active = 1',         // WHERE cho child
  {
    countField: 'id',        // Trường để count
    countAlias: 'sub_count'  // Tên alias
  }
)
```

#### **buildGetChildrenByParent(childTable, foreignKey, fields?, additionalWhere?, options?)**

Xây dựng query cho children (không join parent)

```javascript
const { query, baseParams } = QueryBuilder.buildGetChildrenByParent(
  'subsidiaries',
  'corporation_id',
  'id, name, code',
  'is_active = ? AND code LIKE ?',
  {
    tableAlias: 'c',
    softDelete: true,
    orderBy: 'name ASC'
  }
)
// Usage:
const [rows] = await db.query(query, [parentId, 1, 'SUB%'])
```

#### **buildGetChildWithMultipleParents(childTable, relations?, childAlias?, where?, options?)**

Xây dựng query cho child với **nhiều** parent joins (nested relations)

```javascript
const query = QueryBuilder.buildGetChildWithMultipleParents(
  'departments',
  [
    {
      table: 'subsidiaries',
      foreignKey: 'subsidiary_id',
      alias: 'sub',
      fields: ['id', 'name'],
      prefix: 'sub_'
    },
    {
      table: 'corporations',
      foreignKey: 'corporation_id',  // ⚠️ Phải có ở bảng child hoặc join từ subsidiary
      alias: 'corp',
      fields: ['id', 'name', 'code'],
      prefix: 'corp_'
    }
  ],
  'c',
  'c.is_active = 1',
  {
    childFields: 'c.id, c.name, c.code',
    orderBy: 'c.name ASC',
    limit: 10
  }
)
// Result: JOIN nhiều bảng cha
```

#### **formatChildWithParent(row, parentFields, options?)**

Format query result với parent object

```javascript
const formatted = QueryBuilder.formatChildWithParent(
  {
    id: 1,
    name: 'Subsidiary A',
    parent_id: 1,
    parent_name: 'Corp A',
    parent_code: 'CORP-A'
  },
  ['id', 'name', 'code'],
  {
    parentKey: 'parent',      // Key name
    parentPrefix: 'parent_'   // Prefix
  }
)
// Result:
// {
//   id: 1,
//   name: 'Subsidiary A',
//   parent_id: 1,
//   parent: {
//     id: 1,
//     name: 'Corp A',
//     code: 'CORP-A'
//   }
// }
```

#### **formatChildrenWithParent(rows, parentFields, options?)**

Format array query results

```javascript
const formatted = QueryBuilder.formatChildrenWithParent(
  rows,
  ['id', 'name'],
  { parentKey: 'parent' }
)
```

---

## 3. BaseRelationService (Xử lý business logic)

### Constructor Configuration

```javascript
constructor(childModel, parentModel, config)
```

**config options:**

```javascript
{
  childName: 'subsidiary',                // ✓ Bắt buộc - Tên con (cho error msg)
  parentName: 'corporation',              // ✓ Bắt buộc - Tên cha
  foreignKey: 'corporation_id',           // ✓ Bắt buộc - FK field
  uniqueFields: ['code'],                 // Fields phải unique
  requiredFields: ['name', 'code'],       // Fields bắt buộc
  statusField: 'status',                  // Status field (optional)
  validStatuses: ['ACTIVE', 'INACTIVE']   // Valid status values
}
```

### Các Methods

- **getAll(options)** - Lấy tất cả với pagination
- **getById(id)** - Lấy 1 record bằng ID
- **getByParent(parentId, page, limit, filters)** - Lấy danh sách theo parent
- **create(data)** - Tạo record mới
- **update(id, data)** - Cập nhật record
- **delete(id)** - Xóa soft delete record

---

## 4. Hướng Dẫn Tạo Model Mới

### Bước 1: Tạo Model file

**`src/models/organizations/department.model.js`**

```javascript
import BaseRelationModel from '../base/BaseRelationModel.js'

class DepartmentModel extends BaseRelationModel {
  constructor(db) {
    super(db, 'departments', {
      parentTable: 'subsidiaries',
      foreignKey: 'subsidiary_id',
      parentFields: ['id', 'name', 'code']
    })
  }

  // ✓ Có thể thêm custom methods nếu cần
  async findByCode(code, fields = '*') {
    return await this.findOne({ code }, fields)
  }
}

export default DepartmentModel
```

### Bước 2: Tạo Service file

**`src/services/organizations/department.service.js`**

```javascript
import BaseRelationService from '../base/BaseRelationService.js'

class DepartmentService extends BaseRelationService {
  constructor(departmentModel, subsidiaryModel) {
    super(departmentModel, subsidiaryModel, {
      childName: 'department',
      parentName: 'subsidiary',
      foreignKey: 'subsidiary_id',
      uniqueFields: ['code'],
      requiredFields: ['name', 'code'],
      statusField: 'is_active',
      validStatuses: [0, 1]
    })
  }

  // ✓ Thêm custom business logic nếu cần
}

export default DepartmentService
```

### Bước 3: Tạo Controller file

**`src/controllers/organizations/department.controller.js`**

```javascript
import Response from '../../utils/response.js'

class DepartmentController {
  constructor(departmentService) {
    this.departmentService = departmentService
  }

  async getAll(request, reply) {
    try {
      const { page = 1, limit = 10, subsidiary_id } = request.query
      
      const result = await this.departmentService.getByParent(
        subsidiary_id,
        parseInt(page),
        parseInt(limit)
      )
      
      reply.send(Response.success(result, 'Departments fetched successfully'))
    } catch (error) {
      reply.status(error.statusCode || 500).send(
        Response.error(error.message, error.code || 'INTERNAL_ERROR')
      )
    }
  }

  async getById(request, reply) {
    try {
      const { id } = request.params
      const result = await this.departmentService.getById(id)
      
      reply.send(Response.success(result, 'Department fetched successfully'))
    } catch (error) {
      reply.status(error.statusCode || 500).send(
        Response.error(error.message, error.code || 'INTERNAL_ERROR')
      )
    }
  }

  async create(request, reply) {
    try {
      const result = await this.departmentService.create(request.body)
      
      reply.status(201).send(Response.success(result, 'Department created successfully'))
    } catch (error) {
      reply.status(error.statusCode || 500).send(
        Response.error(error.message, error.code || 'CREATE_FAILED')
      )
    }
  }

  async update(request, reply) {
    try {
      const { id } = request.params
      const result = await this.departmentService.update(id, request.body)
      
      reply.send(Response.success(result, 'Department updated successfully'))
    } catch (error) {
      reply.status(error.statusCode || 500).send(
        Response.error(error.message, error.code || 'UPDATE_FAILED')
      )
    }
  }

  async delete(request, reply) {
    try {
      const { id } = request.params
      const result = await this.departmentService.delete(id)
      
      reply.send(Response.success(result, 'Department deleted successfully'))
    } catch (error) {
      reply.status(error.statusCode || 500).send(
        Response.error(error.message, error.code || 'DELETE_FAILED')
      )
    }
  }
}

export default DepartmentController
```

### Bước 4: Tạo Relation Config file (optional)

**`src/configs/modelConfigs/department.relation.js`**

```javascript
export default (relationConfig) => {
  relationConfig.define('department', {
    parent: {
      table: 'subsidiary',
      foreignKey: 'subsidiary_id',
      fields: ['id', 'name', 'code']
    }
  })
}
```

### Bước 5: Tạo Routes file

**`src/routes/organizations/departments.route.js`**

```javascript
export default async function departmentRoutes(fastify, options) {
  const { departmentService } = fastify

  if (!departmentService) {
    throw new Error('departmentService is not available')
  }

  const departmentController = new (await 
    import('../../controllers/organizations/department.controller.js').then(m => m.default)
  )(departmentService)

  // GET all departments
  fastify.get('/', departmentController.getAll.bind(departmentController))

  // GET single department
  fastify.get('/:id', departmentController.getById.bind(departmentController))

  // POST create
  fastify.post('/', departmentController.create.bind(departmentController))

  // PUT update
  fastify.put('/:id', departmentController.update.bind(departmentController))

  // DELETE 
  fastify.delete('/:id', departmentController.delete.bind(departmentController))
}
```

### Bước 6: Register Models & Services

Ở file khởi tạo ứng dụng:

```javascript
// Import models
import DepartmentModel from './src/models/organizations/department.model.js'
import SubsidiaryModel from './src/models/organizations/subsidiary.model.js'

// Import services
import DepartmentService from './src/services/organizations/department.service.js'

// Khởi tạo
const departmentModel = new DepartmentModel(db)
const subsidiaryModel = new SubsidiaryModel(db)

const departmentService = new DepartmentService(departmentModel, subsidiaryModel)

// Gắn vào fastify
fastify.decorate('departmentService', departmentService)
```

---

## 5. Advanced Patterns

### Pattern 1: Nested Relations (Multi-level)

Nếu bạn cần lấy Department kèm Subsidiary kèm Corporation:

```javascript
class DepartmentModel extends BaseRelationModel {
  constructor(db) {
    super(db, 'departments', {
      parentTable: 'subsidiaries',
      foreignKey: 'subsidiary_id',
      parentFields: ['id', 'name']
    })
  }

  // Method custom để lấy nested
  async findByIdWithAncestors(id) {
    const query = QueryBuilder.buildGetChildWithMultipleParents(
      'departments',
      [
        {
          table: 'subsidiaries',
          foreignKey: 'subsidiary_id',
          alias: 'sub',
          fields: ['id', 'name', 'code'],
          prefix: 'sub_'
        },
        {
          table: 'corporations',
          foreignKey: 'corporation_id',
          alias: 'corp',
          fields: ['id', 'name', 'code'],
          prefix: 'corp_'
        }
      ],
      'c',
      'c.id = ?'
    )
    
    const [rows] = await this.db.query(query, [id])
    // Format kết quả với multiple parents
    return rows[0]
  }
}
```

### Pattern 2: Custom Filters

```javascript
// Trong service
async getActiveByParent(parentId, page, limit) {
  return await this.childModel.findByParent(
    parentId,
    page,
    limit,
    { is_active: 1 }  // Custom filter
  )
}

async searchByCode(parentId, codePattern, page = 1, limit = 10) {
  // Build custom WHERE clause
  const query = QueryBuilder.buildGetChildWithParent(
    'subsidiaries',
    'corporations',
    'corporation_id',
    ['*'],
    ['id', 'name'],
    'c.corporation_id = ? AND c.code LIKE ?',
    { limit, offset: (page - 1) * limit }
  )
  
  const [rows] = await this.db.query(query, [parentId, `${codePattern}%`])
  return rows
}
```

---

## 6. Tóm Tắt

| Yêu Cầu | Class/Method |
|---------|-----------|
| Lấy 1 record con với cha | `findByIdWithParent()` |
| Lấy danh sách con với cha | `findAllWithParent()` |
| Lấy con theo parent ID | `findByParent()` |
| Lấy con nhanh (không join cha) | `findChildrenByParent()` |
| Đếm con theo parent | `countByParent()` |
| Kiểm tra parent có con | `parentHasChildren()` |
| Lấy parent với số con | `getParentWithChildrenCount()` |
| Tạo custom query | `QueryBuilder.buildGetChildWithParent()` |
| Tạo query nested | `QueryBuilder.buildGetChildWithMultipleParents()` |

---

## 7. Best Practices

✅ **DO:**
- Sử dụng `BaseRelationModel` như base class
- Thêm custom methods cho specific queries
- Validate data trong Service tầng
- Sử dụng options params để customize queries

❌ **DON'T:**
- Bypass BaseRelationModel để viết raw SQL
- Mix business logic vào Model
- Quên validate parentId tồn tại
- Không handle softDelete nếu schema có deleted_at

---

**Happy coding! 🚀**
