import * as core from '@actions/core';
import * as github from '@actions/github';

/**
 * Interface for GitHub token validation operations
 */
export interface TokenValidator {
  /**
   * Validates that a GitHub token is valid and has access to the GitHub API
   * @param token - The GitHub token to validate
   * @returns True if valid
   * @throws Error if token is invalid
   */
  validateToken(token: string): Promise<boolean>;
  
  /**
   * Validates that the token has access to GitHub Copilot
   * @param token - The GitHub token to validate
   * @returns True if access is available
   * @throws Error if validation fails
   */
  validateCopilotAccess(token: string): Promise<boolean>;
}

/**
 * Implementation of TokenValidator that validates GitHub tokens and Copilot access.
 * 
 * This class handles:
 * - Verifying token validity by authenticating with GitHub API
 * - Checking basic GitHub access
 * - Deferring Copilot-specific entitlement checks to the Copilot SDK
 * 
 * Note: Copilot access is not directly validated here because the Copilot SDK
 * will perform the actual entitlement check when creating a session.
 */
export class GitHubTokenValidator implements TokenValidator {
  /**
   * Validates that a GitHub token is valid and can authenticate with GitHub API.
   * 
   * This method:
   * 1. Creates an Octokit instance with the provided token
   * 2. Calls the authenticated user endpoint to verify the token works
   * 3. Returns true if successful, throws an error otherwise
   * 
   * @param token - The GitHub token to validate (PAT or GITHUB_TOKEN)
   * @returns True if the token is valid
   * @throws Error if the token is invalid or API call fails
   */
  async validateToken(token: string): Promise<boolean> {
    core.info('Validating GitHub token...');
    
    try {
      // Create GitHub API client with the provided token
      const octokit = github.getOctokit(token);
      
      // Verify token is valid by retrieving authenticated user information
      // This will fail if the token is invalid or lacks necessary permissions
      const { data: user } = await octokit.rest.users.getAuthenticated();
      
      core.info(`Token validated for user: ${user.login}`);
      return true;
    } catch (error) {
      throw new Error(`Invalid GitHub token: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Validates that the token has access to GitHub (Copilot-specific checks deferred to SDK).
   * 
   * This method performs basic validation by checking GitHub API access.
   * The actual Copilot entitlement verification happens when the Copilot SDK
   * creates a session. If the user lacks Copilot access, the SDK will throw
   * an error at that point.
   * 
   * This approach avoids making additional API calls and lets the SDK
   * handle Copilot-specific authentication properly.
   * 
   * @param token - The GitHub token to validate
   * @returns True if the token can access GitHub (Copilot check deferred)
   * @throws Error if basic token validation fails
   */
  async validateCopilotAccess(token: string): Promise<boolean> {
    core.info('Validating Copilot access...');
    
    try {
      // Create GitHub API client with the provided token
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
