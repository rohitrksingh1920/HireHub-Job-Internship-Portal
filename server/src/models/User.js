import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    // select: false = the password is NOT returned by queries unless we ask for it with .select('+password')
    password: { type: String, required: true, minlength: 8, select: false },

    role: {
      type: String,
      enum: ["admin", "candidate", "employer"],
      required: true,
    },
    status: { type: String, enum: ["active", "suspended"], default: "active" },

    // Used only for "forgot password". Hidden from normal queries like the password.
    resetToken: { type: String, select: false },
    resetExpires: { type: Date, select: false },
  },
  { timestamps: true }, // adds createdAt and updatedAt automatically
);

// Runs before every save. If the password was changed, replace it with a bcrypt hash.
// (The length check above runs first, on the plain password.)
userSchema.pre("save", async function () {
  if (!this.isModified("password")) {
    return;
  }
  this.password = await bcrypt.hash(this.password, 12);
});

// Used at login: compares the typed password with the saved hash.
userSchema.methods.matchPassword = async function (plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

// When a user is sent as JSON, never include these private fields.
userSchema.set("toJSON", {
  transform: function (doc, user) {
    delete user.password;
    delete user.resetToken;
    delete user.resetExpires;
    delete user.__v;
    return user;
  },
});

export default mongoose.model("User", userSchema);
