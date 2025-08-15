const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    phone: { type: String }, // Added phone field
    role: { type: String, enum: ['admin', 'super_admin'], default: 'admin' },
    clubId: { type: mongoose.Schema.Types.ObjectId, ref: 'Club', default: null },
    subscriptionEndDate: { type: Date },
    // Super Admin contact details
    superAdminContact: {
        phone: { type: String },
        facebook: { type: String },
        whatsapp: { type: String },
        email: { type: String }
    }
}, {
    timestamps: true
});

// Hash password before saving
userSchema.pre('save', async function(next) {
    if (!this.isModified('password')) return next();
    
    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (error) {
        next(error);
    }
});

// Method to compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
