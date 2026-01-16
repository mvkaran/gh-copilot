import * as core from '@actions/core';
import * as exec from '@actions/exec';
import * as tc from '@actions/tool-cache';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

export interface CLIInstaller {
  install(version: string): Promise<string>;
  ensureServerRunning(): Promise<void>;
}

export class CopilotCLIInstaller implements CLIInstaller {
  private cliPath: string = '';

  async install(version: string): Promise<string> {
    core.info(`Installing Copilot CLI version: ${version}`);

    try {
      // Check if CLI is already installed
      const cachedPath = tc.find('copilot-cli', version);
      if (cachedPath) {
        core.info(`Found cached Copilot CLI at ${cachedPath}`);
        this.cliPath = path.join(cachedPath, 'copilot');
        return this.cliPath;
      }

      // Install via npm
      const platform = os.platform();
      const arch = os.arch();
      
      core.info(`Installing for platform: ${platform}, arch: ${arch}`);
      
      // Validate version to prevent command injection
      if (version !== 'latest' && !/^[\d.]+(-[\w.]+)?$/.test(version)) {
        throw new Error(`Invalid CLI version format: ${version}`);
      }
      
      // Use npm to install @github/copilot-cli globally
      const npmArgs = version === 'latest'
        ? ['install', '-g', '@github/copilot-cli']
        : ['install', '-g', `@github/copilot-cli@${version}`];
      
      let stdout = '';
      let stderr = '';
      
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

      if (stderr && !stderr.includes('npm warn')) {
        core.warning(`CLI installation warnings: ${stderr}`);
      }

      // Find the installed CLI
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

  async ensureServerRunning(): Promise<void> {
    core.info('Verifying Copilot CLI server...');
    
    try {
      // The Copilot SDK will handle starting the server
      // We just verify the CLI is accessible
      if (!this.cliPath) {
        throw new Error('CLI path not set. Call install() first.');
      }

      // Verify CLI is executable
      await exec.exec(this.cliPath, ['--version'], { silent: true });
      
      core.info('Copilot CLI is ready');
    } catch (error) {
      throw new Error(`Failed to verify Copilot CLI: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  getCliPath(): string {
    return this.cliPath;
  }
}
