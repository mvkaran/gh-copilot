import { GitHubTokenValidator } from '../../src/utils/token-validator';
import * as github from '@actions/github';
import * as core from '@actions/core';

jest.mock('@actions/github');
jest.mock('@actions/core');

const mockGitHub = github as jest.Mocked<typeof github>;
const mockCore = core as jest.Mocked<typeof core>;

describe('GitHubTokenValidator', () => {
  let validator: GitHubTokenValidator;
  let mockOctokit: any;

  beforeEach(() => {
    validator = new GitHubTokenValidator();
    mockOctokit = {
      rest: {
        users: {
          getAuthenticated: jest.fn()
        }
      }
    };
    jest.clearAllMocks();
  });

  describe('validateToken', () => {
    it('should validate a valid token', async () => {
      const token = 'valid-token-123';
      const mockUser = { login: 'testuser', id: 12345 };
      
      mockGitHub.getOctokit.mockReturnValue(mockOctokit as any);
      mockOctokit.rest.users.getAuthenticated.mockResolvedValue({ data: mockUser });
      
      const result = await validator.validateToken(token);
      
      expect(result).toBe(true);
      expect(mockGitHub.getOctokit).toHaveBeenCalledWith(token);
      expect(mockOctokit.rest.users.getAuthenticated).toHaveBeenCalled();
      expect(mockCore.info).toHaveBeenCalledWith('Validating GitHub token...');
      expect(mockCore.info).toHaveBeenCalledWith(`Token validated for user: ${mockUser.login}`);
    });

    it('should throw error for invalid token', async () => {
      const token = 'invalid-token';
      
      mockGitHub.getOctokit.mockReturnValue(mockOctokit as any);
      mockOctokit.rest.users.getAuthenticated.mockRejectedValue(new Error('Bad credentials'));
      
      await expect(validator.validateToken(token))
        .rejects.toThrow('Invalid GitHub token: Bad credentials');
    });

    it('should handle network errors', async () => {
      const token = 'token-with-network-error';
      
      mockGitHub.getOctokit.mockReturnValue(mockOctokit as any);
      mockOctokit.rest.users.getAuthenticated.mockRejectedValue(new Error('Network error'));
      
      await expect(validator.validateToken(token))
        .rejects.toThrow('Invalid GitHub token: Network error');
    });

    it('should handle non-Error exceptions', async () => {
      const token = 'token-with-string-error';
      
      mockGitHub.getOctokit.mockReturnValue(mockOctokit as any);
      mockOctokit.rest.users.getAuthenticated.mockRejectedValue('String error');
      
      await expect(validator.validateToken(token))
        .rejects.toThrow('Invalid GitHub token: String error');
    });
  });

  describe('validateCopilotAccess', () => {
    it('should validate Copilot access successfully', async () => {
      const token = 'copilot-token-123';
      const mockUser = { login: 'copilotuser', id: 67890 };
      
      mockGitHub.getOctokit.mockReturnValue(mockOctokit as any);
      mockOctokit.rest.users.getAuthenticated.mockResolvedValue({ data: mockUser });
      
      const result = await validator.validateCopilotAccess(token);
      
      expect(result).toBe(true);
      expect(mockCore.info).toHaveBeenCalledWith('Validating Copilot access...');
      expect(mockCore.info).toHaveBeenCalledWith('Token validated, Copilot access will be verified by SDK when creating session');
    });

    it('should throw error when token validation fails', async () => {
      const token = 'bad-token';
      
      mockGitHub.getOctokit.mockReturnValue(mockOctokit as any);
      mockOctokit.rest.users.getAuthenticated.mockRejectedValue(new Error('Unauthorized'));
      
      await expect(validator.validateCopilotAccess(token))
        .rejects.toThrow('Failed to validate token: Unauthorized');
    });

    it('should handle API errors gracefully', async () => {
      const token = 'error-token';
      
      mockGitHub.getOctokit.mockReturnValue(mockOctokit as any);
      mockOctokit.rest.users.getAuthenticated.mockRejectedValue(new Error('API rate limit exceeded'));
      
      await expect(validator.validateCopilotAccess(token))
        .rejects.toThrow('Failed to validate token: API rate limit exceeded');
    });
  });

  describe('integration behavior', () => {
    it('should use same Octokit client for validation', async () => {
      const token = 'consistent-token';
      const mockUser = { login: 'user', id: 1 };
      
      mockGitHub.getOctokit.mockReturnValue(mockOctokit as any);
      mockOctokit.rest.users.getAuthenticated.mockResolvedValue({ data: mockUser });
      
      await validator.validateToken(token);
      await validator.validateCopilotAccess(token);
      
      expect(mockGitHub.getOctokit).toHaveBeenCalledTimes(2);
      expect(mockGitHub.getOctokit).toHaveBeenNthCalledWith(1, token);
      expect(mockGitHub.getOctokit).toHaveBeenNthCalledWith(2, token);
    });
  });
});
