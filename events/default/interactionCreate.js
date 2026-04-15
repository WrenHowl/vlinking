const { Events, MessageFlags } = require('discord.js');

module.exports = {
    name: Events.InteractionCreate,
    once: false,
    async execute(interaction) {
        if (!interaction.guild || !interaction.isCommand()) return;

        const command = interaction.client.commands.get(interaction.commandName);

        if (!command) {
            console.error(`No command matching ${interaction.commandName}.`)
        }

        try {
            await command.execute(interaction);
        } catch (error) {
            console.error(error)

            interaction.reply({
                content: "There was an error while trying to execute this commmand.",
                flags: MessageFlags.Ephemeral
            })
        }
    },
};