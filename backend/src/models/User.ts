import { Schema, model, Document, Types } from 'mongoose';
import bcrypt from 'bcryptjs';
import { UserRole } from '../enums';

export interface IUser extends Document {
  tenantId: Types.ObjectId;
  name: string;
  email: string;
  password: string;
  phone?: string;
  playerId?: Types.ObjectId;
  role: `${UserRole}`;
  /** Set when someone else chose the password (e.g. a captain enabling a player login). */
  mustChangePassword?: boolean;
  /** Set at sign-in when the password is a common/default one (e.g. "password123"). */
  passwordIsDefault?: boolean;
  avatar?: string;
  isActive: boolean;
  dashboardSettings?: {
    widgets: string[];
    selections: {
      playerId?: string;
      tournamentId?: string;
      teamId?: string;
      sponsorId?: string;
    };
  };
  comparePassword(candidatePassword: string): Promise<boolean>;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    phone: { type: String, trim: true },
    playerId: { type: Schema.Types.ObjectId, ref: 'Player' },
    role: {
      type: String,
      enum: Object.values(UserRole),
      default: UserRole.CAPTAIN,
    },
    avatar: { type: String },
    mustChangePassword: { type: Boolean, default: false },
    passwordIsDefault: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    dashboardSettings: {
      widgets: { type: [String], default: [] },
      selections: {
        playerId: { type: String, default: 'all' },
        tournamentId: { type: String, default: 'all' },
        teamId: { type: String, default: 'all' },
        sponsorId: { type: String, default: 'all' },
      },
    },
  },
  { timestamps: true }
);

// Unique email per tenant
UserSchema.index({ tenantId: 1, email: 1 }, { unique: true });

UserSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

UserSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

export const User = model<IUser>('User', UserSchema);
