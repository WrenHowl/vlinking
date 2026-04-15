const { Client, Partials, Collection, GatewayIntentBits } = require('discord.js');
const mysql = require('mysql2/promise');
const fs = require('node:fs');
const path = require('node:path');
const { database, discord } = require("./config/secret.json");
const bot = new Client({
    allowedMentions: { parse: ['users', 'roles'], repliedUser: true },
    intents: [
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildModeration,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildInvites,
        GatewayIntentBits.GuildModeration,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.GuildIntegrations,
    ],
    partials: [
        Partials.Message,
        Partials.Channel,
        Partials.Reaction
    ]
});

const db = mysql.createPool({
    host: database.host,
    port: database.port,
    user: database.username,
    password: database.password,
    database: "cherylbo_servers",
    waitForConnections: true,
    connectionLimit: 100,
});

// Check if there is any error while loading the database.
db.on('error', (error) => {
    return console.error(`${new Date().toLocaleString()} → MySQL error`, error);
});

// Check if there is any error while closing connection of the database.
db.on('close', (error) => {
    return console.error(`${new Date().toLocaleString()} → MySQL close`, error);
});

module.exports = { bot, db };

bot.commands = new Collection();

const commandsPath = path.join(__dirname, 'commands');
const commandsFiles = fs.readdirSync(commandsPath);

for (folder of commandsFiles) {
    const commandsPath = path.join(__dirname, `commands/${folder}`);
    const commandsFilter = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

    for (file of commandsFilter) {
        const filesPath = path.join(commandsPath, file);
        const command = require(filesPath);

        if ('data' in command && 'execute' in command) {
            bot.commands.set(command.data.name, command);
        } else {
            console.log(`[WARNING] The command at ${filesPath} is missing a required "data" or "execute" property.`);
        }
    }
}

const eventsPath = path.join(__dirname, 'events');
const eventsFiles = fs.readdirSync(eventsPath);

for (folder of eventsFiles) {
    const eventsPath = path.join(__dirname, `events/${folder}`);
    const eventsFilter = fs.readdirSync(eventsPath).filter(file => file.endsWith('.js'));

    for (file of eventsFilter) {
        const filesPath = path.join(eventsPath, file);
        const event = require(filesPath);

        if (event.once) {
            bot.once(event.name, (...args) => event.execute(...args));
            continue;
        }

        bot.on(event.name, (...args) => event.execute(...args));
    }
}

bot.login(discord.token);