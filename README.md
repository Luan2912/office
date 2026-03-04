# 📌 Models Quan Hệ 1-n Reusable - Hướng Dẫn

## 👋 Bạn Cần Biết Gì?

### 🚀 Nếu bạn muốn **bắt đầu ngay**
👉 Đọc: **[QUICKSTART.md](./QUICKSTART.md)** (5 phút)
- Tạo model mới trong 3 bước
- Không cần hiểu deep, chỉ copy & chỉnh sửa

### 🏗️ Nếu bạn muốn **hiểu kiến trúc**
👉 Đọc: **[ARCHITECTURE-1N-RELATIONS.md](./ARCHITECTURE-1N-RELATIONS.md)** (20 phút)
- Giải thích chi tiết từng class
- Giải thích từng method
- Advanced patterns & best practices

### 🔧 Nếu bạn muốn **tạo custom queries**
👉 Đọc: **[QUERYBUILDER_GUIDE.md](./QUERYBUILDER_GUIDE.md)** (15 phút)
- Chi tiết từng static method
- Real-world examples
- Performance tips

### 📋 Nếu bạn muốn **copy-paste templates**
👉 Sử dụng:
- **[TEMPLATE_MODEL_1N.js](./TEMPLATE_MODEL_1N.js)** - Model base
- **[TEMPLATE_SERVICE_1N.js](./TEMPLATE_SERVICE_1N.js)** - Service base
- **[TEMPLATE_CONTROLLER_1N.js](./TEMPLATE_CONTROLLER_1N.js)** - Controller base

### 📊 Nếu bạn muốn **xem tóm tắt cải tiến**
👉 Đọc: **[IMPROVEMENTS_SUMMARY.md](./IMPROVEMENTS_SUMMARY.md)** (10 phút)

---

## 🎯 Tóm Tắt Nhanh

### Các File Cải Tiến

1. **`src/helpers/QueryBuilder.js`** ✨
   - CRUD methods (instance): SELECT, INSERT, UPDATE, DELETE, COUNT
   - Relationship methods (static): buildGetChildWithParent, buildGetParentWithChildrenCount, buildGetChildrenByParent, buildGetChildWithMultipleParents, formatChildWithParent, formatChildrenWithParent
   - NOTE: RelationQueryBuilder.js (legacy) has been merged into QueryBuilder - no longer needed
   - Thêm 4 static methods mới
   - Support 7+ options để customize
   - Hỗ trợ nested relations (3+ levels)

2. **`src/models/base/BaseRelationModel.js`** ✨
   - Thêm 7 methods mới
   - Support softDelete, custom alias, custom prefix
   - Performance optimized

### Các File Tài Liệu Mới (5 Files)

1. **QUICKSTART.md** - Bắt đầu trong 3 bước
2. **ARCHITECTURE-1N-RELATIONS.md** - Architecture chi tiết
3. **QUERYBUILDER_GUIDE.md** - Advanced queries
4. **IMPROVEMENTS_SUMMARY.md** - Tóm tắt cải tiến
5. **README.md** (file này) - Navigation guide

### Các File Template (3 Files)

1. **TEMPLATE_MODEL_1N.js** - Model ready-to-use
2. **TEMPLATE_SERVICE_1N.js** - Service with examples
3. **TEMPLATE_CONTROLLER_1N.js** - Controller with CRUD

---

## 🚀 Quick Demo

### Tạo Model Mới - Chỉ 3 Bước

**Step 1: Model**
```javascript
class DepartmentModel extends BaseRelationModel {
  constructor(db) {
    super(db, 'departments', {
      parentTable: 'subsidiaries',
      foreignKey: 'subsidiary_id',
      parentFields: ['id', 'name']
    })
  }
}
```

**Step 2: Service**
```javascript
class DepartmentService extends BaseRelationService {
  constructor(departmentModel, subsidiaryModel) {
    super(departmentModel, subsidiaryModel, {
      childName: 'department',
      parentName: 'subsidiary',
      foreignKey: 'subsidiary_id',
      uniqueFields: ['code'],
      requiredFields: ['name', 'code']
    })
  }
}
```

**Step 3: Use**
```javascript
// CRUD đã có sẵn, không cần viết thêm
const dept = await departmentService.getById(1)
// Returns: { id: 1, name: '...', parent: { id: 1, name: '...' } }

const list = await departmentService.getByParent(1, 1, 10)
// Returns: { data: [...], pagination: {...} }

const result = await departmentService.create(data)
// Auto-validate, auto-check parent, auto-check unique fields

await departmentService.delete(1)
// Soft delete tự động
```

**Done!** ✅ Không cần viết 1 dòng SQL.

---

## 💪 Sức Mạnh

| Feature | Benefit |
|---------|---------|
| **Reusable** | 1 model class xử lý bất kỳ 1-n relationship |
| **Flexible** | Support 10+ options để customize |
| **Performance** | 3 methods tối ưu từng trường hợp |
| **Auto** | Validation, SoftDelete, Timestamps tự động |
| **Hackable** | Query builder public, dễ customize |
| **Documented** | 5 files documentation + 3 templates |

---

## 📚 Tài Liệu Chi Tiết

### BaseRelationModel - 7 Methods

| Method | Use Case |
|--------|----------|
| `findByIdWithParent()` | Lấy 1 record + parent info |
| `findAllWithParent()` | Lấy danh sách + parent info + phân trang |
| `findByParent()` | Lấy danh sách theo parent ID |
| `findChildrenByParent()` | Lấy danh sách - optimize (no parent join) |
| `countByParent()` | Đếm records theo parent |
| `parentHasChildren()` | Kiểm tra parent có children |
| `getParentWithChildrenCount()` | Lấy parent + số children |

### QueryBuilder - Both CRUD and Relationship Methods

| Method | Use Case |
|--------|----------|
| `buildGetChildWithParent()` | JOIN child + parent |
| `buildGetParentWithChildrenCount()` | GROUP BY + COUNT |
| `buildGetChildrenByParent()` | Children only (no join) |
| `buildGetChildWithMultipleParents()` | Multi-level joins |
| `formatChildWithParent()` | Format 1 result |
| `formatChildrenWithParent()` | Format array |
| _(none)_ | _(all static)_ |

### BaseRelationService - Standard CRUD

```javascript
getAll()           // Get all with paginate
getById()          // Get single by ID
getByParent()      // Get by parent ID
create()           // Create new
update()           // Update
delete()           // Soft delete
```

---

## 🎓 Learning Path

```
┌─────────────────────────────────────────────┐
│ 1. QUICKSTART.md (5 min)                    │
│    └─> Bắt đầu tạo model đơn giản          │
└─────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────┐
│ 2. ARCHITECTURE-1N-RELATIONS.md (20 min)   │
│    └─> Hiểu toàn bộ kiến trúc              │
└─────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────┐
| 3. QUERYBUILDER_GUIDE.md (15 min)  |
│    └─> Tạo custom queries phức tạp         │
└─────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────┐
│ 4. Look at examples                         │
│    └─> subsidiary.model.js                 │
│    └─> corporation.service.js              │
└─────────────────────────────────────────────┘
```

---

## ❓ Common Questions

**Q: Toàn bộ CRUD có sẵn chưa?**
A: Có! BaseRelationService có getAll, getById, getByParent, create, update, delete.

**Q: Cần viết SQL không?**
A: Không! QueryBuilder relationship methods tạo tất cả SQL. Bạn chỉ cần configure tên bảng.

**Q: Có thể custom được không?**
A: Có! Mở 10+ options, hoặc viết custom methods trong Model/Service.

**Q: Softdelete automantic không?**
A: Có! Tuỳ tuỳn option `softDelete: true`, tự động filter deleted_at.

**Q: Performance tốt không?**
A: Rất tốt! 3 methods optimize: findByIdWithParent, findChildrenByParent, getParentWithChildrenCount.

---

## 📞 Support

Nếu có question:
1. Đọc QUICKSTART.md (5 phút)
2. Đọc ARCHITECTURE-1N-RELATIONS.md (section phù hợp)
3. Tìm example trong QUERYBUILDER_GUIDE.md
4. Copy template & sử dụng

---

## ✨ Next Steps

1. **Read QUICKSTART.md** (5 minutes)
2. **Copy templates** khi tạo model mới
3. **Refer documentation** nếu cần custom logic

**Start building! 🚀**

---

## 📁 File Structure

```
d:\office\
├── src/
│   ├── helpers/
│   │   └── QueryBuilder.js                 (✨ Merged with CRUD + Relationship)
│   ├── models/
│   │   └── base/
│   │       └── BaseRelationModel.js        ✨ Improved
│   └── ...
│
├── QUICKSTART.md                           ✨ NEW
├── ARCHITECTURE-1N-RELATIONS.md            ✨ NEW
├── QUERYBUILDER_GUIDE.md              ✨ Relationship query building
├── IMPROVEMENTS_SUMMARY.md                 ✨ NEW
├── README.md (this file)                   ✨ NEW
│
├── TEMPLATE_MODEL_1N.js                    ✨ NEW
├── TEMPLATE_SERVICE_1N.js                  ✨ NEW
└── TEMPLATE_CONTROLLER_1N.js               ✨ NEW
```

---

**Version:** 1.0 (Feb 26, 2026)  
**Status:** ✅ Production Ready

Happy coding! 🎉
