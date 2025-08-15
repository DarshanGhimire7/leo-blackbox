const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Club = require('../models/Club'); // Import Club model
const auth = require('../middleware/auth'); // Import auth middleware

router.post('/login', async (req, res) => {
    const { username, password } = req.body;

    try {
        const user = await User.findOne({ username });
        if (!user) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        // Check subscription expiry for 'admin' role at login
        if (user.role === 'admin' && user.subscriptionEndDate) {
            const now = new Date();
            if (now > user.subscriptionEndDate) {
                return res.status(403).json({ message: 'Your admin subscription has expired. Please contact support.' });
            }
        }

        // Get club name if user is an admin
        let clubName = null;
        if (user.role === 'admin' && user.clubId) {
            const club = await Club.findById(user.clubId);
            if (club) {
                clubName = club.name;
            }
        }

        const payload = {
            user: {
                id: user.id,
                role: user.role,
                clubId: user.clubId // Include clubId in JWT payload
            }
        };

        jwt.sign(
            payload,
            process.env.JWT_SECRET,
            { expiresIn: '1h' },
            (err, token) => {
                if (err) throw err;
                res.json({
                    token,
                    role: user.role,
                    clubId: user.clubId, // Send clubId to frontend
                    clubName: clubName, // Send clubName to frontend
                    subscriptionEndDate: user.role === 'admin' ? user.subscriptionEndDate : undefined
                });
            }
        );

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// @route   PUT /api/auth/change-password
// @desc    Change own password for admin and superadmin
// @access  Private (Authenticated users only)
router.put('/change-password', auth, async (req, res) => {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    // Validation
    if (!currentPassword || !newPassword || !confirmPassword) {
        return res.status(400).json({ message: 'Please provide all required fields' });
    }

    if (newPassword !== confirmPassword) {
        return res.status(400).json({ message: 'New passwords do not match' });
    }

    if (newPassword.length < 6) {
        return res.status(400).json({ message: 'New password must be at least 6 characters long' });
    }

    try {
        // Get user from database
        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Verify current password
        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Current password is incorrect' });
        }

        // Check if new password is same as current
        const isSamePassword = await bcrypt.compare(newPassword, user.password);
        if (isSamePassword) {
            return status(400).json({ message: 'New password cannot be the same as current password' });
        }

        // Update password
        user.password = newPassword;
        await user.save();

        res.json({ message: 'Password changed successfully' });

    } catch (error) {
        console.error('Error changing password:', error);
        res.status(500).json({ message: 'Server error while changing password' });
    }
});

module.exports = router;

