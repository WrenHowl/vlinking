const { MessageFlags, EmbedBuilder, ButtonStyle } = require('discord.js');
const { SlashCommandBuilder, ActionRowBuilder } = require('@discordjs/builders');
const { bot, db } = require('../../index');
const { endpoint, userAgent } = require('../../events/default/clientReady');
const { authToken } = require('../../data/authToken.json');
const { ButtonBuilder } = require('@discordjs/builders');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('link')
        .setDescription('Link your discord profile with your VRChat profile')
        .addStringOption(option => option
            .setName('user')
            .setDescription('VRChat account to link')
            .setRequired(true)),
    execute: async (interaction) => {
        const userInput = interaction.options.getString('user');

        const userLookup = await fetch(`${endpoint}/users?search=${userInput}&n=1`, {
            method: 'GET',
            headers: {
                'cookie': `auth=${authToken}`,
                'User-Agent': userAgent,
            },
        });

        const userLookup_response = await userLookup.json();

        const embed = new EmbedBuilder()
            .setDescription('Are you sure `' + userLookup_response[0].displayName + '` is your account?')
            .setColor('Yellow')

        const embedButton = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('confirmAccount')
                    .setLabel('Confirm')
                    .setStyle(ButtonStyle.Success)
            )
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('cancelAccount')
                    .setLabel('Cancel')
                    .setStyle(ButtonStyle.Danger)
            )

        const comfirmationMessage = await interaction.reply({
            embeds: [embed],
            components: [embedButton],
            flags: MessageFlags.Ephemeral,
            withResponse: true,
        });

        const collectorFilter = (i) => i.user.id === interaction.user.id;

        try {
            const confirmation = await comfirmationMessage.resource.message.awaitMessageComponent({ filter: collectorFilter, time: 60_000 })

            switch (true) {
                case confirmation.customId === 'confirmAccount':
                    const friendRequest = await fetch(`${endpoint}/user/${userLookup_response[0].id}/friendRequest`, {
                        method: 'POST',
                        headers: {
                            'cookie': `auth=${authToken}`,
                            'User-Agent': userAgent,
                        },
                    });

                    const friendRequest_response = await friendRequest.json();

                    const friendRequest_button = new ActionRowBuilder()
                        .addComponents(
                            new ButtonBuilder()
                                .setLabel('VRChat')
                                .setURL("https://vrchat.com/home/user/usr_0524899e-8761-49da-871e-5dc6ba6a2a7d")
                                .setStyle(ButtonStyle.Link)
                        )

                    switch (true) {
                        case friendRequest_response.error.message === "This user has already been sent a friend request":
                            embed.setDescription("Looks like I've already sent you a friend request, please accept it to continue the linking process! Once you accept my friend request wait 2-5 minutes for changes to take effect.");

                            break;
                        case friendRequest_response.error.message === "Users are already friends":
                            embed.setDescription("We're already friends! That's awesome, but you'll need to unfriend me and wait for me to send you a friend request. Please unfriend me and retry linking your account!");
                            embed.setColor('Red');

                            break;
                        case friendRequest_response.error:
                            embed.setDescription("Looks like I've ran into an unusual error :/");
                            embed.setColor('Red');
                            friendRequest_button = "";

                            console.log(friendRequest_response.error)

                            break;
                        default:
                            embed.setDescription("I've sent you a friend request! Please accept it, once you accept my friend request wait 2-5 minutes for changes to take effect.");
                    }

                    await confirmation.update({
                        embeds: [embed],
                        components: [friendRequest_button]
                    });

                    break;
                default:
                    embed.setDescription('Account verification cancelled, please try again by sending a new command!');
                    embed.setColor('Red');

                    await confirmation.update({
                        embeds: [embed],
                        components: []
                    })

                    break;
            }
        } catch (error) {
            console.log(error)
            await interaction.editReply({
                content: 'Confirmation not received within 1 minute, cancelling the verification process.',
                embeds: [],
                components: []
            });
        }

        const request = await db.getConnection();

        await request.query(
            `INSERT INTO user_vrchat (user_id, vrchat_userId) VALUES (?, ?)
            ON DUPLICATE KEY UPDATE user_vrchat=user_vrchat`,
            [
                interaction.user.id,
                userLookup_response[0].id
            ]
        );

        db.releaseConnection(request);
    }
};