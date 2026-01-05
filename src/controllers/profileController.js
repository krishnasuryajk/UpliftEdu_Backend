const db = require('../config/database');
const path = require('path');
const fs = require('fs');

class ProfileController {
  
  static async uploadProfileImage(req, res, next) {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No file uploaded'
        });
      }

      const userId = req.user.userId;
      const role = req.user.role;
      const profileId = req.user.profileId;
      
      const filename = req.file.filename;
      const filePath = `/uploads/profiles/${filename}`;

      let table, idColumn;
      switch (role) {
        case 'student':
          table = 'students';
          idColumn = 'student_id';
          break;
        case 'mentor':
          table = 'mentors';
          idColumn = 'mentor_id';
          break;
        case 'sales':
          table = 'sales_team';
          idColumn = 'sales_id';
          break;
        default:
          return res.status(400).json({
            success: false,
            message: 'Profile image not supported for this role'
          });
      }

      const oldImageResult = await db.query(
        `SELECT profile_image FROM ${table} WHERE ${idColumn} = $1`,
        [profileId]
      );

      await db.query(
        `UPDATE ${table} SET profile_image = $1, updated_at = CURRENT_TIMESTAMP WHERE ${idColumn} = $2`,
        [filePath, profileId]
      );

      if (oldImageResult.rows[0]?.profile_image) {
        const oldPath = path.join(__dirname, '../../', oldImageResult.rows[0].profile_image);
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }

      res.json({
        success: true,
        message: 'Profile image uploaded successfully',
        data: {
          profile_image: filePath
        }
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateProfile(req, res, next) {
    try {
      const userId = req.user.userId;
      const role = req.user.role;
      const profileId = req.user.profileId;
      
      const { full_name, phone, date_of_birth, address, specialization, bio } = req.body;

      let query, params, table, idColumn;

      switch (role) {
        case 'student':
          table = 'students';
          idColumn = 'student_id';
          query = `UPDATE ${table} 
                   SET full_name = COALESCE($1, full_name),
                       phone = COALESCE($2, phone),
                       date_of_birth = COALESCE($3, date_of_birth),
                       address = COALESCE($4, address),
                       updated_at = CURRENT_TIMESTAMP
                   WHERE ${idColumn} = $5
                   RETURNING *`;
          params = [full_name, phone, date_of_birth, address, profileId];
          break;

        case 'mentor':
          table = 'mentors';
          idColumn = 'mentor_id';
          query = `UPDATE ${table} 
                   SET full_name = COALESCE($1, full_name),
                       phone = COALESCE($2, phone),
                       specialization = COALESCE($3, specialization),
                       bio = COALESCE($4, bio),
                       updated_at = CURRENT_TIMESTAMP
                   WHERE ${idColumn} = $5
                   RETURNING *`;
          params = [full_name, phone, specialization, bio, profileId];
          break;

        case 'sales':
          table = 'sales_team';
          idColumn = 'sales_id';
          query = `UPDATE ${table} 
                   SET full_name = COALESCE($1, full_name),
                       phone = COALESCE($2, phone),
                       updated_at = CURRENT_TIMESTAMP
                   WHERE ${idColumn} = $3
                   RETURNING *`;
          params = [full_name, phone, profileId];
          break;

        default:
          return res.status(400).json({
            success: false,
            message: 'Profile update not supported for this role'
          });
      }

      const result = await db.query(query, params);

      res.json({
        success: true,
        message: 'Profile updated successfully',
        data: result.rows[0]
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = ProfileController;