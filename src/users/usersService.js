const { HttpError } = require('../common/errors');
const { UserRole, createId, now } = require('../common/domain');

class UsersService {
    constructor(database) {
        this.database = database;
    }

    createUser(input) {
        const role = String(input.role || '').toUpperCase();

        if (!Object.values(UserRole).includes(role)) {
            throw new HttpError(400, 'Invalid user role');
        }

        return this.database.update((data) => {
            const email = String(input.email).trim().toLowerCase();
            const existing = data.users.find((user) => user.email === email);

            if (existing) {
                throw new HttpError(409, 'A user with this email already exists');
            }

            const user = {
                id: createId(),
                name: String(input.name).trim(),
                email,
                role,
                walletAddress: input.walletAddress || null,
                createdAt: now()
            };

            data.users.push(user);
            return user;
        });
    }

    getUser(userId) {
        const data = this.database.read();
        const user = data.users.find((item) => item.id === userId);

        if (!user) {
            throw new HttpError(404, 'User not found');
        }

        return user;
    }
}

module.exports = UsersService;
