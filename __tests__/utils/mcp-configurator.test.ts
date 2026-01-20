import { GitHubMCPConfigurator } from '../../src/utils/mcp-configurator';
import * as core from '@actions/core';

jest.mock('@actions/core');

const mockCore = core as jest.Mocked<typeof core>;

describe('GitHubMCPConfigurator', () => {
  let configurator: GitHubMCPConfigurator;

  beforeEach(() => {
    configurator = new GitHubMCPConfigurator();
    jest.clearAllMocks();
  });

  describe('configure', () => {
    it('should configure with token only', async () => {
      const token = 'test-token-123';
      
      await configurator.configure({ token });
      
      expect(mockCore.info).toHaveBeenCalledWith('Configuring GitHub MCP server...');
      expect(mockCore.info).toHaveBeenCalledWith('GitHub MCP server configured for remote access');
    });

    it('should configure with token and server URL', async () => {
      const token = 'test-token-123';
      const serverUrl = 'https://custom-mcp-server.example.com';
      
      await configurator.configure({ token, serverUrl });
      
      expect(mockCore.info).toHaveBeenCalledWith('Configuring GitHub MCP server...');
    });
  });

  describe('getEnvironmentVariables', () => {
    it('should return environment variables with token', async () => {
      const token = 'test-token-456';
      
      await configurator.configure({ token });
      const envVars = configurator.getEnvironmentVariables();
      
      expect(envVars).toEqual({
        GITHUB_TOKEN: token
      });
    });

    it('should include custom server URL if provided', async () => {
      const token = 'test-token-789';
      const serverUrl = 'https://custom-server.com';
      
      await configurator.configure({ token, serverUrl });
      const envVars = configurator.getEnvironmentVariables();
      
      expect(envVars).toEqual({
        GITHUB_TOKEN: token,
        GITHUB_MCP_SERVER_URL: serverUrl
      });
    });

    it('should throw error if called before configure', () => {
      expect(() => configurator.getEnvironmentVariables())
        .toThrow('MCP server not configured. Call configure() first.');
    });

    it('should allow multiple calls to getEnvironmentVariables', async () => {
      const token = 'test-token';
      
      await configurator.configure({ token });
      
      const envVars1 = configurator.getEnvironmentVariables();
      const envVars2 = configurator.getEnvironmentVariables();
      
      expect(envVars1).toEqual(envVars2);
    });
  });

  describe('configuration persistence', () => {
    it('should maintain configuration across calls', async () => {
      const token = 'persistent-token';
      const serverUrl = 'https://persistent-server.com';
      
      await configurator.configure({ token, serverUrl });
      
      const envVars1 = configurator.getEnvironmentVariables();
      const envVars2 = configurator.getEnvironmentVariables();
      
      expect(envVars1.GITHUB_TOKEN).toBe(token);
      expect(envVars1.GITHUB_MCP_SERVER_URL).toBe(serverUrl);
      expect(envVars2).toEqual(envVars1);
    });

    it('should update configuration on reconfigure', async () => {
      const token1 = 'token-1';
      const token2 = 'token-2';
      
      await configurator.configure({ token: token1 });
      let envVars = configurator.getEnvironmentVariables();
      expect(envVars.GITHUB_TOKEN).toBe(token1);
      
      await configurator.configure({ token: token2 });
      envVars = configurator.getEnvironmentVariables();
      expect(envVars.GITHUB_TOKEN).toBe(token2);
    });
  });
});
