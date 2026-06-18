const express = require("express");
const { EmbedBuilder, WebhookClient } = require("discord.js");

const app = express();
app.use(express.json());

const WEBHOOK_URL = process.env.WEBHOOK_URL;
const AUTH_KEY = process.env.AUTH_KEY;
const MC_SERVER_URL = process.env.MC_SERVER_URL;
const MC_AUTH_KEY = process.env.MC_AUTH_KEY;

// Handle Discord slash-style commands via HTTP from a separate bot
app.post("/command", async (req, res) => {
    if (req.headers["x-auth-key"] !== AUTH_KEY) return res.status(403).json({ error: "Unauthorized" });

    const { command, player, duration } = req.body;
    if (!MC_SERVER_URL) return res.status(500).json({ error: "MC_SERVER_URL not set" });

    try {
        const fetch = (await import("node-fetch")).default;
        let body;
        if (command === "mute") body = JSON.stringify({ action: "mute", player, duration });
        else if (command === "unmute") body = JSON.stringify({ action: "unmute", player });
        else if (command === "reset") body = JSON.stringify({ action: "reset", player });
        else return res.status(400).json({ error: "Unknown command" });

        const response = await fetch(MC_SERVER_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-auth-key": MC_AUTH_KEY },
            body
        });
        const data = await response.json();
        res.json(data);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.post("/log", async (req, res) => {
    if (req.headers["x-auth-key"] !== AUTH_KEY) return res.status(403).json({ error: "Unauthorized" });

    const { type, player, reason, duration, admin } = req.body;

    try {
        const webhook = new WebhookClient({ url: WEBHOOK_URL });
        let embed;
        let color;

        if (type === "warn") {
            color = 0xFFA500;
            embed = new EmbedBuilder()
                .setTitle("⚠️ Spam Warning")
                .setDescription(`**${player}** was warned for spamming.`)
                .setColor(color)
                .addFields(
                    { name: "👤 Player", value: player, inline: true },
                    { name: "⚠️ Next offence", value: "3 minute mute", inline: true }
                )
                .setThumbnail(`https://minotar.net/avatar/${player}/64`)
                .setTimestamp()
                .setFooter({ text: "AntiSpam System" });

        } else if (type === "mute") {
            color = 0xED4245;
            embed = new EmbedBuilder()
                .setTitle("🔇 Player Muted")
                .setDescription(`**${player}** was muted.`)
                .setColor(color)
                .addFields(
                    { name: "👤 Player", value: player, inline: true },
                    { name: "📋 Reason", value: reason, inline: true },
                    { name: "⏱️ Duration", value: `${duration} minute(s)`, inline: true }
                )
                .setThumbnail(`https://minotar.net/avatar/${player}/64`)
                .setTimestamp()
                .setFooter({ text: "AntiSpam System" });

        } else if (type === "unmute") {
            embed = new EmbedBuilder()
                .setTitle("✅ Player Unmuted")
                .setDescription(`**${player}** was unmuted by **${admin}**.`)
                .setColor(0x57F287)
                .addFields(
                    { name: "👤 Player", value: player, inline: true },
                    { name: "🛡️ Admin", value: admin, inline: true }
                )
                .setThumbnail(`https://minotar.net/avatar/${player}/64`)
                .setTimestamp()
                .setFooter({ text: "AntiSpam System" });

        } else if (type === "reset") {
            embed = new EmbedBuilder()
                .setTitle("🔄 Spam Data Reset")
                .setDescription(`**${player}**'s spam data was reset by **${admin}**.`)
                .setColor(0x5865F2)
                .addFields(
                    { name: "👤 Player", value: player, inline: true },
                    { name: "🛡️ Admin", value: admin, inline: true }
                )
                .setThumbnail(`https://minotar.net/avatar/${player}/64`)
                .setTimestamp()
                .setFooter({ text: "AntiSpam System" });
        }

        if (embed) await webhook.send({ username: "AntiSpam Bot", embeds: [embed] });
        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed" });
    }
});

app.get("/", (req, res) => res.send("AntiSpam bot is running!"));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Listening on port ${PORT}`));
