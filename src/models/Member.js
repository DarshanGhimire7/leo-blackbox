const mongoose = require('mongoose');

const ContributionSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String },
    date: { type: Date, required: true },
    category: { type: String, enum: ['Event', 'Project', 'Fundraising', 'Community Service', 'Leadership', 'Other'] },
    impact: { type: String },
    recognition: { type: String }
  });
  
  const AchievementSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String },
    date: { type: Date, required: true },
    issuer: { type: String },
    certificateUrl: { type: String }
  });

const TransactionSchema = new mongoose.Schema({
    date: { type: Date, required: true },
    type: { type: String, required: true },
    amount: { type: Number, required: true },
    description: { type: String }
});

const MemberSchema = new mongoose.Schema({
    clubId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Club',
        required: true
    },
    name: { type: String, required: true },
    email: { type: String },
    phone: { type: String, required: true },
    role: { type: String, required: true },
    joinDate: { type: Date, required: true },
    duesAmount: { type: Number, default: 0 },
    duesPaid: { type: Boolean, default: false },
    transactions: [TransactionSchema],
  
    // New fields for enhanced profile
    profilePicture: { type: String, default: '' },
    bio: { type: String, maxlength: 1000 },
    pastContributions: [ContributionSchema],
    achievements: [AchievementSchema],
    socialLinks: {
      facebook: { type: String },
      linkedin: { type: String },
      twitter: { type: String },
      instagram: { type: String }
    },
    
    // Additional personal info
    dateOfBirth: { type: Date },
    address: {
      street: { type: String },
      city: { type: String },
      state: { type: String },
      zipCode: { type: String }
    },
    emergencyContact: {
      name: { type: String },
      phone: { type: String },
      relationship: { type: String }
    },
    
    // Status and tracking
    isActive: { type: Boolean, default: true },
    membershipStatus: { 
      type: String, 
      enum: ['Active', 'Inactive', 'Honorary', 'Alumni'], 
      default: 'Active' 
    },
    
    // Timestamps
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
  });
  
  // Update the updatedAt field before saving
  MemberSchema.pre('save', function(next) {
    this.updatedAt = Date.now();
    next();
});

module.exports = mongoose.model('Member', MemberSchema);
