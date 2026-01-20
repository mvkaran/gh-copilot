import * as core from '@actions/core';
import * as exec from '@actions/exec';
import * as tc from '@actions/tool-cache';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

/**
 * Interface for CLI installation and management operations
 */
export interface CLIInstaller {
  /**
   * Installs the Copilot CLI at the specified version
   * @param version - Version string (e.g., "1.0.0") or "latest"
   * @returns Path to the installed CLI executable
   */
  install(version: string): Promise<string>;
  
  /**
   * Verifies that the CLI server is running and accessible
   * @throws Error if the server cannot be started or accessed
   */
  ensureServerRunning(): Promise<void>;
}

/**
 * Implementation of CLIInstaller that handles installation and verification
 * of the GitHub Copilot CLI tool.
 * 
 * This class manages:
 * - Version-specific or latest CLI installation via npm
 * - Caching of installed CLI versions for faster subsequent runs
 * - Validation of CLI accessibility and functionality
 * - Platform-specific installation handling
 */
export class CopilotCLIInstaller implements CLIInstaller {
  /** Path to the installed CLI executable, set after successful installation */
  private cliPath: string = '';

  /**
   * Installs the GitHub Copilot CLI at the specified version.
   * 
   * The installation process:
   * 1. Checks for cached version in tool-cache
   * 2. Validates version format to prevent injection attacks
   * 3. Installs via npm globally
   * 4. Locates the installed executable
   * 
   * @param version - Version string (e.g., "1.0.0", "1.2.3-beta") or "latest"
   * @returns Path to the installed CLI executable
   * @throws Error if installation fails or CLI cannot be located
   */
  async install(version: string): Promise<string> {
    core.info(`Installing Copilot CLI version: ${version}`);

    try {
      // Check if CLI is already installed in the tool cache
      // This speeds up subsequent runs by avoiding re-installation
      const cachedPath = tc.find('copilot-cli', version);
      if (cachedPath) {
        core.info(`Found cached Copilot CLI at ${cachedPath}`);
        this.cliPath = path.join(cachedPath, 'copilot');
        return this.cliPath;
      }

      // Determine platform and architecture for installation context
      const platform = os.platform();
      const arch = os.arch();
      
      core.info(`Installing for platform: ${platform}, arch: ${arch}`);
      
      // Validate version format to prevent command injection attacks
      // Allows: digits, dots, and optional pre-release suffix (e.g., 1.0.0-beta.1)
      if (version !== 'latest' && !/^[\d.]+(-[\w.]+)?$/.test(version)) {
        throw new Error(`Invalid CLI version format: ${version}`);
      }
      
      // Construct npm install arguments using array to prevent shell injection
      // Package name: @github/copilot (official GitHub Copilot CLI package)
      const npmArgs = version === 'latest'
        ? ['install', '-g', '@github/copilot']
        : ['install', '-g', `@github/copilot@${version}`];
      
      // Capture stdout and stderr for debugging
      let stdout = '';
      let stderr = '';
      
      // Execute npm install with captured output
      await exec.exec('npm', npmArgs, {
        listeners: {
          stdout: (data: Buffer) => {
            stdout += data.toString();
          },
          stderr: (data: Buffer) => {
            stderr += data.toString();
          }
        }
      });

      // Log warnings if present (excluding routine npm warnings)
      if (stderr && !stderr.includes('npm warn')) {
        core.warning(`CLI installation warnings: ${stderr}`);
      }

      // Locate the installed CLI executable using 'which' command
      let cliPathResult = '';
      await exec.exec('which', ['copilot'], {
        listeners: {
          stdout: (data: Buffer) => {
            cliPathResult += data.toString().trim();
          }
        },
        silent: true,
        ignoreReturnCode: true
      });

      // Verify that the CLI was found
      if (!cliPathResult) {
        throw new Error('Could not locate installed Copilot CLI');
      }

      this.cliPath = cliPathResult;
      core.info(`Copilot CLI installed at: ${this.cliPath}`);

      return this.cliPath;
    } catch (error) {
      throw new Error(`Failed to install Copilot CLI: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Verifies that the Copilot CLI is accessible and functional.
   * 
   * This method:
   * 1. Checks that the CLI path has been set (install() was called)
   * 2. Executes CLI with --version flag to verify it's working
   * 3. The actual server startup is handled by the Copilot SDK
   * 
   * @throws Error if CLI path is not set or CLI is not executable
   */
  async ensureServerRunning(): Promise<void> {
    core.info('Verifying Copilot CLI server...');
    
    try {
      // The Copilot SDK will handle starting the server automatically
      // We just need to verify the CLI is accessible and executable
      if (!this.cliPath) {
        throw new Error('CLI path not set. Call install() first.');
      }

      // Verify CLI is executable by running --version command
      await exec.exec(this.cliPath, ['--version'], { silent: true });
      
      core.info('Copilot CLI is ready');
    } catch (error) {
      throw new Error(`Failed to verify Copilot CLI: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Returns the path to the installed CLI executable.
   * 
   * @returns Path to CLI, or empty string if not yet installed
   */
  getCliPath(): string {
    return this.cliPath;
  }
}
