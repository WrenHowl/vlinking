const { REST, Routes } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');
const { discord } = require('./config/secret.json');

const commands = [];
const commandsPath = path.join(__dirname, 'commands');
const commandsFiles = fs.readdirSync(commandsPath);

for (folder of commandsFiles) {
	const commandsPath = path.join(__dirname, `commands/${folder}`);
	const commandsFilter = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

	for (file of commandsFilter) {
		const filesPath = path.join(commandsPath, file);
		const command = require(filesPath);

		if ('data' in command && 'execute' in command) {
			commands.push(command.data.toJSON());
		} else {
			console.error(`Unable to add ${filesPath}`);
		}
	}
}

const rest = new REST().setToken(discord.token);

(async () => {
	try {
		console.log(`Started refreshing ${commands.length} application (/) commands.`);
		const data = await rest.put(Routes.applicationGuildCommands(discord.botId, discord.guildId), { body: commands });
		console.log(`Successfully reloaded ${data.length} application (/) commands.`);
	} catch (error) {
		console.error(error);
	}
})();