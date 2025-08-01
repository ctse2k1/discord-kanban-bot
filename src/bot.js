const { Client, GatewayIntentBits, Collection, REST, Routes } = require('discord.js');
const Database = require('./database');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

class KanbanBot {
    constructor() {
        this.client = new Client({
            intents: [
                GatewayIntentBits.Guilds
            ]
        });

        this.db = new Database();
        this.commands = new Collection();
        this.loadCommands();
        this.setupEventHandlers();
    }

    loadCommands() {
        const commandsPath = path.join(__dirname, '..', 'commands');
        const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

        for (const file of commandFiles) {
            const filePath = path.join(commandsPath, file);
            const command = require(filePath);
            
            if ('data' in command && 'execute' in command) {
                this.commands.set(command.data.name, command);
            } else {
                console.log(`[WARNING] The command at ${filePath} is missing a required "data" or "execute" property.`);
            }
        }
    }

    setupEventHandlers() {
        this.client.once('ready', () => {
            console.log(`✅ ${this.client.user.tag} is online and ready!`);
            console.log(`📊 Serving ${this.client.guilds.cache.size} servers`);
            this.registerSlashCommands();
        });

        this.client.on('guildCreate', async (guild) => {
            console.log(`📥 Joined new guild: ${guild.name} (${guild.id})`);
            await this.db.addGuild(guild.id, guild.name);
            
            // Add guild owner as admin (simplified without member cache)
            await this.db.addGuildMember(guild.id, guild.ownerId, 'Guild Owner', true);
        });

        this.client.on('interactionCreate', async (interaction) => {
            if (!interaction.isChatInputCommand()) return;

            const command = this.commands.get(interaction.commandName);
            if (!command) {
                console.error(`No command matching ${interaction.commandName} was found.`);
                return;
            }

            try {
                // Ensure guild and user are in database
                await this.db.addGuild(interaction.guild.id, interaction.guild.name);
                await this.db.addGuildMember(
                    interaction.guild.id, 
                    interaction.user.id, 
                    interaction.user.username,
                    interaction.member.permissions.has('Administrator')
                );

                await command.execute(interaction, this.db);
            } catch (error) {
                console.error('Error executing command:', error);
                
                const errorMessage = {
                    content: '❌ There was an error while executing this command!',
                    ephemeral: true
                };

                if (interaction.replied || interaction.deferred) {
                    await interaction.followUp(errorMessage);
                } else {
                    await interaction.reply(errorMessage);
                }
            }
        });

        this.client.on('error', (error) => {
            console.error('Discord client error:', error);
        });
    }

    async registerSlashCommands() {
        const commands = [];
        for (const command of this.commands.values()) {
            commands.push(command.data.toJSON());
        }

        const rest = new REST().setToken(process.env.DISCORD_TOKEN);

        try {
            console.log(`🔄 Started refreshing ${commands.length} application (/) commands.`);

            // Register commands globally
            const data = await rest.put(
                Routes.applicationCommands(process.env.CLIENT_ID),
                { body: commands },
            );

            console.log(`✅ Successfully reloaded ${data.length} application (/) commands.`);
        } catch (error) {
            console.error('Error registering slash commands:', error);
        }
    }

    async start() {
        try {
            
            await this.client.login(process.env.DISCORD_TOKEN);
        } catch (error) {
            console.error('Failed to start bot:', error);
            process.exit(1);
        }
    }

    async stop() {
        console.log('🔄 Shutting down bot...');
        await this.client.destroy();
        await this.db.close();
        console.log('✅ Bot shutdown complete');
    }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
    if (bot) {
        await bot.stop();
    }
    process.exit(0);
});

process.on('SIGTERM', async () => {
    if (bot) {
        await bot.stop();
    }
    process.exit(0);
});

// Start the bot
const bot = new KanbanBot();
bot.start();

module.exports = KanbanBot;
