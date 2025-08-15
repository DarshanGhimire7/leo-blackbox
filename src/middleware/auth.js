const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Club = require('../models/Club'); // Import Club model

module.exports = async function(req, res, next) {
    // Get token from header
    const token = req.header('x-auth-token');

    // Check if not token
    if (!token) {
        return res.status(401).json({ message: 'No token, authorization denied' });
    }

    // Verify token
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // Fetch the user from DB to get the latest role, clubId, and subscription status
        const user = await User.findById(decoded.user.id);
        if (!user) {
            return res.status(401).json({ message: 'User not found, authorization denied' });
        }

        // Attach user info to request, including clubId
        req.user = {
            id: user._id,
            role: user.role,
            clubId: user.clubId // Attach the clubId
        };

        // Check subscription expiry for 'admin' role
        if (user.role === 'admin' && user.subscriptionEndDate) {
            const now = new Date();
            if (now > user.subscriptionEndDate) {
                return res.status(403).json({ message: 'Admin subscription expired. Please renew.' });
            }
        }

        next();
    } catch (err) {
        res.status(401).json({ message: 'Token is not valid' });
    }
};
