/**
 * AIByJob Auth Module
 * Handles user registration, login, and session management
 * Supports both localStorage and SQL database authentication
 * 
 * CROSS-SITE LOGIN: Any AIUNITES user can login to any site
 * NEW USERS: Tagged with this site's SITE_ID
 */

const Auth = {
  SITE_ID: 'AIByJob',
  
  /**
   * Demo account: no sign-in needed
   */
  async loginDemo() {
    const demo = APP_CONFIG.defaultDemo;
    const user = Storage.getUserByUsername(demo.username) ||
      Storage.createUser({ displayName: demo.displayName, username: demo.username, email: demo.email, isAdmin: false });
    Storage.setCurrentUser(user.username);
    return user;
  },

  /**
   * Logout current user
   */
  logout() {
    Storage.clearCurrentUser();
    AIULogin.signOut();
  },

  /**
   * Check if user is logged in
   */
  isLoggedIn() {
    return Storage.getCurrentUser() !== null;
  },

  /**
   * Get current user
   */
  getCurrentUser() {
    return Storage.getCurrentUser();
  },

  /**
   * Check if current user is admin
   */
  isAdmin() {
    const user = this.getCurrentUser();
    return user?.isAdmin === true;
  },

  /**
   * Update user profile
   */
  updateProfile(updates) {
    const user = this.getCurrentUser();
    if (!user) {
      throw new Error('Not logged in');
    }
    
    // Update in localStorage
    const updatedUser = Storage.updateUser(user.username, updates);
    
    // Also update in SQL database if available
    this.updateUserInSQL(user.username, updates);
    
    return updatedUser;
  },
  
  /**
   * Update user in SQL database
   */
  updateUserInSQL(username, updates) {
    if (typeof SQLDatabase === 'undefined' || !SQLDatabase.isLoaded || !SQLDatabase.db) {
      return false;
    }
    
    try {
      const fields = [];
      const values = [];
      
      if (updates.displayName) {
        fields.push('display_name = ?');
        values.push(updates.displayName);
      }
      if (updates.email !== undefined) {
        fields.push('email = ?');
        values.push(updates.email);
      }
      
      if (fields.length === 0) return false;
      
      values.push(username);
      
      SQLDatabase.db.run(
        `UPDATE users SET ${fields.join(', ')} WHERE LOWER(username) = LOWER(?)`,
        values
      );
      
      SQLDatabase.autoSave();
      console.log('[Auth] User updated in SQL database:', username);
      return true;
    } catch (e) {
      console.warn('[Auth] Failed to update user in SQL:', e.message);
      return false;
    }
  },

  /**
   * Update user settings
   */
  updateSettings(settings) {
    const user = this.getCurrentUser();
    if (!user) {
      throw new Error('Not logged in');
    }
    
    const updatedSettings = { ...user.settings, ...settings };
    return Storage.updateUser(user.username, { settings: updatedSettings });
  }
};
