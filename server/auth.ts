import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { sendPasswordResetEmail, sendEmailChangeCode, sendTransferAdminCode } from './email.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Data directory outside public root
const DATA_DIR = path.resolve(__dirname, '../.data');
const AUTH_FILE = path.join(DATA_DIR, 'admin_credentials.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  } catch (err) {
    console.error('Error creating data directory:', err);
  }
}

interface StoredAdmin {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
  role: 'admin';
  createdAt: string;
  updatedAt: string;
}

interface SessionData {
  userId: string;
  email: string;
  name: string;
  role: 'admin';
  createdAt: string;
  expiresAt: string;
}

interface VerificationEntry {
  email: string;
  codeHash: string;
  expiresAt: number; // timestamp
  attempts: number;
  metadata?: any;
}

interface AuthStorageData {
  admin: StoredAdmin | null;
  sessions: Record<string, SessionData>;
  resetCodes: Record<string, VerificationEntry>;
  emailChanges: Record<string, VerificationEntry>;
  adminTransfers: Record<string, VerificationEntry>;
}

// In-memory rate limiting map: key -> { count, expiresAt }
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, maxLimit = 3, windowMs = 15 * 60 * 1000): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxLimit) {
    return false;
  }
  entry.count += 1;
  return true;
}

function loadAuthData(): AuthStorageData {
  try {
    if (fs.existsSync(AUTH_FILE)) {
      const raw = fs.readFileSync(AUTH_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      return {
        admin: parsed.admin || null,
        sessions: parsed.sessions || {},
        resetCodes: parsed.resetCodes || {},
        emailChanges: parsed.emailChanges || {},
        adminTransfers: parsed.adminTransfers || {},
      };
    }
  } catch (err) {
    console.error('Error reading auth file, initializing clean state:', err);
  }
  return {
    admin: null,
    sessions: {},
    resetCodes: {},
    emailChanges: {},
    adminTransfers: {},
  };
}

function saveAuthData(data: AuthStorageData): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(AUTH_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving auth file:', err);
  }
}

/**
 * PBKDF2 Password Hashing with unique salt (100,000 iterations, SHA-512)
 * High resistance against brute force and dictionary attacks.
 * Plaintext password is NEVER saved to disk or exposed.
 */
function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
  return { hash, salt };
}

function verifyPassword(password: string, storedHash: string, storedSalt: string): boolean {
  try {
    const { hash } = hashPassword(password, storedSalt);
    const hashBuf = Buffer.from(hash, 'hex');
    const storedBuf = Buffer.from(storedHash, 'hex');
    if (hashBuf.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(hashBuf, storedBuf);
  } catch {
    return false;
  }
}

function hashVerificationCode(code: string): string {
  return crypto.createHash('sha256').update(code.trim()).digest('hex');
}

function getAuthenticatedAdmin(req: express.Request): { admin: StoredAdmin; session: SessionData; token: string } | null {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim() || (req.headers['x-auth-token'] as string);

  if (!token) return null;

  const data = loadAuthData();
  const session = data.sessions[token];
  if (!session || !data.admin) return null;

  if (new Date(session.expiresAt).getTime() < Date.now()) {
    delete data.sessions[token];
    saveAuthData(data);
    return null;
  }

  return { admin: data.admin, session, token };
}

export const authRouter = express.Router();

/**
 * GET /api/auth/status
 * Returns whether an administrator is already configured in the system.
 */
authRouter.get('/status', (_req, res) => {
  const data = loadAuthData();
  const hasAdmin = Boolean(data.admin && data.admin.email && data.admin.passwordHash);
  res.json({
    hasAdmin,
    isSetupAllowed: !hasAdmin,
  });
});

/**
 * POST /api/auth/setup-admin
 * Initial secure administrator setup.
 * ONLY allowed when NO administrator has been configured yet.
 */
authRouter.post('/setup-admin', (req, res) => {
  const data = loadAuthData();
  const hasAdmin = Boolean(data.admin && data.admin.email && data.admin.passwordHash);

  if (hasAdmin) {
    return res.status(403).json({
      error: 'O administrador principal já está configurado. Utilize a tela de login.',
      code: 'ADMIN_ALREADY_EXISTS',
    });
  }

  const { email, password, name } = req.body;

  const cleanEmail = (email || '').toLowerCase().trim();
  const cleanPassword = (password || '').trim();
  const cleanName = (name || '').trim() || 'Administrador MR Terapias';

  if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
    return res.status(400).json({ error: 'Informe um endereço de e-mail válido.' });
  }

  if (!cleanPassword || cleanPassword.length < 6) {
    return res.status(400).json({ error: 'A senha deve conter no mínimo 6 caracteres.' });
  }

  const { hash, salt } = hashPassword(cleanPassword);

  const newAdmin: StoredAdmin = {
    id: `admin_${Date.now()}`,
    name: cleanName,
    email: cleanEmail,
    passwordHash: hash,
    passwordSalt: salt,
    role: 'admin',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  data.admin = newAdmin;

  // Generate secure session token (30 days validity)
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  data.sessions[token] = {
    userId: newAdmin.id,
    email: newAdmin.email,
    name: newAdmin.name,
    role: 'admin',
    createdAt: new Date().toISOString(),
    expiresAt,
  };

  saveAuthData(data);

  res.status(201).json({
    success: true,
    message: 'Administrador configurado com sucesso! Bem-vindo(a) à MR Terapias.',
    token,
    user: {
      id: newAdmin.id,
      name: newAdmin.name,
      email: newAdmin.email,
      role: 'admin',
    },
  });
});

/**
 * POST /api/auth/login
 * Authenticates administrator using PBKDF2 hash comparison
 */
authRouter.post('/login', (req, res) => {
  const { email, password } = req.body;

  const cleanEmail = (email || '').toLowerCase().trim();
  const cleanPassword = (password || '').trim();

  if (!cleanEmail || !cleanPassword) {
    return res.status(400).json({ error: 'Informe seu e-mail e senha.' });
  }

  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  if (!checkRateLimit(`login_${ip}_${cleanEmail}`, 10, 5 * 60 * 1000)) {
    return res.status(429).json({ error: 'Muitas tentativas de acesso. Aguarde 5 minutos antes de tentar novamente.' });
  }

  const data = loadAuthData();

  if (!data.admin || !data.admin.email || !data.admin.passwordHash) {
    return res.status(400).json({
      error: 'Nenhum administrador configurado ainda. Realize a configuração inicial.',
      code: 'NO_ADMIN_CONFIGURED',
    });
  }

  const emailMatches = data.admin.email.toLowerCase().trim() === cleanEmail;
  const passwordMatches = emailMatches && verifyPassword(cleanPassword, data.admin.passwordHash, data.admin.passwordSalt);

  if (!emailMatches || !passwordMatches) {
    return res.status(401).json({ error: 'E-mail ou senha incorretos. Verifique suas credenciais.' });
  }

  // Generate session token
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  data.sessions[token] = {
    userId: data.admin.id,
    email: data.admin.email,
    name: data.admin.name,
    role: 'admin',
    createdAt: new Date().toISOString(),
    expiresAt,
  };

  saveAuthData(data);

  res.json({
    success: true,
    token,
    user: {
      id: data.admin.id,
      name: data.admin.name,
      email: data.admin.email,
      role: 'admin',
    },
  });
});

/**
 * GET /api/auth/me
 * Verifies active session token
 */
authRouter.get('/me', (req, res) => {
  const auth = getAuthenticatedAdmin(req);
  if (!auth) {
    return res.status(401).json({ error: 'Sessão expirada ou inválida.' });
  }

  res.json({
    success: true,
    user: {
      id: auth.session.userId,
      name: auth.session.name,
      email: auth.session.email,
      role: auth.session.role,
    },
  });
});

/**
 * GET /api/auth/admin-profile
 * Returns detailed admin status for the Configurações > Administrador panel
 */
authRouter.get('/admin-profile', (req, res) => {
  const auth = getAuthenticatedAdmin(req);
  if (!auth) {
    return res.status(401).json({ error: 'Não autorizado. Faça login novamente.' });
  }

  res.json({
    success: true,
    admin: {
      id: auth.admin.id,
      name: auth.admin.name,
      email: auth.admin.email,
      role: auth.admin.role,
      createdAt: auth.admin.createdAt,
      updatedAt: auth.admin.updatedAt,
    },
  });
});

/**
 * POST /api/auth/update-name
 * Updates admin display name
 */
authRouter.post('/update-name', (req, res) => {
  const auth = getAuthenticatedAdmin(req);
  if (!auth) {
    return res.status(401).json({ error: 'Não autorizado.' });
  }

  const { name } = req.body;
  const cleanName = (name || '').trim();
  if (!cleanName || cleanName.length < 2) {
    return res.status(400).json({ error: 'Informe um nome válido (mínimo 2 caracteres).' });
  }

  const data = loadAuthData();
  if (!data.admin) return res.status(400).json({ error: 'Administrador não encontrado.' });

  data.admin.name = cleanName;
  data.admin.updatedAt = new Date().toISOString();

  // Update in active sessions
  Object.values(data.sessions).forEach((s) => {
    s.name = cleanName;
  });

  saveAuthData(data);

  res.json({
    success: true,
    message: 'Nome do administrador atualizado com sucesso.',
    user: {
      id: data.admin.id,
      name: data.admin.name,
      email: data.admin.email,
      role: data.admin.role,
    },
  });
});

/**
 * POST /api/auth/forgot-password
 * Generates a 6-digit recovery code valid for exactly 10 minutes.
 * Code is securely hashed on server and sent via real email.
 * NEVER displays code on screen or returns code in API response!
 * Generic response given to prevent user enumeration.
 */
authRouter.post('/forgot-password', async (req, res) => {
  const { email } = req.body;
  const cleanEmail = (email || '').toLowerCase().trim();

  if (!cleanEmail) {
    return res.status(400).json({ error: 'Informe o e-mail cadastrado.' });
  }

  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const rateLimitKey = `forgot_${ip}_${cleanEmail}`;
  if (!checkRateLimit(rateLimitKey, 3, 15 * 60 * 1000)) {
    return res.status(429).json({
      error: 'Muitas solicitações de recuperação. Por segurança, aguarde 15 minutos para solicitar um novo código.',
    });
  }

  const genericResponse = {
    success: true,
    message: 'Se o e-mail informado corresponder ao administrador cadastrado, as instruções e o código de recuperação foram enviados com sucesso.',
  };

  const data = loadAuthData();

  // Verify if admin exists and matches
  if (!data.admin || data.admin.email.toLowerCase().trim() !== cleanEmail) {
    // Return generic message to avoid email enumeration
    return res.json(genericResponse);
  }

  // Generate cryptographically secure 6-digit code
  const code = crypto.randomInt(100000, 999999).toString();
  const codeHash = hashVerificationCode(code);
  const expiresAt = Date.now() + 10 * 60 * 1000; // Strictly 10 minutes

  data.resetCodes[cleanEmail] = {
    email: cleanEmail,
    codeHash,
    expiresAt,
    attempts: 0,
  };

  saveAuthData(data);

  // Send real email exclusively to the registered administrator
  try {
    await sendPasswordResetEmail(cleanEmail, code);
  } catch (err: any) {
    console.error('[Auth] Erro ao enviar e-mail de recuperação:', err.message);
    // Generic response maintained for security
  }

  // STRICT REQUIREMENT: Never reveal the code in the response!
  res.json(genericResponse);
});

/**
 * POST /api/auth/reset-password
 * Validates 6-digit code (10 min TTL, max 3 attempts, single use), updates password,
 * invalidates old sessions and returns new authenticated session.
 */
authRouter.post('/reset-password', (req, res) => {
  const { email, code, newPassword, confirmPassword } = req.body;

  const cleanEmail = (email || '').toLowerCase().trim();
  const cleanCode = (code || '').replace(/\D/g, '').trim();
  const cleanPassword = (newPassword || '').trim();
  const cleanConfirm = (confirmPassword || '').trim();

  if (!cleanEmail || !cleanCode || !cleanPassword) {
    return res.status(400).json({ error: 'Preencha o e-mail, o código de 6 dígitos e a nova senha.' });
  }

  if (cleanConfirm && cleanPassword !== cleanConfirm) {
    return res.status(400).json({ error: 'As senhas digitadas não coincidem.' });
  }

  if (cleanPassword.length < 6) {
    return res.status(400).json({ error: 'A nova senha deve ter no mínimo 6 caracteres.' });
  }

  const data = loadAuthData();

  if (!data.admin || data.admin.email.toLowerCase().trim() !== cleanEmail) {
    return res.status(400).json({ error: 'Código inválido ou expirado.' });
  }

  const resetEntry = data.resetCodes[cleanEmail];
  if (!resetEntry) {
    return res.status(400).json({ error: 'Nenhum código de recuperação ativo para este e-mail. Solicite um novo código.' });
  }

  // Check expiration (strictly 10 minutes)
  if (Date.now() > resetEntry.expiresAt) {
    delete data.resetCodes[cleanEmail];
    saveAuthData(data);
    return res.status(400).json({ error: 'O código de recuperação expirou (validade de 10 minutos). Solicite um novo código.' });
  }

  // Check attempt limit
  if (resetEntry.attempts >= 3) {
    delete data.resetCodes[cleanEmail];
    saveAuthData(data);
    return res.status(400).json({ error: 'Limite de tentativas excedido para este código. Solicite um novo código.' });
  }

  resetEntry.attempts += 1;

  // Constant-time hash verification
  const inputHash = hashVerificationCode(cleanCode);
  const isCodeValid = crypto.timingSafeEqual(Buffer.from(inputHash, 'hex'), Buffer.from(resetEntry.codeHash, 'hex'));

  if (!isCodeValid) {
    saveAuthData(data);
    const remaining = 3 - resetEntry.attempts;
    return res.status(400).json({
      error: `Código de recuperação incorreto. ${remaining > 0 ? `Restam ${remaining} tentativa(s).` : 'Código bloqueado por segurança.'}`,
    });
  }

  // Code verified! Single-use: delete reset entry immediately
  delete data.resetCodes[cleanEmail];

  // Hash new password with fresh salt
  const { hash, salt } = hashPassword(cleanPassword);
  data.admin.passwordHash = hash;
  data.admin.passwordSalt = salt;
  data.admin.updatedAt = new Date().toISOString();

  // STRICT REQUIREMENT: Invalidate all previous sessions after reset
  data.sessions = {};

  // Create fresh session token for the administrator
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  data.sessions[token] = {
    userId: data.admin.id,
    email: data.admin.email,
    name: data.admin.name,
    role: 'admin',
    createdAt: new Date().toISOString(),
    expiresAt,
  };

  saveAuthData(data);

  res.json({
    success: true,
    message: 'Senha redefinida com sucesso! Sessões anteriores foram invalidadas.',
    token,
    user: {
      id: data.admin.id,
      name: data.admin.name,
      email: data.admin.email,
      role: 'admin',
    },
  });
});

/**
 * POST /api/auth/change-password
 * Requires current password verification, sets new password, invalidates old sessions.
 */
authRouter.post('/change-password', (req, res) => {
  const auth = getAuthenticatedAdmin(req);
  if (!auth) {
    return res.status(401).json({ error: 'Sessão inválida ou expirada. Faça login novamente.' });
  }

  const { currentPassword, newPassword, confirmNewPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Informe a senha atual e a nova senha.' });
  }

  if (confirmNewPassword && newPassword !== confirmNewPassword) {
    return res.status(400).json({ error: 'A confirmação de senha não confere.' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'A nova senha deve ter no mínimo 6 caracteres.' });
  }

  const isCurrentValid = verifyPassword(currentPassword, auth.admin.passwordHash, auth.admin.passwordSalt);
  if (!isCurrentValid) {
    return res.status(400).json({ error: 'A senha atual informada está incorreta.' });
  }

  const data = loadAuthData();
  if (!data.admin) return res.status(400).json({ error: 'Administrador não encontrado.' });

  const { hash, salt } = hashPassword(newPassword);
  data.admin.passwordHash = hash;
  data.admin.passwordSalt = salt;
  data.admin.updatedAt = new Date().toISOString();

  // Invalidate all other sessions except current
  const currentToken = auth.token;
  const currentSession = data.sessions[currentToken];
  data.sessions = {
    [currentToken]: currentSession,
  };

  saveAuthData(data);

  res.json({
    success: true,
    message: 'Senha alterada com sucesso! As demais sessões foram encerradas.',
  });
});

/**
 * POST /api/auth/request-email-change
 * Step 1 of changing admin email: requires current password, validates,
 * generates 6-digit code sent to the new email address.
 */
authRouter.post('/request-email-change', async (req, res) => {
  const auth = getAuthenticatedAdmin(req);
  if (!auth) {
    return res.status(401).json({ error: 'Não autorizado.' });
  }

  const { currentPassword, newEmail } = req.body;
  const cleanNewEmail = (newEmail || '').toLowerCase().trim();

  if (!cleanNewEmail || !cleanNewEmail.includes('@') || !cleanNewEmail.includes('.')) {
    return res.status(400).json({ error: 'Informe um novo endereço de e-mail válido.' });
  }

  if (cleanNewEmail === auth.admin.email.toLowerCase().trim()) {
    return res.status(400).json({ error: 'O novo e-mail informado é igual ao e-mail atual.' });
  }

  if (!currentPassword) {
    return res.status(400).json({ error: 'Informe sua senha atual para autorizar a alteração.' });
  }

  const isCurrentValid = verifyPassword(currentPassword, auth.admin.passwordHash, auth.admin.passwordSalt);
  if (!isCurrentValid) {
    return res.status(400).json({ error: 'Senha atual incorreta.' });
  }

  const code = crypto.randomInt(100000, 999999).toString();
  const codeHash = hashVerificationCode(code);
  const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

  const data = loadAuthData();
  data.emailChanges[cleanNewEmail] = {
    email: cleanNewEmail,
    codeHash,
    expiresAt,
    attempts: 0,
  };
  saveAuthData(data);

  try {
    await sendEmailChangeCode(cleanNewEmail, code);
  } catch (err: any) {
    console.error('[Auth] Erro ao enviar e-mail de confirmação:', err.message);
  }

  res.json({
    success: true,
    message: `Código de confirmação enviado para ${cleanNewEmail}. Digite o código de 6 dígitos para concluir.`,
  });
});

/**
 * POST /api/auth/confirm-email-change
 * Step 2 of changing admin email: validates code sent to new email and updates admin.
 */
authRouter.post('/confirm-email-change', (req, res) => {
  const auth = getAuthenticatedAdmin(req);
  if (!auth) {
    return res.status(401).json({ error: 'Não autorizado.' });
  }

  const { newEmail, code } = req.body;
  const cleanNewEmail = (newEmail || '').toLowerCase().trim();
  const cleanCode = (code || '').replace(/\D/g, '').trim();

  if (!cleanNewEmail || !cleanCode) {
    return res.status(400).json({ error: 'Informe o novo e-mail e o código de confirmação de 6 dígitos.' });
  }

  const data = loadAuthData();
  const entry = data.emailChanges[cleanNewEmail];

  if (!entry) {
    return res.status(400).json({ error: 'Nenhuma solicitação de alteração ativa para este e-mail.' });
  }

  if (Date.now() > entry.expiresAt) {
    delete data.emailChanges[cleanNewEmail];
    saveAuthData(data);
    return res.status(400).json({ error: 'O código de confirmação expirou. Solicite novamente.' });
  }

  if (entry.attempts >= 3) {
    delete data.emailChanges[cleanNewEmail];
    saveAuthData(data);
    return res.status(400).json({ error: 'Limite de tentativas excedido. Solicite um novo código.' });
  }

  entry.attempts += 1;
  const inputHash = hashVerificationCode(cleanCode);
  const isValid = crypto.timingSafeEqual(Buffer.from(inputHash, 'hex'), Buffer.from(entry.codeHash, 'hex'));

  if (!isValid) {
    saveAuthData(data);
    return res.status(400).json({ error: 'Código de confirmação incorreto.' });
  }

  // Success: Update admin email
  delete data.emailChanges[cleanNewEmail];
  if (data.admin) {
    data.admin.email = cleanNewEmail;
    data.admin.updatedAt = new Date().toISOString();
  }

  // Update in active sessions
  Object.values(data.sessions).forEach((s) => {
    s.email = cleanNewEmail;
  });

  saveAuthData(data);

  res.json({
    success: true,
    message: 'E-mail do administrador atualizado com sucesso!',
    user: {
      id: data.admin?.id,
      name: data.admin?.name,
      email: data.admin?.email,
      role: data.admin?.role,
    },
  });
});

/**
 * POST /api/auth/request-transfer
 * Transfer primary administrator role to another verified person.
 * Step 1: Requires current password, validates, sends authorization code to the new admin's email.
 */
authRouter.post('/request-transfer', async (req, res) => {
  const auth = getAuthenticatedAdmin(req);
  if (!auth) {
    return res.status(401).json({ error: 'Não autorizado.' });
  }

  const { currentPassword, newAdminEmail, newAdminName } = req.body;
  const cleanEmail = (newAdminEmail || '').toLowerCase().trim();
  const cleanName = (newAdminName || '').trim();

  if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
    return res.status(400).json({ error: 'Informe um endereço de e-mail válido para o novo administrador.' });
  }

  if (!cleanName || cleanName.length < 2) {
    return res.status(400).json({ error: 'Informe o nome completo do novo administrador.' });
  }

  if (cleanEmail === auth.admin.email.toLowerCase().trim()) {
    return res.status(400).json({ error: 'O novo administrador não pode ter o mesmo e-mail do administrador atual.' });
  }

  if (!currentPassword) {
    return res.status(400).json({ error: 'Informe sua senha atual para autorizar a transferência de titularidade.' });
  }

  const isCurrentValid = verifyPassword(currentPassword, auth.admin.passwordHash, auth.admin.passwordSalt);
  if (!isCurrentValid) {
    return res.status(400).json({ error: 'Senha atual incorreta.' });
  }

  const code = crypto.randomInt(100000, 999999).toString();
  const codeHash = hashVerificationCode(code);
  const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

  const data = loadAuthData();
  data.adminTransfers[cleanEmail] = {
    email: cleanEmail,
    codeHash,
    expiresAt,
    attempts: 0,
    metadata: {
      newAdminName: cleanName,
    },
  };
  saveAuthData(data);

  try {
    await sendTransferAdminCode(cleanEmail, code, auth.admin.name);
  } catch (err: any) {
    console.error('[Auth] Erro ao enviar código de transferência:', err.message);
  }

  res.json({
    success: true,
    message: `Código de autorização enviado para o novo administrador (${cleanEmail}).`,
  });
});

/**
 * POST /api/auth/confirm-transfer
 * Step 2: Confirms transfer code + defines password for new admin.
 * Once confirmed: Old admin access is revoked immediately, new admin is established.
 */
authRouter.post('/confirm-transfer', (req, res) => {
  const auth = getAuthenticatedAdmin(req);
  if (!auth) {
    return res.status(401).json({ error: 'Não autorizado.' });
  }

  const { newAdminEmail, code, newAdminPassword } = req.body;
  const cleanEmail = (newAdminEmail || '').toLowerCase().trim();
  const cleanCode = (code || '').replace(/\D/g, '').trim();
  const cleanPassword = (newAdminPassword || '').trim();

  if (!cleanEmail || !cleanCode || !cleanPassword) {
    return res.status(400).json({ error: 'Informe o e-mail do novo administrador, o código de autorização e a nova senha.' });
  }

  if (cleanPassword.length < 6) {
    return res.status(400).json({ error: 'A senha do novo administrador deve ter no mínimo 6 caracteres.' });
  }

  const data = loadAuthData();
  const entry = data.adminTransfers[cleanEmail];

  if (!entry) {
    return res.status(400).json({ error: 'Nenhuma transferência pendente para este e-mail.' });
  }

  if (Date.now() > entry.expiresAt) {
    delete data.adminTransfers[cleanEmail];
    saveAuthData(data);
    return res.status(400).json({ error: 'O código de transferência expirou. Inicie o processo novamente.' });
  }

  if (entry.attempts >= 3) {
    delete data.adminTransfers[cleanEmail];
    saveAuthData(data);
    return res.status(400).json({ error: 'Limite de tentativas excedido.' });
  }

  entry.attempts += 1;
  const inputHash = hashVerificationCode(cleanCode);
  const isValid = crypto.timingSafeEqual(Buffer.from(inputHash, 'hex'), Buffer.from(entry.codeHash, 'hex'));

  if (!isValid) {
    saveAuthData(data);
    return res.status(400).json({ error: 'Código de autorização incorreto.' });
  }

  // Code verified! Transfer role
  delete data.adminTransfers[cleanEmail];

  const { hash, salt } = hashPassword(cleanPassword);
  const newAdminName = entry.metadata?.newAdminName || 'Administrador Principal';

  const newAdmin: StoredAdmin = {
    id: `admin_${Date.now()}`,
    name: newAdminName,
    email: cleanEmail,
    passwordHash: hash,
    passwordSalt: salt,
    role: 'admin',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  data.admin = newAdmin;

  // STRICT REQUIREMENT: Revoke old admin access completely after transfer confirmation
  data.sessions = {};

  // Issue session for the new admin
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  data.sessions[token] = {
    userId: newAdmin.id,
    email: newAdmin.email,
    name: newAdmin.name,
    role: 'admin',
    createdAt: new Date().toISOString(),
    expiresAt,
  };

  saveAuthData(data);

  res.json({
    success: true,
    message: 'Transferência de titularidade concluída com sucesso! O acesso anterior foi revogado.',
    token,
    user: {
      id: newAdmin.id,
      name: newAdmin.name,
      email: newAdmin.email,
      role: 'admin',
    },
  });
});

/**
 * POST /api/auth/logout
 * Destroys current session token
 */
authRouter.post('/logout', (req, res) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim() || (req.headers['x-auth-token'] as string);

  if (token) {
    const data = loadAuthData();
    delete data.sessions[token];
    saveAuthData(data);
  }

  res.json({ success: true });
});
