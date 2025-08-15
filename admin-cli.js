const mongoose = require('mongoose');
const dotenv = require('dotenv');
const readline = require('readline');
const User = require('./src/models/User');
const Club = require('./src/models/Club'); // Import Club model

dotenv.config();

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

async function connectDB() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB connected for CLI operations.');
    } catch (err) {
        console.error('MongoDB connection error:', err);
        process.exit(1);
    }
}

async function disconnectDB() {
    await mongoose.disconnect();
    console.log('MongoDB disconnected.');
}

// --- Club Management Functions ---
async function createClub() {
    rl.question('Enter Club Name (e.g., Leo Club of Ramnagar): ', async (name) => {
        rl.question('Enter Club Location (e.g., Ramnagar): ', async (location) => {
            try {
                const existingClub = await Club.findOne({ name });
                if (existingClub) {
                    console.log(`Club '${name}' already exists.`);
                    return mainPrompt();
                }
                const newClub = new Club({ name, location });
                await newClub.save();
                console.log(`Club '${name}' created successfully! ID: ${newClub._id}`);
            } catch (err) {
                console.error('Error creating club:', err.message);
            } finally {
                mainPrompt();
            }
        });
    });
}

async function listClubs() {
    try {
        const clubs = await Club.find();
        if (clubs.length === 0) {
            console.log('No clubs found. Create one first!');
        } else {
            console.log('\n--- All Clubs ---');
            clubs.forEach(club => {
                console.log(`ID: ${club._id}`);
                console.log(`  Name: ${club.name}`);
                console.log(`  Location: ${club.location}`);
                console.log('-------------------');
            });
        }
    } catch (err) {
        console.error('Error listing clubs:', err.message);
    } finally {
        mainPrompt();
    }
}

// --- User Management Functions ---
async function createSuperAdmin() {
    rl.question('Enter Super Admin Username: ', async (username) => {
        rl.question('Enter Super Admin Password: ', async (password) => {
            try {
                const existingUser = await User.findOne({ username });
                if (existingUser) {
                    console.log(`User '${username}' already exists.`);
                    return mainPrompt();
                }

                const newSuperAdmin = new User({
                    username,
                    password,
                    role: 'super_admin',
                    clubId: null, // Fixed: Super admin is not tied to a specific club
                    subscriptionEndDate: undefined // Super admin has no subscription
                });
                await newSuperAdmin.save();
                console.log(`Super Admin '${username}' created successfully!`);
            } catch (err) {
                console.error('Error creating Super Admin:', err.message);
            } finally {
                mainPrompt();
            }
        });
    });
}

// Fixed createAdmin function
async function createAdmin() {
    try {
        await listClubs(); // Show available clubs first
        console.log(''); // Add spacing after club list
        
        rl.question('Enter Admin Username: ', (username) => {
            rl.question('Enter Admin Password: ', (password) => {
                rl.question('Enter Club ID for this Admin: ', (clubId) => {
                    rl.question('Enter Subscription End Date (YYYY-MM-DD): ', async (endDateStr) => {
                        try {
                            const existingUser = await User.findOne({ username });
                            if (existingUser) {
                                console.log(`User '${username}' already exists.`);
                                return mainPrompt();
                            }

                            const clubExists = await Club.findById(clubId);
                            if (!clubExists) {
                                console.error('Invalid Club ID. Please choose from the list above.');
                                return mainPrompt();
                            }

                            const subscriptionEndDate = new Date(endDateStr);
                            if (isNaN(subscriptionEndDate.getTime())) {
                                console.error('Invalid date format. Please use YYYY-MM-DD.');
                                return mainPrompt();
                            }

                            const newAdmin = new User({
                                username,
                                password,
                                role: 'admin',
                                clubId, // Assign the club ID
                                subscriptionEndDate
                            });
                            await newAdmin.save();
                            console.log(`Admin '${username}' created successfully for club '${clubExists.name}' with subscription until ${subscriptionEndDate.toDateString()}!`);
                        } catch (err) {
                            console.error('Error creating Admin:', err.message);
                        } finally {
                            mainPrompt();
                        }
                    });
                });
            });
        });
    } catch (err) {
        console.error('Error in createAdmin:', err.message);
        mainPrompt();
    }
}

async function listAdmins() {
    try {
        // Populate clubId to get club name
        const users = await User.find({ role: { $in: ['super_admin', 'admin'] } })
                                .select('-password')
                                .populate('clubId', 'name'); // Populate clubId and select only 'name'

        if (users.length === 0) {
            console.log('No admin users found.');
        } else {
            console.log('\n--- Admin Users ---');
            users.forEach(user => {
                const expiry = user.subscriptionEndDate ? user.subscriptionEndDate.toDateString() : 'N/A';
                const remaining = user.subscriptionEndDate ? calculateRemainingTime(user.subscriptionEndDate) : '';
                const clubInfo = user.clubId ? `Club: ${user.clubId.name} (${user.clubId._id})` : 'N/A';

                console.log(`ID: ${user._id}`);
                console.log(`  Username: ${user.username}`);
                console.log(`  Role: ${user.role}`);
                console.log(`  ${clubInfo}`);
                console.log(`  Subscription End: ${expiry}`);
                if (remaining) {
                    console.log(`  Remaining: ${remaining}`);
                }
                console.log('-------------------');
            });
        }
    } catch (err) {
        console.error('Error listing admins:', err.message);
    } finally {
        mainPrompt();
    }
}

async function updateAdminSubscription() {
    rl.question('Enter Admin Username to update: ', async (username) => {
        rl.question('Enter NEW Subscription End Date (YYYY-MM-DD): ', async (endDateStr) => {
            try {
                const subscriptionEndDate = new Date(endDateStr);
                if (isNaN(subscriptionEndDate.getTime())) {
                    console.error('Invalid date format. Please use YYYY-MM-DD.');
                    return mainPrompt();
                }

                const updatedUser = await User.findOneAndUpdate(
                    { username, role: 'admin' },
                    { subscriptionEndDate },
                    { new: true }
                );

                if (updatedUser) {
                    console.log(`Subscription for '${username}' updated to ${updatedUser.subscriptionEndDate.toDateString()}!`);
                } else {
                    console.log(`Admin user '${username}' not found or is not an 'admin' role.`);
                }
            } catch (err) {
                console.error('Error updating admin subscription:', err.message);
            } finally {
                mainPrompt();
            }
        });
    });
}

async function deleteAdmin() {
    rl.question('Enter Admin Username to delete: ', async (username) => {
        try {
            const result = await User.deleteOne({ username, role: { $in: ['admin'] } }); // Only allow deleting 'admin' role
            if (result.deletedCount > 0) {
                console.log(`User '${username}' deleted successfully.`);
            } else {
                console.log(`User '${username}' not found or cannot be deleted.`);
            }
        } catch (err) {
            console.error('Error deleting admin:', err.message);
        } finally {
            mainPrompt();
        }
    });
}

function calculateRemainingTime(endDate) {
    const now = new Date();
    const diffTime = endDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
        return 'Expired';
    } else if (diffDays === 0) {
        return 'Expires today';
    } else if (diffDays === 1) {
        return '1 day remaining';
    } else {
        return `${diffDays} days remaining`;
    }
}

function mainPrompt() {
    console.log('\n--- Admin CLI Menu ---');
    console.log('1. Create Super Admin (initial setup)');
    console.log('2. Create New Club');
    console.log('3. List All Clubs');
    console.log('4. Create New Admin (assign to a club)');
    console.log('5. List All Admins');
    console.log('6. Update Admin Subscription');
    console.log('7. Delete Admin');
    console.log('8. Exit');
    rl.question('Choose an option: ', async (choice) => {
        switch (choice.trim()) {
            case '1':
                await createSuperAdmin();
                break;
            case '2':
                await createClub();
                break;
            case '3':
                await listClubs();
                break;
            case '4':
                await createAdmin();
                break;
            case '5':
                await listAdmins();
                break;
            case '6':
                await updateAdminSubscription();
                break;
            case '7':
                await deleteAdmin();
                break;
            case '8':
                await disconnectDB();
                rl.close();
                break;
            default:
                console.log('Invalid choice. Please try again.');
                mainPrompt();
                break;
        }
    });
}

// Start the CLI
(async () => {
    await connectDB();
    mainPrompt();
})();
