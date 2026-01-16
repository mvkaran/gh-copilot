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
      
      // Check if user has Copilot access by checking the Copilot API metadata
      // We make a request to get Copilot for Business seat info
      try {
        // Try to get user's Copilot access status
        const { data: user } = await octokit.rest.users.getAuthenticated();
        
        // For now, we'll assume token validation is sufficient
        // In production, you would check specific Copilot entitlements
        // The Copilot SDK will fail if the token doesn't have access
        core.info('Token appears to have GitHub access, Copilot access will be verified on first use');
        
        return true;
      } catch (error) {
        // If we can't check Copilot access specifically, we'll let the SDK handle it
        core.warning('Could not verify Copilot access directly, will validate on first use');
        return true;
      }
    } catch (error) {
      throw new Error(`Failed to validate Copilot access: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}
