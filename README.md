# Discord Kanban Bot

A powerful Discord bot that brings Kanban board functionality to your Discord servers with full multi-team support. Each Discord server gets its own isolated set of boards and data.

## 🚀 Features

### Core Kanban Functionality
- ✅ Create and manage multiple Kanban boards per server
- 📋 Customizable columns with colors
- 🎯 Task management (create, move, edit, delete)
- 👥 Task assignment to team members
- 🎨 Priority levels (Low, Medium, High, Critical)
- 📊 Interactive board display with real-time updates

### Multi-Team Support
- 🏢 Complete data isolation per Discord server
- 🔒 Server-specific permissions
- 👑 Admin controls for team management
- 📈 Scalable architecture for multiple teams

### User Experience
- ⚡ Modern slash commands interface
- 🎨 Rich embeds with color-coded columns
- 🔄 Interactive buttons for quick actions
- 📱 Mobile-friendly Discord integration

## 📦 Installation

### Prerequisites
- Node.js 16.0.0 or higher
- A Discord application and bot token
- SQLite3 (included in dependencies)

### Setup Steps

1. **Clone and Install**
   ```bash
   git clone <your-repo-url>
   cd discord-kanban-bot
   npm install
   ```

2. **Create Discord Application**
   - Go to [Discord Developer Portal](https://discord.com/developers/applications)
   - Create a new application
   - Go to "Bot" section and create a bot
   - Copy the bot token
   - Copy the application ID (Client ID)

3. **Configure Environment**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` file:
   ```env
   DISCORD_TOKEN=your_bot_token_here
   CLIENT_ID=your_client_id_here
   DB_PATH=./database/kanban.db
   BOT_PREFIX=!
   ```

4. **Invite Bot to Server**
   - Go to OAuth2 > URL Generator in Discord Developer Portal
   - Select scopes: `bot`, `applications.commands`
   - Select permissions: `Send Messages`, `Use Slash Commands`, `Embed Links`
   - Use generated URL to invite bot

5. **Start the Bot**
   ```bash
   npm start
   ```

## 🎮 Commands

### Board Management
- `/kanban create-board <name> [description]` - Create a new Kanban board
- `/kanban list-boards` - List all boards in the server
- `/kanban show-board <board-id>` - Display a specific board
- `/kanban add-column <board-id> <name> [color]` - Add a column to a board

### Task Management
- `/kanban add-task <board-id> <column> <title> [description] [assign-to] [priority]` - Create a new task
- `/kanban move-task <task-id> <board-id> <to-column>` - Move task between columns
- `/kanban delete-task <task-id>` - Delete a task

## 🏗️ Architecture

### Database Schema
```
guilds -> boards -> columns -> tasks
                 -> guild_members
```

### Multi-Team Isolation
- Each Discord server (guild) has completely separate data
- Board IDs are unique globally but filtered by guild
- User permissions are managed per guild
- No data leakage between different teams/servers

### File Structure
```
discord-kanban-bot/
├── src/
│   ├── bot.js          # Main bot logic and event handlers
│   └── database.js     # Database operations and schema
├── commands/
│   └── kanban.js       # All Kanban slash commands
├── database/
│   └── kanban.db       # SQLite database (auto-created)
├── .env                # Environment configuration
├── package.json        # Node.js dependencies
└── README.md          # This file
```

## 🎯 Usage Examples

### Creating Your First Board
```
/kanban create-board name:"Sprint Planning" description:"Q4 2024 Sprint Board"
```

### Adding Custom Columns
```
/kanban add-column board-id:1 name:"Code Review" color:#FF6B6B
/kanban add-column board-id:1 name:"Testing" color:#4ECDC4
```

### Creating Tasks
```
/kanban add-task board-id:1 column:"To Do" title:"Implement user authentication" priority:high assign-to:@developer
```

### Moving Tasks
```
/kanban move-task task-id:5 board-id:1 to-column:"In Progress"
```

## 🔧 Configuration

### Environment Variables
- `DISCORD_TOKEN` - Your Discord bot token
- `CLIENT_ID` - Your Discord application client ID
- `DB_PATH` - Path to SQLite database file
- `BOT_PREFIX` - Command prefix (for future text commands)

### Database Configuration
The bot uses SQLite for data storage with the following benefits:
- No external database server required
- Automatic backups possible by copying the .db file
- High performance for small to medium teams
- Easy migration to other databases if needed

## 🚀 Deployment

### Local Development
```bash
npm run dev  # Uses --watch flag for auto-restart
```

### Production Deployment
1. **VPS/Server Deployment**
   ```bash
   npm install --production
   npm start
   ```

2. **Process Management (PM2)**
   ```bash
   npm install -g pm2
   pm2 start src/bot.js --name kanban-bot
   pm2 startup
   pm2 save
   ```

3. **Docker Deployment**
   ```dockerfile
   FROM node:18-alpine
   WORKDIR /app
   COPY package*.json ./
   RUN npm install --production
   COPY . .
   CMD ["npm", "start"]
   ```

## 🔒 Security & Permissions

### Bot Permissions Required
- Send Messages
- Use Slash Commands
- Embed Links
- Read Message History

### Data Privacy
- All data is stored locally in SQLite
- No external data transmission except to Discord API
- Each server's data is completely isolated
- User IDs are only stored for assignment purposes

## 🐛 Troubleshooting

### Common Issues

1. **Bot not responding to commands**
   - Check bot token is correct
   - Ensure bot has proper permissions
   - Verify slash commands are registered

2. **Database errors**
   - Check database directory permissions
   - Ensure SQLite3 is properly installed
   - Verify DB_PATH in .env file

3. **Commands not appearing**
   - Wait up to 1 hour for global command registration
   - Check CLIENT_ID is correct
   - Restart bot after command changes

### Debug Mode
Set `NODE_ENV=development` for additional logging.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Create an issue on GitHub
- Check the troubleshooting section
- Review Discord.js documentation for Discord-specific issues

---

**Made with ❤️ for Discord communities who love organized project management!**
