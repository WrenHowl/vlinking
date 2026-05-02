const { Events, ActivityType } = require('discord.js');
const fs = require('node:fs').promises;
const readline = require('node:readline');
const { vrchat } = require('../../config/secret.json');
const { bot } = require('../../index');
let { authToken, twofaToken } = require('../../data/authToken.json')

const endpoint = 'https://api.vrchat.cloud/api/1';
const pipeline = 'wss://pipeline.vrchat.cloud';
const userAgent = 'VLinking/0.0.1';

module.exports = {
    endpoint, userAgent,
    name: Events.ClientReady,
    once: true,
    async execute() {
        // Change the status of the bot 
        function setStatus(response) {
            if (response.status === 200) {
                botStatus = 'online';
                botActivity = 'Running beta 1.0.0';
            } else {
                botStatus = 'invisible';
                botActivity = ' ';
            }

            bot.user.setStatus(botStatus)
            bot.user.setActivity(botActivity, { type: ActivityType.Custom });

            return console.log('Logged In!')
        }

        // Auth the bot
        let auth = await fetch(`${endpoint}/auth/user`, {
            method: 'GET',
            headers: {
                'Authorization': `Basic ${Buffer.from(`${vrchat.username}:${vrchat.password}`).toString('base64')}`,
                'cookie': `twoFactorAuth=${twofaToken}`,
                'User-Agent': userAgent,
            },
            credentials: 'include'
        });

        const response = await auth.json();

        // Save the cookie in JSON file
        let cookie = auth.headers.get('set-cookie');

        const thToken = /auth=([^;]+)/.exec(cookie)?.[1];
        const thExpire = Math.floor(new Date(/Expires=([^;]+)/.exec(cookie)?.[1]).getTime() / 1000);

        const dataFile = await fs.readFile('./data/authToken.json');
        const data = JSON.parse(dataFile);

        data.authToken = thToken;
        data.authToken_expiresIn = thExpire;
        await fs.writeFile('./data/authToken.json', JSON.stringify(data), callback => { });

        // Check if the auth requires 2FA
        if (response.requiresTwoFactorAuth) {
            const fa = readline.createInterface({
                input: process.stdin,
                output: process.stdout,
            });

            fa.question('Code : ', async (response) => {
                fa.close();

                auth = await fetch(`${endpoint}/auth/twofactorauth/emailotp/verify`, {
                    method: 'POST',
                    body: JSON.stringify({ code: response }),
                    headers: {
                        'cookie': `auth=${authToken}`,
                        'Content-Type': 'application/json',
                        'User-Agent': userAgent,
                    },
                });

                const emailResponse = await emailotp.json();

                cookie = auth.headers.get('set-cookie');

                const faToken = /twoFactorAuth=([^;]+)/.exec(cookie)?.[1];
                const faExpire = Math.floor(new Date(/Expires=([^;]+)/.exec(cookie)?.[1]).getTime() / 1000);

                if (emailResponse.error) {
                    return console.error(emailResponse)
                }

                data.twofaToken = faToken;
                data.twofaToken_expiresIn = faExpire;
                await fs.writeFile('./data/authToken.json', JSON.stringify(data), callback => { });
            })
        }

        setStatus(auth);

        const readFile = await fs.readFile('./data/authToken.json', 'utf8');
        authToken = JSON.parse(readFile).authToken;

        const connection = new WebSocket(`${pipeline}/?authToken=${authToken}`);
        console.log(connection.url)

        connection.addEventListener('open', event => {
            console.log('Connected to websocket.');
        });

        connection.addEventListener('error', error => {
            console.error('Websocket error:', error);
        });
    },
};