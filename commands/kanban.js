const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('kanban')
        .setDescription('Kanban board management commands')
        .addSubcommand(subcommand =>
            subcommand
                .setName('create-board')
                .setDescription('Create a new kanban board')
                .addStringOption(option =>
                    option.setName('name')
                        .setDescription('Board name')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('description')
                        .setDescription('Board description')
                        .setRequired(false)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('list-boards')
                .setDescription('List all kanban boards'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('show-board')
                .setDescription('Display a kanban board')
                .addIntegerOption(option =>
                    option.setName('board-id')
                        .setDescription('Board ID to display')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('add-column')
                .setDescription('Add a column to a board')
                .addIntegerOption(option =>
                    option.setName('board-id')
                        .setDescription('Board ID')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('name')
                        .setDescription('Column name')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('color')
                        .setDescription('Column color (hex code)')
                        .setRequired(false)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('add-task')
                .setDescription('Add a task to a column')
                .addIntegerOption(option =>
                    option.setName('board-id')
                        .setDescription('Board ID')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('column')
                        .setDescription('Column name')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('title')
                        .setDescription('Task title')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('description')
                        .setDescription('Task description')
                        .setRequired(false))
                .addUserOption(option =>
                    option.setName('assign-to')
                        .setDescription('Assign task to user')
                        .setRequired(false))
                .addStringOption(option =>
                    option.setName('priority')
                        .setDescription('Task priority')
                        .setRequired(false)
                        .addChoices(
                            { name: 'Low', value: 'low' },
                            { name: 'Medium', value: 'medium' },
                            { name: 'High', value: 'high' },
                            { name: 'Critical', value: 'critical' }
                        )))
        .addSubcommand(subcommand =>
            subcommand
                .setName('move-task')
                .setDescription('Move a task to different column')
                .addIntegerOption(option =>
                    option.setName('task-id')
                        .setDescription('Task ID to move')
                        .setRequired(true))
                .addIntegerOption(option =>
                    option.setName('board-id')
                        .setDescription('Board ID')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('to-column')
                        .setDescription('Target column name')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('delete-task')
                .setDescription('Delete a task')
                .addIntegerOption(option =>
                    option.setName('task-id')
                        .setDescription('Task ID to delete')
                        .setRequired(true)))

    ,
    async execute(interaction, db) {
        const subcommand = interaction.options.getSubcommand();

        switch (subcommand) {
            case 'create-board':
                await this.createBoard(interaction, db);
                break;
            case 'list-boards':
                await this.listBoards(interaction, db);
                break;
            case 'show-board':
                await this.showBoard(interaction, db);
                break;
            case 'add-column':
                await this.addColumn(interaction, db);
                break;
            case 'add-task':
                await this.addTask(interaction, db);
                break;
            case 'move-task':
                await this.moveTask(interaction, db);
                break;
            case 'delete-task':
                await this.deleteTask(interaction, db);
                break;
            case 'delete-board':
                await interaction.reply({ content: '❌ Unknown subcommand!', ephemeral: true });
        }
    },

    async createBoard(interaction, db) {
        const name = interaction.options.getString('name');
        const description = interaction.options.getString('description') || '';

        try {
            const boardId = await db.createBoard(
                interaction.guild.id,
                name,
                description,
                interaction.user.id
            );

            // Create default columns
            await db.createColumn(boardId, 'Backlog', 1, '#FF6B6B');
            await db.createColumn(boardId, 'In Progress', 2, '#4ECDC4');
            await db.createColumn(boardId, 'Paused', 3, '#FFA500');
            await db.createColumn(boardId, 'Completed', 4, '#45B7D1');

            const embed = new EmbedBuilder()
                .setTitle('✅ Board Created Successfully!')
                .setDescription(`**${name}**\n${description}`)
                .addFields(
                    { name: 'Board ID', value: boardId.toString(), inline: true },
                    { name: 'Default Columns', value: 'Backlog, In Progress, Paused, Completed', inline: true }
                )
                .setColor('#00FF00')
                .setTimestamp();

            await interaction.reply({ embeds: [embed] });
        } catch (error) {
            console.error('Error creating board:', error);
            await interaction.reply({ content: '❌ Failed to create board!', ephemeral: true });
        }
    },

    async listBoards(interaction, db) {
        try {
            const boards = await db.getBoards(interaction.guild.id);

            if (boards.length === 0) {
                await interaction.reply({ content: '📋 No boards found! Use `/kanban create-board` to create one.', ephemeral: true });
                return;
            }

            const embed = new EmbedBuilder()
                .setTitle('📋 Kanban Boards')
                .setDescription(`Found ${boards.length} board(s) in this server`)
                .setColor('#5865F2')
                .setTimestamp();

            boards.forEach(board => {
                embed.addFields({
                    name: `${board.name} (ID: ${board.id})`,
                    value: `${board.description || 'No description'}\nCreated: <t:${Math.floor(new Date(board.created_at).getTime() / 1000)}:R>`,
                    inline: false
                });
            });

            await interaction.reply({ embeds: [embed] });
        } catch (error) {
            console.error('Error listing boards:', error);
            await interaction.reply({ content: '❌ Failed to list boards!', ephemeral: true });
        }
    },

    async showBoard(interaction, db) {
        const boardId = interaction.options.getInteger('board-id');

        try {
            const board = await db.getBoard(boardId, interaction.guild.id);
            if (!board) {
                await interaction.reply({ content: '❌ Board not found!', ephemeral: true });
                return;
            }

            const columns = await db.getColumns(boardId);
            if (columns.length === 0) {
                await interaction.reply({ content: '❌ No columns found in this board!', ephemeral: true });
                return;
            }

            const embed = new EmbedBuilder()
                .setTitle(`📋 ${board.name}`)
                .setDescription(board.description || 'No description')
                .setColor('#5865F2')
                .setTimestamp();

            for (const column of columns) {
                const tasks = await db.getTasks(column.id);
                let columnValue = '';

                if (tasks.length === 0) {
                    columnValue = '*No tasks*';
                } else {
                    columnValue = tasks.map(task => {
                        const priority = this.getPriorityEmoji(task.priority);
                        const assignee = task.assigned_to ? ` (👤 <@${task.assigned_to}>)` : '';
                        return `${priority} **${task.title}** (ID: ${task.id})${assignee}`;
                    }).join('\n');
                }

                embed.addFields({
                    name: `${column.name} (${tasks.length})`,
                    value: columnValue,
                    inline: true
                });
            }

            // Add action buttons
            const row = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId(`refresh_board_${boardId}`)
                        .setLabel('🔄 Refresh')
                        .setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder()
                        .setCustomId(`add_task_${boardId}`)
                        .setLabel('➕ Quick Add Task')
                        .setStyle(ButtonStyle.Primary)
                );

            await interaction.reply({ embeds: [embed], components: [row] });
        } catch (error) {
            console.error('Error showing board:', error);
            await interaction.reply({ content: '❌ Failed to display board!', ephemeral: true });
        }
    },

    async addColumn(interaction, db) {
        const boardId = interaction.options.getInteger('board-id');
        const name = interaction.options.getString('name');
        const color = interaction.options.getString('color') || '#5865F2';

        try {
            const board = await db.getBoard(boardId, interaction.guild.id);
            if (!board) {
                await interaction.reply({ content: '❌ Board not found!', ephemeral: true });
                return;
            }

            const columns = await db.getColumns(boardId);
            const position = columns.length + 1;

            await db.createColumn(boardId, name, position, color);

            const embed = new EmbedBuilder()
                .setTitle('✅ Column Added!')
                .setDescription(`Added column **${name}** to board **${board.name}**`)
                .setColor(color)
                .setTimestamp();

            await interaction.reply({ embeds: [embed] });
        } catch (error) {
            console.error('Error adding column:', error);
            await interaction.reply({ content: '❌ Failed to add column!', ephemeral: true });
        }
    },

    async addTask(interaction, db) {
        const boardId = interaction.options.getInteger('board-id');
        const columnName = interaction.options.getString('column');
        const title = interaction.options.getString('title');
        const description = interaction.options.getString('description') || '';
        const assignTo = interaction.options.getUser('assign-to');
        const priority = interaction.options.getString('priority') || 'medium';

        try {
            const board = await db.getBoard(boardId, interaction.guild.id);
            if (!board) {
                await interaction.reply({ content: '❌ Board not found!', ephemeral: true });
                return;
            }

            const columns = await db.getColumns(boardId);
            const column = columns.find(col => col.name.toLowerCase() === columnName.toLowerCase());
            
            if (!column) {
                await interaction.reply({ content: `❌ Column "${columnName}" not found!`, ephemeral: true });
                return;
            }

            const taskId = await db.createTask(
                column.id,
                title,
                description,
                assignTo ? assignTo.id : null,
                priority,
                null,
                interaction.user.id
            );

            const priorityEmoji = this.getPriorityEmoji(priority);
            const assigneeText = assignTo ? `\n👤 **Assigned to:** ${assignTo.username}` : '';

            const embed = new EmbedBuilder()
                .setTitle('✅ Task Created!')
                .setDescription(`${priorityEmoji} **${title}**\n📝 ${description}${assigneeText}`)
                .addFields(
                    { name: 'Task ID', value: taskId.toString(), inline: true },
                    { name: 'Column', value: column.name, inline: true },
                    { name: 'Priority', value: priority.charAt(0).toUpperCase() + priority.slice(1), inline: true }
                )
                .setColor(column.color)
                .setTimestamp();

            await interaction.reply({ embeds: [embed] });
        } catch (error) {
            console.error('Error adding task:', error);
            await interaction.reply({ content: '❌ Failed to add task!', ephemeral: true });
        }
    },

    async moveTask(interaction, db) {
        const taskId = interaction.options.getInteger('task-id');
        const boardId = interaction.options.getInteger('board-id');
        const toColumnName = interaction.options.getString('to-column');

        try {
            const board = await db.getBoard(boardId, interaction.guild.id);
            if (!board) {
                await interaction.reply({ content: '❌ Board not found!', ephemeral: true });
                return;
            }

            const columns = await db.getColumns(boardId);
            const targetColumn = columns.find(col => col.name.toLowerCase() === toColumnName.toLowerCase());
            
            if (!targetColumn) {
                await interaction.reply({ content: `❌ Column "${toColumnName}" not found!`, ephemeral: true });
                return;
            }

            const result = await db.moveTask(taskId, targetColumn.id);
            
            if (result === 0) {
                await interaction.reply({ content: '❌ Task not found!', ephemeral: true });
                return;
            }

            const embed = new EmbedBuilder()
                .setTitle('✅ Task Moved!')
                .setDescription(`Task ID ${taskId} moved to **${targetColumn.name}**`)
                .setColor(targetColumn.color)
                .setTimestamp();

            await interaction.reply({ embeds: [embed] });
        } catch (error) {
            console.error('Error moving task:', error);
            await interaction.reply({ content: '❌ Failed to move task!', ephemeral: true });
        }
    },

    async deleteTask(interaction, db) {
        const taskId = interaction.options.getInteger('task-id');

        try {
            const result = await db.deleteTask(taskId);
            
            if (result === 0) {
                await interaction.reply({ content: '❌ Task not found!', ephemeral: true });
                return;
            }

            const embed = new EmbedBuilder()
                .setTitle('✅ Task Deleted!')
                .setDescription(`Task ID ${taskId} has been deleted`)
                .setColor('#FF0000')
                .setTimestamp();

            await interaction.reply({ embeds: [embed] });
        } catch (error) {
            console.error('Error deleting task:', error);
            await interaction.reply({ content: '❌ Failed to delete task!', ephemeral: true });
        }
    },

    getPriorityEmoji(priority) {
        const emojis = {
            low: '🟢',
            medium: '🟡',
            high: '🟠',
            critical: '🔴'
        };
        return emojis[priority] || '⚪';
    }
};
