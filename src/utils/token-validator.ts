import * as core from '@actions/core';
import * as github from '@actions/github';

export interface TokenValidator {
  validateToken(token: string): Promise<boolean>;
  validateCopilotAccess(token: string): Promise<boolean>;
}

export class GitHubTokenValidator implements TokenValidator {
  async validateToken(token: string): Promise<boolean> {
    core.info('Validating GitHub token...');
    
    try {
      const octokit = github.getOctokit(token);
      
      // Verify token is valid by getting user info
      const { data: user } = await octokit.rest.users.getAuthenticated();
      
      core.info(`Token validated for user: ${user.login}`);
      return true;
    } catch (error) {
      throw new Error(`Invalid GitHub token: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async validateCopilotAccess(token: string): Promise<boolean> {
    core.info('Validating Copilot access...');
    
    try {
      const octokit = github.getOctokit(token);
      
      // Verify user has valid GitHub access
      // Note: Copilot-specific entitlements are verified by the Copilot SDK when creating a session
      // If the user lacks Copilot access, the SDK will throw an error at that point
      const { data: user } = await octokit.rest.users.getAuthenticated();
      
      core.info('Token validated, Copilot access will be verified by SDK when creating session');
      
      return true;
    } catch (error) {
      throw new Error(`Failed to validate token: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}
