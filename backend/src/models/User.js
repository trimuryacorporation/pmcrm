import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

export const ROLES = ['super_admin', 'admin', 'employee', 'vendor', 'freelancer', 'candidate'];

export function normalizeAccessPermissions(value) {
  return value && typeof value.entries === 'function' ? Object.fromEntries(value.entries()) : value;
}

export function onboardingAccessPermissions() {
  const viewOnly = (...keys) => Object.fromEntries(keys.map((key) => [key, {
    view: true,
    create: false,
    edit: false,
    delete: false
  }]));
  const denied = (...keys) => Object.fromEntries(keys.map((key) => [key, {
    view: false,
    create: false,
    edit: false,
    delete: false
  }]));
  return {
    ...viewOnly('projects', 'tasks', 'allocation'),
    ...denied(
      'dashboard-full',
      'dashboard-projects',
      'dashboard-monthly-analytics',
      'dashboard-project-status',
      'dashboard-recent-activity',
      'dashboard-upcoming-deadlines',
      'dashboard-card-total-projects',
      'dashboard-card-live-projects',
      'dashboard-card-completed-projects',
      'dashboard-card-pending-projects',
      'dashboard-card-candidates',
      'dashboard-card-vendors',
      'dashboard-card-freelancers',
      'dashboard-card-employees',
      'outreach-dashboard',
      'project-applications',
      'password-setup-status',
      'employee-activity-report',
      'portal-directory',
      'clients',
      'candidates',
      'vendors',
      'freelancers',
      'employees',
      'payments',
      'sales'
    )
  };
}

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: ROLES, default: 'employee' },
    accessPermissions: {
      type: Map,
      of: new mongoose.Schema({
        view: { type: Boolean, default: false },
        create: { type: Boolean, default: false },
        edit: { type: Boolean, default: false },
        delete: { type: Boolean, default: false },
        export: { type: Boolean, default: undefined },
        approve: { type: Boolean, default: undefined }
      }, { _id: false }),
      default: undefined
    },
    linkedEmployee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
    linkedVendor: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' },
    linkedFreelancer: { type: mongoose.Schema.Types.ObjectId, ref: 'Freelancer' },
    linkedCandidate: { type: mongoose.Schema.Types.ObjectId, ref: 'Candidate' },
    passwordSetupToken: { type: String, select: false },
    passwordSetupExpires: { type: Date, select: false },
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    sessions: {
      type: [{
        sessionId: { type: String, required: true },
        expiresAt: { type: Date, required: true }
      }],
      default: [],
      select: false
    },
    activeSessionId: { type: String, select: false },
    activeSessionExpiresAt: { type: Date, select: false },
    passwordSetAt: Date,
    avatar: String,
    salesEmailPreferences: {
      signature: {type:String,maxlength:5000,default:''},
      autoInclude: {type:Boolean,default:true}
    },
    isActive: { type: Boolean, default: true },
    lastLoginAt: Date,
    lastSeenAt: Date,
    lastIpAddress: String,
    lastUserAgent: String,
    locationSharingEnabled: { type: Boolean, default: false },
    lastLocation: {
      latitude: Number,
      longitude: Number,
      accuracy: Number,
      updatedAt: Date
    }
  },
  { timestamps: true }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.matchPassword = function matchPassword(password) {
  return bcrypt.compare(password, this.password);
};

userSchema.index({ passwordSetupToken: 1 }, { sparse: true });
userSchema.index({ passwordResetToken: 1 }, { sparse: true });

export default mongoose.model('User', userSchema);
