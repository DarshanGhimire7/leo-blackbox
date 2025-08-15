const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Member = require('../models/Member');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '..', '..', 'uploads', 'profiles');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: function (req, file, cb) {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files (jpeg, jpg, png, gif) are allowed'));
    }
  }
});

// @route   GET /api/member-profiles
// @desc    Get all member profiles with enhanced details
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    let members;
    if (req.user.role === 'super_admin') {
      members = await Member.find().populate('clubId', 'name location');
    } else {
      members = await Member.find({ clubId: req.user.clubId }).populate('clubId', 'name location');
    }
    
    res.json(members);
  } catch (error) {
    console.error('Error fetching member profiles:', error);
    res.status(500).json({ message: 'Server error while fetching member profiles' });
  }
});

// @route   GET /api/member-profiles/:id
// @desc    Get single member profile with full details
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const member = await Member.findById(req.params.id).populate('clubId', 'name location');
    
    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }

    // Check permissions
    if (req.user.role !== 'super_admin' && member.clubId._id.toString() !== req.user.clubId.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(member);
  } catch (error) {
    console.error('Error fetching member profile:', error);
    res.status(500).json({ message: 'Server error while fetching member profile' });
  }
});

// @route   POST /api/member-profiles
// @desc    Create new member with enhanced profile
// @access  Private
router.post('/', auth, async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      role,
      joinDate,
      duesAmount,
      duesPaid,
      bio,
      dateOfBirth,
      address,
      emergencyContact,
      socialLinks,
      membershipStatus
    } = req.body;

    // Validate required fields
    if (!name || !phone || !role || !joinDate) {
      return res.status(400).json({ message: 'Name, phone, role, and join date are required' });
    }

    const memberData = {
      clubId: req.user.clubId,
      name,
      email,
      phone,
      role,
      joinDate: new Date(joinDate),
      duesAmount: duesAmount || 20.00,
      duesPaid: duesPaid || false,
      bio: bio || '',
      dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
      address: address || {},
      emergencyContact: emergencyContact || {},
      socialLinks: socialLinks || {},
      membershipStatus: membershipStatus || 'Active'
    };

    const newMember = new Member(memberData);
    await newMember.save();

    const populatedMember = await Member.findById(newMember._id).populate('clubId', 'name location');
    res.status(201).json(populatedMember);
  } catch (error) {
    console.error('Error creating member profile:', error);
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Member with this email already exists' });
    }
    res.status(500).json({ message: 'Server error while creating member profile' });
  }
});

// @route   PUT /api/member-profiles/:id
// @desc    Update member profile with enhanced details
// @access  Private
router.put('/:id', auth, async (req, res) => {
  try {
    const member = await Member.findById(req.params.id);
    
    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }

    // Check permissions
    if (req.user.role !== 'super_admin' && member.clubId.toString() !== req.user.clubId.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Update fields
    const updateFields = [
      'name', 'email', 'phone', 'role', 'joinDate', 'duesAmount', 'duesPaid',
      'bio', 'dateOfBirth', 'address', 'emergencyContact', 'socialLinks',
      'membershipStatus', 'isActive'
    ];

    updateFields.forEach(field => {
      if (req.body[field] !== undefined) {
        if (field === 'joinDate' || field === 'dateOfBirth') {
          member[field] = new Date(req.body[field]);
        } else {
          member[field] = req.body[field];
        }
      }
    });

    await member.save();
    
    const populatedMember = await Member.findById(member._id).populate('clubId', 'name location');
    res.json(populatedMember);
  } catch (error) {
    console.error('Error updating member profile:', error);
    res.status(500).json({ message: 'Server error while updating member profile' });
  }
});

// @route   POST /api/member-profiles/:id/upload-picture
// @desc    Upload member profile picture
// @access  Private
router.post('/:id/upload-picture', auth, upload.single('profilePicture'), async (req, res) => {
  try {
    const member = await Member.findById(req.params.id);
    
    if (!member) {
      // Delete uploaded file if member not found
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(404).json({ message: 'Member not found' });
    }

    // Check permissions
    if (req.user.role !== 'super_admin' && member.clubId.toString() !== req.user.clubId.toString()) {
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(403).json({ message: 'Access denied' });
    }

    // Delete old profile picture if exists
    if (member.profilePicture) {
      const oldPicturePath = path.join(__dirname, '..', '..', member.profilePicture);
      if (fs.existsSync(oldPicturePath)) {
        fs.unlinkSync(oldPicturePath);
      }
    }

    // Update member with new picture path
    member.profilePicture = `/uploads/profiles/${req.file.filename}`;
    await member.save();

    res.json({ 
      message: 'Profile picture uploaded successfully',
      profilePicture: member.profilePicture 
    });
  } catch (error) {
    console.error('Error uploading profile picture:', error);
    if (req.file) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ message: 'Server error while uploading profile picture' });
  }
});

// @route   POST /api/member-profiles/:id/contributions
// @desc    Add past contribution to member profile
// @access  Private
router.post('/:id/contributions', auth, async (req, res) => {
  try {
    const member = await Member.findById(req.params.id);
    
    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }

    // Check permissions
    if (req.user.role !== 'super_admin' && member.clubId.toString() !== req.user.clubId.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { title, description, date, category, impact, recognition } = req.body;
    
    if (!title || !date) {
      return res.status(400).json({ message: 'Title and date are required for contributions' });
    }

    const contribution = {
      title,
      description: description || '',
      date: new Date(date),
      category: category || 'Other',
      impact: impact || '',
      recognition: recognition || ''
    };

    member.pastContributions.push(contribution);
    await member.save();

    res.json({ 
      message: 'Contribution added successfully',
      contribution: member.pastContributions[member.pastContributions.length - 1]
    });
  } catch (error) {
    console.error('Error adding contribution:', error);
    res.status(500).json({ message: 'Server error while adding contribution' });
  }
});

// @route   POST /api/member-profiles/:id/achievements
// @desc    Add achievement to member profile
// @access  Private
router.post('/:id/achievements', auth, async (req, res) => {
  try {
    const member = await Member.findById(req.params.id);
    
    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }

    // Check permissions
    if (req.user.role !== 'super_admin' && member.clubId.toString() !== req.user.clubId.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { title, description, date, issuer, certificateUrl } = req.body;
    
    if (!title || !date) {
      return res.status(400).json({ message: 'Title and date are required for achievements' });
    }

    const achievement = {
      title,
      description: description || '',
      date: new Date(date),
      issuer: issuer || '',
      certificateUrl: certificateUrl || ''
    };

    member.achievements.push(achievement);
    await member.save();

    res.json({ 
      message: 'Achievement added successfully',
      achievement: member.achievements[member.achievements.length - 1]
    });
  } catch (error) {
    console.error('Error adding achievement:', error);
    res.status(500).json({ message: 'Server error while adding achievement' });
  }
});

// @route   DELETE /api/member-profiles/:id/contributions/:contributionId
// @desc    Remove a contribution from member profile
// @access  Private
router.delete('/:id/contributions/:contributionId', auth, async (req, res) => {
  try {
    const member = await Member.findById(req.params.id);
    
    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }

    // Check permissions
    if (req.user.role !== 'super_admin' && member.clubId.toString() !== req.user.clubId.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    member.pastContributions = member.pastContributions.filter(
      contribution => contribution._id.toString() !== req.params.contributionId
    );

    await member.save();

    res.json({ message: 'Contribution removed successfully' });
  } catch (error) {
    console.error('Error removing contribution:', error);
    res.status(500).json({ message: 'Server error while removing contribution' });
  }
});

// @route   DELETE /api/member-profiles/:id/achievements/:achievementId
// @desc    Remove an achievement from member profile
// @access  Private
router.delete('/:id/achievements/:achievementId', auth, async (req, res) => {
  try {
    const member = await Member.findById(req.params.id);
    
    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }

    // Check permissions
    if (req.user.role !== 'super_admin' && member.clubId.toString() !== req.user.clubId.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    member.achievements = member.achievements.filter(
      achievement => achievement._id.toString() !== req.params.achievementId
    );

    await member.save();

    res.json({ message: 'Achievement removed successfully' });
  } catch (error) {
    console.error('Error removing achievement:', error);
    res.status(500).json({ message: 'Server error while removing achievement' });
  }
});

module.exports = router;
