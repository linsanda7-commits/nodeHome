const attendanceModel = {
    getUsers: async () => {
        return new Promise((resolve) => {
            setTimeout(() => {
                const users = [
                    { id: 1, username: 'user1' },
                    { id: 2, username: 'user2' },
                    { id: 3, username: 'user3' }
                ];
                console.log("Debug: Users data from model:", users); //add this line.
                resolve(users);
            }, 500);
        });
    }
};

module.exports = attendanceModel;