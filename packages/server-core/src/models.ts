import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const opts = { timestamps: { createdAt: true, updatedAt: true }, versionKey: false } as const;

// ── users ────────────────────────────────────────────────────────────
const userSchema = new Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    passwordHash: String,
    googleId: String,
    name: { type: String, default: '' },
    phone: String,
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    deletedAt: Date,
  },
  opts,
);
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ googleId: 1 }, { unique: true, sparse: true });
export const User = mongoose.model('User', userSchema);
export type UserDoc = InferSchemaType<typeof userSchema> & { _id: mongoose.Types.ObjectId };

// ── businesses ───────────────────────────────────────────────────────
const businessSchema = new Schema(
  {
    ownerId: { type: Schema.Types.ObjectId, required: true, index: true },
    name: { type: String, required: true },
    whatsapp: String, // E.164 digits only, never sent to viewers
    website: String, // shop URL for the viewer's "Back to shop" button
    suspended: { type: Boolean, default: false }, // set by platform admins: links stop opening, no changes allowed
    brandColor: { type: String, default: '#1f2937' },
    logoFileId: String,
    customDomain: String,
    planCode: { type: String, default: 'free' },
    allowedEmbedDomains: { type: [String], default: [] },
    members: {
      type: [{ _id: false, userId: Schema.Types.ObjectId, role: { type: String, enum: ['owner', 'admin', 'staff'] } }],
      default: [],
    },
  },
  opts,
);
businessSchema.index({ 'members.userId': 1 });
export const Business = mongoose.model('Business', businessSchema);

// ── plans / subscriptions ────────────────────────────────────────────
const planSchema = new Schema(
  {
    code: { type: String, required: true, unique: true },
    name: String,
    maxDesigns: { type: Number, default: null },
    maxUploadMb: Number,
    priceInr: Number,
    features: { type: Schema.Types.Mixed, default: {} },
  },
  opts,
);
export const Plan = mongoose.model('Plan', planSchema);

const subscriptionSchema = new Schema(
  {
    businessId: { type: Schema.Types.ObjectId, index: true },
    planCode: String,
    status: { type: String, enum: ['active', 'past_due', 'cancelled'] },
    periodEnd: Date,
    gatewayRef: String,
  },
  opts,
);
export const Subscription = mongoose.model('Subscription', subscriptionSchema);

// ── designs (parts embedded) ─────────────────────────────────────────
const partSchema = new Schema(
  {
    meshKey: { type: String, required: true },
    label: String, // original name from the CAD file – editor only
    partType: { type: String, enum: ['metal', 'stone'], required: true },
    /** Locked colour for this part (two-tone pieces). Empty = follows the buyer's choice. */
    material: String,
    triangles: Number,
  },
  { _id: false },
);
const designSchema = new Schema(
  {
    _id: { type: String, required: true }, // random public id
    businessId: { type: Schema.Types.ObjectId, required: true, index: true },
    title: { type: String, required: true },
    category: { type: String, default: '' },
    sourceFormat: String,
    status: { type: String, enum: ['processing', 'draft', 'published', 'failed'], default: 'processing' },
    error: String,
    protectionLevel: { type: Number, enum: [1, 2, 3], default: 1 },
    originalFileId: String,
    viewerFileId: String,
    thumbnailFileId: String,
    settings: { type: Schema.Types.Mixed, default: {} },
    priceInfo: { type: Schema.Types.Mixed, default: {} },
    parts: { type: [partSchema], default: [] },
    publishedAt: Date,
  },
  opts,
);
export const Design = mongoose.model('Design', designSchema);
export type DesignDoc = InferSchemaType<typeof designSchema>;

// ── files ────────────────────────────────────────────────────────────
const fileSchema = new Schema(
  {
    _id: { type: String, required: true },
    ownerBusinessId: { type: Schema.Types.ObjectId, required: true, index: true },
    kind: { type: String, enum: ['original', 'viewer', 'image', 'thumb', 'logo'], required: true },
    path: { type: String, required: true },
    mime: String,
    size: Number,
    sha256: String,
    encKeyWrapped: { type: String, required: true },
  },
  opts,
);
export const FileRec = mongoose.model('File', fileSchema);

// ── share links ──────────────────────────────────────────────────────
const shareLinkSchema = new Schema(
  {
    _id: { type: String, required: true },
    designId: { type: String, required: true, index: true },
    businessId: { type: Schema.Types.ObjectId, required: true },
    passwordHash: String,
    expiresAt: Date,
    allowedDomains: { type: [String], default: [] },
    active: { type: Boolean, default: true },
    views: { type: Number, default: 0 },
  },
  opts,
);
export const ShareLink = mongoose.model('ShareLink', shareLinkSchema);

// ── analytics ────────────────────────────────────────────────────────
const viewEventSchema = new Schema(
  {
    designId: String,
    linkId: String,
    country: String,
    city: String,
    device: String,
    materialChoices: Schema.Types.Mixed,
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);
viewEventSchema.index({ designId: 1, createdAt: -1 });
export const ViewEvent = mongoose.model('ViewEvent', viewEventSchema);

const enquirySchema = new Schema(
  { designId: String, linkId: String, channel: { type: String, enum: ['whatsapp', 'call', 'form'] } },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);
enquirySchema.index({ designId: 1, createdAt: -1 });
export const Enquiry = mongoose.model('Enquiry', enquirySchema);

// ── auth: sessions + OTP codes (TTL indexes clean up) ────────────────
const sessionSchema = new Schema(
  {
    _id: { type: String, required: true }, // sha256 of the session token
    userId: { type: Schema.Types.ObjectId, required: true, index: true },
    expiresAt: { type: Date, required: true },
    // Set when a platform admin opened this session with "Log in as" (support access); null for normal logins
    impersonatorId: { type: Schema.Types.ObjectId, default: null },
    userAgent: String,
    ip: String,
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const Session = mongoose.model('Session', sessionSchema);

const otpSchema = new Schema(
  {
    email: { type: String, required: true, index: true },
    purpose: { type: String, enum: ['login', 'reset'], required: true },
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const OtpCode = mongoose.model('OtpCode', otpSchema);

// ── resumable uploads ────────────────────────────────────────────────
const uploadSchema = new Schema(
  {
    _id: { type: String, required: true },
    businessId: { type: Schema.Types.ObjectId, required: true },
    userId: { type: Schema.Types.ObjectId, required: true },
    filename: String,
    ext: String,
    size: Number,
    chunkSize: Number,
    totalChunks: Number,
    receivedChunks: { type: [Number], default: [] },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);
uploadSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const Upload = mongoose.model('Upload', uploadSchema);

// ── audit log ────────────────────────────────────────────────────────
const auditSchema = new Schema(
  { userId: Schema.Types.ObjectId, businessId: Schema.Types.ObjectId, action: String, target: String, ip: String, meta: Schema.Types.Mixed },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);
auditSchema.index({ businessId: 1, createdAt: -1 });
export const AuditLog = mongoose.model('AuditLog', auditSchema);
