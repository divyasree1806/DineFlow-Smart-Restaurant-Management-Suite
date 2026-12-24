import crypto from "node:crypto";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

export const USER_ROLES = ["customer", "admin", "waiter", "kitchen", "delivery"];
export const ADDRESS_TYPES = ["Home", "Work", "Other"];

const addressSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, "Full name is required for the address"],
      trim: true,
      minlength: [2, "Full name must be at least 2 characters"],
      maxlength: [80, "Full name cannot exceed 80 characters"],
    },
    mobile: {
      type: String,
      required: [true, "Mobile number is required for delivery"],
      trim: true,
      match: [/^[6-9]\d{9}$/, "Please enter a valid 10-digit Indian mobile number"],
    },
    houseNo: {
      type: String,
      required: [true, "House / Flat number is required"],
      trim: true,
      maxlength: [80, "House / Flat number cannot exceed 80 characters"],
    },
    street: {
      type: String,
      required: [true, "Street / Area is required"],
      trim: true,
      maxlength: [160, "Street / Area cannot exceed 160 characters"],
    },
    city: {
      type: String,
      required: [true, "Village / City is required"],
      trim: true,
      maxlength: [80, "Village / City cannot exceed 80 characters"],
    },
    district: {
      type: String,
      required: [true, "District is required"],
      trim: true,
      maxlength: [80, "District cannot exceed 80 characters"],
    },
    state: {
      type: String,
      required: [true, "State is required"],
      trim: true,
      maxlength: [80, "State cannot exceed 80 characters"],
    },
    pinCode: {
      type: String,
      required: [true, "PIN code is required"],
      trim: true,
      match: [/^\d{6}$/, "Please enter a valid 6-digit PIN code"],
    },
    addressType: {
      type: String,
      enum: {
        values: ADDRESS_TYPES,
        message: "Address type must be Home, Work, or Other",
      },
      default: "Home",
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Full name is required"],
      trim: true,
      minlength: [2, "Full name must be at least 2 characters"],
      maxlength: [80, "Full name cannot exceed 80 characters"],
    },
    email: {
      type: String,
      required: [true, "Email address is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
        "Please enter a valid email address",
      ],
    },
    mobile: {
      type: String,
      required: [true, "Mobile number is required"],
      unique: true,
      trim: true,
      match: [/^[6-9]\d{9}$/, "Please enter a valid 10-digit Indian mobile number"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: USER_ROLES,
        message: "Invalid user role: {VALUE}",
      },
      default: "customer",
      index: true,
    },
    avatar: {
      type: String,
      default: "",
      trim: true,
    },
    addresses: {
      type: [addressSchema],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    passwordChangedAt: {
      type: Date,
      default: null,
    },
    resetPasswordToken: {
      type: String,
      select: false,
      default: null,
    },
    resetPasswordExpires: {
      type: Date,
      select: false,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Hash password using bcryptjs whenever modified
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  if (!this.isNew) {
    this.passwordChangedAt = new Date(Date.now() - 1000);
  }
  return next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.changedPasswordAfter = function (jwtIssuedAtSeconds) {
  if (!this.passwordChangedAt) return false;
  const changedTimestamp = Math.floor(this.passwordChangedAt.getTime() / 1000);
  return changedTimestamp > jwtIssuedAtSeconds;
};

userSchema.methods.createPasswordResetToken = function () {
  const rawToken = crypto.randomBytes(32).toString("hex");
  this.resetPasswordToken = crypto
    .createHash("sha256")
    .update(rawToken)
    .digest("hex");
  this.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
  return rawToken;
};

userSchema.methods.toSafeJSON = function () {
  return {
    id: this._id,
    _id: this._id,
    name: this.name,
    email: this.email,
    mobile: this.mobile,
    role: this.role,
    avatar: this.avatar || "",
    addresses: this.addresses || [],
    isActive: this.isActive,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

const User = mongoose.model("User", userSchema);

export default User;
