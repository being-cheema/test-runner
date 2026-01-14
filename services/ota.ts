import { CapacitorUpdater } from '@capgo/capacitor-updater';
import { Capacitor } from '@capacitor/core';

interface UpdateConfig {
  autoUpdate: boolean;
  checkInterval: number; // milliseconds
  serverUrl?: string;
}

class OTAUpdateService {
  private config: UpdateConfig = {
    autoUpdate: true,
    checkInterval: 3600000, // Check every hour (3600000ms = 1 hour)
  };

  private checkIntervalId: NodeJS.Timeout | null = null;
  private isInitialized = false;

  /**
   * Initialize the OTA update service
   */
  async initialize(config?: Partial<UpdateConfig>) {
    // Only works on native platforms
    if (!Capacitor.isNativePlatform()) {
      console.log('[OTA] Web platform detected, OTA updates disabled');
      return;
    }

    if (this.isInitialized) {
      console.log('[OTA] Already initialized');
      return;
    }

    if (config) {
      this.config = { ...this.config, ...config };
    }

    try {
      // Notify app ready
      await CapacitorUpdater.notifyAppReady();
      console.log('[OTA] App ready notification sent');

      // Check for update on app start
      await this.checkForUpdate();

      // Set up automatic update checks if enabled
      if (this.config.autoUpdate) {
        this.startAutoUpdateCheck();
      }

      this.isInitialized = true;
      console.log('[OTA] Update service initialized');
    } catch (error) {
      console.error('[OTA] Failed to initialize:', error);
    }
  }

  /**
   * Manually check for updates
   */
  async checkForUpdate(): Promise<boolean> {
    if (!Capacitor.isNativePlatform()) {
      console.log('[OTA] Cannot check for updates on web');
      return false;
    }

    try {
      console.log('[OTA] Checking for updates...');

      // Get current version info
      const current = await CapacitorUpdater.current();
      console.log('[OTA] Current version:', current);

      // Check if update is available from your server
      const updateAvailable = await this.checkUpdateFromServer();

      if (updateAvailable) {
        console.log('[OTA] Update available, downloading...');
        await this.downloadAndInstallUpdate();
        return true;
      } else {
        console.log('[OTA] No updates available');
        return false;
      }
    } catch (error) {
      console.error('[OTA] Error checking for updates:', error);
      return false;
    }
  }

  /**
   * Check if update is available from your server
   */
  private async checkUpdateFromServer(): Promise<boolean> {
    try {
      // Replace with your actual update server endpoint
      const serverUrl = this.config.serverUrl || 'https://api.eroderunnersclub.com/api/app-updates/check';
      
      const response = await fetch(serverUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        console.log('[OTA] Update check endpoint not available');
        return false;
      }

      const data = await response.json();
      
      // Expected response: { available: boolean, version: string, url: string }
      return data.available === true;
    } catch (error) {
      console.log('[OTA] Could not check for updates from server:', error);
      return false;
    }
  }

  /**
   * Download and install update
   */
  private async downloadAndInstallUpdate() {
    try {
      const serverUrl = this.config.serverUrl || 'https://api.eroderunnersclub.com/api/app-updates/check';
      const response = await fetch(serverUrl);
      const updateInfo = await response.json();

      if (!updateInfo.url) {
        console.error('[OTA] No update URL provided');
        return;
      }

      // Download the update
      console.log('[OTA] Downloading update from:', updateInfo.url);
      const downloadResult = await CapacitorUpdater.download({
        url: updateInfo.url,
        version: updateInfo.version,
      });

      console.log('[OTA] Download complete:', downloadResult);

      // Set the new version as next to use
      await CapacitorUpdater.set({ id: downloadResult.id });
      console.log('[OTA] Update set, will be applied on next app restart');

      // Optionally reload app immediately
      // await CapacitorUpdater.reload();
    } catch (error) {
      console.error('[OTA] Failed to download/install update:', error);
    }
  }

  /**
   * Start automatic update checking
   */
  private startAutoUpdateCheck() {
    if (this.checkIntervalId) {
      clearInterval(this.checkIntervalId);
    }

    this.checkIntervalId = setInterval(() => {
      this.checkForUpdate();
    }, this.config.checkInterval);

    console.log(`[OTA] Auto-update check enabled (every ${this.config.checkInterval / 60000} minutes)`);
  }

  /**
   * Stop automatic update checking
   */
  stopAutoUpdateCheck() {
    if (this.checkIntervalId) {
      clearInterval(this.checkIntervalId);
      this.checkIntervalId = null;
      console.log('[OTA] Auto-update check disabled');
    }
  }

  /**
   * Get list of available versions
   */
  async getVersionsList() {
    try {
      const versions = await CapacitorUpdater.list();
      return versions;
    } catch (error) {
      console.error('[OTA] Failed to get versions list:', error);
      return { versions: [] };
    }
  }

  /**
   * Get current version info
   */
  async getCurrentVersion() {
    try {
      const current = await CapacitorUpdater.current();
      return current;
    } catch (error) {
      console.error('[OTA] Failed to get current version:', error);
      return null;
    }
  }

  /**
   * Reload app to apply updates
   */
  async reloadApp() {
    try {
      await CapacitorUpdater.reload();
    } catch (error) {
      console.error('[OTA] Failed to reload app:', error);
    }
  }

  /**
   * Reset to built-in version
   */
  async resetToBuiltin() {
    try {
      await CapacitorUpdater.reset();
      console.log('[OTA] Reset to built-in version');
    } catch (error) {
      console.error('[OTA] Failed to reset:', error);
    }
  }

  /**
   * Delete a specific version
   */
  async deleteVersion(versionId: string) {
    try {
      await CapacitorUpdater.delete({ id: versionId });
      console.log('[OTA] Version deleted:', versionId);
    } catch (error) {
      console.error('[OTA] Failed to delete version:', error);
    }
  }

  /**
   * Get update configuration
   */
  getConfig(): UpdateConfig {
    return { ...this.config };
  }

  /**
   * Update configuration
   */
  setConfig(config: Partial<UpdateConfig>) {
    this.config = { ...this.config, ...config };
    
    if (config.autoUpdate !== undefined) {
      if (config.autoUpdate) {
        this.startAutoUpdateCheck();
      } else {
        this.stopAutoUpdateCheck();
      }
    }

    if (config.checkInterval && this.config.autoUpdate) {
      this.startAutoUpdateCheck();
    }
  }
}

// Export singleton instance
export const otaUpdateService = new OTAUpdateService();
