import nodemailer, { type Transporter } from 'nodemailer';

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text: string;
}

let cachedTransporter: Transporter | null = null;

async function getTransporter(): Promise<Transporter> {
  if (cachedTransporter) {
    return cachedTransporter;
  }

  // 1. Check if SMTP environment variables are provided
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true' || process.env.SMTP_PORT === '465',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    console.log('[EmailService] Usando transporte SMTP configurado no ambiente.');
    return cachedTransporter;
  }

  // 2. Fallback to real Ethereal SMTP test account for live real email transmission
  try {
    const testAccount = await nodemailer.createTestAccount();
    cachedTransporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    console.log('[EmailService] SMTP de teste ativo (Ethereal):', testAccount.user);
    return cachedTransporter;
  } catch (err) {
    console.warn('[EmailService] Erro ao criar conta SMTP de teste, usando JSON transport:', err);
    cachedTransporter = nodemailer.createTransport({
      jsonTransport: true,
    });
    return cachedTransporter;
  }
}

export async function sendEmail({ to, subject, html, text }: EmailOptions): Promise<{ success: boolean; messageId?: string; previewUrl?: string | false }> {
  try {
    const transporter = await getTransporter();
    const fromAddress = process.env.SMTP_FROM || '"MR Terapias" <contato@mrterapias.com.br>';

    const info = await transporter.sendMail({
      from: fromAddress,
      to,
      subject,
      text,
      html,
    });

    const previewUrl = nodemailer.getTestMessageUrl(info);
    console.log(`[EmailService] E-mail enviado para ${to} | Assunto: "${subject}" | ID: ${info.messageId}`);
    if (previewUrl) {
      console.log(`[EmailService] Preview URL (Ethereal): ${previewUrl}`);
    }

    return {
      success: true,
      messageId: info.messageId,
      previewUrl,
    };
  } catch (error: any) {
    console.error(`[EmailService] Falha no envio para ${to}:`, error.message);
    throw new Error('Não foi possível enviar o e-mail no momento. Verifique as configurações de SMTP.');
  }
}

/**
 * Envia código de 6 dígitos para recuperação de senha do administrador
 */
export async function sendPasswordResetEmail(email: string, code: string): Promise<void> {
  const subject = 'MR Terapias · Código de Recuperação de Senha';
  const html = `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #FFF5F8; margin: 0; padding: 24px; color: #1F2937; }
        .card { max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 20px; border: 1px solid #FCE7EF; padding: 32px; box-shadow: 0 4px 16px rgba(248, 69, 124, 0.08); }
        .logo { font-size: 20px; font-weight: 800; color: #F8457C; margin-bottom: 20px; text-align: center; }
        .title { font-size: 18px; font-weight: 700; color: #111827; margin-bottom: 12px; text-align: center; }
        .text { font-size: 14px; line-height: 1.6; color: #4B5563; margin-bottom: 24px; }
        .code-box { background: #FFF5F8; border: 2px dashed #F8457C; border-radius: 14px; padding: 18px; text-align: center; margin: 24px 0; }
        .code { font-family: monospace; font-size: 32px; font-weight: 900; letter-spacing: 6px; color: #F8457C; }
        .alert { font-size: 12px; color: #9CA3AF; text-align: center; line-height: 1.5; }
        .footer { margin-top: 32px; text-align: center; font-size: 12px; color: #9CA3AF; border-top: 1px solid #F3F4F6; padding-top: 16px; }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="logo">MR TERAPIAS</div>
        <h1 class="title">Recuperação de Acesso Administrativo</h1>
        <p class="text">
          Recebemos uma solicitação para redefinir a senha do painel administrativo da <strong>MR Terapias</strong> vinculada a este endereço de e-mail.
        </p>
        <div class="code-box">
          <div style="font-size: 12px; font-weight: 600; text-transform: uppercase; color: #6B7280; margin-bottom: 6px;">Seu Código de Verificação</div>
          <div class="code">${code}</div>
        </div>
        <p class="text" style="font-size: 13px;">
          • Este código é de <strong>uso único</strong>.<br>
          • É válido por <strong>10 minutos</strong>.<br>
          • Se você não solicitou a recuperação, ignore esta mensagem com segurança.
        </p>
        <div class="footer">
          MR Terapias · Aromaterapia & Bem-Estar Artesanal<br>
          Este é um e-mail de segurança automático.
        </div>
      </div>
    </body>
    </html>
  `;
  const text = `MR Terapias - Recuperação de Senha\n\nSeu código de verificação é: ${code}\n\nEste código é válido por 10 minutos e pode ser usado apenas uma vez.\nSe você não solicitou, ignore esta mensagem.`;

  await sendEmail({ to: email, subject, html, text });
}

/**
 * Envia código para confirmação de alteração do e-mail do administrador
 */
export async function sendEmailChangeCode(newEmail: string, code: string): Promise<void> {
  const subject = 'MR Terapias · Confirmação de Novo E-mail de Administrador';
  const html = `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #FFF5F8; margin: 0; padding: 24px; color: #1F2937; }
        .card { max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 20px; border: 1px solid #FCE7EF; padding: 32px; }
        .logo { font-size: 20px; font-weight: 800; color: #F8457C; margin-bottom: 20px; text-align: center; }
        .title { font-size: 18px; font-weight: 700; color: #111827; margin-bottom: 12px; text-align: center; }
        .text { font-size: 14px; line-height: 1.6; color: #4B5563; margin-bottom: 24px; }
        .code-box { background: #FFF5F8; border: 2px dashed #F8457C; border-radius: 14px; padding: 18px; text-align: center; margin: 24px 0; }
        .code { font-family: monospace; font-size: 32px; font-weight: 900; letter-spacing: 6px; color: #F8457C; }
        .footer { margin-top: 32px; text-align: center; font-size: 12px; color: #9CA3AF; border-top: 1px solid #F3F4F6; padding-top: 16px; }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="logo">MR TERAPIAS</div>
        <h1 class="title">Confirmação de Novo E-mail</h1>
        <p class="text">
          Uma alteração de e-mail de acesso administrativo foi solicitada na MR Terapias. Para confirmar este endereço como seu novo login de administrador, utilize o código abaixo:
        </p>
        <div class="code-box">
          <div style="font-size: 12px; font-weight: 600; text-transform: uppercase; color: #6B7280; margin-bottom: 6px;">Código de Confirmação</div>
          <div class="code">${code}</div>
        </div>
        <p class="text" style="font-size: 13px;">
          Código válido por 10 minutos. Somente após a validação no painel este novo e-mail passará a ser utilizado para login.
        </p>
        <div class="footer">
          MR Terapias · Painel Privado de Gestão
        </div>
      </div>
    </body>
    </html>
  `;
  const text = `MR Terapias - Confirmação de Novo E-mail\n\nSeu código de confirmação é: ${code}\n\nVálido por 10 minutos.`;
  await sendEmail({ to: newEmail, subject, html, text });
}

/**
 * Envia código para confirmação de transferência do cargo de Administrador Principal
 */
export async function sendTransferAdminCode(targetEmail: string, code: string, oldAdminName: string): Promise<void> {
  const subject = 'MR Terapias · Transferência de Função de Administrador Principal';
  const html = `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #FFF5F8; margin: 0; padding: 24px; color: #1F2937; }
        .card { max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 20px; border: 1px solid #FCE7EF; padding: 32px; }
        .logo { font-size: 20px; font-weight: 800; color: #F8457C; margin-bottom: 20px; text-align: center; }
        .title { font-size: 18px; font-weight: 700; color: #111827; margin-bottom: 12px; text-align: center; }
        .text { font-size: 14px; line-height: 1.6; color: #4B5563; margin-bottom: 24px; }
        .code-box { background: #FFF5F8; border: 2px dashed #F8457C; border-radius: 14px; padding: 18px; text-align: center; margin: 24px 0; }
        .code { font-family: monospace; font-size: 32px; font-weight: 900; letter-spacing: 6px; color: #F8457C; }
        .footer { margin-top: 32px; text-align: center; font-size: 12px; color: #9CA3AF; border-top: 1px solid #F3F4F6; padding-top: 16px; }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="logo">MR TERAPIAS</div>
        <h1 class="title">Transferência de Função de Administrador</h1>
        <p class="text">
          O administrador atual (<strong>${oldAdminName}</strong>) solicitou a transferência da titularidade administrativa da loja MR Terapias para este endereço de e-mail.
        </p>
        <div class="code-box">
          <div style="font-size: 12px; font-weight: 600; text-transform: uppercase; color: #6B7280; margin-bottom: 6px;">Código de Autorização de Transferência</div>
          <div class="code">${code}</div>
        </div>
        <p class="text" style="font-size: 13px;">
          Código válido por 10 minutos. Após a conclusão, o acesso do administrador anterior será revogado e a nova conta assumirá a administração principal.
        </p>
        <div class="footer">
          MR Terapias · Segurança do Painel Privado
        </div>
      </div>
    </body>
    </html>
  `;
  const text = `MR Terapias - Transferência de Administrador\n\nCódigo de confirmação: ${code}\nVálido por 10 minutos.`;
  await sendEmail({ to: targetEmail, subject, html, text });
}
