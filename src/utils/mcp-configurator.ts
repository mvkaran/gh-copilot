import * as core from '@actions/core';

/**
 * Configuration for the MCP (Model Context Protocol) server
 */
export interface MCPServerConfig {
  /** GitHub token for authenticating with GitHub APIs */
  token: string;
  /** Optional custom MCP server URL (defaults to GitHub's remote MCP server) */
  serverUrl?: string;
}

/**
 * Interface for MCP server configuration operations
 */
export interface MCPConfigurator {
  /**
   * Configures the MCP server with authentication credentials
   * @param config - Configuration including token and optional server URL
   */
  configure(config: MCPServerConfig): Promise<void>;
  
  /**
   * Gets environment variables needed for MCP server integration
   * @returns Record of environment variable names to values
   */
  getEnvironmentVariables(): Record<string, string>;
}

/**
 * Implementation of MCPConfigurator that sets up GitHub's MCP server integration.
 * 
 * The Model Context Protocol (MCP) server enables Copilot to access GitHub resources
 * such as repositories, issues, pull requests, and other GitHub APIs during
 * execution. This integration allows Copilot to provide context-aware responses
 * based on actual GitHub data.
 * 
 * This class handles:
 * - Storing MCP server configuration
 * - Setting up environment variables for the Copilot SDK
 * - Enabling remote MCP server access with GitHub authentication
 */
export class GitHubMCPConfigurator implements MCPConfigurator {
  /** Stored configuration after configure() is called */
  private config?: MCPServerConfig;

  /**
   * Configures the GitHub MCP server for use with the Copilot SDK.
   * 
   * This method stores the configuration that will be used to set up
   * environment variables for the Copilot SDK. The SDK will then use
   * these variables to authenticate with GitHub's remote MCP server,
   * enabling Copilot to access GitHub resources.
   * 
   * The MCP server integration allows Copilot to:
   * - Read repository files and code
   * - Query issues and pull requests
   * - Access GitHub Actions context
   * - Retrieve metadata about repositories, users, and organizations
   * 
   * @param config - Configuration with GitHub token and optional server URL
   */
  async configure(config: MCPServerConfig): Promise<void> {
    core.info('Configuring GitHub MCP server...');
    
    // Store configuration for later use when getting environment variables
    this.config = config;
    
    // The GitHub MCP server will use the GITHUB_TOKEN from the environment
    // The Copilot SDK automatically detects and uses these environment variables
    // to establish a connection with the remote MCP server
    
    core.info('GitHub MCP server configured for remote access');
  }

  /**
   * Returns environment variables required for MCP server integration.
   * 
   * These environment variables are used by the Copilot SDK to:
   * 1. Authenticate with GitHub APIs via GITHUB_TOKEN
   * 2. Optionally connect to a custom MCP server URL
   * 
   * The environment variables should be set before initializing the Copilot client
   * to ensure proper MCP server connectivity.
   * 
   * @returns Object mapping environment variable names to their values
   * @throws Error if configure() has not been called first
   */
  getEnvironmentVariables(): Record<string, string> {
    if (!this.config) {
      throw new Error('MCP server not configured. Call configure() first.');
    }

    // Set environment variables that the Copilot SDK and MCP server will use
    const envVars: Record<string, string> = {
      // GitHub token for API authentication
      GITHUB_TOKEN: this.config.token,
    };

    // If a custom server URL is provided, configure it
    // Otherwise, the SDK uses GitHub's default remote MCP server
    if (this.config.serverUrl) {
      envVars.GITHUB_MCP_SERVER_URL = this.config.serverUrl;
    }

    return envVars;
  }
}
