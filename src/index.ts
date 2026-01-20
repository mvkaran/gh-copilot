import * as core from '@actions/core';
import * as fs from 'fs';
import { CopilotClient, type SessionConfig } from '@github/copilot-sdk';
import { CopilotCLIInstaller } from './utils/cli-installer';
import { GitHubTokenValidator } from './utils/token-validator';
import { ActionPromptProcessor } from './utils/prompt-processor';
import { FormatValidator } from './utils/output-validator';
import { GitHubMCPConfigurator } from './utils/mcp-configurator';

/**
 * Main entry point for the GitHub Copilot CLI Action.
 * 
 * This function orchestrates the entire workflow:
 * 1. Reads and validates inputs from action.yml
 * 2. Validates GitHub token and Copilot access
 * 3. Installs and verifies the Copilot CLI
 * 4. Configures MCP server for GitHub resource access
 * 5. Processes prompts and schemas
 * 6. Creates a Copilot session and sends the prompt
 * 7. Collects and validates the response
 * 8. Outputs results and handles errors
 */
async function run(): Promise<void> {
  try {
    // ===== Input Collection =====
    // Collect all inputs from the GitHub Actions workflow
    const githubToken = core.getInput('github-token', { required: true });
    const promptText = core.getInput('prompt');
    const promptFile = core.getInput('prompt-file');
    const model = core.getInput('model');
    const outputFormat = core.getInput('output-format') || 'text';
    const outputSchemaText = core.getInput('output-schema');
    const outputSchemaFile = core.getInput('output-schema-file');
    const outputFile = core.getInput('output-file');
    const cliVersion = core.getInput('cli-version') || 'latest';
    const systemPrompt = core.getInput('system-prompt');

    core.info('Starting Copilot CLI Action...');
    core.info(`Output format: ${outputFormat}`);
    if (model) {
      core.info(`Model: ${model}`);
    }
    if (outputSchemaText || outputSchemaFile) {
      core.info('Output schema provided for structured response');
    }

    // ===== Step 1: Token Validation =====
    // Validate that the provided GitHub token is valid and has access to GitHub APIs
    // Copilot-specific access is verified by the SDK during session creation
    const tokenValidator = new GitHubTokenValidator();
    await tokenValidator.validateToken(githubToken);
    await tokenValidator.validateCopilotAccess(githubToken);

    // ===== Step 2: CLI Installation =====
    // Install the specified version of the Copilot CLI and verify it's accessible
    const cliInstaller = new CopilotCLIInstaller();
    const cliPath = await cliInstaller.install(cliVersion);
    await cliInstaller.ensureServerRunning();

    // ===== Step 3: MCP Server Configuration =====
    // Configure the Model Context Protocol (MCP) server which enables Copilot
    // to access GitHub resources (repos, issues, PRs, etc.) during execution
    const mcpConfigurator = new GitHubMCPConfigurator();
    await mcpConfigurator.configure({ token: githubToken });
    const mcpEnvVars = mcpConfigurator.getEnvironmentVariables();
    
    // Set environment variables that the Copilot SDK will use to connect to the MCP server
    for (const [key, value] of Object.entries(mcpEnvVars)) {
      process.env[key] = value;
    }

    // ===== Step 4: Prompt and Schema Processing =====
    // Process the user's prompt (from text or file) and output schema (from text or file)
    // Build the complete system prompt with format instructions and schema
    const promptProcessor = new ActionPromptProcessor();
    const userPrompt = await promptProcessor.processPrompt(promptText, promptFile);
    const outputSchema = await promptProcessor.processSchema(outputSchemaText, outputSchemaFile);
    const fullSystemPrompt = promptProcessor.buildSystemPrompt(outputFormat, outputSchema, systemPrompt);

    // ===== Step 5: Copilot Client Initialization =====
    // Initialize the Copilot client with the CLI path and start the connection
    core.info('Initializing Copilot client...');
    const client = new CopilotClient({
      cliPath: cliPath
    });

    await client.start();
    core.info('Copilot client started');

    // ===== Step 6: Session Creation =====
    // Create a Copilot session, optionally specifying a model
    const sessionOptions: Partial<SessionConfig> = {};
    if (model) {
      sessionOptions.model = model;
    }

    const session = await client.createSession(sessionOptions);
    core.info('Copilot session created');

    // ===== Step 7: Send Prompt and Collect Response =====
    // Set up event handling for the session to collect Copilot's response
    let response = '';
    let isComplete = false;

    // Timeout for Copilot response (5 minutes should be sufficient for most prompts)
    const RESPONSE_TIMEOUT_MS = 5 * 60 * 1000;

    const done = new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Copilot request timed out after 5 minutes'));
      }, RESPONSE_TIMEOUT_MS);

      session.on((event) => {
        try {
          if (event.type === 'assistant.message') {
            core.debug(`Received message event: ${JSON.stringify(event)}`);
            if (event.data && event.data.content) {
              response += event.data.content;
            }
          } else if (event.type === 'session.idle') {
            core.debug('Session idle - response complete');
            clearTimeout(timeout);
            isComplete = true;
            resolve();
          } else if (event.type === 'session.error') {
            clearTimeout(timeout);
            reject(new Error(`Copilot error: ${JSON.stringify(event.data)}`));
          } else {
            core.debug(`Received event: ${event.type}`);
          }
        } catch (error) {
          clearTimeout(timeout);
          reject(error);
        }
      });
    });

    // Send the system prompt and user prompt
    core.info('Sending prompt to Copilot...');
    await session.send({ 
      prompt: `${fullSystemPrompt}\n\nUSER REQUEST:\n${userPrompt}` 
    });

    // Wait for completion
    await done;

    if (!response || response.trim().length === 0) {
      throw new Error('No response received from Copilot');
    }

    core.info(`Received response from Copilot (${response.length} characters)`);

    // Step 8: Validate output format
    const validator = new FormatValidator();
    const validationResult = validator.validate(response, outputFormat);

    core.setOutput('validation-status', validationResult.valid ? 'valid' : 'invalid');
    
    if (!validationResult.valid) {
      const errors = validationResult.errors?.join(', ') || 'Unknown validation error';
      core.setOutput('validation-errors', errors);
      core.warning(`Output validation failed: ${errors}`);
      
      // Still output the response, but warn the user
      core.warning('Response may not be in the expected format, but will be returned anyway');
    } else {
      core.setOutput('validation-errors', '');
    }

    // Step 9: Set outputs
    core.setOutput('response', response);

    // Step 10: Save to file if requested
    if (outputFile) {
      core.info(`Writing response to file: ${outputFile}`);
      fs.writeFileSync(outputFile, response, 'utf-8');
      core.info('Response written to file');
    }

    // Step 11: Cleanup
    await session.destroy();
    await client.stop();

    core.info('✓ Copilot CLI Action completed successfully');

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    core.setFailed(`Action failed: ${errorMessage}`);
    
    // Set error outputs
    core.setOutput('validation-status', 'error');
    core.setOutput('validation-errors', errorMessage);
  }
}

run();
