const { SlashCommandBuilder } = require('@discordjs/builders');

module.exports = {
    data: new SlashCommandBuilder()
        .setName("lookup")
        .setDescription("Lookup information about a user on VRChat")
        .addUserOption(option => option
            .setName("user")
            .setDescription("User to lookup information")
            .setRequired(true)),
    execute: async (interaction) => {
    }
};