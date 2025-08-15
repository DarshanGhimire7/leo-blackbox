const express = require('express');
const router = express.Router();
const User = require('../models/User');

// @route   GET /api/public/superadmin-contact
// @desc    Get super admin contact details (public access)
// @access  Public
router.get('/superadmin-contact', async (req, res) => {
    try {
        const superAdmin = await User.findOne({ role: 'super_admin' }).select('superAdminContact');
        if (!superAdmin || !superAdmin.superAdminContact) {
            return res.status(404).json({ message: 'Super Admin contact details not found.' });
        }
        res.json(superAdmin.superAdminContact);
    } catch (error) {
        console.error('Error fetching super admin contact:', error);
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
