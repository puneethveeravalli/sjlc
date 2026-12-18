const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    phone: { type: String },
    password: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ['VISITOR', 'MEMBER', 'CHURCH_STAFF', 'PRESCHOOL_STAFF', 'SUPER_ADMIN'],
      default: 'MEMBER',
      required: true,
    },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null },
    permissions: [{ type: String }],
    assignedModules: [{ type: String }],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, toJSON: { transform: (_doc, ret) => { delete ret.password; return ret; } } }
);

// Fixed for Mongoose v9: async hooks do not use next()
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);