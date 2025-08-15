const mongoose = require('mongoose');

const ClubSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    location: {
        type: String,
        required: true,
        trim: true
    },
    // You can add more club-specific details here
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Club', ClubSchema);
