import { User } from '../types';

const TOKEN_KEY = 'mrterapias_session_token';
const USER_KEY = 'mrterapias_session_user';

export interface AuthStatusResponse {
  hasAdmin: boolean;
  isSetupAllowed: boolean;
}

export interface AuthResult {
  success: boolean;
  user: User;
  token?: string;
  message?: string;
}

/**
 * Clean up any legacy demo credentials of Mariana or mock admin from browser storage
 */
export function purgeLegacyDemoData(): void {
  try {
    if (typeof window === 'undefined') return;

    // Remove legacy session if it belongs to demo user
    const currentSessionRaw = localStorage.getItem(USER_KEY);
    if (currentSessionRaw) {
      try {
        const user = JSON.parse(currentSessionRaw);
        if (
          user?.email?.toLowerCase().includes('mariana') ||
          user?.email?.toLowerCase().includes('easystore') ||
          user?.password
        ) {
          localStorage.removeItem(USER_KEY);
          localStorage.removeItem(TOKEN_KEY);
        }
      } catch {
        localStorage.removeItem(USER_KEY);
      }
    }

    // Clean up stored users list from storage.ts
    const storedUsersRaw = localStorage.getItem('easystore_users') || localStorage.getItem('mrterapias_users');
    if (storedUsersRaw) {
      try {
        const users = JSON.parse(storedUsersRaw);
        if (Array.isArray(users)) {
          const filtered = users.filter(
            (u: any) =>
              u?.email?.toLowerCase() !== 'mariana@mrterapias.com.br' &&
              u?.email?.toLowerCase() !== 'admin@easystore.com.br' &&
              u?.email?.toLowerCase() !== 'admin@mrterapias.com.br'
          );
          localStorage.setItem('easystore_users', JSON.stringify(filtered));
          localStorage.setItem('mrterapias_users', JSON.stringify(filtered));
        }
      } catch (e) {
        console.error('Error cleaning legacy users:', e);
      }
    }
  } catch (err) {
    console.error('Purge legacy demo data error:', err);
  }
}

// Run cleanup immediately on load
purgeLegacyDemoData();

export const AuthService = {
  /**
   * Check if administrator has already been registered
   */
  async getStatus(): Promise<AuthStatusResponse> {
    try {
      const res = await fetch('/api/auth/status');
      if (res.ok) {
        return await res.json();
      }
    } catch (e) {
      console.warn('API auth status fetch failed, checking local state:', e);
    }

    // Fallback if backend server unreachable: check if admin credentials exist in local fallback
    const hasLocalAdmin = Boolean(localStorage.getItem('mrterapias_admin_registered'));
    return {
      hasAdmin: hasLocalAdmin,
      isSetupAllowed: !hasLocalAdmin,
    };
  },

  /**
   * Setup initial administrator (only allowed once)
   */
  async setupAdmin(data: { email: string; password: string; name?: string }): Promise<AuthResult> {
    const res = await fetch('/api/auth/setup-admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || 'Erro ao cadastrar administrador.');
    }

    if (json.token && json.user) {
      localStorage.setItem(TOKEN_KEY, json.token);
      localStorage.setItem(USER_KEY, JSON.stringify(json.user));
      localStorage.setItem('mrterapias_admin_registered', 'true');
    }

    return {
      success: true,
      user: json.user,
      token: json.token,
      message: json.message,
    };
  },

  /**
   * Login administrator with email and password
   */
  async login(email: string, password: string): Promise<AuthResult> {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || 'Credenciais inválidas. Verifique seu e-mail e senha.');
    }

    if (json.token && json.user) {
      localStorage.setItem(TOKEN_KEY, json.token);
      localStorage.setItem(USER_KEY, JSON.stringify(json.user));
      localStorage.setItem('mrterapias_admin_registered', 'true');
    }

    return {
      success: true,
      user: json.user,
      token: json.token,
    };
  },

  /**
   * Verifies existing active session
   */
  async verifySession(): Promise<User | null> {
    const token = localStorage.getItem(TOKEN_KEY);
    const cachedUser = localStorage.getItem(USER_KEY);

    if (!token && !cachedUser) return null;

    try {
      if (token) {
        const res = await fetch('/api/auth/me', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (res.ok) {
          const json = await res.json();
          if (json.user) {
            localStorage.setItem(USER_KEY, JSON.stringify(json.user));
            return json.user;
          }
        } else {
          // Token expired or invalid
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(USER_KEY);
          return null;
        }
      }
    } catch {
      // If offline, use cached user if clean
      if (cachedUser) {
        try {
          const user = JSON.parse(cachedUser);
          if (user && user.email && !user.email.includes('mariana')) {
            return user;
          }
        } catch {
          return null;
        }
      }
    }

    return null;
  },

  /**
   * Request password reset code (sent exclusively to registered admin email)
   */
  async forgotPassword(email: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || 'Erro ao processar recuperação.');
    }

    return json;
  },

  /**
   * Reset password with verification code
   */
  async resetPassword(data: {
    email: string;
    code: string;
    newPassword: string;
    confirmPassword?: string;
  }): Promise<AuthResult> {
    const res = await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || 'Código inválido ou expirado.');
    }

    if (json.token && json.user) {
      localStorage.setItem(TOKEN_KEY, json.token);
      localStorage.setItem(USER_KEY, JSON.stringify(json.user));
    }

    return {
      success: true,
      user: json.user,
      token: json.token,
      message: json.message,
    };
  },

  /**
   * Fetch current admin profile details
   */
  async getAdminProfile(): Promise<{
    id: string;
    name: string;
    email: string;
    role: string;
    createdAt: string;
    updatedAt: string;
  }> {
    const token = localStorage.getItem(TOKEN_KEY);
    const res = await fetch('/api/auth/admin-profile', {
      headers: {
        Authorization: `Bearer ${token || ''}`,
      },
    });

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || 'Erro ao carregar perfil do administrador.');
    }

    return json.admin;
  },

  /**
   * Update administrator display name
   */
  async updateName(name: string): Promise<{ success: boolean; message: string; user: User }> {
    const token = localStorage.getItem(TOKEN_KEY);
    const res = await fetch('/api/auth/update-name', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token || ''}`,
      },
      body: JSON.stringify({ name }),
    });

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || 'Erro ao atualizar nome.');
    }

    if (json.user) {
      localStorage.setItem(USER_KEY, JSON.stringify(json.user));
    }

    return json;
  },

  /**
   * Change admin password requiring current password
   */
  async changePassword(data: {
    currentPassword: string;
    newPassword: string;
    confirmNewPassword?: string;
  }): Promise<{ success: boolean; message: string }> {
    const token = localStorage.getItem(TOKEN_KEY);
    const res = await fetch('/api/auth/change-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token || ''}`,
      },
      body: JSON.stringify(data),
    });

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || 'Erro ao alterar senha.');
    }

    return json;
  },

  /**
   * Step 1: Request email change with verification code sent to new email
   */
  async requestEmailChange(data: {
    currentPassword: string;
    newEmail: string;
  }): Promise<{ success: boolean; message: string }> {
    const token = localStorage.getItem(TOKEN_KEY);
    const res = await fetch('/api/auth/request-email-change', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token || ''}`,
      },
      body: JSON.stringify(data),
    });

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || 'Erro ao solicitar alteração de e-mail.');
    }

    return json;
  },

  /**
   * Step 2: Confirm email change with 6-digit code received at new email
   */
  async confirmEmailChange(data: {
    newEmail: string;
    code: string;
  }): Promise<{ success: boolean; message: string; user: User }> {
    const token = localStorage.getItem(TOKEN_KEY);
    const res = await fetch('/api/auth/confirm-email-change', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token || ''}`,
      },
      body: JSON.stringify(data),
    });

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || 'Código de confirmação incorreto.');
    }

    if (json.user) {
      localStorage.setItem(USER_KEY, JSON.stringify(json.user));
    }

    return json;
  },

  /**
   * Step 1: Request transfer of primary administrator role to another account
   */
  async requestTransfer(data: {
    currentPassword: string;
    newAdminEmail: string;
    newAdminName: string;
  }): Promise<{ success: boolean; message: string }> {
    const token = localStorage.getItem(TOKEN_KEY);
    const res = await fetch('/api/auth/request-transfer', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token || ''}`,
      },
      body: JSON.stringify(data),
    });

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || 'Erro ao iniciar transferência.');
    }

    return json;
  },

  /**
   * Step 2: Confirm transfer of primary administrator role
   */
  async confirmTransfer(data: {
    newAdminEmail: string;
    code: string;
    newAdminPassword: string;
  }): Promise<{ success: boolean; message: string; token: string; user: User }> {
    const token = localStorage.getItem(TOKEN_KEY);
    const res = await fetch('/api/auth/confirm-transfer', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token || ''}`,
      },
      body: JSON.stringify(data),
    });

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || 'Erro ao confirmar transferência.');
    }

    if (json.token && json.user) {
      localStorage.setItem(TOKEN_KEY, json.token);
      localStorage.setItem(USER_KEY, JSON.stringify(json.user));
    }

    return json;
  },

  /**
   * Update credentials for authenticated admin (legacy compat)
   */
  async updateCredentials(data: {
    newEmail?: string;
    newName?: string;
    currentPassword?: string;
    newPassword?: string;
  }): Promise<AuthResult> {
    const token = localStorage.getItem(TOKEN_KEY);
    const res = await fetch('/api/auth/update-credentials', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token || ''}`,
      },
      body: JSON.stringify(data),
    });

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || 'Erro ao atualizar credenciais.');
    }

    if (json.user) {
      localStorage.setItem(USER_KEY, JSON.stringify(json.user));
    }

    return {
      success: true,
      user: json.user,
      message: json.message,
    };
  },

  /**
   * Logout administrator
   */
  async logout(): Promise<void> {
    const token = localStorage.getItem(TOKEN_KEY);
    try {
      if (token) {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    } catch (e) {
      console.warn('Logout API notice:', e);
    } finally {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
  },
};
