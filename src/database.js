const sqlite3 = require('sqlite3').verbose();
const path = require('path');

class Database {
    constructor() {
        const dbPath = process.env.DB_PATH || './database/kanban.db';
        this.db = new sqlite3.Database(dbPath);
        this.initializeTables();
    }

    initializeTables() {
        // Guilds table - stores Discord server information
        this.db.run(`
            CREATE TABLE IF NOT EXISTS guilds (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Boards table - kanban boards per guild
        this.db.run(`
            CREATE TABLE IF NOT EXISTS boards (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                guild_id TEXT NOT NULL,
                name TEXT NOT NULL,
                description TEXT,
                created_by TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (guild_id) REFERENCES guilds(id)
            )
        `);

        // Columns table - board columns (To Do, In Progress, Done, etc.)
        this.db.run(`
            CREATE TABLE IF NOT EXISTS columns (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                board_id INTEGER NOT NULL,
                name TEXT NOT NULL,
                position INTEGER NOT NULL,
                color TEXT DEFAULT '#5865F2',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (board_id) REFERENCES boards(id) ON DELETE CASCADE
            )
        `);

        // Tasks table - individual tasks/cards
        this.db.run(`
            CREATE TABLE IF NOT EXISTS tasks (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                column_id INTEGER NOT NULL,
                title TEXT NOT NULL,
                description TEXT,
                assigned_to TEXT,
                priority TEXT DEFAULT 'medium',
                due_date DATETIME,
                created_by TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (column_id) REFERENCES columns(id) ON DELETE CASCADE
            )
        `);

        // Guild members table - track team members per guild
        this.db.run(`
            CREATE TABLE IF NOT EXISTS guild_members (
                guild_id TEXT NOT NULL,
                user_id TEXT NOT NULL,
                username TEXT NOT NULL,
                is_admin BOOLEAN DEFAULT FALSE,
                joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (guild_id, user_id),
                FOREIGN KEY (guild_id) REFERENCES guilds(id)
            )
        `);
    }

    // Guild operations
    async addGuild(guildId, guildName) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'INSERT OR REPLACE INTO guilds (id, name) VALUES (?, ?)',
                [guildId, guildName],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.lastID);
                }
            );
        });
    }

    // Board operations
    async createBoard(guildId, name, description, createdBy) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'INSERT INTO boards (guild_id, name, description, created_by) VALUES (?, ?, ?, ?)',
                [guildId, name, description, createdBy],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.lastID);
                }
            );
        });
    }

    async getBoards(guildId) {
        return new Promise((resolve, reject) => {
            this.db.all(
                'SELECT * FROM boards WHERE guild_id = ? ORDER BY created_at DESC',
                [guildId],
                (err, rows) => {
                    if (err) reject(err);
                    else resolve(rows);
                }
            );
        });
    }

    async getBoard(boardId, guildId) {
        return new Promise((resolve, reject) => {
            this.db.get(
                'SELECT * FROM boards WHERE id = ? AND guild_id = ?',
                [boardId, guildId],
                (err, row) => {
                    if (err) reject(err);
                    else resolve(row);
                }
            );
        });
    }

    // Column operations
    async createColumn(boardId, name, position, color = '#5865F2') {
        return new Promise((resolve, reject) => {
            this.db.run(
                'INSERT INTO columns (board_id, name, position, color) VALUES (?, ?, ?, ?)',
                [boardId, name, position, color],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.lastID);
                }
            );
        });
    }

    async getColumns(boardId) {
        return new Promise((resolve, reject) => {
            this.db.all(
                'SELECT * FROM columns WHERE board_id = ? ORDER BY position',
                [boardId],
                (err, rows) => {
                    if (err) reject(err);
                    else resolve(rows);
                }
            );
        });
    }

    // Task operations
    async createTask(columnId, title, description, assignedTo, priority, dueDate, createdBy) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'INSERT INTO tasks (column_id, title, description, assigned_to, priority, due_date, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
                [columnId, title, description, assignedTo, priority, dueDate, createdBy],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.lastID);
                }
            );
        });
    }

    async getTasks(columnId) {
        return new Promise((resolve, reject) => {
            this.db.all(
                'SELECT * FROM tasks WHERE column_id = ? ORDER BY created_at DESC',
                [columnId],
                (err, rows) => {
                    if (err) reject(err);
                    else resolve(rows);
                }
            );
        });
    }

    async moveTask(taskId, newColumnId) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'UPDATE tasks SET column_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
                [newColumnId, taskId],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.changes);
                }
            );
        });
    }

    async deleteTask(taskId) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'DELETE FROM tasks WHERE id = ?',
                [taskId],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.changes);
                }
            );
        });
    }

    // Member operations
    async addGuildMember(guildId, userId, username, isAdmin = false) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'INSERT OR REPLACE INTO guild_members (guild_id, user_id, username, is_admin) VALUES (?, ?, ?, ?)',
                [guildId, userId, username, isAdmin],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.lastID);
                }
            );
        });
    }

    async isGuildAdmin(guildId, userId) {
        return new Promise((resolve, reject) => {
            this.db.get(
                'SELECT is_admin FROM guild_members WHERE guild_id = ? AND user_id = ?',
                [guildId, userId],
                (err, row) => {
                    if (err) reject(err);
                    else resolve(row ? row.is_admin : false);
                }
            );
        });
    }


    close() {
        this.db.close();
    }
}

module.exports = Database;
