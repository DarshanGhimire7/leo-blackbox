const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const User = require('../models/User');
const Club = require('../models/Club');
const Member = require('../models/Member');
const bcrypt = require('bcryptjs');

// Middleware to check if user is a super_admin
const authorizeSuperAdmin = (req, res, next) => {
    if (req.user.role !== 'super_admin') {
        return res.status(403).json({ message: 'Access denied. Super Admin required.' });
    }
    next();
};

// --- Super Admin Profile Routes ---

// @route   GET /api/admin/superadmin/profile
// @desc    Get super admin profile
// @access  Private (Super Admin only)
router.get('/superadmin/profile', auth, async (req, res) => {
    if (req.user.role !== 'super_admin') {
        return res.status(403).json({ message: 'Forbidden: Only super admins can access this profile.' });
    }
    
    try {
        const superAdmin = await User.findById(req.user.id).select('-password');
        if (!superAdmin) {
            return res.status(404).json({ message: 'Super admin not found.' });
        }
        
        res.json(superAdmin);
    } catch (error) {
        console.error('Error fetching super admin profile:', error);
        res.status(500).json({ message: error.message });
    }
});

// @route   PUT /api/admin/superadmin/profile
// @desc    Update super admin profile
// @access  Private (Super Admin only)
router.put('/superadmin/profile', auth, async (req, res) => {
    if (req.user.role !== 'super_admin') {
        return res.status(403).json({ message: 'Forbidden: Only super admins can update this profile.' });
    }
    
    try {
        const { phone, facebook, whatsapp, email } = req.body;
        
        // Validate email format if provided
        if (email && !/\S+@\S+\.\S+/.test(email)) {
            return res.status(400).json({ message: 'Invalid email format.' });
        }
        
        // Validate Facebook URL format if provided
        if (facebook && facebook.length > 0 && !facebook.startsWith('http')) {
            return res.status(400).json({ message: 'Facebook URL must start with http:// or https://' });
        }
        
        const updateData = {
            superAdminContact: {
                phone: phone || '',
                facebook: facebook || '',
                whatsapp: whatsapp || '',
                email: email || ''
            }
        };
        
        const updatedUser = await User.findByIdAndUpdate(
            req.user.id, 
            updateData, 
            { new: true, runValidators: true }
        ).select('-password');
        
        if (!updatedUser) {
            return res.status(404).json({ message: 'Super admin not found.' });
        }
        
        res.json({ 
            message: 'Profile updated successfully.',
            user: updatedUser
        });
    } catch (error) {
        console.error('Error updating super admin profile:', error);
        res.status(500).json({ message: error.message });
    }
});

// --- Club Management Routes (Super Admin Only) ---

// @route   POST /api/admin/clubs
// @desc    Create a new club
// @access  Private (Super Admin only)
router.post('/clubs', auth, authorizeSuperAdmin, async (req, res) => {
    const { name, location } = req.body;
    if (!name || !location) {
        return res.status(400).json({ message: 'Club name and location are required.' });
    }
    try {
        const newClub = new Club({ name, location });
        await newClub.save();
        res.status(201).json(newClub);
    } catch (err) {
        console.error(err.message);
        if (err.code === 11000) {
            return res.status(400).json({ message: 'Club with this name already exists.' });
        }
        res.status(500).send('Server error');
    }
});

// @route   GET /api/admin/clubs
// @desc    Get all clubs
// @access  Private (Super Admin only)
router.get('/clubs', auth, authorizeSuperAdmin, async (req, res) => {
    try {
        const clubs = await Club.find();
        res.json(clubs);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// @route   PUT /api/admin/clubs/:id
// @desc    Update a club
// @access  Private (Super Admin only)
router.put('/clubs/:id', auth, authorizeSuperAdmin, async (req, res) => {
    const { name, location } = req.body;
    try {
        const club = await Club.findById(req.params.id);
        if (!club) {
            return res.status(404).json({ message: 'Club not found.' });
        }
        club.name = name || club.name;
        club.location = location || club.location;
        await club.save();
        res.json(club);
    } catch (err) {
        console.error(err.message);
        if (err.code === 11000) {
            return res.status(400).json({ message: 'Club with this name already exists.' });
        }
        res.status(500).send('Server error');
    }
});

// @route   DELETE /api/admin/clubs/:id
// @desc    Delete a club (and associated users/members)
// @access  Private (Super Admin only)
router.delete('/clubs/:id', auth, authorizeSuperAdmin, async (req, res) => {
    try {
        const club = await Club.findById(req.params.id);
        if (!club) {
            return res.status(404).json({ message: 'Club not found.' });
        }

        // Delete associated users and members
        await User.deleteMany({ clubId: req.params.id });
        await Member.deleteMany({ clubId: req.params.id });

        await Club.findByIdAndDelete(req.params.id); // Updated method
        res.json({ message: 'Club and associated data removed.' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// --- User Management Routes (Super Admin Only) ---

// @route   POST /api/admin/users
// @desc    Create a new admin user (assign to a club)
// @access  Private (Super Admin only)
router.post('/users', auth, authorizeSuperAdmin, async (req, res) => {
    const { username, password, phone, role, clubId, subscriptionEndDate } = req.body;

    if (!username || !password || !role) {
        return res.status(400).json({ message: 'Please enter all required fields: username, password, role' });
    }
    if (role === 'admin' && (!clubId || !subscriptionEndDate)) {
        return res.status(400).json({ message: 'Club ID and Subscription end date are required for admin role.' });
    }
    if (role === 'super_admin') {
        return res.status(403).json({ message: 'Cannot create super_admin via API. Use CLI.' });
    }

    try {
        let user = await User.findOne({ username });
        if (user) {
            return res.status(400).json({ message: 'User already exists' });
        }

        // Verify clubId exists if role is admin
        if (role === 'admin') {
            const clubExists = await Club.findById(clubId);
            if (!clubExists) {
                return res.status(400).json({ message: 'Invalid Club ID provided.' });
            }
        }

        user = new User({
            username,
            password,
            phone,
            role,
            clubId: role === 'admin' ? clubId : null,
            subscriptionEndDate: role === 'admin' ? new Date(subscriptionEndDate) : undefined
        });

        await user.save();
        res.status(201).json({ message: 'User created successfully', userId: user._id });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// @route   GET /api/admin/users
// @desc    Get all admin/super_admin users (excluding passwords)
// @access  Private (Super Admin only)
router.get('/users', auth, authorizeSuperAdmin, async (req, res) => {
    try {
        const users = await User.find({ role: { $in: ['super_admin', 'admin'] } })
                                .select('-password')
                                .populate('clubId', 'name');

        res.json(users);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// @route   PUT /api/admin/users/:id
// @desc    Update an admin user (including subscription and clubId)
// @access  Private (Super Admin only)
router.put('/users/:id', auth, authorizeSuperAdmin, async (req, res) => {
    const { username, password, role, clubId, subscriptionEndDate } = req.body;
    const userId = req.params.id;

    try {
        let user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (user.role === 'super_admin' && role && role !== 'super_admin') {
            return res.status(403).json({ message: 'Cannot change super_admin role via API.' });
        }

        if (username) user.username = username;
        if (password) user.password = password;
        if (role) user.role = role;

        // Handle clubId and subscriptionEndDate based on role
        if (role === 'admin') {
            if (!clubId || !subscriptionEndDate) {
                return res.status(400).json({ message: 'Club ID and Subscription end date are required for admin role.' });
            }
            const clubExists = await Club.findById(clubId);
            if (!clubExists) {
                return res.status(400).json({ message: 'Invalid Club ID provided.' });
            }
            user.clubId = clubId;
            user.subscriptionEndDate = new Date(subscriptionEndDate);
        } else {
            user.clubId = undefined;
            user.subscriptionEndDate = undefined;
        }

        await user.save();
        res.json({ message: 'User updated successfully' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// @route   PUT /api/admin/users/:id/reset-password
// @desc    Reset admin user password
// @access  Private (Super Admin only)
router.put('/users/:id/reset-password', auth, authorizeSuperAdmin, async (req, res) => {
    const { newPassword } = req.body;
    const userId = req.params.id;

    if (!newPassword || newPassword.length < 6) {
        return res.status(400).json({ message: 'New password must be at least 6 characters long.' });
    }

    try {
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found.' });
        }

        if (user.role === 'super_admin') {
            return res.status(403).json({ message: 'Cannot reset super_admin password via API.' });
        }

        user.password = newPassword; // Will be hashed by pre-save middleware
        await user.save();

        res.json({ message: 'Password reset successfully.' });
    } catch (error) {
        console.error('Error resetting password:', error);
        res.status(500).json({ message: error.message });
    }
});

// @route   DELETE /api/admin/users/:id
// @desc    Delete an admin user
// @access  Private (Super Admin only)
router.delete('/users/:id', auth, authorizeSuperAdmin, async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        if (user.role === 'super_admin') {
            return res.status(403).json({ message: 'Cannot delete super_admin via API.' });
        }

        await User.findByIdAndDelete(req.params.id); // Updated method
        res.json({ message: 'User deleted successfully' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

module.exports = router;
