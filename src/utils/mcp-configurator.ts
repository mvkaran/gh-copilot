import * as core from '@actions/core';

export interface MCPServerConfig {
  token: string;
  serverUrl?: string;
}

export interface MCPConfigurator {
  configure(config: MCPServerConfig): Promise<void>;
  getEnvironmentVariables(): Record<string, string>;
}

export class GitHubMCPConfigurator implements MCPConfigurator {
  private config?: MCPServerConfig;

  async configure(config: MCPServerConfig): Promise<void> {
    core.info('Configuring GitHub MCP server...');
    
    this.config = config;
    
    // The GitHub MCP server will use the GITHUB_TOKEN from the environment
    // We'll set it up for the Copilot SDK to use
    
    core.info('GitHub MCP server configured for remote access');
  }

  getEnvironmentVariables(): Record<string, string> {
    if (!this.config) {
      throw new Error('MCP server not configured. Call configure() first.');
    }

    // Set environment variables that the Copilot SDK and MCP server will use
    const envVars: Record<string, string> = {
      GITHUB_TOKEN: this.config.token,
    };

    // If a custom server URL is provided, use it
    if (this.config.serverUrl) {
      envVars.GITHUB_MCP_SERVER_URL = this.config.serverUrl;
    }

    return envVars;
  }
}
