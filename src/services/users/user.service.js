import bcrypt from 'bcryptjs'

class UserService {
  constructor(userModel) {
    this.userModel = userModel

    // Định nghĩa fields
    this.fields = {
      public: 'id, fullname, email, phone, address, is_active, created_at',
      detail: 'id, fullname, email, phone, address, is_active, created_at, updated_at',
      minimal: 'id, email',
      auth: 'id, email, password, is_active'
    }
  }

  // ========== GET USERS ==========

  async getAllUsers(options = {}) {
    const { page = 1, limit = 10, search, isActive } = options

    // Search
    if (search) {
      return await this.userModel.search(
        search,
        ['email', 'fullname', 'phone', 'address'],
        this.fields.public
      )
    }

    // Pagination sử dụng BaseModel.paginate()
    const where = isActive !== undefined ? 'is_active = ?' : ''
    const params = isActive !== undefined ? [isActive] : []

    const result = await this.userModel.paginate(
      page,
      limit,
      this.fields.public,
      where,
      params,
      'id DESC'
    )

    return result
  }

  async getUserById(id) {
    const user = await this.userModel.findById(id, this.fields.detail)

    if (!user) {
      this.throwError(404, 'USER_NOT_FOUND', 'User not found')
    }

    return user
  }

  // ========== CREATE USER ==========

  async createUser(data) {
    const { fullname, email, password, phone, address } = data;

    // 1. Validation
    this.validateUserData({ email, password, phone })

    // 2. Check duplicate email
    const existingEmail = await this.userModel.findByemail(email)
    if (existingEmail) {
      this.throwError(409, 'email_EXISTS', 'email already exists')
    }

    // 3. Check duplicate phone
    if (phone) {
      const existingPhone = await this.userModel.findByPhone(phone)
      if (existingPhone) {
        this.throwError(409, 'PHONE_EXISTS', 'Phone number already exists')
      }
    }

    // 4. Hash password
    const hashedPassword = await bcrypt.hash(password, 10)

    // 5. Insert to database
    const userId = await this.userModel.insert({
      fullname: fullname || "Anonymous User",
      email,
      password: hashedPassword,
      phone: phone || null,
      address: address || null,
      is_active: 1,
      created_at: new Date()

    })

    // 6. Return created user
    return await this.userModel.findById(userId, this.fields.detail)
  }

  // ========== UPDATE USER ==========

  async updateUser(id, data) {
    // 1. Check user exists
    const user = await this.userModel.findById(id)
    if (!user) {
      this.throwError(404, 'USER_NOT_FOUND', 'User not found')
    }

    // 2. Validate update data
    this.validateUpdateData(data)

    // 3. Check duplicate email (if changed)
    if (data.email && data.email !== user.email) {
      const existingemail = await this.userModel.findByemail(data.email)
      if (existingemail) {
        this.throwError(409, 'email_EXISTS', 'email already exists')
      }
    }

    // 4. Check duplicate phone (if changed)
    if (data.phone && data.phone !== user.phone) {
      const existingPhone = await this.userModel.findByPhone(data.phone)
      if (existingPhone) {
        this.throwError(409, 'PHONE_EXISTS', 'Phone number already exists')
      }
    }

    // 5. Prepare update data
    const updateData = {
      ...data,
      updated_at: new Date()
    }

    // 6. Update database
    const affectedRows = await this.userModel.updateById(id, updateData)

    if (affectedRows === 0) {
      this.throwError(400, 'UPDATE_FAILED', 'Update failed')
    }

    // 7. Return updated user
    return await this.userModel.findById(id, this.fields.detail)
  }

  // ========== DELETE USER ==========

  async deleteUser(id) {
    // 1. Check user exists
    const user = await this.userModel.findById(id)
    if (!user) {
      this.throwError(404, 'USER_NOT_FOUND', 'User not found')
    }
    if(!user.is_active) {
      this.throwError(400, 'USER_ALREADY_INACTIVE', 'User is already inactive')
    } 

    // 2. Soft delete (chỉ đánh dấu inactive)
    const affectedRows = await this.userModel.softDeleteById(id)

    return affectedRows > 0
  }

  async deleteUserHard(id) {
    // 1. Check user exists
    const user = await this.userModel.findById(id)
    if (!user) {
      this.throwError(404, 'USER_NOT_FOUND', 'User not found')
    }

    // 2. Hard delete - xóa hoàn toàn khỏi database
    const affectedRows = await this.userModel.deleteById(id)

    if (affectedRows === 0) {
      this.throwError(500, 'DELETE_FAILED', 'Failed to delete user')
    }

    return true
  }

  // ========== CHANGE PASSWORD ==========

  async changePassword(id, oldPassword, newPassword) {
    // 1. Get user with password
    const user = await this.userModel.findById(id, this.fields.auth)

    if (!user) {
      this.throwError(404, 'USER_NOT_FOUND', 'User not found')
    }

    // 2. Verify old password
    const isValidPassword = await bcrypt.compare(oldPassword, user.password)
    if (!isValidPassword) {
      this.throwError(401, 'INVALID_PASSWORD', 'Old password is incorrect')
    }

    // 3. Validate new password
    if (!newPassword || newPassword.length < 6) {
      this.throwError(400, 'INVALID_PASSWORD', 'New password must be at least 6 characters')
    }

    // 4. Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10)

    // 5. Update password
    await this.userModel.updateById(id, {
      password: hashedPassword,
      updated_at: new Date()
    })

    return true
  }

  // ========== COUNT ==========

  async countUsers(isActive) {
    const where = isActive !== undefined ? 'is_active = ?' : ''
    const params = isActive !== undefined ? [isActive] : []

    return await this.userModel.count(where, params)
  }

  // ========== VALIDATION HELPERS ==========

  validateUserData(data) {
    const { email, password, phone } = data
    const errors = {}

    // email validation
    if (!email || email.trim() === '') {
      errors.email = 'Email is required'
    } else if (email.length < 5) {
      errors.email = 'Email must be at least 5 characters'
    } else if (email.length > 100) {
      errors.email = 'Email must not exceed 100 characters'
    } else if (
      !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email)
    ) {
      errors.email = 'Email format is invalid'
    }


    // Password validation
    if (!password || password.trim() === '') {
      errors.password = 'Password is required'
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters'
    } else if (password.length > 100) {
      errors.password = 'Password must not exceed 100 characters'
    }

    // Phone validation
    if (phone && !/^0[0-9]{9,10}$/.test(phone)) {
      errors.phone = 'Phone must be 10-11 digits and start with 0'
    }

    if (Object.keys(errors).length > 0) {
      this.throwError(400, 'VALIDATION_ERROR', 'Validation failed', errors)
    }
  }

 validateUpdateData(data) {
  const { email, phone } = data
  const errors = {}

  // Email validation (nếu có truyền)
  if (email !== undefined) {
    if (email.trim() === '') {
      errors.email = 'Email cannot be empty'
    } else if (email.length < 5) {
      errors.email = 'Email must be at least 5 characters'
    } else if (email.length > 100) {
      errors.email = 'Email must not exceed 100 characters'
    } else if (
      !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email)
    ) {
      errors.email = 'Email format is invalid'
    }
  }

  // Phone validation (nếu có truyền)
  if (phone !== undefined && phone !== null && phone !== '') {
    if (!/^0[0-9]{9,10}$/.test(phone)) {
      errors.phone = 'Phone must be 10-11 digits and start with 0'
    }
  }

  if (Object.keys(errors).length > 0) {
    this.throwError(400, 'VALIDATION_ERROR', 'Validation failed', errors)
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

// ========== AVATAR ==========

//   async updateUserAvatar(id, avatarPath) {
//     // Check user exists
//     const user = await this.userModel.findById(id)
//     if (!user) {
//       this.throwError(404, 'USER_NOT_FOUND', 'User not found')
//     }

//     // Delete old avatar if exists
//     if (user.avatar) {
//       const uploadService = (await import('./upload.service.js')).default
//       uploadService.deleteFile(user.avatar)
//     }

//     // Update avatar path in database
//     const success = await this.userModel.updateAvatar(id, avatarPath)
//     if (!success) {
//       this.throwError(500, 'UPDATE_FAILED', 'Failed to update avatar')
//     }

//     return true
//   }

//   


//   }


export default UserService;