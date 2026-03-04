# Quick Start: Tạo Model 1-n Mới Trong 3 Bước

## 🚀 Tạo Model `documents` (subsidiary -> documents)

### Step 1: Tạo Model File

**File: `src/models/documents/document.model.js`**

```javascript
import BaseRelationModel from '../base/BaseRelationModel.js'

class DocumentModel extends BaseRelationModel {
  constructor(db) {
    super(db, 'documents', {
      parentTable: 'subsidiaries',
      foreignKey: 'subsidiary_id',
      parentFields: ['id', 'name', 'code']
    })
  }

  async findByCode(code) {
    return await this.findOne({ code })
  }

  async findByStatus(status, fields = '*') {
    return await this.findMany({ status }, fields)
  }
}

export default DocumentModel
```

### Step 2: Tạo Service File

**File: `src/services/documents/document.service.js`**

```javascript
import BaseRelationService from '../base/BaseRelationService.js'

class DocumentService extends BaseRelationService {
  constructor(documentModel, subsidiaryModel) {
    super(documentModel, subsidiaryModel, {
      childName: 'document',
      parentName: 'subsidiary',
      foreignKey: 'subsidiary_id',
      uniqueFields: ['document_code'],
      requiredFields: ['title', 'document_code'],
      statusField: 'status',
      validStatuses: ['DRAFT', 'PENDING', 'APPROVED', 'ARCHIVED']
    })
  }

  // Optional: Add custom business logic
  async getApprovedByParent(subsidiaryId, page = 1, limit = 10) {
    return await this.childModel.findByParent(
      subsidiaryId,
      page,
      limit,
      { status: 'APPROVED' }
    )
  }
}

export default DocumentService
```

### Step 3: Tạo Controller File

**File: `src/controllers/documents/document.controller.js`**

```javascript
import Response from '../../utils/response.js'

class DocumentController {
  constructor(documentService) {
    this.documentService = documentService
  }

  async getAll(request, reply) {
    try {
      const { page = 1, limit = 10, ...filters } = request.query
      const result = await this.documentService.getAll({
        page: parseInt(page),
        limit: parseInt(limit),
        ...filters
      })
      reply.send(Response.success(result, 'Documents fetched successfully'))
    } catch (error) {
      reply.status(error.statusCode || 500).send(
        Response.error(error.message, error.code || 'INTERNAL_ERROR')
      )
    }
  }

  async getById(request, reply) {
    try {
      const { id } = request.params
      const result = await this.documentService.getById(id)
      reply.send(Response.success(result, 'Document fetched successfully'))
    } catch (error) {
      reply.status(error.statusCode || 500).send(
        Response.error(error.message, error.code || 'INTERNAL_ERROR')
      )
    }
  }

  async getByParent(request, reply) {
    try {
      const { subsidiaryId } = request.params
      const { page = 1, limit = 10 } = request.query
      
      const result = await this.documentService.getByParent(
        parseInt(subsidiaryId),
        parseInt(page),
        parseInt(limit)
      )
      reply.send(Response.success(result, 'Documents fetched successfully'))
    } catch (error) {
      reply.status(error.statusCode || 500).send(
        Response.error(error.message, error.code || 'INTERNAL_ERROR')
      )
    }
  }

  async create(request, reply) {
    try {
      const result = await this.documentService.create(request.body)
      reply.status(201).send(Response.success(result, 'Document created successfully'))
    } catch (error) {
      reply.status(error.statusCode || 500).send(
        Response.error(error.message, error.code || 'CREATE_FAILED')
      )
    }
  }

  async update(request, reply) {
    try {
      const { id } = request.params
      const result = await this.documentService.update(id, request.body)
      reply.send(Response.success(result, 'Document updated successfully'))
    } catch (error) {
      reply.status(error.statusCode || 500).send(
        Response.error(error.message, error.code || 'UPDATE_FAILED')
      )
    }
  }

  async delete(request, reply) {
    try {
      const { id } = request.params
      await this.documentService.delete(id)
      reply.send(Response.success(null, 'Document deleted successfully'))
    } catch (error) {
      reply.status(error.statusCode || 500).send(
        Response.error(error.message, error.code || 'DELETE_FAILED')
      )
    }
  }
}

export default DocumentController
```

### Step 4 (Optional): Tạo Routes

**File: `src/routes/documents/documents.route.js`**

```javascript
export default async function documentRoutes(fastify, options) {
  const { documentService } = fastify
  
  const DocumentController = (await 
    import('../../controllers/documents/document.controller.js')
  ).default

  const controller = new DocumentController(documentService)

  // List & Create
  fastify.get('/', controller.getAll.bind(controller))
  fastify.post('/', controller.create.bind(controller))

  // By Subsidiary
  fastify.get('/subsidiary/:subsidiaryId', controller.getByParent.bind(controller))

  // Single
  fastify.get('/:id', controller.getById.bind(controller))
  fastify.put('/:id', controller.update.bind(controller))
  fastify.delete('/:id', controller.delete.bind(controller))
}
```

### Step 5: Register Models & Services

**In your app initialization file:**

```javascript
import DocumentModel from './src/models/documents/document.model.js'
import SubsidiaryModel from './src/models/organizations/subsidiary.model.js'
import DocumentService from './src/services/documents/document.service.js'
import DocumentController from './src/controllers/documents/document.controller.js'

// ... in your setup function

// Initialize models
const documentModel = new DocumentModel(db)
const subsidiaryModel = new SubsidiaryModel(db)

// Initialize service
const documentService = new DocumentService(documentModel, subsidiaryModel)

// Decorate fastify
fastify.decorate('documentService', documentService)

// Register routes
fastify.register(documentRoutes, { prefix: '/api/documents' })
```

---

## 📝 API Endpoints (Auto Generated)

```bash
# Get all documents
GET /api/documents?page=1&limit=10

# Get document by ID
GET /api/documents/:id

# Get documents by subsidiary
GET /api/documents/subsidiary/:subsidiaryId?page=1&limit=10

# Create document
POST /api/documents
Body: { title, document_code, subsidiary_id, status, ... }

# Update document
PUT /api/documents/:id
Body: { title, status, ... }

# Delete document
DELETE /api/documents/:id
```

---

## ✨ Features Automatic

Các features này **tự động có**, không cần viết thêm code:

✅ Pagination  
✅ Parent info auto-included  
✅ Validation (required fields, unique fields)  
✅ Status validation  
✅ SoftDelete (deleted_at)  
✅ Timestamps (created_at, updated_at)  
✅ Error handling  
✅ Response formatting  

---

## 🔧 Custom Queries

Nếu bạn cần query phức tạp hơn:

```javascript
// Add custom method trong Model
class DocumentModel extends BaseRelationModel {
  async findApprovedByParentAndCode(parentId, code) {
    const { query, baseParams } = QueryBuilder.buildGetChildrenByParent(
      'documents',
      'subsidiary_id',
      'id, title, status, created_at',
      'status = ? AND document_code = ?',
      { orderBy: 'created_at DESC' }
    )

    const [rows] = await this.db.query(
      query,
      [parentId, 'APPROVED', code]
    )
    
    return rows
  }
}

// Use in service
class DocumentService extends BaseRelationService {
  async getApprovedByCode(subsidiaryId, code) {
    const parent = await this.parentModel.findById(subsidiaryId)
    if (!parent) this.throwError(404, 'SUBSIDIARY_NOT_FOUND')

    return await this.childModel.findApprovedByParentAndCode(subsidiaryId, code)
  }
}
```

---

## 📚 Documentation

| Document | Purpose |
|----------|---------|
| [ARCHITECTURE-1N-RELATIONS.md](./ARCHITECTURE-1N-RELATIONS.md) | Hiểu toàn bộ architecture |
| [QUERYBUILDER_GUIDE.md](./QUERYBUILDER_GUIDE.md) | Advanced query building |
| [TEMPLATE_MODEL_1N.js](./TEMPLATE_MODEL_1N.js) | Model template |
| [TEMPLATE_SERVICE_1N.js](./TEMPLATE_SERVICE_1N.js) | Service template |
| [TEMPLATE_CONTROLLER_1N.js](./TEMPLATE_CONTROLLER_1N.js) | Controller template |

---

## 🎯 Common Patterns

### Pattern 1: Get with Parent Info

```javascript
const department = await departmentModel.findByIdWithParent(1)
// Returns: { id: 1, name: '...', parent: { id: 1, name: '...' } }
```

### Pattern 2: List with Pagination

```javascript
const result = await departmentModel.findAllWithParent(1, 10, { is_active: 1 })
// Returns: { data: [...], pagination: { page, limit, total, ... } }
```

### Pattern 3: Fast Children List (no parent)

```javascript
const children = await departmentModel.findChildrenByParent(1)
// Returns: [ { id: 1, ... }, { id: 2, ... } ]
```

### Pattern 4: Parent with Count

```javascript
const parentWithCount = await departmentModel.getParentWithChildrenCount(1)
// Returns: { id: 1, name: '...', children_count: 5 }
```

### Pattern 5: Service CRUD

```javascript
// Create
await departmentService.create({ name: '...', code: '...', subsidiary_id: 1 })

// Update
await departmentService.update(1, { name: 'New Name' })

// Get by Parent
await departmentService.getByParent(1, 1, 10)

// Delete
await departmentService.delete(1)
```

---

## ✅ Checklist

When creating a new 1-n model:

- [ ] Create Model extending `BaseRelationModel`
- [ ] Create Service extending `BaseRelationService`
- [ ] Create Controller with CRUD methods
- [ ] Create Routes file
- [ ] Register in app initialization
- [ ] Add custom methods if needed
- [ ] Test all endpoints

**That's it! 🎉**

---

## 🎓 Learn More

- **Architecture**: [ARCHITECTURE-1N-RELATIONS.md](./ARCHITECTURE-1N-RELATIONS.md)
- **Query Building**: [QUERYBUILDER_GUIDE.md](./QUERYBUILDER_GUIDE.md)
- **Real Examples**: Look at `subsidiary.model.js`, `corporation.service.js`

---

Happy coding! 🚀
