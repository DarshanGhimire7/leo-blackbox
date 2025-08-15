const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Member = require('../models/Member');


// ADD THIS TEST ROUTE
router.get('/test', (req, res) => {
    res.json({ message: 'Members route is working!' });
});
// @route   GET /api/members
// @desc    Get all members for the authenticated user's club
// @access  Private
router.get('/', auth, async (req, res) => {
    try {
        let members;
        if (req.user.role === 'super_admin') {
            // Super admin can see all members
            members = await Member.find();
        } else {
            // Regular admin can only see members from their club
            members = await Member.find({ clubId: req.user.clubId });
        }
        res.json(members);
    } catch (error) {
        console.error('Error fetching members:', error);
        res.status(500).json({ message: 'Server error while fetching members' });
    }
});

// @route   GET /api/members/:id
// @desc    Get a single member by ID
// @access  Private
router.get('/:id', auth, async (req, res) => {
    try {
        const member = await Member.findById(req.params.id);
        
        if (!member) {
            return res.status(404).json({ message: 'Member not found' });
        }

        // Check if user has permission to view this member
        if (req.user.role !== 'super_admin' && member.clubId.toString() !== req.user.clubId.toString()) {
            return res.status(403).json({ message: 'Access denied' });
        }

        res.json(member);
    } catch (error) {
        console.error('Error fetching member:', error);
        res.status(500).json({ message: 'Server error while fetching member' });
    }
});

// @route   POST /api/members
// @desc    Create a new member
// @access  Private
router.post('/', auth, async (req, res) => {
    try {
        const { name, email, phone, role, joinDate, duesAmount, duesPaid } = req.body;

        // Validate required fields with specific error messages
        if (!name || name.trim() === '') {
            return res.status(400).json({ message: 'Name is required' });
        }
        if (!phone || phone.trim() === '') {
            return res.status(400).json({ message: 'Phone is required' });
        }
        if (!role || role.trim() === '') {
            return res.status(400).json({ message: 'Role is required' });
        }
        
        // Enhanced joinDate validation
        if (!joinDate || joinDate === null || joinDate === undefined || joinDate.toString().trim() === '') {
            return res.status(400).json({ 
                message: 'Join date is required',
                receivedValue: joinDate,
                fieldName: 'joinDate',
                expectedFormat: 'YYYY-MM-DD or ISO date string'
            });
        }

        // Validate and parse date format
        let date;
        try {
            date = new Date(joinDate);
            if (isNaN(date.getTime())) {
                throw new Error('Invalid date');
            }
        } catch (error) {
            return res.status(400).json({ 
                message: 'Invalid date format for joinDate',
                receivedValue: joinDate,
                expectedFormat: 'YYYY-MM-DD, MM/DD/YYYY, or ISO 8601 format',
                examples: ['2024-01-15', '01/15/2024', '2024-01-15T00:00:00Z']
            });
        }

        // Validate phone format (basic check)
        if (!/^\d{10,15}$/.test(phone.replace(/[\s\-\(\)]/g, ''))) {
            return res.status(400).json({ message: 'Invalid phone number format' });
        }

        const memberData = {
            name: name.trim(),
            email: email ? email.trim() : undefined,
            phone: phone.trim(),
            role: role.trim(),
            joinDate: date,
            duesAmount: Number(duesAmount) || 20.00,
            duesPaid: Boolean(duesPaid) || false,
            clubId: req.user.clubId,
            profilePicture: '',
            bio: '',
            pastContributions: [],
            achievements: [],
            socialLinks: {},
            membershipStatus: 'Active',
            isActive: true
        };

        const newMember = new Member(memberData);
        await newMember.save();

        res.status(201).json(newMember);
    } catch (error) {
        console.error('Error creating member:', error);
        if (error.code === 11000) {
            return res.status(400).json({ message: 'Member with this email already exists' });
        }
        res.status(500).json({ message: 'Server error while creating member', error: error.message });
    }
});

// @route   PUT /api/members/:id
// @desc    Update a member
// @access  Private
router.put('/:id', auth, async (req, res) => {
    try {
        const { name, email, phone, role, duesAmount, duesPaid } = req.body;

        const member = await Member.findById(req.params.id);
        
        if (!member) {
            return res.status(404).json({ message: 'Member not found' });
        }

        // Check if user has permission to update this member
        if (req.user.role !== 'super_admin' && member.clubId.toString() !== req.user.clubId.toString()) {
            return res.status(403).json({ message: 'Access denied' });
        }

        // Update member fields
        member.name = name || member.name;
        member.email = email || member.email;
        member.phone = phone || member.phone;
        member.role = role || member.role;
        member.duesAmount = duesAmount !== undefined ? duesAmount : member.duesAmount; // FIXED THIS LINE
        member.duesPaid = duesPaid !== undefined ? duesPaid : member.duesPaid;

        await member.save();
        res.json(member);
    } catch (error) {
        console.error('Error updating member:', error);
        res.status(500).json({ message: 'Server error while updating member' });
    }
});


// @route   DELETE /api/members/:id
// @desc    Delete a member
// @access  Private
router.delete('/:id', auth, async (req, res) => {
    try {
        console.log('Attempting to delete member with ID:', req.params.id); // Debug log

        const member = await Member.findById(req.params.id);
        
        if (!member) {
            console.log('Member not found'); // Debug log
            return res.status(404).json({ message: 'Member not found' });
        }

        // Check if user has permission to delete this member
        if (req.user.role !== 'super_admin' && member.clubId.toString() !== req.user.clubId.toString()) {
            console.log('Access denied for user:', req.user.id); // Debug log
            return res.status(403).json({ message: 'Access denied' });
        }

        await Member.findByIdAndDelete(req.params.id);
        console.log('Member deleted successfully'); // Debug log
        res.json({ message: 'Member deleted successfully' });
    } catch (error) {
        console.error('Error deleting member:', error);
        res.status(500).json({ message: 'Server error while deleting member', error: error.message });
    }
});

module.exports = router;
