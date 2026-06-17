const express = require("express");
const { EmbedBuilder, WebhookClient } = require("discord.js");

const app = express();
app.use(express.json());

const WEBHOOK_URL = process.env.WEBHOOK_URL;
const AUTH_KEY = process.env.AUTH_KEY;

app.post("/log", async (req, res) => {
    if (req.headers["x-auth-key"] !== AUTH_KEY) {
        return res.status(403).json({ error: "Unauthorized" });
    }

    const { type, player, reason, duration, offence } = req.body;

    try {
        const webhook = new WebhookClient({ url: WEBHOOK_URL });
        let embed;

        if (type === "warn") {
            embed = new EmbedBuilder()
                .setTitle("⚠️ Spam Warning")
                .setDescription(`**${player}** was warned for spamming.`)
                .setColor(0xFFA500)
                .addFields(
                    { name: "👤 Player", value: player, inline: true },
                    { name: "📋 Reason", value: reason, inline: true },
                    { name: "⚠️ Next offence", value: "1 minute mute", inline: true }
                )
                .setThumbnail(`https://minotar.net/avatar/${player}/64`)
                .setTimestamp()
                .setFooter({ text: "AntiSpam System" });

        } else if (type === "mute") {
            embed = new EmbedBuilder()
                .setTitle("🔇 Player Muted")
                .setDescription(`**${player}** was muted for spamming.`)
                .setColor(0xED4245)
                .addFields(
                    { name: "👤 Player", value: player, inline: true },
                    { name: "📋 Reason", value: reason, inline: true },
                    { name: "⏱️ Duration", value: `${duration} minute(s)`, inline: true },
                    { name: "🔢 Offence #", value: `${offence}`, inline: true }
                )
                .setThumbnail(`https://minotar.net/avatar/${player}/64`)
                .setTimestamp()
                .setFooter({ text: "AntiSpam System • Escalating mutes active" });

        } else if (type === "unmute") {
            embed = new EmbedBuilder()
                .setTitle("✅ Player Unmuted")
                .setDescription(`**${player}** was unmuted.`)
                .setColor(0x57F287)
                .addFields(
                    { name: "👤 Player", value: player, inline: true },
                    { name: "🛡️ Unmuted by", value: reason, inline: true }
                )
                .setThumbnail(`https://minotar.net/avatar/${player}/64`)
                .setTimestamp()
                .setFooter({ text: "AntiSpam System" });
        }

        if (embed) {
            await webhook.send({
                username: "AntiSpam Bot",
                embeds: [embed]
            });
        }

        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed" });
    }
});

app.get("/", (req, res) => res.send("AntiSpam bot is running!"));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Listening on port ${PORT}`));
