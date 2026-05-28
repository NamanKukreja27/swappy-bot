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

require('dotenv').config();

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

  // DROPDOWN
  if (interaction.isStringSelectMenu()) {

    if (interaction.customId === 'exchange_select') {

      const exchangeType = interaction.values[0];

      // CREATE MODAL
      const modal = new ModalBuilder()
        .setCustomId(`exchange_modal_${exchangeType}`)
        .setTitle('Exchange Details');

      // AMOUNT
      const amountInput = new TextInputBuilder()
        .setCustomId('amount')
        .setLabel('Enter Amount')
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

      // COIN
      const coinInput = new TextInputBuilder()
        .setCustomId('coin')
        .setLabel('Enter Coin (LTC, USDT etc)')
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

      // WALLET
      const walletInput = new TextInputBuilder()
        .setCustomId('wallet')
        .setLabel('Enter Wallet Address')
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true);

      // PAYMENT METHOD
      const paymentInput = new TextInputBuilder()
        .setCustomId('payment')
        .setLabel('Payment Method')
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

      // ROWS
      const row1 = new ActionRowBuilder().addComponents(amountInput);
      const row2 = new ActionRowBuilder().addComponents(coinInput);
      const row3 = new ActionRowBuilder().addComponents(walletInput);
      const row4 = new ActionRowBuilder().addComponents(paymentInput);

      modal.addComponents(row1, row2, row3, row4);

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

      // CREATE CHANNEL
      const channel = await interaction.guild.channels.create({
        name: `exchange-${interaction.user.username}`,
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

      });

      // EMBED
      const embed = new EmbedBuilder()
        .setTitle('⚡ Exchange Ticket')
        .setDescription(
`👤 Client: ${interaction.user}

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

      // BUTTONS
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
        content: `✅ Exchange ticket created: ${channel}`,
        ephemeral: true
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