const {
  Client,
  GatewayIntentBits,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  EmbedBuilder,
  ChannelType,
  PermissionsBitField,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle
} = require('discord.js');

const sqlite3 = require('sqlite3').verbose();

require('dotenv').config();

const db = new sqlite3.Database('./database.sqlite');

// CREATE TABLE
db.run(`
CREATE TABLE IF NOT EXISTS tickets (
  id INTEGER PRIMARY KEY AUTOINCREMENT
)
`);

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

client.once('ready', () => {
  console.log(`${client.user.tag} is online`);
});

// PANEL
client.on('messageCreate', async message => {

  if (message.author.bot) return;

  if (message.content === '!panel') {

    const embed = new EmbedBuilder()
      .setTitle('⚡ Swappy Exchange')
      .setDescription(
`Select your exchange type below.

💸 INR → Crypto
💰 Crypto → INR
🔄 Crypto → Crypto`
      )
      .setColor('Green');

    const row = new ActionRowBuilder().addComponents(

      new StringSelectMenuBuilder()
        .setCustomId('exchange_select')
        .setPlaceholder('Select exchange type...')
        .addOptions([
          {
            label: 'INR → Crypto',
            value: 'INR_TO_CRYPTO'
          },

          {
            label: 'Crypto → INR',
            value: 'CRYPTO_TO_INR'
          },

          {
            label: 'Crypto → Crypto',
            value: 'CRYPTO_TO_CRYPTO'
          }
        ])

    );

    await message.channel.send({
      embeds: [embed],
      components: [row]
    });

  }

});

// INTERACTIONS
client.on('interactionCreate', async interaction => {

  // SELECT MENU
  if (interaction.isStringSelectMenu()) {

    if (interaction.customId === 'exchange_select') {

      const exchangeType = interaction.values[0];

      const modal = new ModalBuilder()
        .setCustomId(`exchange_modal_${exchangeType}`)
        .setTitle('Exchange Details');

      const amountInput = new TextInputBuilder()
        .setCustomId('amount')
        .setLabel('Enter Amount')
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

      const coinInput = new TextInputBuilder()
        .setCustomId('coin')
        .setLabel('Enter Coin')
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

      const walletInput = new TextInputBuilder()
        .setCustomId('wallet')
        .setLabel('Wallet Address')
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true);

      const paymentInput = new TextInputBuilder()
        .setCustomId('payment')
        .setLabel('Payment Method')
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

      modal.addComponents(
        new ActionRowBuilder().addComponents(amountInput),
        new ActionRowBuilder().addComponents(coinInput),
        new ActionRowBuilder().addComponents(walletInput),
        new ActionRowBuilder().addComponents(paymentInput)
      );

      await interaction.showModal(modal);

    }

  }

  // MODAL SUBMIT
  if (interaction.isModalSubmit()) {

    if (interaction.customId.startsWith('exchange_modal_')) {

      const exchangeType = interaction.customId.replace('exchange_modal_', '');

      const amount = interaction.fields.getTextInputValue('amount');
      const coin = interaction.fields.getTextInputValue('coin');
      const wallet = interaction.fields.getTextInputValue('wallet');
      const payment = interaction.fields.getTextInputValue('payment');

      // CREATE TICKET ID
      db.run(`INSERT INTO tickets DEFAULT VALUES`, function(err) {

        if (err) return console.log(err);

        const ticketId = String(this.lastID).padStart(4, '0');

        // CREATE CHANNEL
        interaction.guild.channels.create({
          name: `exchange-${ticketId}`,
          type: ChannelType.GuildText,

          permissionOverwrites: [

            {
              id: interaction.guild.id,
              deny: [PermissionsBitField.Flags.ViewChannel]
            },

            {
              id: interaction.user.id,
              allow: [
                PermissionsBitField.Flags.ViewChannel,
                PermissionsBitField.Flags.SendMessages
              ]
            }

          ]

        }).then(async channel => {

          const embed = new EmbedBuilder()
            .setTitle('⚡ Exchange Ticket')
            .setDescription(
`🆔 Ticket ID:
${ticketId}

👤 Client:
${interaction.user}

💱 Exchange Type:
${exchangeType.replaceAll('_', ' ')}

💸 Amount:
${amount}

🪙 Coin:
${coin}

💳 Payment Method:
${payment}

📥 Wallet Address:
${wallet}

🕒 Status:
Waiting for exchanger...`
            )
            .setColor('Green');

          const buttons = new ActionRowBuilder().addComponents(

            new ButtonBuilder()
              .setCustomId('claim_ticket')
              .setLabel('Claim')
              .setStyle(ButtonStyle.Success),

            new ButtonBuilder()
              .setCustomId('close_ticket')
              .setLabel('Close')
              .setStyle(ButtonStyle.Danger)

          );

          await channel.send({
            embeds: [embed],
            components: [buttons]
          });

          await interaction.reply({
            content: `✅ Ticket created: ${channel}`,
            ephemeral: true
          });

        });

      });

    }

  }

  // BUTTONS
  if (interaction.isButton()) {

    // CLAIM
    if (interaction.customId === 'claim_ticket') {

      const hasRole = interaction.member.roles.cache.some(
        role => role.name === 'Exchanger'
      );

      if (!hasRole) {

        return interaction.reply({
          content: '❌ Only Exchangers can claim tickets.',
          ephemeral: true
        });

      }

      const claimedEmbed = new EmbedBuilder()
        .setTitle('✅ Exchange Claimed')
        .setDescription(
`This exchange has been claimed by ${interaction.user}`
        )
        .setColor('Blue');

      const disabledButtons = new ActionRowBuilder().addComponents(

        new ButtonBuilder()
          .setCustomId('claimed')
          .setLabel(`Claimed by ${interaction.user.username}`)
          .setStyle(ButtonStyle.Success)
          .setDisabled(true),

        new ButtonBuilder()
          .setCustomId('close_ticket')
          .setLabel('Close')
          .setStyle(ButtonStyle.Danger)

      );

      await interaction.update({
        embeds: [claimedEmbed],
        components: [disabledButtons]
      });

    }

    // CLOSE
    if (interaction.customId === 'close_ticket') {

      await interaction.reply({
        content: '🗑 Closing ticket in 5 seconds...'
      });

      setTimeout(() => {
        interaction.channel.delete();
      }, 5000);

    }

  }

});

client.login(process.env.TOKEN);