import mongoose from "mongoose";
import { validationResult } from "express-validator";
import User, { ADDRESS_TYPES, USER_ROLES } from "../models/User.js";
import cloudinary, { isCloudinaryConfigured } from "../config/cloudinary.js";
import { setAuthCookie, signAuthToken } from "../utils/jwt.js";

const sendValidationErrors = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({
      success: false,
      message: errors.array()[0].msg,
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
    return true;
  }
  return false;
};

// GET /api/users/profile
export const getProfile = (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user.toSafeJSON(),
    capabilities: {
      cloudinaryConfigured: isCloudinaryConfigured(),
    },
  });
};

// PUT /api/users/profile
export const updateProfile = async (req, res, next) => {
  try {
    if (sendValidationErrors(req, res)) return;

    const user = req.user;
    if (req.body.name !== undefined) {
      user.name = String(req.body.name).trim();
    }
    if (req.body.mobile !== undefined) {
      const mobile = String(req.body.mobile).trim();
      if (mobile !== user.mobile) {
        const conflict = await User.findOne({ mobile, _id: { $ne: user._id } });
        if (conflict) {
          return res.status(409).json({
            success: false,
            message: "This mobile number is already linked to another account.",
          });
        }
        user.mobile = mobile;
      }
    }
    if (req.body.avatar !== undefined) {
      user.avatar = String(req.body.avatar).trim();
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: user.toSafeJSON(),
    });
  } catch (error) {
    return next(error);
  }
};

// PUT /api/users/change-password
export const changePassword = async (req, res, next) => {
  try {
    if (sendValidationErrors(req, res)) return;

    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select("+password");

    const matches = await user.comparePassword(String(currentPassword || ""));
    if (!matches) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect.",
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: "New password must be different from your current password.",
      });
    }

    user.password = String(newPassword);
    await user.save();

    // Refresh JWT token so the user stays signed in seamlessly
    const token = signAuthToken(user, false);
    setAuthCookie(res, token, false);

    return res.status(200).json({
      success: true,
      message: "Password changed successfully.",
      token,
      user: user.toSafeJSON(),
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/users/avatar
export const uploadAvatar = async (req, res, next) => {
  try {
    if (!isCloudinaryConfigured()) {
      return res.status(503).json({
        success: false,
        cloudinaryConfigured: false,
        message:
          "Cloudinary image storage is not configured in backend/.env. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to enable avatar uploads.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select an image file to upload.",
      });
    }

    const uploadResult = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: "dineflow/avatars",
          public_id: `user_${req.user._id}`,
          overwrite: true,
          transformation: [{ width: 320, height: 320, crop: "fill", gravity: "face" }],
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
      stream.end(req.file.buffer);
    });

    req.user.avatar = uploadResult.secure_url;
    await req.user.save();

    return res.status(200).json({
      success: true,
      message: "Profile photo updated successfully.",
      avatar: uploadResult.secure_url,
      user: req.user.toSafeJSON(),
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/users/addresses
export const getAddresses = (req, res) => {
  return res.status(200).json({
    success: true,
    addresses: req.user.addresses || [],
  });
};

// POST /api/users/addresses
export const addAddress = async (req, res, next) => {
  try {
    if (sendValidationErrors(req, res)) return;

    const user = req.user;
    const isFirst = user.addresses.length === 0;
    const shouldBeDefault = isFirst || Boolean(req.body.isDefault);

    if (shouldBeDefault) {
      user.addresses.forEach((addr) => {
        addr.isDefault = false;
      });
    }

    user.addresses.push({
      fullName: String(req.body.fullName).trim(),
      mobile: String(req.body.mobile).trim(),
      houseNo: String(req.body.houseNo).trim(),
      street: String(req.body.street).trim(),
      city: String(req.body.city).trim(),
      district: String(req.body.district).trim(),
      state: String(req.body.state).trim(),
      pinCode: String(req.body.pinCode).trim(),
      addressType: ADDRESS_TYPES.includes(req.body.addressType)
        ? req.body.addressType
        : "Home",
      isDefault: shouldBeDefault,
    });

    await user.save();

    return res.status(201).json({
      success: true,
      message: "Delivery address saved successfully.",
      addresses: user.addresses,
      user: user.toSafeJSON(),
    });
  } catch (error) {
    return next(error);
  }
};

// PUT /api/users/addresses/:addressId
export const updateAddress = async (req, res, next) => {
  try {
    if (sendValidationErrors(req, res)) return;

    const user = req.user;
    const address = user.addresses.id(req.params.addressId);
    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Address not found.",
      });
    }

    const fields = [
      "fullName",
      "mobile",
      "houseNo",
      "street",
      "city",
      "district",
      "state",
      "pinCode",
      "addressType",
    ];
    for (const field of fields) {
      if (req.body[field] !== undefined) {
        address[field] = String(req.body[field]).trim();
      }
    }

    if (req.body.isDefault === true) {
      user.addresses.forEach((addr) => {
        addr.isDefault = String(addr._id) === String(address._id);
      });
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Address updated successfully.",
      addresses: user.addresses,
      user: user.toSafeJSON(),
    });
  } catch (error) {
    return next(error);
  }
};

// DELETE /api/users/addresses/:addressId
export const deleteAddress = async (req, res, next) => {
  try {
    const user = req.user;
    const address = user.addresses.id(req.params.addressId);
    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Address not found.",
      });
    }

    const wasDefault = address.isDefault;
    address.deleteOne();

    if (wasDefault && user.addresses.length > 0) {
      user.addresses[0].isDefault = true;
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Address deleted successfully.",
      addresses: user.addresses,
      user: user.toSafeJSON(),
    });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/users/addresses/:addressId/default
export const setDefaultAddress = async (req, res, next) => {
  try {
    const user = req.user;
    const target = user.addresses.id(req.params.addressId);
    if (!target) {
      return res.status(404).json({
        success: false,
        message: "Address not found.",
      });
    }

    user.addresses.forEach((addr) => {
      addr.isDefault = String(addr._id) === String(target._id);
    });

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Default delivery address updated.",
      addresses: user.addresses,
      user: user.toSafeJSON(),
    });
  } catch (error) {
    return next(error);
  }
};

// ================= ADMIN ROLE MANAGEMENT =================

// GET /api/users/admin/all
export const listAllUsers = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.role && USER_ROLES.includes(req.query.role)) {
      filter.role = req.query.role;
    }
    const users = await User.find(filter).sort({ createdAt: -1 }).lean();
    return res.status(200).json({
      success: true,
      count: users.length,
      data: users.map((u) => ({
        id: u._id,
        name: u.name,
        email: u.email,
        mobile: u.mobile,
        role: u.role,
        isActive: u.isActive,
        createdAt: u.createdAt,
      })),
    });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/users/admin/:userId/role
export const updateUserRole = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID format.",
      });
    }

    if (!USER_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: `Role must be one of: ${USER_ROLES.join(", ")}`,
      });
    }

    if (String(userId) === String(req.user._id) && role !== "admin") {
      return res.status(400).json({
        success: false,
        message: "Administrators cannot remove their own admin role.",
      });
    }

    const updated = await User.findByIdAndUpdate(
      userId,
      { role },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Updated ${updated.name}'s role to "${role}".`,
      user: updated.toSafeJSON(),
    });
  } catch (error) {
    return next(error);
  }
};
